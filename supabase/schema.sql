-- TripMate Supabase Database Schema
-- Run this script in your Supabase Dashboard -> SQL Editor

create extension if not exists pgcrypto;

-- 1. Profiles (linked to auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null default '',
  email text not null default '',
  phone text default '',
  interests text default '',
  photo_url text default '',
  role text not null default 'customer' check (role in ('customer', 'admin')),
  created_at timestamptz not null default now()
);

-- Automatically create a profile row whenever a new user signs up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, name, email, phone, interests, photo_url, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'name', ''),
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data->>'phone', ''),
    coalesce(new.raw_user_meta_data->>'interests', ''),
    '',
    case when coalesce(new.raw_user_meta_data->>'role', 'customer') = 'admin' then 'admin' else 'customer' end
  )
  on conflict (id) do update set
    name = excluded.name,
    email = excluded.email,
    phone = case when excluded.phone <> '' then excluded.phone else public.profiles.phone end,
    interests = case when excluded.interests <> '' then excluded.interests else public.profiles.interests end;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- 2. Destinations
create table if not exists public.destinations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  location text not null,
  country text not null default 'India',
  description text default '',
  category text default 'Nature',
  best_time text default '',
  images jsonb not null default '[]'::jsonb,
  status text not null default 'published',
  created_at timestamptz not null default now()
);

-- 3. Trips
create table if not exists public.trips (
  id uuid primary key default gen_random_uuid(),
  destination_id uuid references public.destinations(id) on delete set null,
  title text not null,
  description text default '',
  start_date text,
  end_date text,
  duration text default '',
  base_price numeric not null default 0,
  total_seats integer not null default 0,
  available_seats integer not null default 0,
  pickup_location text default '',
  drop_location text default '',
  images jsonb not null default '[]'::jsonb,
  transport_options jsonb not null default '{}'::jsonb,
  status text not null default 'Booking Open',
  created_at timestamptz not null default now()
);

-- 4. Itineraries
create table if not exists public.itineraries (
  trip_id uuid primary key references public.trips(id) on delete cascade,
  days jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

-- 5. Accommodations
create table if not exists public.accommodations (
  trip_id uuid primary key references public.trips(id) on delete cascade,
  hotel_name text default '',
  address text default '',
  room_details text default '',
  check_in_time text default '',
  check_out_time text default '',
  included_in_price boolean default true,
  updated_at timestamptz not null default now()
);

-- 6. Safety Info
create table if not exists public.safety_info (
  trip_id uuid primary key references public.trips(id) on delete cascade,
  emergency_contact text default '',
  organizer_contact text default '',
  driver_contact text default '',
  hotel_contact text default '',
  pickup_drop_info text default '',
  guidelines text default '',
  updated_at timestamptz not null default now()
);

-- 7. Bookings
create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  booking_code text not null,
  customer_id uuid references public.profiles(id) on delete set null,
  customer_name text not null default '',
  customer_email text not null default '',
  trip_id uuid references public.trips(id) on delete set null,
  trip_title text default '',
  destination_id uuid references public.destinations(id) on delete set null,
  start_date text,
  end_date text,
  transport_type text default '',
  num_travellers integer not null default 1,
  travellers jsonb not null default '[]'::jsonb,
  base_amount numeric not null default 0,
  transport_amount numeric not null default 0,
  additional_charges numeric not null default 0,
  final_amount numeric not null default 0,
  admin_instructions text default '',
  rejection_reason text default '',
  status text not null default 'Pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 8. Payments
create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid references public.bookings(id) on delete set null,
  booking_code text not null default '',
  customer_id uuid references public.profiles(id) on delete set null,
  customer_name text default '',
  trip_id uuid references public.trips(id) on delete set null,
  trip_title text default '',
  amount numeric not null default 0,
  transaction_ref text default '',
  status text not null default 'Pending Verification',
  is_demo boolean not null default false,
  payment_date timestamptz not null default now(),
  verified_at timestamptz
);

-- 9. Travel Groups
create table if not exists public.travel_groups (
  trip_id uuid primary key references public.trips(id) on delete cascade,
  group_name text not null default '',
  destination_id uuid references public.destinations(id) on delete set null,
  trip_dates text default '',
  capacity integer not null default 20,
  status text not null default 'Booking Open',
  members jsonb not null default '{}'::jsonb
);

-- 10. Reviews
create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid references public.trips(id) on delete set null,
  destination_id uuid references public.destinations(id) on delete set null,
  customer_id uuid references public.profiles(id) on delete set null,
  customer_name text default '',
  rating integer not null check (rating >= 1 and rating <= 5),
  comment text default '',
  transport_feedback text default '',
  status text not null default 'approved',
  created_at timestamptz not null default now()
);

