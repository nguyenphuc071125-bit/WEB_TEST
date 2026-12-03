alter table public.help_categories
add column if not exists audience_role text not null default 'leader';

alter table public.help_articles
add column if not exists audience_role text not null default 'leader';

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'help_categories_audience_role_check'
      and conrelid = 'public.help_categories'::regclass
  ) then
    alter table public.help_categories
    add constraint help_categories_audience_role_check
    check (audience_role in ('leader', 'member'));
  end if;

  if not exists (
    select 1
    from pg_constraint
    where conname = 'help_articles_audience_role_check'
      and conrelid = 'public.help_articles'::regclass
  ) then
    alter table public.help_articles
    add constraint help_articles_audience_role_check
    check (audience_role in ('leader', 'member'));
  end if;
end
$$;

drop policy if exists help_categories_authenticated_read
on public.help_categories;

create policy help_categories_authenticated_read
on public.help_categories
for select
to authenticated
using (
  (
    audience_role = 'leader'
    and exists (
      select 1
      from public.team_members tm
      where tm.user_id = (select auth.uid())
        and lower(trim(tm.account_role)) in ('leader', 'team_leader', 'trưởng nhóm')
    )
  )
  or (
    audience_role = 'member'
    and exists (
      select 1
      from public.team_members tm
      where tm.user_id = (select auth.uid())
        and lower(trim(tm.account_role)) in ('member', 'team_member', 'thành viên')
    )
  )
);

drop policy if exists help_articles_authenticated_read
on public.help_articles;

create policy help_articles_authenticated_read
on public.help_articles
for select
to authenticated
using (
  (
    audience_role = 'leader'
    and exists (
      select 1
      from public.team_members tm
      where tm.user_id = (select auth.uid())
        and lower(trim(tm.account_role)) in ('leader', 'team_leader', 'trưởng nhóm')
    )
  )
  or (
    audience_role = 'member'
    and exists (
      select 1
      from public.team_members tm
      where tm.user_id = (select auth.uid())
        and lower(trim(tm.account_role)) in ('member', 'team_member', 'thành viên')
    )
  )
);
