"use client";

import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Role = "customer" | "professional" | "admin";
type Booking = {
  id: string;
  service: string;
  address: string | null;
  postcode: string;
  city?: string | null;
  description: string | null;
  preferred_date: string;
  preferred_time: string | null;
  duration_minutes: number | null;
  estimated_total_pence: number | null;
  status: string;
  customer_id: string;
  customer_name?: string;
  customer_phone?: string;
  professional_id: string | null;
  cancellation_reason: string | null;
  late_cancellation: boolean;
  reschedule_requested_date: string | null;
  reschedule_requested_time: string | null;
  reschedule_reason: string | null;
  reschedule_requested_by: string | null;
};

type EventRow = { booking_id: string; event_type: string; created_at: string; details: Record<string, unknown> };

function prettyStatus(status: string) {
  return status.replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export default function AppointmentManager({ role }: { role: Role }) {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [events, setEvents] = useState<EventRow[]>([]);
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const [rescheduleDrafts, setRescheduleDrafts] = useState<Record<string, { date: string; time: string; reason: string }>>({});
  const [openReschedule, setOpenReschedule] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    let query = supabase.from("bookings").select("id, service, address, postcode, city, description, preferred_date, preferred_time, duration_minutes, estimated_total_pence, status, customer_id, professional_id, cancellation_reason, late_cancellation, reschedule_requested_date, reschedule_requested_time, reschedule_reason, reschedule_requested_by").order("preferred_date", { ascending: true });
    if (role === "customer") query = query.eq("customer_id", user.id);
    if (role === "professional") query = query.eq("professional_id", user.id);
    const { data, error: loadError } = await query;
    if (loadError) {
      setError(loadError.message);
      setLoading(false);
      return;
    }
    const rows = (data || []) as Booking[];
    if (role === "admin" && rows.length) {
      const customerIds = [...new Set(rows.map((booking) => booking.customer_id))];
      const { data: customerProfiles, error: customerProfilesError } = await supabase
        .from("profiles")
        .select("id, full_name, phone")
        .in("id", customerIds);
      if (customerProfilesError) {
        setError("Bookings loaded, but customer details could not be loaded: " + customerProfilesError.message);
      }
      const customerMap = new Map((customerProfiles || []).map((profile) => [
        profile.id,
        { name: profile.full_name || "Name not provided", phone: profile.phone || "Not provided" },
      ]));
      rows.forEach((booking) => {
        const customer = customerMap.get(booking.customer_id);
        booking.customer_name = customer?.name || "Customer details unavailable";
        booking.customer_phone = customer?.phone || "Not provided";
      });
    }
    setBookings(rows);
    if (rows.length) {
      const { data: history } = await supabase.from("booking_events").select("booking_id,event_type,created_at,details").in("booking_id", rows.map((item) => item.id)).order("created_at", { ascending: false }).limit(80);
      setEvents((history || []) as EventRow[]);
    } else setEvents([]);
    setLoading(false);
  }, [role]);

  useEffect(() => { void load(); }, [load]);

  async function runRpc(name: string, args: Record<string, unknown>, success: string) {
    setBusy(String(args.p_booking_id || ""));
    setError("");
    setMessage("");
    const supabase = createClient();
    const { error: rpcError } = await supabase.rpc(name, args);
    if (rpcError) setError(rpcError.message);
    else {
      setMessage(success);
      setOpenReschedule(null);
      await load();
    }
    setBusy("");
  }

  function canCancel(booking: Booking) {
    return ["requested", "accepted"].includes(booking.status);
  }

  function isLate(booking: Booking) {
    if (!booking.preferred_date) return false;
    return new Date(booking.preferred_date + "T" + (booking.preferred_time || "00:00")) <= new Date(Date.now() + 24 * 60 * 60 * 1000);
  }

  const heading = role === "customer" ? "My appointments" : role === "professional" ? "Customer appointments" : "All appointments";

  return (
    <section className="appointment-manager" id={role === "customer" ? "my-bookings" : role === "professional" ? "professional-appointments" : "admin-appointments"}>
      <div className="appointment-manager-heading">
        <div>
          <span className="dashboard-eyebrow">APPOINTMENT MANAGEMENT</span>
          <h2>{heading}</h2>
          <p>Track requests, confirm jobs, request a new time and keep a record of changes.</p>
        </div>
        <span className="appointment-count">{bookings.length} total</span>
      </div>

      {message && <p className="appointment-message">{message}</p>}
      {error && <p className="appointment-error">{error}</p>}

      {loading ? <div className="dashboard-empty">Loading appointments...</div> :
        bookings.length === 0 ? <div className="dashboard-empty">No appointments to show yet.</div> :
        <div className="appointment-list">
          {bookings.map((booking) => {
            const pendingByOther = Boolean(booking.reschedule_requested_by) && (
              role === "admin" ||
              (role === "customer" && booking.reschedule_requested_by !== booking.customer_id) ||
              (role === "professional" && booking.reschedule_requested_by !== booking.professional_id)
            );
            const appointmentEvents = events.filter((event) => event.booking_id === booking.id).slice(0, 4);
            return (
              <article className="appointment-card" key={booking.id}>
                <div className="appointment-card-top">
                  <div>
                    <span className="appointment-service">{booking.service}</span>
                    <h3>{new Date(booking.preferred_date + "T00:00:00").toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" })} · {booking.preferred_time?.slice(0,5) || "Time TBC"}</h3>
                    <p>{booking.address ? booking.address + ", " : ""}{booking.city ? booking.city + ", " : ""}{booking.postcode}</p>
                  </div>
                  <span className={"appointment-status status-" + booking.status}>{prettyStatus(booking.status)}</span>
                </div>
                <div className="appointment-meta">
                  {booking.duration_minutes ? <span>{booking.duration_minutes / 60} hour(s)</span> : null}
                  {booking.estimated_total_pence != null ? <span>Estimated ₹{(booking.estimated_total_pence / 100).toFixed(2)}</span> : null}
                  {role === "admin" ? <span>Customer: {booking.customer_name} · Phone: {booking.customer_phone}</span> : <span>Booking {booking.id.slice(0,8)}</span>}
                </div>
                {booking.description && <p className="appointment-description">{booking.description}</p>}
                {booking.late_cancellation && <p className="appointment-warning">Late cancellation recorded. Please review the cancellation policy before any refund or fee decision.</p>}
                {booking.cancellation_reason && <p className="appointment-description">Cancellation reason: {booking.cancellation_reason}</p>}

                {booking.reschedule_requested_by && (
                  <div className="appointment-reschedule-pending">
                    <strong>Change requested</strong>
                    <p>{booking.reschedule_requested_date} at {booking.reschedule_requested_time?.slice(0,5)}. {booking.reschedule_reason || ""}</p>
                    {pendingByOther ? (
                      <div className="appointment-actions">
                        <button disabled={busy === booking.id} onClick={() => void runRpc("respond_booking_reschedule", { p_booking_id: booking.id, p_accept: true }, "New appointment time confirmed.")}>Accept new time</button>
                        <button className="secondary" disabled={busy === booking.id} onClick={() => void runRpc("respond_booking_reschedule", { p_booking_id: booking.id, p_accept: false }, "Reschedule request declined.")}>Decline change</button>
                      </div>
                    ) : <small>Waiting for the other party to respond.</small>}
                  </div>
                )}

                <div className="appointment-actions">
                  {role === "professional" && booking.status === "requested" && <>
                    <button disabled={busy === booking.id} onClick={() => void runRpc("manage_booking_status", { p_booking_id: booking.id, p_action: "accept", p_reason: null }, "Appointment accepted.")}>Accept request</button>
                    <button className="secondary" disabled={busy === booking.id} onClick={() => void runRpc("manage_booking_status", { p_booking_id: booking.id, p_action: "decline", p_reason: reasons[booking.id] || "Unable to take this job" }, "Request declined.")}>Decline</button>
                  </>}
                  {role === "professional" && booking.status === "accepted" && <>
                    <button disabled={busy === booking.id} onClick={() => void runRpc("manage_booking_status", { p_booking_id: booking.id, p_action: "complete", p_reason: null }, "Appointment marked complete.")}>Mark completed</button>
                    <button className="secondary" disabled={busy === booking.id} onClick={() => void runRpc("manage_booking_status", { p_booking_id: booking.id, p_action: "no_show", p_reason: null }, "No-show recorded.")}>Customer no-show</button>
                  </>}
                  {canCancel(booking) && role !== "admin" && <>
                    <input aria-label="Cancellation reason" placeholder="Reason for cancellation" value={reasons[booking.id] || ""} onChange={(event) => setReasons((current) => ({ ...current, [booking.id]: event.target.value }))} />
                    <button className="danger" disabled={busy === booking.id || (reasons[booking.id] || "").trim().length < 3} onClick={() => void runRpc("cancel_booking", { p_booking_id: booking.id, p_reason: reasons[booking.id] }, isLate(booking) ? "Cancelled. This is within 24 hours and has been flagged for review." : "Appointment cancelled.")}>Cancel appointment</button>
                  </>}
                  {canCancel(booking) && role === "admin" && <button className="danger" disabled={busy === booking.id} onClick={() => void runRpc("manage_booking_status", { p_booking_id: booking.id, p_action: "admin_cancel", p_reason: reasons[booking.id] || "Cancelled by Havenly admin" }, "Appointment cancelled by admin.")}>Cancel as admin</button>}
                  {canCancel(booking) && !booking.reschedule_requested_by && (
                    <button className="secondary" disabled={busy === booking.id} onClick={() => setOpenReschedule(openReschedule === booking.id ? null : booking.id)}>Request reschedule</button>
                  )}
                </div>

                {canCancel(booking) && role !== "admin" && (
                  <div className="appointment-policy-note">{isLate(booking) ? "This appointment is within 24 hours. You can still request cancellation, but it will be flagged for Havenly review." : "Free cancellation is available until 24 hours before the appointment."}</div>
                )}

                {openReschedule === booking.id && (
                  <div className="appointment-reschedule-form">
                    <label>New date<input type="date" min={new Date().toISOString().slice(0,10)} value={rescheduleDrafts[booking.id]?.date || ""} onChange={(event) => setRescheduleDrafts((current) => ({ ...current, [booking.id]: { date: event.target.value, time: current[booking.id]?.time || "09:00", reason: current[booking.id]?.reason || "" } }))} /></label>
                    <label>New time<input type="time" value={rescheduleDrafts[booking.id]?.time || "09:00"} onChange={(event) => setRescheduleDrafts((current) => ({ ...current, [booking.id]: { date: current[booking.id]?.date || "", time: event.target.value, reason: current[booking.id]?.reason || "" } }))} /></label>
                    <label>Reason<input value={rescheduleDrafts[booking.id]?.reason || ""} onChange={(event) => setRescheduleDrafts((current) => ({ ...current, [booking.id]: { date: current[booking.id]?.date || "", time: current[booking.id]?.time || "09:00", reason: event.target.value } }))} placeholder="Why do you need to change it?" /></label>
                    <button disabled={busy === booking.id || !rescheduleDrafts[booking.id]?.date} onClick={() => void runRpc("request_booking_reschedule", { p_booking_id: booking.id, p_new_date: rescheduleDrafts[booking.id].date, p_new_time: rescheduleDrafts[booking.id].time, p_reason: rescheduleDrafts[booking.id].reason }, "Reschedule request sent for approval.")}>Send reschedule request</button>
                  </div>
                )}

                {appointmentEvents.length > 0 && (
                  <details className="appointment-history">
                    <summary>Appointment history</summary>
                    {appointmentEvents.map((event, index) => <p key={event.event_type + event.created_at + index}>{prettyStatus(event.event_type)} · {new Date(event.created_at).toLocaleString("en-GB")}</p>)}
                  </details>
                )}
              </article>
            );
          })}
        </div>}
    </section>
  );
}
