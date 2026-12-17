-- Havenly India (Karnataka) database migration.
-- Apply ONLY to the separate India Supabase project/database.
-- Monetary values are stored in paise (100 paise = INR 1).

create table if not exists public.havenly_india_cities (
  city_name text primary key,
  state_code text not null default 'KA',
  country_code text not null default 'IN',
  enabled boolean not null default true
);

insert into public.havenly_india_cities (city_name) values
  ('Bengaluru'), ('Mysuru'), ('Mangaluru'), ('Hubballi-Dharwad'),
  ('Belagavi'), ('Kalaburagi'), ('Davangere'), ('Ballari'),
  ('Shivamogga'), ('Tumakuru')
on conflict (city_name) do update set enabled = true;

alter table public.profiles
  add column if not exists city text references public.havenly_india_cities(city_name),
  add column if not exists country_code text not null default 'IN',
  add column if not exists currency_code text not null default 'INR';

alter table public.professional_applications
  add column if not exists city text references public.havenly_india_cities(city_name);

alter table public.bookings
  add column if not exists city text references public.havenly_india_cities(city_name),
  add column if not exists country_code text not null default 'IN';

alter table public.havenly_pricing_settings
  add column if not exists currency_code text not null default 'INR',
  add column if not exists subscription_free_months integer not null default 1 check (subscription_free_months >= 0);

-- India launch pricing: INR 4,999 setup, INR 999 monthly, 7.9% commission.
-- Existing GBP values are not carried into this India-only database.
insert into public.havenly_pricing_settings
  (id, setup_fee_pence, monthly_subscription_pence, commission_rate_bps, subscription_free_months, currency_code)
values (true, 499900, 99900, 790, 1, 'INR')
on conflict (id) do update set
  setup_fee_pence = excluded.setup_fee_pence,
  monthly_subscription_pence = excluded.monthly_subscription_pence,
  commission_rate_bps = excluded.commission_rate_bps,
  subscription_free_months = excluded.subscription_free_months,
  currency_code = excluded.currency_code,
  updated_at = now();

alter table public.havenly_india_cities enable row level security;
drop policy if exists "Anyone can read enabled Karnataka cities" on public.havenly_india_cities;
create policy "Anyone can read enabled Karnataka cities"
on public.havenly_india_cities for select to anon, authenticated
using (enabled = true);
grant select on public.havenly_india_cities to anon, authenticated;

-- Carry the city supplied at signup into the profile and application records.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  selected_city text;
begin
  selected_city := nullif(new.raw_user_meta_data ->> 'city', '');
  if selected_city is null or not exists (
    select 1 from public.havenly_india_cities c
    where c.city_name = selected_city and c.enabled = true
  ) then
    raise exception 'Please select one of the supported Karnataka cities.';
  end if;

  insert into public.profiles (id, full_name, phone, role, city, country_code, currency_code)
  values (
    new.id,
    new.raw_user_meta_data ->> 'full_name',
    new.raw_user_meta_data ->> 'phone',
    case when new.raw_user_meta_data ->> 'role' = 'professional' then 'professional' else 'customer' end,
    selected_city, 'IN', 'INR'
  )
  on conflict (id) do update set city = excluded.city, country_code = 'IN', currency_code = 'INR';

  if new.raw_user_meta_data ->> 'role' = 'professional' then
    insert into public.professional_applications (user_id, trade, postcode, experience, city)
    values (
      new.id,
      coalesce(new.raw_user_meta_data ->> 'trade', 'Not specified'),
      coalesce(new.raw_user_meta_data ->> 'postcode', 'Not specified'),
      new.raw_user_meta_data ->> 'experience',
      selected_city
    )
    on conflict (user_id) do update set city = excluded.city;
  end if;

  return new;
end;
$$;

-- Match only approved professionals in the customer's selected city.
drop function if exists public.find_available_professionals(text, date, time, integer);
create function public.find_available_professionals(
  p_service text,
  p_date date,
  p_time time,
  p_duration_minutes integer default 60,
  p_city text default null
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
    and a.city = p_city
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

revoke all on function public.find_available_professionals(text, date, time, integer, text) from public;
grant execute on function public.find_available_professionals(text, date, time, integer, text) to authenticated;

-- A booking cannot be assigned to a professional registered in another city.
create or replace function public.validate_booking_city_match()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare professional_city text;
begin
  if new.city is null or not exists (
    select 1 from public.havenly_india_cities c
    where c.city_name = new.city and c.enabled = true
  ) then
    raise exception 'Choose a supported Karnataka city for this booking.';
  end if;
  if new.professional_id is not null then
    select a.city into professional_city
    from public.professional_applications a
    where a.user_id = new.professional_id and a.status = 'approved';
    if professional_city is distinct from new.city then
      raise exception 'The selected professional does not serve this city.';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists validate_booking_city_before_write on public.bookings;
create trigger validate_booking_city_before_write
before insert or update of city, professional_id on public.bookings
for each row execute procedure public.validate_booking_city_match();

comment on column public.havenly_pricing_settings.setup_fee_pence is 'Minor currency units; paise in the India deployment.';
comment on column public.havenly_pricing_settings.monthly_subscription_pence is 'Minor currency units; paise in the India deployment.';
comment on column public.professional_applications.hourly_rates is 'Professional hourly rates in minor currency units; paise in the India deployment.';
comment on column public.bookings.estimated_total_pence is 'Booking estimate in minor currency units; paise in the India deployment.';
