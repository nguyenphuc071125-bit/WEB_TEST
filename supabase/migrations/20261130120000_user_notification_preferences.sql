create table if not exists public.user_notification_preferences (
    user_id uuid primary key references auth.users (id) on delete cascade,
    notify_new_tasks boolean not null default true,
    notify_deadlines boolean not null default true,
    reminder_lead_hours integer not null default 24
        check (reminder_lead_hours in (1, 3, 6, 12, 24, 48)),
    reminder_time time without time zone not null default '08:00',
    notify_overdue boolean not null default true,
    language text not null default 'vi' check (language in ('vi', 'en')),
    updated_at timestamp with time zone not null default now()
);

alter table public.user_notification_preferences enable row level security;

grant select, insert, update
on public.user_notification_preferences
to authenticated;

drop policy if exists user_notification_preferences_manage_own
    on public.user_notification_preferences;
create policy user_notification_preferences_manage_own
on public.user_notification_preferences
for all
to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));

drop trigger if exists trg_user_notification_preferences_touch
    on public.user_notification_preferences;
create trigger trg_user_notification_preferences_touch
before update on public.user_notification_preferences
for each row
execute function public.aecpt_touch_updated_at();
