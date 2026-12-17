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
  requested_role text;
begin
  requested_role := case
    when new.raw_user_meta_data ->> 'role' = 'professional' then 'professional'
    else 'customer'
  end;

  insert into public.profiles (id, full_name, phone, role)
  values (
    new.id,
    nullif(new.raw_user_meta_data ->> 'full_name', ''),
    nullif(new.raw_user_meta_data ->> 'phone', ''),
    requested_role
  )
  on conflict (id) do nothing;

  if requested_role = 'professional' then
    insert into public.professional_applications
      (user_id, trade, postcode, experience, status, sms_notifications_opt_in)
    values (
      new.id,
      coalesce(nullif(new.raw_user_meta_data ->> 'trade', ''), 'Not specified'),
      coalesce(nullif(new.raw_user_meta_data ->> 'postcode', ''), 'Not specified'),
      nullif(new.raw_user_meta_data ->> 'experience', ''),
      'pending',
      coalesce((new.raw_user_meta_data ->> 'sms_notifications_opt_in')::boolean, false)
    )
    on conflict (user_id) do nothing;
  end if;

  return new;
end;
$$;
