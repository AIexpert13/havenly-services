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
