-- Ensure every Supabase Auth registration is visible to Havenly administrators.
-- Safe to run more than once in the Supabase SQL Editor.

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

-- Create the profile and, for professionals, the application at Auth signup.
-- The trigger runs as its owner, so it does not depend on client-side RLS insert rights.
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
      (user_id, trade, postcode, experience, status)
    values (
      new.id,
      coalesce(nullif(new.raw_user_meta_data ->> 'trade', ''), 'Not specified'),
      coalesce(nullif(new.raw_user_meta_data ->> 'postcode', ''), 'Not specified'),
      nullif(new.raw_user_meta_data ->> 'experience', ''),
      'pending'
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

-- Administrators can list customer profiles and professional applications.
alter table public.profiles enable row level security;
alter table public.professional_applications enable row level security;

drop policy if exists "Users can read own profile" on public.profiles;
create policy "Users can read own profile"
on public.profiles for select to authenticated
using (id = (select auth.uid()) or public.is_havenly_admin());

drop policy if exists "Professionals can read own application" on public.professional_applications;
create policy "Professionals can read own application"
on public.professional_applications for select to authenticated
using (user_id = (select auth.uid()) or public.is_havenly_admin());

grant select on public.profiles to authenticated;
grant select on public.professional_applications to authenticated;

-- Backfill registrations already in auth.users that do not yet have app records.
-- Existing profile details and application decisions are never overwritten.
insert into public.profiles (id, full_name, phone, role)
select
  u.id,
  nullif(u.raw_user_meta_data ->> 'full_name', ''),
  nullif(u.raw_user_meta_data ->> 'phone', ''),
  case when u.raw_user_meta_data ->> 'role' = 'professional'
    then 'professional' else 'customer' end
from auth.users u
on conflict (id) do nothing;

insert into public.professional_applications (user_id, trade, postcode, experience, status)
select
  u.id,
  coalesce(nullif(u.raw_user_meta_data ->> 'trade', ''), 'Not specified'),
  coalesce(nullif(u.raw_user_meta_data ->> 'postcode', ''), 'Not specified'),
  nullif(u.raw_user_meta_data ->> 'experience', ''),
  'pending'
from auth.users u
where u.raw_user_meta_data ->> 'role' = 'professional'
on conflict (user_id) do nothing;
