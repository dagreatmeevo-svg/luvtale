create extension if not exists "pgcrypto";

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  plan text not null default 'free' check (plan in ('free', 'paid')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.websites (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  template_id text not null,
  title text not null,
  slug text not null unique,
  plan text not null default 'free' check (plan in ('free', 'paid')),
  content jsonb not null,
  image_refs jsonb not null default '[]'::jsonb,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists websites_user_id_idx on public.websites(user_id);
create index if not exists websites_published_slug_idx on public.websites(slug)
where is_published = true;

alter table public.profiles enable row level security;
alter table public.websites enable row level security;

create policy "Profiles are readable by owner"
on public.profiles for select
to authenticated
using ((select auth.uid()) = id);

create policy "Profiles are insertable by owner"
on public.profiles for insert
to authenticated
with check ((select auth.uid()) = id);

create policy "Profiles are updateable by owner"
on public.profiles for update
to authenticated
using ((select auth.uid()) = id)
with check ((select auth.uid()) = id);

create policy "Published websites are public"
on public.websites for select
to anon, authenticated
using (is_published = true);

create policy "Users can read their websites"
on public.websites for select
to authenticated
using ((select auth.uid()) = user_id);

create policy "Users can create their websites"
on public.websites for insert
to authenticated
with check ((select auth.uid()) = user_id);

create policy "Users can update their websites"
on public.websites for update
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

create policy "Users can delete their websites"
on public.websites for delete
to authenticated
using ((select auth.uid()) = user_id);

create or replace function public.handle_new_user()
returns trigger
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, plan)
  values (new.id, new.email, 'free')
  on conflict (id) do nothing;
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

insert into storage.buckets (id, name, public)
values ('luvtale-assets', 'luvtale-assets', true)
on conflict (id) do update set public = true;

create policy "Luvtale assets are publicly readable"
on storage.objects for select
to anon, authenticated
using (bucket_id = 'luvtale-assets');

create policy "Users can upload their Luvtale assets"
on storage.objects for insert
to authenticated
with check (
  bucket_id = 'luvtale-assets'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

create policy "Users can update their Luvtale assets"
on storage.objects for update
to authenticated
using (
  bucket_id = 'luvtale-assets'
  and (storage.foldername(name))[1] = (select auth.uid())::text
)
with check (
  bucket_id = 'luvtale-assets'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

create policy "Users can delete their Luvtale assets"
on storage.objects for delete
to authenticated
using (
  bucket_id = 'luvtale-assets'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

grant usage on schema public to anon, authenticated;
grant select on public.websites to anon;
grant select, insert, update, delete on public.websites to authenticated;
grant select, insert, update on public.profiles to authenticated;
