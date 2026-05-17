create table if not exists public.luvtale_pages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  slug text not null,
  title text not null default '',
  recipient text not null default '',
  occasion text not null default '',
  message text not null default '',
  song_url text,
  countdown_date date,
  theme text not null default 'velvet',
  template_id text,
  background jsonb not null default '{}'::jsonb,
  blocks jsonb not null default '[]'::jsonb,
  font_style text not null default 'soft',
  color_palette text not null default 'rose',
  reveal_style text not null default 'fade',
  privacy text not null default 'public',
  timeline jsonb not null default '[]'::jsonb,
  enabled_sections jsonb not null default '{}'::jsonb,
  photo_urls jsonb not null default '[]'::jsonb,
  photo_settings jsonb not null default '[]'::jsonb,
  is_published boolean not null default false,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint luvtale_pages_user_slug_unique unique (user_id, slug),
  constraint luvtale_pages_theme_check check (
    theme in ('velvet', 'friendship', 'gothic', 'ink', 'apology', 'birthday', 'graduation', 'cosmic')
  ),
  constraint luvtale_pages_color_palette_check check (
    color_palette in ('rose', 'gold', 'noir', 'lavender', 'fresh')
  ),
  constraint luvtale_pages_privacy_check check (
    privacy in ('public', 'private', 'password')
  )
);

alter table public.luvtale_pages enable row level security;

drop policy if exists "Users can read own luvtale pages" on public.luvtale_pages;
create policy "Users can read own luvtale pages"
on public.luvtale_pages
for select
to authenticated
using (auth.uid() = user_id);

drop policy if exists "Users can write own luvtale pages" on public.luvtale_pages;
create policy "Users can write own luvtale pages"
on public.luvtale_pages
for insert
to authenticated
with check (auth.uid() = user_id);

drop policy if exists "Users can update own luvtale pages" on public.luvtale_pages;
create policy "Users can update own luvtale pages"
on public.luvtale_pages
for update
to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

drop policy if exists "Users can delete own luvtale pages" on public.luvtale_pages;
create policy "Users can delete own luvtale pages"
on public.luvtale_pages
for delete
to authenticated
using (auth.uid() = user_id);

drop policy if exists "Public can read published public luvtale pages" on public.luvtale_pages;
create policy "Public can read published public luvtale pages"
on public.luvtale_pages
for select
to anon
using (is_published = true and privacy = 'public');

create index if not exists luvtale_pages_user_updated_idx
on public.luvtale_pages (user_id, updated_at desc);

create index if not exists luvtale_pages_public_slug_idx
on public.luvtale_pages (slug)
where is_published = true and privacy = 'public';
