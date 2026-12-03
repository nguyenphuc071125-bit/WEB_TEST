alter table public.events
    add column if not exists on_air_date date;

create or replace function public.create_event_with_attachment(
    p_event_id text,
    p_event_label text,
    p_category_note text,
    p_first_on_air_date date,
    p_last_on_air_date date,
    p_on_air_date date,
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
        raise exception 'Only a team leader can create an event with an attachment.'
            using errcode = '42501';
    end if;

    v_workspace_id := public.my_workspace_id();
    if v_workspace_id is null then
        raise exception 'No workspace is associated with the current user.'
            using errcode = '42501';
    end if;

    if p_on_air_date is null then
        raise exception 'On-air date is required.'
            using errcode = '22023';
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
        on_air_date,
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
        p_on_air_date,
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
        file_size
    )
    values (
        p_event_id,
        v_workspace_id,
        p_file_name,
        p_storage_path,
        p_file_type,
        p_file_size
    );

    return to_jsonb(v_event);
end;
$$;

revoke all on function public.create_event_with_attachment(
    text, text, text, date, date, date, text, text, text, bigint
) from public;
grant execute on function public.create_event_with_attachment(
    text, text, text, date, date, date, text, text, text, bigint
) to authenticated;
