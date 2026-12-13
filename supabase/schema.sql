
-- Havenly Services database setup
-- Bedford pilot

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  phone text,
  role text not null default 'customer'
    check (role in ('customer', 'professional', 'admin')),
  created_at timestamptz not null default now()
);

create table if not exists public.professional_applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  trade text not null,
  postcode text not null,
  experience text,
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now()
);

create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references auth.users(id),
  service text not null,
  postcode text not null,
  description text,
  preferred_date date,
  payment_method text not null default 'cash'
    check (payment_method in ('cash', 'online')),
  status text not null default 'requested'
    check (status in ('requested', 'accepted', 'completed', 'cancelled')),
  created_at timestamptz not null default now()
);

-- Create profiles and professional applications on registration.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, phone, role)
  values (
    new.id,
    new.raw_user_meta_data ->> 'full_name',
    new.raw_user_meta_data ->> 'phone',
    case
      when new.raw_user_meta_data ->> 'role' = 'professional'
      then 'professional'
      else 'customer'
    end
  )
  on conflict (id) do nothing;

  if new.raw_user_meta_data ->> 'role' = 'professional' then
    insert into public.professional_applications
      (user_id, trade, postcode, experience)
    values (
      new.id,
      coalesce(new.raw_user_meta_data ->> 'trade', 'Not specified'),
      coalesce(new.raw_user_meta_data ->> 'postcode', 'Not specified'),
      new.raw_user_meta_data ->> 'experience'
    )
    on conflict (user_id) do nothing;
  end if;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;

create trigger on_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_user();

-- Security helper: checks admin role without recursive RLS.
create or replace function public.is_havenly_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where id = (select auth.uid())
      and role = 'admin'
  );
$$;

alter table public.profiles enable row level security;
alter table public.professional_applications enable row level security;
alter table public.bookings enable row level security;

-- Profiles
drop policy if exists "Users can read own profile" on public.profiles;
create policy "Users can read own profile"
on public.profiles for select
to authenticated
using (id = (select auth.uid()) or public.is_havenly_admin());

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
on public.profiles for update
to authenticated
using (id = (select auth.uid()))
with check (id = (select auth.uid()));

-- Professional applications
drop policy if exists "Professionals can read own application" on public.professional_applications;
create policy "Professionals can read own application"
on public.professional_applications for select
to authenticated
using (user_id = (select auth.uid()) or public.is_havenly_admin());

-- Bookings
drop policy if exists "Customers can create bookings" on public.bookings;
create policy "Customers can create bookings"
on public.bookings for insert
to authenticated
with check (customer_id = (select auth.uid()));

drop policy if exists "Customers can read own bookings" on public.bookings;
create policy "Customers can read own bookings"
on public.bookings for select
to authenticated
using (customer_id = (select auth.uid()) or public.is_havenly_admin());

-- Prevent users from changing their own account role.
revoke update on public.profiles from authenticated;
grant update (full_name, phone)
on public.profiles to authenticated;
