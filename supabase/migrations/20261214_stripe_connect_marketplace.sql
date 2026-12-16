-- Havenly Stripe Connect marketplace foundation.
-- Apply to Supabase after reviewing the current live schema and taking a backup.
-- GBP pilot: £19.99 monthly, £49 setup fee, 12% platform commission.

create extension if not exists pgcrypto;

alter table public.bookings
  add column if not exists address text,
  add column if not exists professional_id uuid references public.profiles(id),
  add column if not exists assigned_at timestamptz,
  add column if not exists price_amount integer,
  add column if not exists currency text not null default 'gbp',
  add column if not exists payment_status text not null default 'unpaid',
  add column if not exists paid_at timestamptz,
  add column if not exists commission_rate_bps integer not null default 1200;

alter table public.bookings
  drop constraint if exists bookings_payment_status_check;
alter table public.bookings
  add constraint bookings_payment_status_check
  check (payment_status in ('unpaid','checkout_pending','paid','partially_refunded','refunded','failed'));

create table if not exists public.professional_payment_accounts (
  user_id uuid primary key references auth.users(id) on delete cascade,
  stripe_account_id text not null unique,
  country text not null default 'GB',
  onboarding_complete boolean not null default false,
  charges_enabled boolean not null default false,
  payouts_enabled boolean not null default false,
  requirements_due text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.professional_setup_payments (
  professional_id uuid primary key references auth.users(id) on delete cascade,
  stripe_checkout_session_id text unique,
  amount_pence integer not null default 4900,
  currency text not null default 'gbp',
  status text not null default 'pending',
  paid_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.professional_subscriptions (
  professional_id uuid primary key references auth.users(id) on delete cascade,
  stripe_customer_id text,
  stripe_subscription_id text unique,
  plan_code text not null default 'professional_monthly',
  monthly_amount integer not null default 1999,
  currency text not null default 'gbp',
  status text not null default 'not_started',
  current_period_start timestamptz,
  current_period_end timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.professional_service_offers (
  id uuid primary key default gen_random_uuid(),
  professional_id uuid not null references auth.users(id) on delete cascade,
  service text not null,
  title text not null,
  description text,
  price_pence integer not null check (price_pence >= 100),
  currency text not null default 'gbp',
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.booking_quotes (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete cascade,
  professional_id uuid not null references auth.users(id),
  amount_pence integer not null check (amount_pence >= 100),
  currency text not null default 'gbp',
  description text,
  status text not null default 'pending'
    check (status in ('pending','checkout_pending','accepted','rejected','expired')),
  created_at timestamptz not null default now()
);

create table if not exists public.booking_payments (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null unique references public.bookings(id) on delete cascade,
  customer_id uuid not null references auth.users(id),
  professional_id uuid not null references auth.users(id),
  quote_id uuid references public.booking_quotes(id),
  stripe_account_id text not null,
  stripe_checkout_session_id text unique,
  stripe_payment_intent_id text unique,
  amount_pence integer not null check (amount_pence > 0),
  commission_pence integer not null check (commission_pence >= 0),
  currency text not null default 'gbp',
  status text not null default 'checkout_pending',
  paid_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.stripe_webhook_events (
  stripe_event_id text primary key,
  event_type text not null,
  connected_account_id text,
  status text not null default 'processing',
  error_message text,
  processed_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_booking_quotes_booking on public.booking_quotes(booking_id);
create index if not exists idx_booking_payments_customer on public.booking_payments(customer_id);
create index if not exists idx_booking_payments_professional on public.booking_payments(professional_id);
create index if not exists idx_professional_offers_professional on public.professional_service_offers(professional_id);

alter table public.professional_payment_accounts enable row level security;
alter table public.professional_setup_payments enable row level security;\nalter table public.professional_subscriptions enable row level security;
alter table public.professional_service_offers enable row level security;
alter table public.booking_quotes enable row level security;
alter table public.booking_payments enable row level security;
alter table public.stripe_webhook_events enable row level security;

drop policy if exists "Professionals read own payment account" on public.professional_payment_accounts;
create policy "Professionals read own payment account"
on public.professional_payment_accounts for select to authenticated
using (user_id = (select auth.uid()) or public.is_havenly_admin());

drop policy if exists "Professionals read own setup payment" on public.professional_setup_payments;
create policy "Professionals read own setup payment"
on public.professional_setup_payments for select to authenticated
using (professional_id = (select auth.uid()) or public.is_havenly_admin());

drop policy if exists "Professionals read own subscription" on public.professional_subscriptions;
create policy "Professionals read own subscription"
on public.professional_subscriptions for select to authenticated
using (professional_id = (select auth.uid()) or public.is_havenly_admin());

drop policy if exists "Active service offers are visible" on public.professional_service_offers;
create policy "Active service offers are visible"
on public.professional_service_offers for select to anon, authenticated
using (active = true);

drop policy if exists "Professionals read own offers" on public.professional_service_offers;
create policy "Professionals read own offers"
on public.professional_service_offers for select to authenticated
using (professional_id = (select auth.uid()) or public.is_havenly_admin());

drop policy if exists "Customers and professionals read booking quotes" on public.booking_quotes;
create policy "Customers and professionals read booking quotes"
on public.booking_quotes for select to authenticated
using (
  professional_id = (select auth.uid())
  or exists (select 1 from public.bookings b where b.id = booking_id and b.customer_id = (select auth.uid()))
  or public.is_havenly_admin()
);

drop policy if exists "Booking parties read payment records" on public.booking_payments;
create policy "Booking parties read payment records"
on public.booking_payments for select to authenticated
using (
  customer_id = (select auth.uid())
  or professional_id = (select auth.uid())
  or public.is_havenly_admin()
);

-- All writes to payment, subscription, quote and connected-account records are server-side only.
revoke insert, update, delete on public.professional_payment_accounts from anon, authenticated;
revoke insert, update, delete on public.professional_setup_payments from anon, authenticated;\nrevoke insert, update, delete on public.professional_subscriptions from anon, authenticated;
revoke insert, update, delete on public.booking_payments from anon, authenticated;
revoke insert, update, delete on public.booking_quotes from anon, authenticated;
revoke insert, update, delete on public.stripe_webhook_events from anon, authenticated;

comment on column public.bookings.commission_rate_bps is 'Commission snapshot in basis points; 1200 = 12%.';
