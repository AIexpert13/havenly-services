
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import AppointmentManager from "@/components/AppointmentManager";

type Application = {
  user_id: string;
  trade: string;
  services: string[] | null;
  availability: Record<string, { start: string; end: string }> | null;
  postcode: string;
  experience: string;
  status: string;
  hourly_rates?: Record<string, number>;
  admin_rate_overrides?: Record<string, number>;
  full_name?: string;
  phone?: string;
};

type Professional = {
  id: string;
  full_name: string;
  trade: string;
  services: string[];
};

type Booking = {
  id: string;
  service: string;
  address: string | null;
  postcode: string;
  description: string | null;
  preferred_date: string;
  preferred_time: string | null;
  status: string;
  professional_id: string | null;
  assigned_at: string | null;
  professional_name?: string;
};

export default function AdminPage() {
  const router = useRouter();

  const [applications, setApplications] = useState<Application[]>([]);
  const [professionals, setProfessionals] = useState<Professional[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updating, setUpdating] = useState("");
  const [assigning, setAssigning] = useState("");
  const [pricing, setPricing] = useState({ setup_fee_pence: 2499, monthly_subscription_pence: 999, commission_rate_bps: 799, subscription_free_months: 1 });
  const [pricingMessage, setPricingMessage] = useState("");
  const [savingPricing, setSavingPricing] = useState(false);
  const [overrideDrafts, setOverrideDrafts] = useState<Record<string, string>>({});
  const [savingOverride, setSavingOverride] = useState("");

  useEffect(() => {
    const supabase = createClient();

    async function loadDashboard() {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        router.replace("/login");
        return;
      }

      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .maybeSingle();

      if (profileError || profile?.role !== "admin") {
        router.replace("/dashboard");
        return;
      }

      const { data: pricingData } = await supabase.from("havenly_pricing_settings").select("setup_fee_pence, monthly_subscription_pence, commission_rate_bps, subscription_free_months").eq("id", true).maybeSingle();
      if (pricingData) setPricing(pricingData);

      const { data: applicationData, error: applicationError } =
        await supabase
          .from("professional_applications")
          .select("user_id, trade, services, availability, hourly_rates, admin_rate_overrides, postcode, experience, status");

      if (applicationError) {
        setError(applicationError.message);
        setLoading(false);
        return;
      }

      const applicationList = (applicationData || []) as Application[];
      const userIds = applicationList.map((item) => item.user_id);

      let profileMap = new Map<
        string,
        { full_name: string; phone: string }
      >();

      if (userIds.length > 0) {
        const { data: profiles, error: profilesError } =
          await supabase
            .from("profiles")
            .select("id, full_name, phone")
            .in("id", userIds);

        if (profilesError) {
          setError(profilesError.message);
          setLoading(false);
          return;
        }

        profileMap = new Map(
          (profiles || []).map((profile) => [
            profile.id,
            {
              full_name: profile.full_name || "Not provided",
              phone: profile.phone || "Not provided",
            },
          ])
        );
      }

      applicationList.forEach((application) => {
        const applicant = profileMap.get(application.user_id);
        application.full_name =
          applicant?.full_name || "Not provided";
        application.phone =
          applicant?.phone || "Not provided";
      });

      setApplications(applicationList);
      setOverrideDrafts(Object.fromEntries(applicationList.flatMap((app) => (app.services?.length ? app.services : [app.trade]).map((service) => [`${app.user_id}:${service}`, app.admin_rate_overrides?.[service] ? (app.admin_rate_overrides[service] / 100).toFixed(2) : ""]))));

      const approvedApplications = applicationList.filter(
        (application) => application.status === "approved"
      );

      const approvedIds = approvedApplications.map(
        (application) => application.user_id
      );

      let professionalList: Professional[] = [];

      if (approvedIds.length > 0) {
        const { data: professionalProfiles, error: professionalError } =
          await supabase
            .from("profiles")
            .select("id, full_name")
            .in("id", approvedIds);

        if (professionalError) {
          setError(professionalError.message);
          setLoading(false);
          return;
        }

        professionalList = (professionalProfiles || []).map((profile) => {
          const application = approvedApplications.find(
            (item) => item.user_id === profile.id
          );

          return {
            id: profile.id,
            full_name: profile.full_name || "Professional",
            trade: application?.trade || "General services",
            services: application?.services?.length ? application.services : [application?.trade || "General services"],
          };
        });
      }

      setProfessionals(professionalList);

      const { data: bookingData, error: bookingError } =
        await supabase
          .from("bookings")
          .select(
            "id, service, address, postcode, description, preferred_date, preferred_time, status, professional_id, assigned_at"
          )
          .order("preferred_date", { ascending: true });

      if (bookingError) {
        setError(bookingError.message);
        setLoading(false);
        return;
      }

      const bookingList = (bookingData || []) as Booking[];

      const assignedIds = [
        ...new Set(
          bookingList
            .map((booking) => booking.professional_id)
            .filter((id): id is string => Boolean(id))
        ),
      ];

      let assignedProfiles = new Map<string, string>();

      if (assignedIds.length > 0) {
        const { data: assignedData, error: assignedError } =
          await supabase
            .from("profiles")
            .select("id, full_name")
            .in("id", assignedIds);

        if (assignedError) {
          setError(assignedError.message);
          setLoading(false);
          return;
        }

        assignedProfiles = new Map(
          (assignedData || []).map((profile) => [
            profile.id,
            profile.full_name || "Professional",
          ])
        );
      }

      bookingList.forEach((booking) => {
        booking.professional_name = booking.professional_id
          ? assignedProfiles.get(booking.professional_id) ||
            "Assigned professional"
          : undefined;
      });

      setBookings(bookingList);
      setLoading(false);
    }

    loadDashboard();
  }, [router]);

  async function updateStatus(
    userId: string,
    status: "approved" | "rejected"
  ) {
    setError("");
    setUpdating(userId);

    const supabase = createClient();

    const { error: updateError } = await supabase.rpc("admin_update_professional_status", { p_professional_id: userId, p_status: status });

    if (updateError) {
      setError(updateError.message);
      setUpdating("");
      return;
    }

    setApplications((current) =>
      current.map((application) =>
        application.user_id === userId
          ? { ...application, status }
          : application
      )
    );

    if (status === "approved") {
      const application = applications.find(
        (item) => item.user_id === userId
      );

      if (application) {
        setProfessionals((current) => [
          ...current.filter((item) => item.id !== userId),
          {
            id: userId,
            full_name: application.full_name || "Professional",
            trade: application.trade || "General services",
            services: application.services?.length ? application.services : [application.trade || "General services"],
          },
        ]);
      }
    }

    if (status === "rejected") {
      setProfessionals((current) =>
        current.filter((item) => item.id !== userId)
      );
    }

    setUpdating("");
  }

  async function assignProfessional(
    bookingId: string,
    professionalId: string
  ) {
    setError("");
    setAssigning(bookingId);

    const supabase = createClient();

    const { error: updateError } = await supabase
      .from("bookings")
      .update({
        professional_id: professionalId || null,
        assigned_at: professionalId
          ? new Date().toISOString()
          : null,
      })
      .eq("id", bookingId);

    if (updateError) {
      setError(updateError.message);
      setAssigning("");
      return;
    }

    const selectedProfessional = professionals.find(
      (professional) => professional.id === professionalId
    );

    setBookings((current) =>
      current.map((booking) =>
        booking.id === bookingId
          ? {
              ...booking,
              professional_id: professionalId || null,
              professional_name: professionalId
                ? selectedProfessional?.full_name ||
                  "Assigned professional"
                : undefined,
              assigned_at: professionalId
                ? new Date().toISOString()
                : null,
            }
          : booking
      )
    );

    setAssigning("");
  }

  async function savePricingSettings() {
    setSavingPricing(true);
    setPricingMessage("");
    const supabase = createClient();
    const { error: saveError } = await supabase.from("havenly_pricing_settings").update(pricing).eq("id", true);
    setPricingMessage(saveError ? saveError.message : "Havenly pricing settings saved.");
    setSavingPricing(false);
  }

  async function saveRateOverride(professionalId: string, service: string) {
    const key = `${professionalId}:${service}`;
    const raw = overrideDrafts[key]?.trim() || "";
    const p_rate_pence = raw ? Math.round(Number(raw) * 100) : null;
    if (raw && (!Number.isFinite(Number(raw)) || Number(raw) <= 0)) {
      setError("Enter a valid override rate, or leave it blank to use the professional's rate.");
      return;
    }
    setSavingOverride(key);
    const supabase = createClient();
    const { error: saveError } = await supabase.rpc("admin_set_professional_rate_override", { p_professional_id: professionalId, p_service: service, p_rate_pence });
    if (saveError) setError(saveError.message);
    else {
      setApplications((current) => current.map((app) => app.user_id === professionalId ? { ...app, admin_rate_overrides: { ...(app.admin_rate_overrides || {}), ...(p_rate_pence === null ? {} : { [service]: p_rate_pence }) } } : app));
      setPricingMessage(`Rate override saved for ${service}.`);
    }
    setSavingOverride("");
  }

  async function handleSignOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.replace("/login");
    router.refresh();
  }

  const pending = applications.filter(
    (application) => application.status === "pending"
  ).length;

  const approved = applications.filter(
    (application) => application.status === "approved"
  ).length;

  const rejected = applications.filter(
    (application) => application.status === "rejected"
  ).length;

  const assignedBookings = bookings.filter(
    (booking) => booking.professional_id
  ).length;

  return (
    <main className="havenly-dashboard admin-dashboard">
      <header className="dashboard-header">
        <Link href="/" className="dashboard-logo">
          <span className="dashboard-logo-icon">⌂</span>
          havenly.
          <span className="admin-brand-label">ADMIN</span>
        </Link>

        <nav>
          <Link href="/">View website</Link>
          <button onClick={handleSignOut}>Sign out</button>
        </nav>
      </header>

      <section className="admin-dashboard-hero">
        <span className="dashboard-eyebrow">
          HAVENLY MANAGEMENT
        </span>

        <h1>Welcome to your admin dashboard.</h1>

        <p>
          Manage your professional network, review applications
          and coordinate customer bookings.
        </p>
      </section>

      <section className="admin-stats">
        <div className="admin-stat-card">
          <span>Total applications</span>
          <strong>{applications.length}</strong>
        </div>

        <div className="admin-stat-card">
          <span>Awaiting review</span>
          <strong>{pending}</strong>
        </div>

        <div className="admin-stat-card">
          <span>Approved professionals</span>
          <strong>{approved}</strong>
        </div>

        <div className="admin-stat-card">
          <span>Customer bookings</span>
          <strong>{bookings.length}</strong>
        </div>
      </section>

      <section className="dashboard-section">
        <div className="admin-applications-heading">
          <span className="dashboard-eyebrow">PLATFORM PRICING</span>
          <h2>Havenly charges</h2>
          <p>Set the introductory offer and fees shown to professionals. Changes apply to new checkouts and future bookings. Existing Stripe subscriptions are not automatically changed.</p>
        </div>
        <div className="professional-fields-grid">
          <label className="professional-field">One-off setup fee (£)
            <input type="number" min="0" step="0.01" value={(pricing.setup_fee_pence / 100).toFixed(2)} onChange={(e) => setPricing((p) => ({ ...p, setup_fee_pence: Math.round(Number(e.target.value) * 100) }))} />
          </label>
          <label className="professional-field">Monthly subscription (£)
            <input type="number" min="0" step="0.01" value={(pricing.monthly_subscription_pence / 100).toFixed(2)} onChange={(e) => setPricing((p) => ({ ...p, monthly_subscription_pence: Math.round(Number(e.target.value) * 100) }))} />
          </label>
          <label className="professional-field">Service commission (%)
            <input type="number" min="0" max="100" step="0.01" value={(pricing.commission_rate_bps / 100).toFixed(2)} onChange={(e) => setPricing((p) => ({ ...p, commission_rate_bps: Math.round(Number(e.target.value) * 100) }))} />
          </label>
          <label className="professional-field">Free membership period (months)
            <input type="number" min="0" max="24" step="1" value={pricing.subscription_free_months} onChange={(e) => setPricing((p) => ({ ...p, subscription_free_months: Math.max(0, Math.min(24, Math.round(Number(e.target.value) || 0))) }))} />
          </label>
        </div>
        <button className="professional-save-availability" onClick={savePricingSettings} disabled={savingPricing}>{savingPricing ? "Saving..." : "Save platform charges"}</button>
        {pricingMessage && <p className="professional-availability-message">{pricingMessage}</p>}
      </section>

      {error && (
        <p className="havenly-auth-error">{error}</p>
      )}

      <section className="dashboard-section">
        <div className="admin-applications-heading">
          <span className="dashboard-eyebrow">
            BOOKING MANAGEMENT
          </span>

          <h2>Customer bookings</h2>

          <p>
            Review incoming bookings and assign approved
            professionals to each job.
          </p>

          <p>
            {assignedBookings} of {bookings.length} bookings assigned.
          </p>
        </div>

        {loading ? (
          <div className="dashboard-empty">
            Loading bookings...
          </div>
        ) : bookings.length === 0 ? (
          <div className="dashboard-empty">
            <h3>No customer bookings yet.</h3>
            <p>New customer bookings will appear here.</p>
          </div>
        ) : (
          <div className="admin-application-list">
            {bookings.map((booking) => (
              <article
                className="admin-application-card"
                key={booking.id}
              >
                <div className="admin-application-top">
                  <div>
                    <span className="dashboard-eyebrow">
                      CUSTOMER BOOKING
                    </span>

                    <h3>{booking.service}</h3>

                    <p>
                      Preferred date:{" "}
                      {new Date(
                        booking.preferred_date + "T00:00:00"
                      ).toLocaleDateString("en-GB")}
                    </p>

                    <p>Address: {booking.address || "Not provided"}</p>
                    <p>Postcode: {booking.postcode}</p>
                    <p>Preferred time: {booking.preferred_time || "Not specified"}</p>
                  </div>

                  <span className="admin-application-status">
                    {booking.status}
                  </span>
                </div>

                {booking.description && (
                  <p>{booking.description}</p>
                )}

                <div className="admin-application-details">
                  <span>
                    {booking.professional_name
                      ? `Assigned to: ${booking.professional_name}`
                      : "Not yet assigned"}
                  </span>
                </div>

                <div className="admin-assignment-controls">
                  <label htmlFor={`professional-${booking.id}`}>
                    Assign professional
                  </label>

                  <select
                    id={`professional-${booking.id}`}
                    value={booking.professional_id || ""}
                    disabled={
                      assigning === booking.id ||
                      professionals.filter((professional) => professional.services.includes(booking.service)).length === 0
                    }
                    onChange={(event) =>
                      assignProfessional(
                        booking.id,
                        event.target.value
                      )
                    }
                  >
                    <option value="">
                      {professionals.filter((professional) => professional.services.includes(booking.service)).length === 0
                        ? "No approved professionals for this service"
                        : "Choose a professional"}
                    </option>

                    {professionals.filter((professional) => professional.services.includes(booking.service)).map((professional) => (
                      <option
                        key={professional.id}
                        value={professional.id}
                      >
{professional.full_name} — {professional.services.join(", ")}
                      </option>
                    ))}
                  </select>

                  {assigning === booking.id && (
                    <span>Saving assignment...</span>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <AppointmentManager role="admin" />

      <section className="dashboard-section">
        <div className="admin-applications-heading">
          <span className="dashboard-eyebrow">
            PROFESSIONAL NETWORK
          </span>

          <h2>Professional applications</h2>

          <p>
            Review each applicant before granting access to
            the Havenly professional network.
          </p>

          <p>
            {rejected} rejected applications.
          </p>
        </div>

        {loading ? (
          <div className="dashboard-empty">
            Loading applications...
          </div>
        ) : applications.length === 0 ? (
          <div className="dashboard-empty">
            <span>👷</span>
            <h3>No applications yet.</h3>
            <p>
              New professional applications will appear here.
            </p>
          </div>
        ) : (
          <div className="admin-application-list">
            {applications.map((application) => (
              <article
                className="admin-application-card"
                key={application.user_id}
              >
                <div className="admin-application-top">
                  <div>
                    <span className="dashboard-eyebrow">
                      PROFESSIONAL APPLICANT
                    </span>

                    <h3>{application.full_name}</h3>

                    <p>{application.services?.length ? application.services.join(", ") : application.trade}</p>
                    <p>Phone: {application.phone}</p>
                  </div>

                  <span
                    className={`admin-application-status ${application.status}`}
                  >
                    {application.status}
                  </span>
                </div>

                <div className="admin-rate-overrides">
                  <strong>Service rates and admin overrides</strong>
                  {(application.services?.length ? application.services : [application.trade]).map((service) => {
                    const key = `${application.user_id}:${service}`;
                    const baseRate = application.hourly_rates?.[service] ? `£${(application.hourly_rates[service] / 100).toFixed(2)}` : "Not set";
                    const overrideRate = application.admin_rate_overrides?.[service];
                    return (
                      <div className="admin-assignment-controls" key={service}>
                        <label>{service} · Professional rate: {baseRate} / hour</label>
                        <input type="number" min="1" step="0.50" placeholder="Admin override (£/hour)" value={overrideDrafts[key] ?? (overrideRate ? (overrideRate / 100).toFixed(2) : "")} onChange={(event) => setOverrideDrafts((current) => ({ ...current, [key]: event.target.value }))} />
                        <button type="button" className="professional-save-availability" disabled={savingOverride === key} onClick={() => saveRateOverride(application.user_id, service)}>{savingOverride === key ? "Saving..." : "Save override (blank clears)"}</button>
                      </div>
                    );
                  })}
                </div>

                <div className="admin-application-details">
                  <span>📍 {application.postcode}</span>
                  <span>💼 {application.experience} experience</span>
                  <span>🕒 {Object.entries(application.availability || {}).map(([day, hours]) => day.charAt(0).toUpperCase() + day.slice(1) + " " + hours.start + "–" + hours.end).join(" · ") || "Availability not provided"}</span>
                </div>

                {application.status === "pending" && (
                  <div className="admin-actions">
                    <button
                      className="admin-approve"
                      disabled={updating === application.user_id}
                      onClick={() =>
                        updateStatus(
                          application.user_id,
                          "approved"
                        )
                      }
                    >
                      {updating === application.user_id
                        ? "Updating..."
                        : "Approve application"}
                    </button>

                    <button
                      className="admin-reject"
                      disabled={updating === application.user_id}
                      onClick={() =>
                        updateStatus(
                          application.user_id,
                          "rejected"
                        )
                      }
                    >
                      Reject
                    </button>
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </section>

      <footer className="dashboard-footer">
        <Link href="/">havenly.</Link>
        <span>
          Quality home services. Trusted professionals. On demand.
        </span>
      </footer>
    </main>
  );
}
