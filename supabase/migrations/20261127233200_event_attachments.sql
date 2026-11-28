insert into storage.buckets (id, name, public, file_size_limit)
values ('event-attachments', 'event-attachments', false, 20971520)
on conflict (id) do update
set public = false,
    file_size_limit = excluded.file_size_limit;

create table if not exists public.event_attachments (
    attachment_id uuid primary key default gen_random_uuid(),
    event_id text not null references public.events(event_id) on delete cascade,
    workspace_id text not null,
    file_name text not null,
    storage_path text not null unique,
    file_type text not null,
    file_size bigint not null check (file_size > 0 and file_size <= 20971520),
    uploaded_by uuid not null default auth.uid(),
    created_at timestamptz not null default now(),
    constraint event_attachments_supported_extension
        check (file_name ~* '\.(pdf|doc|docx|txt|md)$')
);

create index if not exists event_attachments_event_created_idx
    on public.event_attachments (event_id, created_at desc);

alter table public.event_attachments enable row level security;

grant select, insert on public.event_attachments to authenticated;

drop policy if exists event_attachments_select_workspace
    on public.event_attachments;
create policy event_attachments_select_workspace
on public.event_attachments
for select
to authenticated
using (
    workspace_id = public.my_workspace_id()
    and public.can_read_event(event_id)
);

drop policy if exists event_attachments_insert_leader
    on public.event_attachments;
create policy event_attachments_insert_leader
on public.event_attachments
for insert
to authenticated
with check (
    workspace_id = public.my_workspace_id()
    and public.is_leader()
    and uploaded_by = (select auth.uid())
    and public.event_is_writable(event_id)
    and exists (
        select 1
        from public.events e
        where e.event_id = event_attachments.event_id
          and e.workspace_id = event_attachments.workspace_id
    )
);

drop policy if exists event_attachments_storage_select
    on storage.objects;
create policy event_attachments_storage_select
on storage.objects
for select
to authenticated
using (
    bucket_id = 'event-attachments'
    and exists (
        select 1
        from public.event_attachments a
        where a.storage_path = storage.objects.name
          and a.workspace_id = public.my_workspace_id()
          and public.can_read_event(a.event_id)
    )
);

drop policy if exists event_attachments_storage_insert_leader
    on storage.objects;
create policy event_attachments_storage_insert_leader
on storage.objects
for insert
to authenticated
with check (
    bucket_id = 'event-attachments'
    and public.is_leader()
    and split_part(name, '/', 1) = public.my_workspace_id()
    and split_part(name, '/', 2) ~ '^EVT_[0-9]+$'
    and split_part(name, '/', 3) <> ''
);

drop policy if exists event_attachments_storage_delete_leader
    on storage.objects;
create policy event_attachments_storage_delete_leader
on storage.objects
for delete
to authenticated
using (
    bucket_id = 'event-attachments'
    and public.is_leader()
    and split_part(name, '/', 1) = public.my_workspace_id()
);

create or replace function public.create_event_with_attachment(
    p_event_id text,
    p_event_label text,
    p_category_note text,
    p_first_on_air_date date,
    p_last_on_air_date date,
    p_file_name text,
    p_storage_path text,
    p_file_type text,
    p_file_size bigint
)
returns jsonb
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
declare
    v_workspace_id text;
    v_event public.events%rowtype;
begin
    if auth.uid() is null or not coalesce(public.is_leader(), false) then
        raise exception 'Only a team leader can create an event attachment.'
            using errcode = '42501';
    end if;

    v_workspace_id := public.my_workspace_id();
    if v_workspace_id is null then
        raise exception 'No workspace is associated with the current user.'
            using errcode = '42501';
    end if;

    if (p_first_on_air_date is null) <> (p_last_on_air_date is null) then
        raise exception 'Both event dates must be provided together.'
            using errcode = '22023';
    end if;

    if p_first_on_air_date > p_last_on_air_date then
        raise exception 'The event start date must not be after its end date.'
            using errcode = '22023';
    end if;

    if split_part(p_storage_path, '/', 1) <> v_workspace_id
       or split_part(p_storage_path, '/', 2) <> p_event_id then
        raise exception 'The attachment path does not match the current workspace and event.'
            using errcode = '42501';
    end if;

    insert into public.events (
        event_id,
        event_label,
        event_category,
        category_note,
        n_tasks,
        first_on_air_date,
        last_on_air_date,
        is_completed,
        workspace_id,
        status
    )
    values (
        p_event_id,
        p_event_label,
        null,
        p_category_note,
        0,
        p_first_on_air_date,
        p_last_on_air_date,
        false,
        v_workspace_id,
        'draft'
    )
    returning * into v_event;

    insert into public.event_attachments (
        event_id,
        workspace_id,
        file_name,
        storage_path,
        file_type,
        file_size,
        uploaded_by
    )
    values (
        v_event.event_id,
        v_workspace_id,
        p_file_name,
        p_storage_path,
        p_file_type,
        p_file_size,
        auth.uid()
    );

    return to_jsonb(v_event);
end;
$$;

revoke all on function public.create_event_with_attachment(
    text, text, text, date, date, text, text, text, bigint
) from public;
grant execute on function public.create_event_with_attachment(
    text, text, text, date, date, text, text, text, bigint
) to authenticated;
