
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
  services text[] not null default '{}',
  availability jsonb not null default '{}'::jsonb,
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
  preferred_time time,
  professional_id uuid references public.profiles(id),
  assigned_at timestamptz,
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
      (user_id, trade, services, availability, postcode, experience)
    values (
      new.id,
      coalesce(new.raw_user_meta_data ->> 'trade', 'Not specified'),
      case
        when jsonb_typeof(new.raw_user_meta_data -> 'services') = 'array'
        then array(select jsonb_array_elements_text(new.raw_user_meta_data -> 'services'))
        else array[coalesce(new.raw_user_meta_data ->> 'trade', 'Not specified')]
      end,
      coalesce(new.raw_user_meta_data -> 'availability', '{}'::jsonb),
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


grant update (availability) on public.professional_applications to authenticated;
drop policy if exists "Professionals update own availability" on public.professional_applications;
create policy "Professionals update own availability"
on public.professional_applications for update
to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));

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


-- Search approved professionals by service, selected weekday and working hours.
create or replace function public.find_available_professionals(
  p_service text,
  p_date date,
  p_time time
)
returns table (
  id uuid,
  full_name text,
  trade text,
  services text[],
  postcode text,
  experience text,
  availability jsonb
)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id, coalesce(p.full_name, 'Havenly professional'), a.trade,
         a.services, a.postcode, a.experience, a.availability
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
    and p_time < (a.availability -> (
      case extract(isodow from p_date)::integer
        when 1 then 'monday' when 2 then 'tuesday' when 3 then 'wednesday'
        when 4 then 'thursday' when 5 then 'friday' when 6 then 'saturday'
        else 'sunday'
      end
    ) ->> 'end')::time
  order by p.full_name;
$$;

revoke all on function public.find_available_professionals(text, date, time) from public;
grant execute on function public.find_available_professionals(text, date, time) to authenticated;

create or replace function public.validate_booking_professional()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  day_key text;
  professional_is_available boolean;
begin
  if new.professional_id is null then return new; end if;
  if new.preferred_date is null or new.preferred_time is null then
    raise exception 'Choose a date and time before selecting a professional.';
  end if;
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
      and new.preferred_time < (a.availability -> day_key ->> 'end')::time
  ) into professional_is_available;
  if not professional_is_available then
    raise exception 'This professional is not approved or is not available for the selected service and time.';
  end if;
  return new;
end;
$$;

drop trigger if exists validate_booking_professional_before_write on public.bookings;
create trigger validate_booking_professional_before_write
before insert or update of professional_id, service, preferred_date, preferred_time
on public.bookings for each row
execute procedure public.validate_booking_professional();


-- Hourly pricing, admin pricing controls and booking conflict protection.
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
  add column if not exists commission_rate_bps integer not null default 799;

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
  setup_fee_pence integer not null default 2499 check (setup_fee_pence >= 0),
  monthly_subscription_pence integer not null default 999 check (monthly_subscription_pence >= 0),
  commission_rate_bps integer not null default 1200 check (commission_rate_bps between 0 and 10000),
  subscription_free_months integer not null default 1 check (subscription_free_months between 0 and 24),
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

