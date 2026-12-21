-- TripMate Multi-Trip Selection ("Add More Trips") Migration (Idempotent & Data-Safe)
-- Run this script once in your Supabase Dashboard -> SQL Editor.
-- Preserves ALL existing accounts, destinations, trips, bookings, payments, and dashboards.

create extension if not exists pgcrypto;

-- 1. Persistent Selected Trips table (saved per customer across refresh & logout)
create table if not exists public.selected_trips (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.profiles(id) on delete cascade,
  trip_id uuid not null references public.trips(id) on delete cascade,
  destination_id uuid references public.destinations(id) on delete set null,
  travel_date text,
  end_date text,
  num_travellers integer not null default 1 check (num_travellers >= 1),
  transport_type text not null default 'bus' check (transport_type in ('bus', 'car')),
  duration text default '',
  unit_price numeric not null default 0,
  total_price numeric not null default 0,
  notes text default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (customer_id, trip_id)
);

create index if not exists idx_selected_trips_customer on public.selected_trips(customer_id);

-- 2. Optional JSONB column on bookings to store all selected trips under ONE booking request
alter table public.bookings add column if not exists selected_trips jsonb not null default '[]'::jsonb;

-- 3. Strict Row Level Security on selected_trips (customers ONLY access their own saved trips)
alter table public.selected_trips enable row level security;

grant select, insert, update, delete on table public.selected_trips to authenticated;

drop policy if exists "Customers manage own selected trips" on public.selected_trips;
create policy "Customers manage own selected trips" on public.selected_trips
  for all using (auth.uid() = customer_id) with check (auth.uid() = customer_id);

-- 4. Enable Realtime updates safely
do $$
begin
  alter publication supabase_realtime add table public.selected_trips;
exception when duplicate_object then null;
end $$;
