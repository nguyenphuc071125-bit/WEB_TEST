-- =====================================================================
-- Task CRUD for team leaders (Danh sách công việc)
--
-- Why RPC instead of opening table grants?
--   * public.tasks only grants UPDATE(status) to `authenticated`.
--   * Opening INSERT/DELETE/UPDATE on the whole table would also open it
--     to every member whose RLS policy happens to match.
--   * These SECURITY DEFINER functions check, on every call, that the
--     caller is a leader of the SAME workspace as the task's event, and
--     that every assignee belongs to that workspace.
--
-- Run with `supabase db push`, or paste into the Supabase SQL Editor.
-- =====================================================================

-- ---------------------------------------------------------------------
-- shared guard: returns the caller's workspace id or raises
-- ---------------------------------------------------------------------
create or replace function public.aecpt_task_guard()
returns text
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
    v_workspace_id text;
begin
    if auth.uid() is null or not coalesce(public.is_leader(), false) then
        raise exception 'Only a team leader can manage tasks.'
            using errcode = '42501';
    end if;

    v_workspace_id := public.my_workspace_id();
    if v_workspace_id is null then
        raise exception 'No workspace is associated with the current user.'
            using errcode = '42501';
    end if;

    return v_workspace_id;
end;
$$;

revoke all on function public.aecpt_task_guard() from public;
grant execute on function public.aecpt_task_guard() to authenticated;

-- ---------------------------------------------------------------------
-- keeps events.n_tasks in sync (best effort: ignore if column differs)
-- ---------------------------------------------------------------------
create or replace function public.aecpt_refresh_event_task_count(p_event_id text)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
    update public.events e
    set n_tasks = (
        select count(*) from public.tasks t where t.event_id = e.event_id
    )
    where e.event_id = p_event_id;
exception when others then
    null;
end;
$$;

revoke all on function public.aecpt_refresh_event_task_count(text) from public;

-- ---------------------------------------------------------------------
-- assignments sync: payload -> [{ "member_id": "...", "role": "..." }]
-- keeps the state of assignments that stay, removes the others
-- ---------------------------------------------------------------------
create or replace function public.aecpt_sync_task_assignments(
    p_task_id text,
    p_workspace_id text,
    p_assignments jsonb
)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
    v_item jsonb;
    v_member text;
    v_role text;
    v_keep text[] := '{}';
begin
    if p_assignments is null or jsonb_typeof(p_assignments) <> 'array' then
        return;
    end if;

    for v_item in select * from jsonb_array_elements(p_assignments)
    loop
        v_member := nullif(btrim(v_item->>'member_id'), '');
        if v_member is null then
            continue;
        end if;

        if not exists (
            select 1
            from public.team_members tm
            where tm.member_id = v_member
              and tm.workspace_id = p_workspace_id
        ) then
            raise exception 'Member % does not belong to this workspace.', v_member
                using errcode = '42501';
        end if;

        v_keep := v_keep || v_member;
    end loop;

    if exists (
        select 1
        from jsonb_array_elements(p_assignments) as x(item)
        where nullif(btrim(x.item->>'member_id'), '') is not null
        group by lower(coalesce(nullif(btrim(x.item->>'role'), ''), 'general'))
        having count(*) > 1
    ) then
        raise exception 'A task can have only one assignee per role.'
            using errcode = '23505';
    end if;

    delete from public.task_assignments a
    where a.task_id = p_task_id
      and (
          a.member_id is null
          or not (a.member_id = any (v_keep))
      );

    for v_item in select * from jsonb_array_elements(p_assignments)
    loop
        v_member := nullif(btrim(v_item->>'member_id'), '');
        v_role := coalesce(nullif(btrim(v_item->>'role'), ''), 'general');

        if v_member is null then
            continue;
        end if;

        if exists (
            select 1 from public.task_assignments a
            where a.task_id = p_task_id and a.member_id = v_member
        ) then
            update public.task_assignments a
            set role = v_role
            where a.task_id = p_task_id and a.member_id = v_member;
        else
            insert into public.task_assignments
                (task_id, role, member_id, assignment_state, is_done)
            values
                (p_task_id, v_role, v_member, 'assigned', false);
        end if;
    end loop;
end;
$$;

revoke all on function public.aecpt_sync_task_assignments(text, text, jsonb) from public;

