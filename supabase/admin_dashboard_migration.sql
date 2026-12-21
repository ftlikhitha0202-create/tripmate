-- TripMate Admin Dashboard Additive Migration (Idempotent & Data-Safe)
-- Run this script once in your Supabase Dashboard -> SQL Editor.
-- Preserves ALL existing customer accounts, destinations, trips, bookings, payments, reviews, and notifications.

create extension if not exists pgcrypto;

-- 1. Ensure is_admin() helper exists (safe to re-run)
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

grant execute on function public.is_admin() to anon, authenticated;

-- 2. Optional additive columns on existing tables
alter table public.destinations add column if not exists starting_price numeric default null;
alter table public.profiles add column if not exists account_status text not null default 'Active';

alter table public.safety_info add column if not exists required_documents text default '';
alter table public.safety_info add column if not exists packing_recommendations text default '';
alter table public.safety_info add column if not exists group_rules text default '';
alter table public.safety_info add column if not exists cancellation_policy text default '';

-- 3. Activities table (Admin Manage Activities)
create table if not exists public.activities (
  id uuid primary key default gen_random_uuid(),
  destination_id uuid references public.destinations(id) on delete set null,
  name text not null,
  description text default '',
  duration text default '',
  image_url text default '',
  cost numeric not null default 0,
  status text not null default 'active' check (status in ('active', 'inactive')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_activities_destination on public.activities(destination_id);

-- 4. Announcements table (Admin Announcements -> synced to Customer Dashboard)
create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  message text not null,
  category text not null default 'Travel Update' check (category in ('Travel Update', 'Important Notice', 'Schedule Change', 'Safety Alert', 'Offer')),
  destination_id uuid references public.destinations(id) on delete set null,
  trip_id uuid references public.trips(id) on delete set null,
  published boolean not null default true,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_announcements_published on public.announcements(published);

-- 5. Enable RLS on new tables
alter table public.activities enable row level security;
alter table public.announcements enable row level security;

grant select on table public.activities to anon;
grant select, insert, update, delete on table public.activities, public.announcements to authenticated;

-- Activities policies: public read active, admins full manage
drop policy if exists "Public read active activities" on public.activities;
drop policy if exists "Admins manage activities" on public.activities;
create policy "Public read active activities" on public.activities
  for select using (status = 'active' or public.is_admin());
create policy "Admins manage activities" on public.activities
  for all using (public.is_admin()) with check (public.is_admin());

-- Announcements policies: authenticated read published, admins full manage
drop policy if exists "Authenticated read published announcements" on public.announcements;
drop policy if exists "Admins manage announcements" on public.announcements;
create policy "Authenticated read published announcements" on public.announcements
  for select using (published = true or public.is_admin());
create policy "Admins manage announcements" on public.announcements
  for all using (public.is_admin()) with check (public.is_admin());

-- 6. Enable Realtime publication safely
do $$
begin
  alter publication supabase_realtime add table public.activities;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.announcements;
exception when duplicate_object then null;
end $$;
