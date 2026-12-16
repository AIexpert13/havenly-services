-- Havenly hourly pricing, admin controls and booking conflict protection.
-- Apply after 20261215_professional_availability_and_matching.sql.

alter table public.professional_applications
  add column if not exists hourly_rates jsonb not null default '{}'::jsonb,
  add column if not exists admin_rate_overrides jsonb not null default '{}'::jsonb;

alter table public.bookings
  add column if not exists duration_minutes integer,
  add column if not exists preferred_end_time time,
  add column if not exists hourly_rate_pence integer,
  add column if not exists estimated_total_pence integer,
  add column if not exists commission_rate_bps integer not null default 1200;

alter table public.bookings
  drop constraint if exists bookings_duration_minutes_check;
alter table public.bookings
  add constraint bookings_duration_minutes_check
  check (duration_minutes is null or duration_minutes between 30 and 720);

alter table public.bookings
  drop constraint if exists bookings_price_nonnegative_check;
alter table public.bookings
  add constraint bookings_price_nonnegative_check
  check (
    (hourly_rate_pence is null or hourly_rate_pence >= 0)
    and (estimated_total_pence is null or estimated_total_pence >= 0)
    and commission_rate_bps between 0 and 10000
  );

create table if not exists public.havenly_pricing_settings (
  id boolean primary key default true check (id),
  setup_fee_pence integer not null default 4900 check (setup_fee_pence >= 0),
  monthly_subscription_pence integer not null default 1999 check (monthly_subscription_pence >= 0),
  commission_rate_bps integer not null default 1200 check (commission_rate_bps between 0 and 10000),
  updated_at timestamptz not null default now()
);

insert into public.havenly_pricing_settings (id)
values (true)
on conflict (id) do nothing;

alter table public.havenly_pricing_settings enable row level security;
drop policy if exists "Admins manage Havenly pricing" on public.havenly_pricing_settings;
create policy "Admins manage Havenly pricing"
on public.havenly_pricing_settings
for all to authenticated
using (public.is_havenly_admin())
with check (public.is_havenly_admin());

grant select on public.havenly_pricing_settings to anon, authenticated;
grant update on public.havenly_pricing_settings to authenticated;

-- Professionals can change their own rate card, while admins retain control.
grant update (hourly_rates) on public.professional_applications to authenticated;
drop policy if exists "Professionals update own rates" on public.professional_applications;
create policy "Professionals update own rates"
on public.professional_applications
for update to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));

-- Resolve the effective rate in one place: admin override takes precedence.
create or replace function public.havenly_effective_hourly_rate(
  p_professional_id uuid,
  p_service text
)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    nullif(a.admin_rate_overrides ->> p_service, '')::integer,
    nullif(a.hourly_rates ->> p_service, '')::integer
  )
  from public.professional_applications a
  where a.user_id = p_professional_id
    and a.status = 'approved';
$$;

revoke all on function public.havenly_effective_hourly_rate(uuid, text) from public;
grant execute on function public.havenly_effective_hourly_rate(uuid, text) to authenticated;

-- Replace matching RPC to return rates and exclude already occupied time windows.
drop function if exists public.find_available_professionals(text, date, time);
create or replace function public.find_available_professionals(
  p_service text,
  p_date date,
  p_time time,
  p_duration_minutes integer default 60
)
returns table (
  id uuid,
  full_name text,
  trade text,
  services text[],
  postcode text,
  experience text,
  availability jsonb,
  hourly_rate_pence integer
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    p.id,
    coalesce(p.full_name, 'Havenly professional'),
    a.trade,
    a.services,
    a.postcode,
    a.experience,
    a.availability,
    coalesce(
      nullif(a.admin_rate_overrides ->> p_service, '')::integer,
      nullif(a.hourly_rates ->> p_service, '')::integer
    )
  from public.professional_applications a
  join public.profiles p on p.id = a.user_id
  where (select auth.uid()) is not null
    and a.status = 'approved'
    and (a.trade = p_service or a.services @> array[p_service]::text[])
    and a.availability ? (
      case extract(isodow from p_date)::integer
        when 1 then 'monday' when 2 then 'tuesday' when 3 then 'wednesday'
        when 4 then 'thursday' when 5 then 'friday' when 6 then 'saturday'
        else 'sunday'
      end
    )
    and (a.availability -> (
      case extract(isodow from p_date)::integer
        when 1 then 'monday' when 2 then 'tuesday' when 3 then 'wednesday'
        when 4 then 'thursday' when 5 then 'friday' when 6 then 'saturday'
        else 'sunday'
      end
    ) ->> 'start')::time <= p_time
    and (p_time + make_interval(mins => p_duration_minutes)) <=
      (a.availability -> (
        case extract(isodow from p_date)::integer
          when 1 then 'monday' when 2 then 'tuesday' when 3 then 'wednesday'
          when 4 then 'thursday' when 5 then 'friday' when 6 then 'saturday'
          else 'sunday'
        end
      ) ->> 'end')::time
    and not exists (
      select 1 from public.bookings b
      where b.professional_id = a.user_id
        and b.preferred_date = p_date
        and b.status in ('requested','accepted')
        and b.preferred_time < (p_time + make_interval(mins => p_duration_minutes))::time
        and coalesce(b.preferred_end_time, b.preferred_time + make_interval(mins => coalesce(b.duration_minutes,60))) > p_time
    )
  order by p.full_name;
$$;

revoke all on function public.find_available_professionals(text, date, time, integer) from public;
grant execute on function public.find_available_professionals(text, date, time, integer) to authenticated;

-- The advisory lock serialises competing inserts for the same professional.
-- This prevents two simultaneous requests from both claiming the same slot.
create or replace function public.validate_booking_professional()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  day_key text;
  available boolean;
  rate_pence integer;
  commission_bps integer;
  duration integer;
begin
  if new.professional_id is null then
    return new;
  end if;

  if new.preferred_date is null or new.preferred_time is null then
    raise exception 'Choose a date and time before selecting a professional.';
  end if;

  duration := coalesce(new.duration_minutes, 60);
  if duration < 30 or duration > 720 then
    raise exception 'Choose a booking duration between 30 minutes and 12 hours.';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(new.professional_id::text, 0));

  day_key := case extract(isodow from new.preferred_date)::integer
    when 1 then 'monday' when 2 then 'tuesday' when 3 then 'wednesday'
    when 4 then 'thursday' when 5 then 'friday' when 6 then 'saturday'
    else 'sunday'
  end;

  select exists (
    select 1 from public.professional_applications a
    where a.user_id = new.professional_id
      and a.status = 'approved'
      and (a.trade = new.service or a.services @> array[new.service]::text[])
      and a.availability ? day_key
      and (a.availability -> day_key ->> 'start')::time <= new.preferred_time
      and (new.preferred_time + make_interval(mins => duration)) <=
        (a.availability -> day_key ->> 'end')::time
  ) into available;

  if not available then
    raise exception 'This professional is not approved or does not have enough availability for the selected duration.';
  end if;

  if exists (
    select 1 from public.bookings b
    where b.professional_id = new.professional_id
      and b.preferred_date = new.preferred_date
      and b.id is distinct from new.id
      and b.status in ('requested','accepted')
      and b.preferred_time < (new.preferred_time + make_interval(mins => duration))::time
      and coalesce(b.preferred_end_time, b.preferred_time + make_interval(mins => coalesce(b.duration_minutes,60))) > new.preferred_time
  ) then
    raise exception 'This professional has another booking during part of that time. Please choose another time or professional.';
  end if;

  rate_pence := public.havenly_effective_hourly_rate(new.professional_id, new.service);
  if rate_pence is null or rate_pence <= 0 then
    raise exception 'This professional has not set a valid hourly rate for this service yet.';
  end if;

  select s.commission_rate_bps into commission_bps
  from public.havenly_pricing_settings s where s.id = true;
  commission_bps := coalesce(commission_bps, 1200);

  new.duration_minutes := duration;
  new.preferred_end_time := (new.preferred_time + make_interval(mins => duration))::time;
  new.hourly_rate_pence := rate_pence;
  new.estimated_total_pence := round(rate_pence * duration / 60.0)::integer;
  new.commission_rate_bps := commission_bps;

  return new;
