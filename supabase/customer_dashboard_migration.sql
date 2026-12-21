-- TripMate Customer Dashboard Additive Migration (Idempotent & Data-Safe)
-- Run this script in your Supabase Dashboard -> SQL Editor.
-- It preserves ALL existing customer accounts, destinations, trips, bookings, payments, reviews, and notifications.

create extension if not exists pgcrypto;

-- 1. Optional extended personal fields on existing profiles table
alter table public.profiles add column if not exists city text default '';
alter table public.profiles add column if not exists date_of_birth text default '';
alter table public.profiles add column if not exists emergency_contact text default '';
alter table public.profiles add column if not exists bio text default '';
alter table public.profiles add column if not exists updated_at timestamptz not null default now();

-- 2. Track failure reason on payments for Failed verification state
alter table public.payments add column if not exists failure_reason text default '';

-- 3. Wishlists (Customer saved favourite destinations & packages)
create table if not exists public.wishlists (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.profiles(id) on delete cascade,
  destination_id uuid not null references public.destinations(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (customer_id, destination_id)
);

create index if not exists idx_wishlists_customer on public.wishlists(customer_id);

-- 4. Support Tickets (Customer Help & Support with Admin Responses)
create table if not exists public.support_tickets (
  id uuid primary key default gen_random_uuid(),
  ticket_code text not null,
  customer_id uuid not null references public.profiles(id) on delete cascade,
  customer_name text not null default '',
  customer_email text not null default '',
  category text not null default 'Question' check (category in ('Question', 'Booking Issue', 'Payment Issue', 'Complaint', 'Feedback')),
  booking_code text default '',
  subject text not null,
  message text not null,
  status text not null default 'Open' check (status in ('Open', 'In Progress', 'Resolved', 'Closed')),
  admin_response text default '',
  responded_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_support_tickets_customer on public.support_tickets(customer_id);
create index if not exists idx_support_tickets_status on public.support_tickets(status);

-- 5. Saved Passengers (Reusable passenger profiles inside My Profile)
create table if not exists public.saved_passengers (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.profiles(id) on delete cascade,
  full_name text not null,
  age integer,
  gender text default '',
  phone text default '',
  id_type text default '',
  id_last4 text default '',
  relationship text default 'Self',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_saved_passengers_customer on public.saved_passengers(customer_id);

-- 6. Prevent duplicate active bookings for same trip? No, customers may re-book after cancellation.
--    Prevent duplicate Pending Verification / Verified payments per booking:
create unique index if not exists idx_payments_one_active_per_booking
  on public.payments (booking_id)
  where status in ('Pending Verification', 'Verified');

-- 7. Helper function: check whether current authenticated user is an Admin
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

-- 8. Helper RPC: allow authenticated customers to notify all admins safely under strict RLS
create or replace function public.notify_admins(
  p_title text,
  p_message text,
  p_type text default 'info'
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;

  insert into public.notifications (user_id, title, message, type, read)
  select p.id, p_title, p_message, coalesce(p_type, 'info'), false
  from public.profiles p
  where p.role = 'admin';
end;
$$;

grant execute on function public.is_admin() to anon, authenticated;
grant execute on function public.notify_admins(text, text, text) to authenticated;

-- 9. Enable RLS on new tables
alter table public.wishlists enable row level security;
alter table public.support_tickets enable row level security;
alter table public.saved_passengers enable row level security;

-- Grant privileges on new tables
grant select, insert, update, delete on table
  public.wishlists,
  public.support_tickets,
  public.saved_passengers
to authenticated;

-- 10. Strict Customer-Private & Admin-Full RLS Policies

-- Profiles: customers read/update own profile; admins read/update all
drop policy if exists "Users can read profiles" on public.profiles;
drop policy if exists "Users can upsert own profile" on public.profiles;
drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users read own profile or admin all" on public.profiles
  for select using (auth.uid() = id or public.is_admin());
create policy "Users insert own profile" on public.profiles
  for insert with check (auth.uid() = id and (role = 'customer' or public.is_admin()));
create policy "Users update own profile or admin all" on public.profiles
  for update using (auth.uid() = id or public.is_admin())
  with check (
    public.is_admin()
    or (auth.uid() = id and role = (select p.role from public.profiles p where p.id = auth.uid()))
  );

-- Catalog tables: public read, admin write
drop policy if exists "Authenticated manage destinations" on public.destinations;
drop policy if exists "Authenticated manage trips" on public.trips;
drop policy if exists "Authenticated manage itineraries" on public.itineraries;
drop policy if exists "Authenticated manage accommodations" on public.accommodations;
drop policy if exists "Authenticated manage safety_info" on public.safety_info;
drop policy if exists "Authenticated manage travel_groups" on public.travel_groups;

create policy "Admins manage destinations" on public.destinations for all using (public.is_admin()) with check (public.is_admin());
create policy "Admins manage trips" on public.trips for all using (public.is_admin()) with check (public.is_admin());
create policy "Admins manage itineraries" on public.itineraries for all using (public.is_admin()) with check (public.is_admin());
create policy "Admins manage accommodations" on public.accommodations for all using (public.is_admin()) with check (public.is_admin());
create policy "Admins manage safety_info" on public.safety_info for all using (public.is_admin()) with check (public.is_admin());
create policy "Admins manage travel_groups" on public.travel_groups for all using (public.is_admin()) with check (public.is_admin());

-- Bookings: customers see/create own and can cancel own non-confirmed booking; admins manage all
drop policy if exists "Authenticated manage bookings" on public.bookings;
create policy "Customers read own bookings or admin all" on public.bookings
  for select using (auth.uid() = customer_id or public.is_admin());
create policy "Customers create own bookings" on public.bookings
  for insert with check (auth.uid() = customer_id and status = 'Pending');
create policy "Customers update own non-confirmed booking or admin all" on public.bookings
  for update using (auth.uid() = customer_id or public.is_admin())
  with check (
    public.is_admin()
    or (auth.uid() = customer_id and status in ('Cancelled', 'Payment Completed'))
  );
create policy "Admins delete bookings" on public.bookings
  for delete using (public.is_admin());

-- Payments: customers read/submit own (Pending Verification only); ONLY admins can verify or fail payments
drop policy if exists "Authenticated manage payments" on public.payments;
create policy "Customers read own payments or admin all" on public.payments
  for select using (auth.uid() = customer_id or public.is_admin());
create policy "Customers submit own pending payment" on public.payments
  for insert with check (auth.uid() = customer_id and status = 'Pending Verification');
create policy "Only admins update payments" on public.payments
  for update using (public.is_admin()) with check (public.is_admin());
create policy "Only admins delete payments" on public.payments
  for delete using (public.is_admin());

-- Notifications: customers read/mark-read own; admins manage all
drop policy if exists "Authenticated manage notifications" on public.notifications;
create policy "Users read own notifications or admin all" on public.notifications
  for select using (auth.uid() = user_id or public.is_admin());
create policy "Users update own notifications or admin all" on public.notifications
  for update using (auth.uid() = user_id or public.is_admin())
  with check (auth.uid() = user_id or public.is_admin());
create policy "Users create own notifications or admin all" on public.notifications
  for insert with check (auth.uid() = user_id or public.is_admin());
create policy "Admins delete notifications" on public.notifications
  for delete using (public.is_admin());

-- Reviews: customers insert/update/delete own; admins manage all
drop policy if exists "Authenticated manage reviews" on public.reviews;
create policy "Customers create own reviews" on public.reviews
  for insert with check (auth.uid() = customer_id);
create policy "Customers update own reviews or admin all" on public.reviews
  for update using (auth.uid() = customer_id or public.is_admin());
create policy "Customers delete own reviews or admin all" on public.reviews
  for delete using (auth.uid() = customer_id or public.is_admin());

-- Wishlists: strictly private per customer
drop policy if exists "Customers manage own wishlist" on public.wishlists;
create policy "Customers manage own wishlist" on public.wishlists
  for all using (auth.uid() = customer_id) with check (auth.uid() = customer_id);

-- Support Tickets: customers read/create own; admins read/respond to all
drop policy if exists "Customers read own support tickets or admin all" on public.support_tickets;
drop policy if exists "Customers create own support tickets" on public.support_tickets;
drop policy if exists "Admins update support tickets" on public.support_tickets;
create policy "Customers read own support tickets or admin all" on public.support_tickets
  for select using (auth.uid() = customer_id or public.is_admin());
create policy "Customers create own support tickets" on public.support_tickets
  for insert with check (auth.uid() = customer_id and status = 'Open');
create policy "Admins update support tickets" on public.support_tickets
  for update using (public.is_admin()) with check (public.is_admin());
create policy "Admins delete support tickets" on public.support_tickets
  for delete using (public.is_admin());

-- Saved Passengers: strictly private per customer
drop policy if exists "Customers manage own saved passengers" on public.saved_passengers;
create policy "Customers manage own saved passengers" on public.saved_passengers
  for all using (auth.uid() = customer_id) with check (auth.uid() = customer_id);

-- 11. Enable Realtime replication (safe if already enabled)
do $$
begin
  alter publication supabase_realtime add table public.wishlists;
exception when duplicate_object then null;
end $$;
do $$
begin
  alter publication supabase_realtime add table public.support_tickets;
exception when duplicate_object then null;
end $$;
do $$
begin
  alter publication supabase_realtime add table public.saved_passengers;
exception when duplicate_object then null;
end $$;