-- ---------------------------------------------------------------------
-- CREATE
-- payload: { event_id, task_title, task_type?, submission_label?, description?,
--            on_air_date/time/at?, package_deadline_date/time/at?,
--            posted_on_main_page?, post_method?, post_done?,
--            assignments?: [{member_id, role}] }
-- ---------------------------------------------------------------------
create or replace function public.aecpt_create_task(p_payload jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
    v_workspace_id text;
    v_event_id text;
    v_title text;
    v_no bigint;
    v_id text;
    v_key text;
    v_cols text := '';
    v_vals text := '';
begin
    v_workspace_id := public.aecpt_task_guard();

    v_event_id := nullif(btrim(coalesce(p_payload->>'event_id', '')), '');
    v_title := nullif(btrim(coalesce(p_payload->>'task_title', '')), '');

    if v_event_id is null then
        raise exception 'An event is required.' using errcode = '22023';
    end if;
    if v_title is null then
        raise exception 'A task title is required.' using errcode = '22023';
    end if;

    if not exists (
        select 1
        from public.events e
        where e.event_id = v_event_id
          and e.workspace_id = v_workspace_id
    ) then
        raise exception 'The event was not found in this workspace.'
            using errcode = '42501';
    end if;

    perform pg_advisory_xact_lock(hashtext('aecpt_task_no'));
    select coalesce(max(t.task_no), 153) + 1 into v_no from public.tasks t;
    v_id := 'T' || lpad(v_no::text, 3, '0');

    foreach v_key in array array[
        'task_type', 'description',
        'on_air_date', 'on_air_time', 'on_air_at',
        'package_deadline_date', 'package_deadline_time', 'package_deadline_at',
        'posted_on_main_page', 'post_method', 'post_done'
    ]
    loop
        if p_payload ? v_key then
            v_cols := v_cols || ', ' || quote_ident(v_key);
            v_vals := v_vals || ', ' || quote_nullable(nullif(p_payload->>v_key, ''));
        end if;
    end loop;

    execute format(
        'insert into public.tasks '
        '(task_id, task_no, event_id, task_title, submission_label, status, is_cancelled, progress%s) '
        'values (%L, %s, %L, %L, %L, %L, false, 0%s)',
        v_cols,
        v_id, v_no, v_event_id, v_title,
        coalesce(nullif(btrim(coalesce(p_payload->>'submission_label', '')), ''), v_title),
        'not_started',
        v_vals
    );

    perform public.aecpt_sync_task_assignments(v_id, v_workspace_id, p_payload->'assignments');
    perform public.aecpt_refresh_event_task_count(v_event_id);

    return jsonb_build_object('task_id', v_id, 'task_no', v_no);
end;
$$;

revoke all on function public.aecpt_create_task(jsonb) from public;
grant execute on function public.aecpt_create_task(jsonb) to authenticated;

-- ---------------------------------------------------------------------
-- UPDATE (only keys present in the payload are changed)
-- ---------------------------------------------------------------------
create or replace function public.aecpt_update_task(p_task_id text, p_payload jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
    v_workspace_id text;
    v_event_id text;
    v_key text;
    v_sets text := '';
begin
    v_workspace_id := public.aecpt_task_guard();

    select t.event_id into v_event_id
    from public.tasks t
    join public.events e on e.event_id = t.event_id
    where t.task_id = p_task_id
      and e.workspace_id = v_workspace_id;

    if v_event_id is null then
        raise exception 'The task was not found in this workspace.'
            using errcode = 'P0002';
    end if;

    if p_payload ? 'task_title'
       and nullif(btrim(coalesce(p_payload->>'task_title', '')), '') is null then
        raise exception 'A task title is required.' using errcode = '22023';
    end if;

    foreach v_key in array array[
        'task_title', 'task_type', 'submission_label', 'description',
        'on_air_date', 'on_air_time', 'on_air_at',
        'package_deadline_date', 'package_deadline_time', 'package_deadline_at',
        'posted_on_main_page', 'post_method', 'post_done'
    ]
    loop
        if p_payload ? v_key then
            if v_sets <> '' then
                v_sets := v_sets || ', ';
            end if;
            v_sets := v_sets || quote_ident(v_key) || ' = '
                || quote_nullable(nullif(p_payload->>v_key, ''));
        end if;
    end loop;

    if v_sets <> '' then
        execute format(
            'update public.tasks set %s where task_id = %L',
            v_sets, p_task_id
        );
    end if;

    if p_payload ? 'assignments' then
        perform public.aecpt_sync_task_assignments(
            p_task_id, v_workspace_id, p_payload->'assignments'
        );
    end if;

    return jsonb_build_object('task_id', p_task_id);
end;
$$;

revoke all on function public.aecpt_update_task(text, jsonb) from public;
grant execute on function public.aecpt_update_task(text, jsonb) to authenticated;

-- ---------------------------------------------------------------------
-- DELETE (comments are removed by ON DELETE CASCADE; assignments and
-- attachment rows are removed explicitly so it works with or without FKs)
-- ---------------------------------------------------------------------
create or replace function public.aecpt_delete_task(p_task_id text)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
    v_workspace_id text;
    v_event_id text;
begin
    v_workspace_id := public.aecpt_task_guard();

    select t.event_id into v_event_id
    from public.tasks t
    join public.events e on e.event_id = t.event_id
    where t.task_id = p_task_id
      and e.workspace_id = v_workspace_id;

    if v_event_id is null then
        raise exception 'The task was not found in this workspace.'
            using errcode = 'P0002';
    end if;

    delete from public.task_assignments where task_id = p_task_id;
    delete from public.task_attachments where task_id = p_task_id;
    delete from public.tasks where task_id = p_task_id;

    perform public.aecpt_refresh_event_task_count(v_event_id);
end;
$$;

revoke all on function public.aecpt_delete_task(text) from public;
grant execute on function public.aecpt_delete_task(text) to authenticated;