grant select, update on public.havenly_pricing_settings to authenticated;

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
create function public.find_available_professionals(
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
for select to authenticated
using (true);


-- Publicly display current Havenly professional fees on the registration page.
drop policy if exists "Authenticated users can read Havenly pricing" on public.havenly_pricing_settings;
create policy "Authenticated users can read Havenly pricing"
on public.havenly_pricing_settings
for select to anon, authenticated
using (true);
grant select on public.havenly_pricing_settings to anon, authenticated;
grant update on public.havenly_pricing_settings to authenticated;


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


-- Havenly appointment lifecycle, cancellation, rescheduling and audit history.
-- Apply after 20261215_pricing_and_booking_conflicts.sql.

alter table public.bookings
  drop constraint if exists bookings_status_check;
alter table public.bookings
  add constraint bookings_status_check
  check (status in ('requested','accepted','completed','cancelled','declined','no_show','disputed'));

alter table public.bookings
  add column if not exists cancellation_reason text,
  add column if not exists cancelled_by uuid references auth.users(id),
  add column if not exists cancelled_at timestamptz,
  add column if not exists late_cancellation boolean not null default false,
  add column if not exists reschedule_requested_date date,
  add column if not exists reschedule_requested_time time,
  add column if not exists reschedule_reason text,
  add column if not exists reschedule_requested_by uuid references auth.users(id),
  add column if not exists reschedule_requested_at timestamptz,
  add column if not exists last_updated_at timestamptz not null default now();

create table if not exists public.booking_events (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete cascade,
  actor_id uuid references auth.users(id),
  event_type text not null,
  old_status text,
  new_status text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.booking_events enable row level security;
drop policy if exists "Booking participants and admins read event history" on public.booking_events;
create policy "Booking participants and admins read event history"
on public.booking_events for select to authenticated
using (
  public.is_havenly_admin()
  or exists (
    select 1 from public.bookings b
    where b.id = booking_id
      and (b.customer_id = (select auth.uid()) or b.professional_id = (select auth.uid()))
  )
);
grant select on public.booking_events to authenticated;

-- Professionals can see appointments assigned to them. All changes go through guarded RPCs.
drop policy if exists "Professionals can read assigned bookings" on public.bookings;
create policy "Professionals can read assigned bookings"
on public.bookings for select to authenticated
using (professional_id = (select auth.uid()) or public.is_havenly_admin());

-- Record the initial request and subsequent changes made by privileged RPCs.
create or replace function public.cancel_booking(p_booking_id uuid, p_reason text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  b public.bookings%rowtype;
  actor uuid := auth.uid();
  admin_user boolean := public.is_havenly_admin();
  is_customer boolean;
  is_professional boolean;
  appointment_at timestamp;
  late_flag boolean;
begin
  if actor is null then raise exception 'Please sign in to manage this appointment.'; end if;
  select * into b from public.bookings where id = p_booking_id for update;
  if not found then raise exception 'Appointment not found.'; end if;
  is_customer := b.customer_id = actor;
  is_professional := b.professional_id = actor;
  if not (admin_user or is_customer or is_professional) then
    raise exception 'You are not authorised to cancel this appointment.';
  end if;
  if b.status in ('completed','cancelled','declined','no_show') then
    raise exception 'This appointment can no longer be cancelled.';
  end if;
  if length(trim(coalesce(p_reason,''))) < 3 then
    raise exception 'Please provide a short cancellation reason.';
  end if;
  appointment_at := (b.preferred_date + coalesce(b.preferred_time, time '00:00'));
  late_flag := appointment_at <= timezone('Europe/London', now()) + interval '24 hours';
  update public.bookings
  set status = 'cancelled',
      cancellation_reason = left(trim(p_reason),500),
      cancelled_by = actor,
      cancelled_at = now(),
      late_cancellation = case when admin_user then false else late_flag end,
      last_updated_at = now()
  where id = p_booking_id;
  insert into public.booking_events(booking_id,actor_id,event_type,old_status,new_status,details)
  values (p_booking_id,actor,'cancelled',b.status,'cancelled',
    jsonb_build_object('reason',left(trim(p_reason),500),'late_cancellation',case when admin_user then false else late_flag end,'actor_role',case when admin_user then 'admin' when is_customer then 'customer' else 'professional' end));
  return jsonb_build_object('success',true,'late_cancellation',case when admin_user then false else late_flag end);
end;
$$;

create or replace function public.manage_booking_status(p_booking_id uuid, p_action text, p_reason text default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  b public.bookings%rowtype;
  actor uuid := auth.uid();
  admin_user boolean := public.is_havenly_admin();
  next_status text;
begin
  if actor is null then raise exception 'Please sign in.'; end if;
  select * into b from public.bookings where id = p_booking_id for update;
  if not found then raise exception 'Appointment not found.'; end if;

  if p_action = 'accept' then
    if not (admin_user or b.professional_id = actor) then raise exception 'Only the assigned professional or Havenly admin can accept this request.'; end if;
    if b.status <> 'requested' then raise exception 'Only requested appointments can be accepted.'; end if;
    next_status := 'accepted';
  elsif p_action = 'decline' then
    if not (admin_user or b.professional_id = actor) then raise exception 'Only the assigned professional or Havenly admin can decline this request.'; end if;
    if b.status <> 'requested' then raise exception 'Only requested appointments can be declined.'; end if;
    if length(trim(coalesce(p_reason,''))) < 3 then raise exception 'Please provide a reason for declining.'; end if;
    next_status := 'declined';
  elsif p_action = 'complete' then
    if not (admin_user or b.professional_id = actor) then raise exception 'Only the assigned professional or Havenly admin can complete this appointment.'; end if;
    if b.status <> 'accepted' then raise exception 'Only accepted appointments can be marked complete.'; end if;
    next_status := 'completed';
  elsif p_action = 'no_show' then
    if not (admin_user or b.professional_id = actor) then raise exception 'Only the assigned professional or Havenly admin can record a no-show.'; end if;
    if b.status <> 'accepted' then raise exception 'Only accepted appointments can be marked as a no-show.'; end if;
    if (b.preferred_date + coalesce(b.preferred_time,time '00:00')) > timezone('Europe/London',now()) then raise exception 'A no-show can only be recorded after the appointment start time.'; end if;
    next_status := 'no_show';
  elsif p_action = 'admin_cancel' then
    if not admin_user then raise exception 'Only Havenly administrators can use this action.'; end if;
    if b.status in ('completed','cancelled','declined','no_show') then raise exception 'This appointment is already closed.'; end if;
    next_status := 'cancelled';
  else
    raise exception 'Unsupported appointment action.';
  end if;

  update public.bookings
  set status = next_status,
      cancellation_reason = case when next_status = 'cancelled' then left(coalesce(p_reason,'Cancelled by Havenly'),500) else cancellation_reason end,
      cancelled_by = case when next_status = 'cancelled' then actor else cancelled_by end,
      cancelled_at = case when next_status = 'cancelled' then now() else cancelled_at end,
      late_cancellation = false,
      last_updated_at = now()
  where id = p_booking_id;

  insert into public.booking_events(booking_id,actor_id,event_type,old_status,new_status,details)
  values (p_booking_id,actor,p_action,b.status,next_status,jsonb_build_object('reason',p_reason));
  return jsonb_build_object('success',true,'status',next_status);
end;
$$;

create or replace function public.request_booking_reschedule(
  p_booking_id uuid, p_new_date date, p_new_time time, p_reason text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  b public.bookings%rowtype;
  actor uuid := auth.uid();
begin
  if actor is null then raise exception 'Please sign in.'; end if;
  select * into b from public.bookings where id = p_booking_id for update;
  if not found then raise exception 'Appointment not found.'; end if;
  if not (b.customer_id = actor or b.professional_id = actor or public.is_havenly_admin()) then
    raise exception 'You are not authorised to request a change.';
  end if;
  if b.status not in ('requested','accepted') then raise exception 'Only active appointments can be rescheduled.'; end if;
  if b.reschedule_requested_by is not null then raise exception 'There is already a reschedule request awaiting a response.'; end if;
  if (p_new_date + p_new_time) <= timezone('Europe/London',now()) then raise exception 'Choose a future date and time.'; end if;
  if p_new_date = b.preferred_date and p_new_time = b.preferred_time then raise exception 'Choose a different date or time.'; end if;
  update public.bookings
  set reschedule_requested_date = p_new_date,
      reschedule_requested_time = p_new_time,
      reschedule_reason = left(coalesce(p_reason,''),500),
      reschedule_requested_by = actor,
      reschedule_requested_at = now(),
      last_updated_at = now()
  where id = p_booking_id;
  insert into public.booking_events(booking_id,actor_id,event_type,old_status,new_status,details)
  values (p_booking_id,actor,'reschedule_requested',b.status,b.status,jsonb_build_object('date',p_new_date,'time',p_new_time,'reason',p_reason));
  return jsonb_build_object('success',true);
end;
$$;

create or replace function public.respond_booking_reschedule(p_booking_id uuid, p_accept boolean)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  b public.bookings%rowtype;
  actor uuid := auth.uid();
  requester_is_customer boolean;
begin
  if actor is null then raise exception 'Please sign in.'; end if;
  select * into b from public.bookings where id = p_booking_id for update;
  if not found then raise exception 'Appointment not found.'; end if;
  if b.reschedule_requested_by is null then raise exception 'There is no pending reschedule request.'; end if;
  if not public.is_havenly_admin() and actor = b.reschedule_requested_by then raise exception 'The person who requested the change cannot approve their own request.'; end if;
  if not public.is_havenly_admin() and actor not in (b.customer_id,b.professional_id) then raise exception 'You are not authorised to respond.'; end if;
  if p_accept then
    update public.bookings
    set preferred_date = reschedule_requested_date,
        preferred_time = reschedule_requested_time,
        preferred_end_time = (reschedule_requested_time + make_interval(mins => coalesce(duration_minutes,60)))::time,
        reschedule_requested_date = null,
        reschedule_requested_time = null,
        reschedule_reason = null,
        reschedule_requested_by = null,
        reschedule_requested_at = null,
        last_updated_at = now()
    where id = p_booking_id;
  else
    update public.bookings
    set reschedule_requested_date = null,
        reschedule_requested_time = null,
        reschedule_reason = null,
        reschedule_requested_by = null,
        reschedule_requested_at = null,
        last_updated_at = now()
    where id = p_booking_id;
  end if;
  insert into public.booking_events(booking_id,actor_id,event_type,old_status,new_status,details)
  values (p_booking_id,actor,case when p_accept then 'reschedule_accepted' else 'reschedule_declined' end,b.status,b.status,
    jsonb_build_object('new_date',b.reschedule_requested_date,'new_time',b.reschedule_requested_time));
  return jsonb_build_object('success',true,'accepted',p_accept);
end;
$$;

revoke all on function public.cancel_booking(uuid,text) from public;
revoke all on function public.manage_booking_status(uuid,text,text) from public;
revoke all on function public.request_booking_reschedule(uuid,date,time,text) from public;
revoke all on function public.respond_booking_reschedule(uuid,boolean) from public;
grant execute on function public.cancel_booking(uuid,text) to authenticated;
grant execute on function public.manage_booking_status(uuid,text,text) to authenticated;
grant execute on function public.request_booking_reschedule(uuid,date,time,text) to authenticated;
grant execute on function public.respond_booking_reschedule(uuid,boolean) to authenticated;
