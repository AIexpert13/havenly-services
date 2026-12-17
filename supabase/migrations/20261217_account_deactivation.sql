-- Havenly account deactivation and reactivation.
-- Apply this migration in the Supabase SQL Editor on this branch before deployment.

alter table public.profiles
  add column if not exists is_active boolean not null default true,
  add column if not exists deactivated_at timestamptz,
  add column if not exists deactivation_reason text,
  add column if not exists deactivated_by uuid references auth.users(id);

create index if not exists idx_profiles_role_active
  on public.profiles (role, is_active);

create or replace function public.admin_set_account_active(
  p_user_id uuid,
  p_is_active boolean,
  p_reason text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  target_role text;
begin
  if (select auth.uid()) is null or not public.is_havenly_admin() then
    raise exception 'Only Havenly administrators can change account status.';
  end if;

  if p_user_id = (select auth.uid()) then
    raise exception 'You cannot deactivate your own administrator account.';
  end if;

  select role into target_role
  from public.profiles
  where id = p_user_id
  for update;

  if target_role is null then
    raise exception 'Account not found.';
  end if;

  if target_role = 'admin' then
    raise exception 'Administrator accounts cannot be deactivated here.';
  end if;

  update public.profiles
  set is_active = p_is_active,
      deactivated_at = case when p_is_active then null else now() end,
      deactivation_reason = case when p_is_active then null else nullif(trim(p_reason), '') end,
      deactivated_by = case when p_is_active then null else (select auth.uid()) end
  where id = p_user_id;
end;
$$;

revoke all on function public.admin_set_account_active(uuid, boolean, text) from public;
grant execute on function public.admin_set_account_active(uuid, boolean, text) to authenticated;

-- Prevent inactive customers from creating bookings and inactive professionals
-- from being assigned, including when a user still has an existing session.
create or replace function public.guard_active_booking_accounts()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (
    select 1 from public.profiles
    where id = new.customer_id and is_active = true
  ) then
    raise exception 'This customer account is inactive and cannot create bookings.';
  end if;

  if new.professional_id is not null and not exists (
    select 1 from public.profiles
    where id = new.professional_id and is_active = true
  ) then
    raise exception 'This professional account is inactive and cannot be assigned.';
  end if;

  return new;
end;
$$;

drop trigger if exists guard_active_booking_accounts_before_write on public.bookings;
create trigger guard_active_booking_accounts_before_write
before insert or update of customer_id, professional_id
on public.bookings
for each row execute procedure public.guard_active_booking_accounts();
