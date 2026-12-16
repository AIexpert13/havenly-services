-- Havenly professional introductory offer and updated platform pricing.
-- Apply after 20261215_pricing_and_booking_conflicts.sql.

alter table public.havenly_pricing_settings
  add column if not exists subscription_free_months integer not null default 1;

alter table public.havenly_pricing_settings
  drop constraint if exists havenly_pricing_settings_subscription_free_months_check;

alter table public.havenly_pricing_settings
  add constraint havenly_pricing_settings_subscription_free_months_check
  check (subscription_free_months between 0 and 24);

alter table public.havenly_pricing_settings
  alter column setup_fee_pence set default 2499,
  alter column monthly_subscription_pence set default 999,
  alter column commission_rate_bps set default 799;

-- Set the requested offer for the existing singleton pricing row.
update public.havenly_pricing_settings
set setup_fee_pence = 2499,
    monthly_subscription_pence = 999,
    commission_rate_bps = 799,
    subscription_free_months = 1,
    updated_at = now()
where id = true;

-- Align defaults used by Stripe billing records for future subscriptions.
alter table public.professional_setup_payments
  alter column amount_pence set default 2499;
alter table public.professional_subscriptions
  alter column monthly_amount set default 999;

-- New bookings snapshot the updated commission rate by default.
alter table public.bookings
  alter column commission_rate_bps set default 799;
