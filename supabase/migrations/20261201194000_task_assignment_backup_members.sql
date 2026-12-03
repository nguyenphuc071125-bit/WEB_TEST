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
    v_backup_member text;
    v_role text;
    v_keep text[] := '{}';
begin
    if p_assignments is null or jsonb_typeof(p_assignments) <> 'array' then
        return;
    end if;

    for v_item in select * from jsonb_array_elements(p_assignments)
    loop
        v_member := nullif(btrim(v_item->>'member_id'), '');
        v_backup_member := nullif(btrim(v_item->>'backup_member_id'), '');
        v_role := coalesce(nullif(btrim(v_item->>'role'), ''), 'general');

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

        if v_backup_member is not null then
            if v_backup_member = v_member then
                raise exception 'A backup member must be different from the assigned member.'
                    using errcode = '22023';
            end if;

            if not exists (
                select 1
                from public.team_members tm
                where tm.member_id = v_backup_member
                  and tm.workspace_id = p_workspace_id
            ) then
                raise exception 'Backup member % does not belong to this workspace.', v_backup_member
                    using errcode = '42501';
            end if;
        end if;

        v_keep := v_keep || v_member;

        if exists (
            select 1 from public.task_assignments a
            where a.task_id = p_task_id and a.member_id = v_member
        ) then
            update public.task_assignments a
            set role = v_role,
                backup_member_id = v_backup_member
            where a.task_id = p_task_id and a.member_id = v_member;
        else
            insert into public.task_assignments
                (task_id, role, member_id, backup_member_id, assignment_state, is_done)
            values
                (p_task_id, v_role, v_member, v_backup_member, 'assigned', false);
        end if;
    end loop;

    delete from public.task_assignments a
    where a.task_id = p_task_id
      and not (a.member_id = any (v_keep));
end;
$$;

revoke all on function public.aecpt_sync_task_assignments(text, text, jsonb) from public;
grant execute on function public.aecpt_sync_task_assignments(text, text, jsonb) to authenticated;
