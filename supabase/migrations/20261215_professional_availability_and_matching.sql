-- Professional services and weekly availability for customer matching.
-- Apply this migration in the Supabase SQL Editor before deploying the application.

alter table public.professional_applications
  add column if not exists services text[] not null default '{}',
  add column if not exists availability jsonb not null default '{}'::jsonb;

update public.professional_applications
set services = array[trade]
where coalesce(cardinality(services), 0) = 0 and trade is not null;

alter table public.bookings
  add column if not exists preferred_time time,
  add column if not exists professional_id uuid references public.profiles(id),
  add column if not exists assigned_at timestamptz;

create index if not exists idx_professional_applications_service_status
  on public.professional_applications using gin (services);

create index if not exists idx_bookings_professional_slot
  on public.bookings (professional_id, preferred_date, preferred_time)
  where professional_id is not null;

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
  select
    p.id,
    coalesce(p.full_name, 'Havenly professional') as full_name,
    a.trade,
    a.services,
    a.postcode,
    a.experience,
    a.availability
  from public.professional_applications a
  join public.profiles p on p.id = a.user_id
  where (select auth.uid()) is not null
    and a.status = 'approved'
    and (
      a.trade = p_service
      or a.services @> array[p_service]::text[]
    )
    and a.availability ? (
      case extract(isodow from p_date)::integer
        when 1 then 'monday'
        when 2 then 'tuesday'
        when 3 then 'wednesday'
        when 4 then 'thursday'
        when 5 then 'friday'
        when 6 then 'saturday'
        else 'sunday'
      end
    )
    and (
      a.availability -> (
        case extract(isodow from p_date)::integer
          when 1 then 'monday'
          when 2 then 'tuesday'
          when 3 then 'wednesday'
          when 4 then 'thursday'
          when 5 then 'friday'
          when 6 then 'saturday'
          else 'sunday'
        end
      ) ->> 'start'
    )::time <= p_time
    and p_time < (
      a.availability -> (
        case extract(isodow from p_date)::integer
          when 1 then 'monday'
          when 2 then 'tuesday'
          when 3 then 'wednesday'
          when 4 then 'thursday'
          when 5 then 'friday'
          when 6 then 'saturday'
          else 'sunday'
        end
      ) ->> 'end'
    )::time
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
  if new.professional_id is null then
    return new;
  end if;

  if new.preferred_date is null or new.preferred_time is null then
    raise exception 'Choose a date and time before selecting a professional.';
  end if;

  day_key := case extract(isodow from new.preferred_date)::integer
    when 1 then 'monday'
    when 2 then 'tuesday'
    when 3 then 'wednesday'
    when 4 then 'thursday'
    when 5 then 'friday'
    when 6 then 'saturday'
    else 'sunday'
  end;

  select exists (
    select 1
    from public.professional_applications a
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
on public.bookings
for each row execute procedure public.validate_booking_professional();
