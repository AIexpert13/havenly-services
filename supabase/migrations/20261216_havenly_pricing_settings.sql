-- Havenly public and admin-editable professional pricing.
-- Safe to run more than once in the Supabase SQL editor.

create table if not exists public.havenly_pricing_settings (
  id boolean primary key default true check (id),
  setup_fee_pence integer not null default 2499 check (setup_fee_pence >= 0),
  monthly_subscription_pence integer not null default 999 check (monthly_subscription_pence >= 0),
  commission_rate_bps integer not null default 799 check (commission_rate_bps between 0 and 10000),
  subscription_free_months integer not null default 1 check (subscription_free_months between 0 and 24),
  updated_at timestamptz not null default now()
);

alter table public.havenly_pricing_settings
  add column if not exists subscription_free_months integer not null default 1;

insert into public.havenly_pricing_settings
  (id, setup_fee_pence, monthly_subscription_pence, commission_rate_bps, subscription_free_months)
values (true, 2499, 999, 799, 1)
on conflict (id) do update set
  setup_fee_pence = excluded.setup_fee_pence,
  monthly_subscription_pence = excluded.monthly_subscription_pence,
  commission_rate_bps = excluded.commission_rate_bps,
  subscription_free_months = excluded.subscription_free_months,
  updated_at = now();

alter table public.havenly_pricing_settings enable row level security;

drop policy if exists "Public can read Havenly pricing" on public.havenly_pricing_settings;
create policy "Public can read Havenly pricing"
on public.havenly_pricing_settings for select to anon, authenticated
using (true);

drop policy if exists "Admins manage Havenly pricing" on public.havenly_pricing_settings;
create policy "Admins manage Havenly pricing"
on public.havenly_pricing_settings for update to authenticated
using (public.is_havenly_admin())
with check (public.is_havenly_admin());

grant select on public.havenly_pricing_settings to anon, authenticated;
grant update on public.havenly_pricing_settings to authenticated;
