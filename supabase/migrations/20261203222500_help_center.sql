create table if not exists public.help_categories (
  id uuid primary key default gen_random_uuid(),
  drive_folder_id text not null unique,
  name text not null,
  sort_order integer not null default 0,
  updated_at timestamptz not null default now()
);

create table if not exists public.help_articles (
  id uuid primary key default gen_random_uuid(),
  drive_file_id text not null unique,
  category_id uuid not null references public.help_categories(id) on delete cascade,
  title text not null,
  drive_url text not null,
  sort_order integer not null default 0,
  updated_at timestamptz not null default now()
);

alter table public.help_categories enable row level security;
alter table public.help_articles enable row level security;

drop policy if exists help_categories_authenticated_read
on public.help_categories;

create policy help_categories_authenticated_read
on public.help_categories
for select
to authenticated
using (true);

drop policy if exists help_articles_authenticated_read
on public.help_articles;

create policy help_articles_authenticated_read
on public.help_articles
for select
to authenticated
using (true);
