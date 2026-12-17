-- India registration address fields. Apply ONLY to the separate India Supabase project.
alter table public.profiles
  add column if not exists address text;

alter table public.professional_applications
  add column if not exists address text;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  selected_city text;
  selected_address text;
begin
  selected_city := nullif(new.raw_user_meta_data ->> 'city', '');
  selected_address := nullif(trim(new.raw_user_meta_data ->> 'address'), '');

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
    new.raw_user_meta_data ->> 'full_name',
    new.raw_user_meta_data ->> 'phone',
    case when new.raw_user_meta_data ->> 'role' = 'professional' then 'professional' else 'customer' end,
    selected_city, selected_address, 'IN', 'INR'
  )
  on conflict (id) do update set
    city = excluded.city,
    address = excluded.address,
    country_code = 'IN',
    currency_code = 'INR';

  if new.raw_user_meta_data ->> 'role' = 'professional' then
    insert into public.professional_applications
      (user_id, trade, postcode, experience, city, address)
    values (
      new.id,
      coalesce(new.raw_user_meta_data ->> 'trade', 'Not specified'),
      coalesce(new.raw_user_meta_data ->> 'postcode', 'Not specified'),
      new.raw_user_meta_data ->> 'experience',
      selected_city,
      selected_address
    )
    on conflict (user_id) do update set
      city = excluded.city,
      address = excluded.address;
  end if;

  return new;
end;
$$;