end;
$$;

drop trigger if exists validate_booking_professional_before_write on public.bookings;
create trigger validate_booking_professional_before_write
before insert or update of professional_id, service, preferred_date, preferred_time, duration_minutes
on public.bookings
for each row execute procedure public.validate_booking_professional();

comment on column public.professional_applications.hourly_rates is 'Professional hourly rates in pence, keyed by service.';
comment on column public.professional_applications.admin_rate_overrides is 'Admin-only hourly rate overrides in pence, keyed by service.';
comment on column public.bookings.estimated_total_pence is 'Rate and duration snapshot at booking request; final amount may be adjusted by an agreed quote.';


-- Restrict direct professional updates to self-service fields only.
-- Admin-only changes are performed through the guarded RPCs below.
revoke update on public.professional_applications from authenticated;
grant update (availability, hourly_rates) on public.professional_applications to authenticated;

create or replace function public.admin_set_professional_rate_override(
  p_professional_id uuid,
  p_service text,
  p_rate_pence integer
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_havenly_admin() then
    raise exception 'Only Havenly administrators can change professional rate overrides.';
  end if;
  if p_rate_pence is not null and p_rate_pence <= 0 then
    raise exception 'The override rate must be greater than zero.';
  end if;
  update public.professional_applications
  set admin_rate_overrides = case
    when p_rate_pence is null then coalesce(admin_rate_overrides, '{}'::jsonb) - p_service
    else jsonb_set(coalesce(admin_rate_overrides, '{}'::jsonb), array[p_service], to_jsonb(p_rate_pence), true)
  end
  where user_id = p_professional_id;
end;
$$;

create or replace function public.admin_update_professional_status(
  p_professional_id uuid,
  p_status text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_havenly_admin() then
    raise exception 'Only Havenly administrators can update applications.';
  end if;
  if p_status not in ('approved','rejected','pending') then
    raise exception 'Invalid application status.';
  end if;
  update public.professional_applications
  set status = p_status
  where user_id = p_professional_id;
end;
$$;

revoke all on function public.admin_set_professional_rate_override(uuid,text,integer) from public;
revoke all on function public.admin_update_professional_status(uuid,text) from public;
grant execute on function public.admin_set_professional_rate_override(uuid,text,integer) to authenticated;
grant execute on function public.admin_update_professional_status(uuid,text) to authenticated;

drop policy if exists "Authenticated users can read Havenly pricing" on public.havenly_pricing_settings;
create policy "Authenticated users can read Havenly pricing"
on public.havenly_pricing_settings
for select to anon, authenticated
using (true);

grant select on public.havenly_pricing_settings to anon, authenticated;

-- A GiST exclusion constraint is the final concurrency-safe guard against
-- overlapping active bookings for the same professional.
create extension if not exists btree_gist;
alter table public.bookings
  drop constraint if exists bookings_no_professional_overlap;
alter table public.bookings
  add constraint bookings_no_professional_overlap
  exclude using gist (
    professional_id with =,
    tsrange(preferred_date + preferred_time, preferred_date + preferred_end_time, '[)') with &&
  )
  where (
    professional_id is not null
    and preferred_date is not null
    and preferred_time is not null
    and preferred_end_time is not null
    and status in ('requested','accepted')
  );
