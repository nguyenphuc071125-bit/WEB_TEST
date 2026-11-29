drop policy if exists task_attachments_delete
on public.task_attachments;

create policy task_attachments_delete
on public.task_attachments
for delete
to authenticated
using (
    event_is_writable(task_event_id(task_id))
    and exists (
        select 1
        from public.tasks t
        join public.events e on e.event_id = t.event_id
        join public.team_members tm on tm.workspace_id = e.workspace_id
        where t.task_id = task_attachments.task_id
          and tm.user_id = (select auth.uid())
          and (
              tm.member_id = task_attachments.uploaded_by
              or lower(btrim(coalesce(tm.account_role, ''))) in (
                  'leader',
                  'team_leader',
                  'trưởng nhóm'
              )
          )
    )
);
