create table if not exists public.user_widget_state (
    user_id uuid primary key references auth.users (id) on delete cascade,
    is_first_chat boolean not null default true,
    last_visit timestamp with time zone,
    updated_at timestamp with time zone not null default now(),
    messages jsonb not null default '[]'::jsonb,
    conversations jsonb not null default '[]'::jsonb
);

create or replace function public.aecpt_touch_updated_at()
returns trigger
language plpgsql
as $$
begin
    new.updated_at = now();
    return new;
end;
$$;

drop trigger if exists trg_user_widget_state_touch
    on public.user_widget_state;
create trigger trg_user_widget_state_touch
before update on public.user_widget_state
for each row
execute function public.aecpt_touch_updated_at();

alter table public.user_widget_state enable row level security;

grant select, insert, update, delete
on public.user_widget_state
to authenticated;

drop policy if exists user_widget_state_manage_own
    on public.user_widget_state;
create policy user_widget_state_manage_own
on public.user_widget_state
for all
to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));