-- 11. Notifications
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete cascade,
  title text not null,
  message text not null,
  type text not null default 'info',
  read boolean not null default false,
  created_at timestamptz not null default now()
);

-- Enable Row Level Security (permissive starter policies; tighten for production)
alter table public.profiles enable row level security;
alter table public.destinations enable row level security;
alter table public.trips enable row level security;
alter table public.itineraries enable row level security;
alter table public.accommodations enable row level security;
alter table public.safety_info enable row level security;
alter table public.bookings enable row level security;
alter table public.payments enable row level security;
alter table public.travel_groups enable row level security;
alter table public.reviews enable row level security;
alter table public.notifications enable row level security;

-- Grant schema & table privileges (required for Supabase projects using publishable keys)
grant usage on schema public to anon, authenticated;

-- Public read-only access for catalog tables (still governed by RLS)
grant select on table
  public.destinations,
  public.trips,
  public.itineraries,
  public.accommodations,
  public.safety_info,
  public.travel_groups,
  public.reviews
to anon;

-- Authenticated user access (still governed by RLS)
grant select, insert, update, delete on table
  public.profiles,
  public.destinations,
  public.trips,
  public.itineraries,
  public.accommodations,
  public.safety_info,
  public.bookings,
  public.payments,
  public.travel_groups,
  public.reviews,
  public.notifications
to authenticated;

grant usage, select on all sequences in schema public to anon, authenticated;

-- Public read policies for catalog data
drop policy if exists "Public read destinations" on public.destinations;
drop policy if exists "Public read trips" on public.trips;
drop policy if exists "Public read itineraries" on public.itineraries;
drop policy if exists "Public read accommodations" on public.accommodations;
drop policy if exists "Public read safety_info" on public.safety_info;
drop policy if exists "Public read travel_groups" on public.travel_groups;
drop policy if exists "Public read reviews" on public.reviews;

create policy "Public read destinations" on public.destinations for select using (true);
create policy "Public read trips" on public.trips for select using (true);
create policy "Public read itineraries" on public.itineraries for select using (true);
create policy "Public read accommodations" on public.accommodations for select using (true);
create policy "Public read safety_info" on public.safety_info for select using (true);
create policy "Public read travel_groups" on public.travel_groups for select using (true);
create policy "Public read reviews" on public.reviews for select using (true);

-- Authenticated user policies
drop policy if exists "Users can read profiles" on public.profiles;
drop policy if exists "Users can upsert own profile" on public.profiles;
drop policy if exists "Users can update own profile" on public.profiles;
drop policy if exists "Authenticated manage destinations" on public.destinations;
drop policy if exists "Authenticated manage trips" on public.trips;
drop policy if exists "Authenticated manage itineraries" on public.itineraries;
drop policy if exists "Authenticated manage accommodations" on public.accommodations;
drop policy if exists "Authenticated manage safety_info" on public.safety_info;
drop policy if exists "Authenticated manage bookings" on public.bookings;
drop policy if exists "Authenticated manage payments" on public.payments;
drop policy if exists "Authenticated manage travel_groups" on public.travel_groups;
drop policy if exists "Authenticated manage reviews" on public.reviews;
drop policy if exists "Authenticated manage notifications" on public.notifications;

create policy "Users can read profiles" on public.profiles for select using (auth.role() = 'authenticated');
create policy "Users can upsert own profile" on public.profiles for insert with check (auth.uid() = id);
create policy "Users can update own profile" on public.profiles for update using (auth.uid() = id);

create policy "Authenticated manage destinations" on public.destinations for all using (auth.role() = 'authenticated');
create policy "Authenticated manage trips" on public.trips for all using (auth.role() = 'authenticated');
create policy "Authenticated manage itineraries" on public.itineraries for all using (auth.role() = 'authenticated');
create policy "Authenticated manage accommodations" on public.accommodations for all using (auth.role() = 'authenticated');
create policy "Authenticated manage safety_info" on public.safety_info for all using (auth.role() = 'authenticated');
create policy "Authenticated manage bookings" on public.bookings for all using (auth.role() = 'authenticated');
create policy "Authenticated manage payments" on public.payments for all using (auth.role() = 'authenticated');
create policy "Authenticated manage travel_groups" on public.travel_groups for all using (auth.role() = 'authenticated');
create policy "Authenticated manage reviews" on public.reviews for all using (auth.role() = 'authenticated');
create policy "Authenticated manage notifications" on public.notifications for all using (auth.role() = 'authenticated');
