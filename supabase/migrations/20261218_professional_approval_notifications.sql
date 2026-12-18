-- India professional applications store the applicant's Karnataka city and address.
alter table public.professional_applications
  add column if not exists city text,
  add column if not exists address text;

-- Consent-controlled SMS for professional approval notifications.
alter table public.professional_applications
  add column if not exists sms_notifications_opt_in boolean not null default false;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  selected_city text;
  selected_address text;
  requested_role text;
begin
  selected_city := nullif(new.raw_user_meta_data ->> 'city', '');
  selected_address := nullif(trim(new.raw_user_meta_data ->> 'address'), '');
  requested_role := case when new.raw_user_meta_data ->> 'role' = 'professional' then 'professional' else 'customer' end;

  if selected_city is null or not exists (
    select 1 from public.havenly_india_cities c
    where c.city_name = selected_city and c.enabled = true
  ) then
    raise exception 'Please select one of the supported Karnataka cities.';
  end if;
  if selected_address is null then
    raise exception 'Please enter your full address.';
  end if;

  insert into public.profiles
    (id, full_name, phone, role, city, address, country_code, currency_code)
  values (
    new.id,
    nullif(new.raw_user_meta_data ->> 'full_name', ''),
    nullif(new.raw_user_meta_data ->> 'phone', ''),
    requested_role, selected_city, selected_address, 'IN', 'INR'
  )
  on conflict (id) do update set
    city = excluded.city, address = excluded.address,
    country_code = 'IN', currency_code = 'INR';

  if requested_role = 'professional' then
    insert into public.professional_applications
      (user_id, trade, postcode, experience, city, address, status, sms_notifications_opt_in)
    values (
      new.id,
      coalesce(nullif(new.raw_user_meta_data ->> 'trade', ''), 'Not specified'),
      coalesce(nullif(new.raw_user_meta_data ->> 'postcode', ''), 'Not specified'),
      nullif(new.raw_user_meta_data ->> 'experience', ''),
      selected_city, selected_address, 'pending',
      coalesce((new.raw_user_meta_data ->> 'sms_notifications_opt_in')::boolean, false)
    )
    on conflict (user_id) do update set
      city = excluded.city, address = excluded.address,
      sms_notifications_opt_in = excluded.sms_notifications_opt_in;
  end if;

  return new;
end;
$$;
