-- TripMate Driver Management, Contact Driver & Pickup Navigation Migration (Idempotent & Data-Safe)
-- Run this script once in your Supabase Dashboard -> SQL Editor.
-- Preserves ALL existing accounts, destinations, trips, bookings, payments, selected_trips, and dashboards.

create extension if not exists pgcrypto;

-- 1. Ensure is_admin() helper exists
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

-- 2. Drivers (Car & Bus drivers)
create table if not exists public.drivers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text not null,
  transport_type text not null check (transport_type in ('car', 'bus')),
  license_number text default '',
  status text not null default 'Active' check (status in ('Active', 'Inactive')),
  notes text default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_drivers_type on public.drivers(transport_type);

-- 3. Vehicles (Car & Bus details linked to drivers)
create table if not exists public.vehicles (
  id uuid primary key default gen_random_uuid(),
  driver_id uuid references public.drivers(id) on delete set null,
  transport_type text not null check (transport_type in ('car', 'bus')),
  car_model text default '',
  car_reg_number text default '',
  bus_operator text default '',
  bus_number text default '',
  bus_type text default '',
  seating_capacity integer not null default 0,
  status text not null default 'Active' check (status in ('Active', 'Inactive')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_vehicles_driver on public.vehicles(driver_id);

-- 4. Pickup & Boarding Locations (actual addresses used for Google Maps directions)
create table if not exists public.pickup_locations (
  id uuid primary key default gen_random_uuid(),
  destination_id uuid references public.destinations(id) on delete set null,
  trip_id uuid references public.trips(id) on delete set null,
  transport_type text not null check (transport_type in ('car', 'bus')),
  label text not null,
  address text not null,
  city text default '',
  landmark text default '',
  created_at timestamptz not null default now()
);

create index if not exists idx_pickup_locations_trip on public.pickup_locations(trip_id);

-- 5. Driver Assignments (connects confirmed booking + trip to driver, vehicle & pickup point)
create table if not exists public.driver_assignments (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete cascade,
  trip_id uuid references public.trips(id) on delete set null,
  customer_id uuid not null references public.profiles(id) on delete cascade,
  driver_id uuid references public.drivers(id) on delete set null,
  vehicle_id uuid references public.vehicles(id) on delete set null,
  pickup_location_id uuid references public.pickup_locations(id) on delete set null,
  transport_type text not null check (transport_type in ('car', 'bus')),
  pickup_location text default '',
  pickup_landmark text default '',
  pickup_date text default '',
  pickup_time text default '',
  travel_stage text not null default 'Driver Assigned' check (travel_stage in ('Driver Assigned', 'Ready to Travel', 'Trip Completed')),
  notes text default '',
  assigned_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (booking_id, trip_id)
);

create index if not exists idx_driver_assignments_customer on public.driver_assignments(customer_id);
create index if not exists idx_driver_assignments_booking on public.driver_assignments(booking_id);

-- 6. Enable Row Level Security on all new tables
alter table public.drivers enable row level security;
alter table public.vehicles enable row level security;
alter table public.pickup_locations enable row level security;
alter table public.driver_assignments enable row level security;

grant select, insert, update, delete on table
  public.drivers,
  public.vehicles,
  public.pickup_locations,
  public.driver_assignments
to authenticated;

-- 7. Strict RLS Policies:
-- Customers ONLY see drivers/vehicles/pickup locations assigned to THEIR own bookings.
-- Only Admins can create, edit, assign, or delete drivers, vehicles, pickup locations, and assignments.

drop policy if exists "Admins manage drivers" on public.drivers;
drop policy if exists "Customers view own assigned driver" on public.drivers;
create policy "Admins manage drivers" on public.drivers
  for all using (public.is_admin()) with check (public.is_admin());
create policy "Customers view own assigned driver" on public.drivers
  for select using (
    exists (
      select 1 from public.driver_assignments da
      where da.driver_id = drivers.id and da.customer_id = auth.uid()
    )
  );

drop policy if exists "Admins manage vehicles" on public.vehicles;
drop policy if exists "Customers view own assigned vehicle" on public.vehicles;
create policy "Admins manage vehicles" on public.vehicles
  for all using (public.is_admin()) with check (public.is_admin());
create policy "Customers view own assigned vehicle" on public.vehicles
  for select using (
    exists (
      select 1 from public.driver_assignments da
      where da.vehicle_id = vehicles.id and da.customer_id = auth.uid()
    )
  );

drop policy if exists "Admins manage pickup locations" on public.pickup_locations;
drop policy if exists "Customers view assigned pickup locations" on public.pickup_locations;
create policy "Admins manage pickup locations" on public.pickup_locations
  for all using (public.is_admin()) with check (public.is_admin());
create policy "Customers view assigned pickup locations" on public.pickup_locations
  for select using (
    exists (
      select 1 from public.driver_assignments da
      where da.pickup_location_id = pickup_locations.id and da.customer_id = auth.uid()
    )
  );

drop policy if exists "Admins manage driver assignments" on public.driver_assignments;
drop policy if exists "Customers read own driver assignments" on public.driver_assignments;
create policy "Admins manage driver assignments" on public.driver_assignments
  for all using (public.is_admin()) with check (public.is_admin());
create policy "Customers read own driver assignments" on public.driver_assignments
  for select using (auth.uid() = customer_id);

-- 8. Enable Realtime publication safely
do $$ begin alter publication supabase_realtime add table public.drivers; exception when duplicate_object then null; end $$;
do $$ begin alter publication supabase_realtime add table public.vehicles; exception when duplicate_object then null; end $$;
do $$ begin alter publication supabase_realtime add table public.pickup_locations; exception when duplicate_object then null; end $$;
do $$ begin alter publication supabase_realtime add table public.driver_assignments; exception when duplicate_object then null; end $$;
