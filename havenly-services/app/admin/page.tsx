
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import AppointmentManager from "@/components/AppointmentManager";

type Application = {
  user_id: string;
  trade: string;
  postcode: string;
  experience: string;
  status: string;
  is_active?: boolean;
  sms_notifications_opt_in?: boolean;
  full_name?: string;
  phone?: string;
};

type Professional = {
  id: string;
  full_name: string;
  trade: string;
};

type Customer = {
  id: string;
  full_name: string;
  phone: string;
  is_active: boolean;
};

type Booking = {
  id: string;
  service: string;
  address: string | null;
  city: string | null;
  postcode: string;
  description: string | null;
  preferred_date: string;
  preferred_time: string | null;
  duration_minutes: number | null;
  estimated_total_pence: number | null;
  customer_id: string;
  customer_name?: string;
  customer_phone?: string;
  status: string;
  professional_id: string | null;
  assigned_at: string | null;
  professional_name?: string;
};

export default function AdminPage() {
  const router = useRouter();

  const [applications, setApplications] = useState<Application[]>([]);
  const [professionals, setProfessionals] = useState<Professional[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [userEmails, setUserEmails] = useState<Record<string, string>>({});
  const [bookings, setBookings] = useState<Booking[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updating, setUpdating] = useState("");
  const [notificationSending, setNotificationSending] = useState("");
  const [notificationMessage, setNotificationMessage] = useState("");
  const [assigning, setAssigning] = useState("");
  const [accountUpdating, setAccountUpdating] = useState("");
  const [pricing, setPricing] = useState({ setup_fee_pence: 2499, monthly_subscription_pence: 999, commission_rate_bps: 799, subscription_free_months: 1 });
  const [pricingMessage, setPricingMessage] = useState("");
  const [savingPricing, setSavingPricing] = useState(false);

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

      const emailResponse = await fetch("/api/admin/user-emails", { cache: "no-store" });
      if (emailResponse.ok) {
        const emailResult = await emailResponse.json();
        setUserEmails(emailResult.emails || {});
      } else {
        const emailResult = await emailResponse.json().catch(() => ({}));
        setError("Could not load registered email addresses: " + (emailResult.error || "Please check the admin configuration."));
      }

      const { data: pricingData, error: pricingError } = await supabase
        .from("havenly_pricing_settings")
        .select("setup_fee_pence, monthly_subscription_pence, commission_rate_bps, subscription_free_months")
        .eq("id", true)
        .maybeSingle();
      if (pricingError) {
        setError(pricingError.message);
      } else if (pricingData) {
        setPricing(pricingData);
      }

      const { data: customerData, error: customerError } = await supabase
        .from("profiles")
        .select("id, full_name, phone, is_active")
        .eq("role", "customer")
        .order("full_name", { ascending: true });

      if (customerError) {
        setError("Could not load customer registrations: " + customerError.message);
      } else {
        setCustomers((customerData || []).map((item) => ({
          id: item.id,
          full_name: item.full_name || "Name not provided",
          phone: item.phone || "Not provided",
          is_active: item.is_active !== false,
        })));
      }

      const { data: applicationData, error: applicationError } =
        await supabase
          .from("professional_applications")
          .select("user_id, trade, postcode, experience, status, sms_notifications_opt_in");

      if (applicationError) {
        setError(applicationError.message);
        setLoading(false);
        return;
      }

      const applicationList = (applicationData || []) as Application[];
      const userIds = applicationList.map((item) => item.user_id);

      let profileMap = new Map<
        string,
        { full_name: string; phone: string; is_active: boolean }
      >();

      if (userIds.length > 0) {
        const { data: profiles, error: profilesError } =
          await supabase
            .from("profiles")
            .select("id, full_name, phone, is_active")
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
              is_active: profile.is_active !== false,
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
        application.is_active = applicant?.is_active !== false;
      });

      setApplications(applicationList);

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
            .select("id, full_name, is_active")
            .in("id", approvedIds);

        if (professionalError) {
          setError(professionalError.message);
          setLoading(false);
          return;
        }

        professionalList = (professionalProfiles || []).filter((profile) => profile.is_active !== false).map((profile) => {
          const application = approvedApplications.find(
            (item) => item.user_id === profile.id
          );

          return {
            id: profile.id,
            full_name: profile.full_name || "Professional",
            trade: application?.trade || "General services",
          };
        });
      }

      setProfessionals(professionalList);

      const { data: bookingData, error: bookingError } =
        await supabase
          .from("bookings")
          .select(
            "id, service, address, postcode, description, preferred_date, preferred_time, duration_minutes, estimated_total_pence, customer_id, status, professional_id, assigned_at"
          )
          .order("preferred_date", { ascending: true });

      if (bookingError) {
        setError(bookingError.message);
        setLoading(false);
        return;
      }

      const bookingList = (bookingData || []) as Booking[];
      const customerIds = [...new Set(bookingList.map((booking) => booking.customer_id).filter(Boolean))];
      if (customerIds.length > 0) {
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

        bookingList.forEach((booking) => {
          const customer = customerMap.get(booking.customer_id);
          booking.customer_name = customer?.name || "Customer details unavailable";
          booking.customer_phone = customer?.phone || "Not provided";
        });
      }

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

    // Keep the admin view current when registrations are made in another session.
    const refreshTimer = window.setInterval(() => {
      if (document.visibilityState === "visible") loadDashboard();
    }, 30000);
    const refreshOnFocus = () => loadDashboard();
    window.addEventListener("focus", refreshOnFocus);

    return () => {
      window.clearInterval(refreshTimer);
      window.removeEventListener("focus", refreshOnFocus);
    };
  }, [router]);

  async function updateStatus(
    userId: string,
    status: "approved" | "rejected"
  ) {
    setError("");
    setUpdating(userId);
    const previousApplication = applications.find((application) => application.user_id === userId);

    const supabase = createClient();

    const { error: updateError } = await supabase.rpc("admin_update_professional_status", {
      p_professional_id: userId,
      p_status: status,
    });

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
          },
        ]);
      }
    }

    if (status === "rejected") {
      setProfessionals((current) =>
        current.filter((item) => item.id !== userId)
      );
    }

    if (status === "approved" && previousApplication?.status !== "approved") {
      try {
        const notificationResponse = await fetch("/api/notifications/professional-approved", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ userId }),
        });
        const notificationResult = await notificationResponse.json();
        if (!notificationResponse.ok) {
          setError("The application was approved, but the notification could not be sent: " + (notificationResult.error || "Please check the notification settings."));
        } else if (previousApplication?.sms_notifications_opt_in && !notificationResult.smsSent) {
          setError("The application was approved and the email was sent, but the SMS was not sent. " + (notificationResult.smsSkippedReason || "Check Twilio settings."));
        }
      } catch {
        setError("The application was approved, but Havenly could not contact the notification service. Please check the notification settings.");
      }
    }

    setUpdating("");
  }

  async function resendApprovalEmail(userId: string) {
    setError("");
    setNotificationMessage("");
    setNotificationSending(userId);
    try {
      const response = await fetch("/api/notifications/professional-approved", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId }),
      });
      const result = await response.json();
      if (!response.ok) {
        setError("The approval email could not be sent: " + (result.error || "Please check the notification settings."));
      } else {
        setNotificationMessage("Approval email sent successfully.");
      }
    } catch {
      setError("Havenly could not contact the email notification service. Please try again.");
    } finally {
      setNotificationSending("");
    }
  }

  async function toggleAccountActive(userId: string, currentlyActive: boolean, accountName: string) {
    const reason = currentlyActive ? window.prompt("Why are you deactivating " + accountName + "? (Optional)", "") : "";
    if (currentlyActive && reason === null) return;
    if (!window.confirm(currentlyActive ? "Deactivate " + accountName + "? They will be unable to use Havenly, but their booking history will remain." : "Reactivate " + accountName + "? They will be able to use Havenly again.")) return;
    setAccountUpdating(userId); setError("");
    const supabase = createClient();
    const { error: statusError } = await supabase.rpc("admin_set_account_active", { p_user_id: userId, p_is_active: !currentlyActive, p_reason: reason || null });
    if (statusError) setError("Could not update account status: " + statusError.message);
    else {
      setCustomers(items => items.map(item => item.id === userId ? { ...item, is_active: !currentlyActive } : item));
      setApplications(items => items.map(item => item.user_id === userId ? { ...item, is_active: !currentlyActive } : item));
      setProfessionals(items => currentlyActive ? items.filter(item => item.id !== userId) : items);
      if (!currentlyActive) { const application = applications.find(item => item.user_id === userId); if (application?.status === "approved") setProfessionals(items => [...items.filter(item => item.id !== userId), { id: userId, full_name: application.full_name || "Professional", trade: application.trade || "General services" }]); }
    }
    setAccountUpdating("");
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
    const { error: saveError } = await supabase
      .from("havenly_pricing_settings")
      .update({ ...pricing, updated_at: new Date().toISOString() })
      .eq("id", true);
    if (saveError) {
      setPricingMessage("Could not save pricing: " + saveError.message);
    } else {
      setPricingMessage("Pricing settings saved successfully.");
    }
    setSavingPricing(false);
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
          <Link href="#professional-applications">Review professional applications</Link>
          <Link href="#admin-appointments">Manage appointments</Link>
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
          <span>Professional applications</span>
          <strong>{applications.length}</strong>
        </div>

        <div className="admin-stat-card">
          <span>Awaiting approval</span>
          <strong>{pending}</strong>
        </div>

        <div className="admin-stat-card">
          <span>Customer accounts</span>
          <strong>{customers.length}</strong>
        </div>

        <div className="admin-stat-card">
          <span>Customer bookings</span>
          <strong>{bookings.length}</strong>
        </div>
      </section>

      <AppointmentManager role="admin" />

      <section className="dashboard-section admin-pricing-section">
        <div className="admin-applications-heading">
          <span className="dashboard-eyebrow">PLATFORM PRICING</span>
          <h2>Professional subscription and charges</h2>
          <p>These prices are shown during professional registration. Update them here whenever your pricing changes.</p>
        </div>
        <div className="admin-pricing-grid">
          <label>One-time setup fee (£)
            <input type="number" min="0" step="0.01" value={(pricing.setup_fee_pence / 100).toFixed(2)} onChange={(e) => setPricing((p) => ({ ...p, setup_fee_pence: Math.round(Number(e.target.value || 0) * 100) }))} />
          </label>
          <label>Monthly subscription (£)
            <input type="number" min="0" step="0.01" value={(pricing.monthly_subscription_pence / 100).toFixed(2)} onChange={(e) => setPricing((p) => ({ ...p, monthly_subscription_pence: Math.round(Number(e.target.value || 0) * 100) }))} />
          </label>
          <label>Service commission (%)
            <input type="number" min="0" max="100" step="0.01" value={(pricing.commission_rate_bps / 100).toFixed(2)} onChange={(e) => setPricing((p) => ({ ...p, commission_rate_bps: Math.round(Number(e.target.value || 0) * 100) }))} />
          </label>
          <label>Free membership period (months)
            <input type="number" min="0" max="24" step="1" value={pricing.subscription_free_months} onChange={(e) => setPricing((p) => ({ ...p, subscription_free_months: Math.max(0, Math.min(24, Math.round(Number(e.target.value || 0)))) }))} />
          </label>
        </div>
        <button className="professional-save-availability" onClick={savePricingSettings} disabled={savingPricing}>
          {savingPricing ? "Saving..." : "Save pricing settings"}
        </button>
        {pricingMessage && <p className="professional-availability-message" role="status">{pricingMessage}</p>}
      </section>

      {error && (
        <p className="havenly-auth-error">{error}</p>
      )}
      {notificationMessage && (
        <p className="professional-availability-message" role="status">{notificationMessage}</p>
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
                      Date and time:{" "}
                      {new Date(booking.preferred_date + "T00:00:00").toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
                      {" · "}{booking.preferred_time?.slice(0, 5) || "Time not specified"}
                    </p>
                    <p>Requested by: {booking.customer_name || "Customer details unavailable"}</p>
                    <p>Customer phone: {booking.customer_phone || "Not provided"}</p>
                    {booking.duration_minutes ? <p>Duration: {booking.duration_minutes / 60} hour(s)</p> : null}
                    {booking.estimated_total_pence != null ? <p>Estimated total: £{(booking.estimated_total_pence / 100).toFixed(2)}</p> : null}
                    <p>Address: {[booking.address, booking.city].filter(Boolean).join(", ") || "Not provided"}</p>
                    <p>Postcode: {booking.postcode || "Not provided"}</p>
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
                      professionals.length === 0
                    }
                    onChange={(event) =>
                      assignProfessional(
                        booking.id,
                        event.target.value
                      )
                    }
                  >
                    <option value="">
                      {professionals.length === 0
                        ? "No approved professionals available"
                        : "Choose a professional"}
                    </option>

                    {professionals.map((professional) => (
                      <option
                        key={professional.id}
                        value={professional.id}
                      >
                        {professional.full_name} — {professional.trade}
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

      <section className="dashboard-section">
        <div className="admin-applications-heading">
          <span className="dashboard-eyebrow">CUSTOMER ACCOUNTS</span>
          <h2>Customer registrations</h2>
          <p>{customers.length} customer accounts currently recorded in Havenly.</p>
        </div>
        {customers.length === 0 ? (
          <div className="dashboard-empty"><h3>No customer accounts found.</h3><p>New customer accounts will appear here once their profiles are created.</p></div>
        ) : (
          <div className="admin-application-list">
            {customers.map((customer) => (
              <article className="admin-application-card" key={customer.id}>
                <div className="admin-application-top">
                  <div className="admin-person-summary">
                    <span className="dashboard-eyebrow">CUSTOMER ACCOUNT</span>
                    <h3>{customer.full_name}</h3>
                    <p className="admin-contact-line"><span>Email</span>{userEmails[customer.id] || "Not available"}</p>
                    <p className="admin-contact-line"><span>Phone</span>{customer.phone}</p>
                  </div>
                  <span className={`admin-application-status ${customer.is_active ? "approved" : "rejected"}`}>{customer.is_active ? "Active" : "Deactivated"}</span>
                </div>
                <div className="admin-card-actions">
                  <button className={customer.is_active ? "admin-reject" : "admin-approve"} disabled={accountUpdating === customer.id} onClick={() => toggleAccountActive(customer.id, customer.is_active, customer.full_name)}>{accountUpdating === customer.id ? "Updating..." : customer.is_active ? "Deactivate account" : "Reactivate account"}</button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="dashboard-section" id="professional-applications">
        <div className="admin-applications-heading">
          <span className="dashboard-eyebrow">
            PROFESSIONAL NETWORK
          </span>

          <h2>Professional applications</h2>

          <p>
            {applications.length} professional applications recorded, including {pending} awaiting approval, {approved} approved and {rejected} rejected.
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

                    <p>{application.trade}</p>
                    <p>Email: {userEmails[application.user_id] || "Not available"}</p>
                    <p>Phone: {application.phone}</p>
                  </div>

                  <span
                    className={`admin-application-status ${application.status}`}
                  >
                    {application.status}
                  </span>
                </div>

                <div className="admin-application-details">
                  <span><strong>Account</strong>{application.is_active === false ? "Deactivated" : "Active"}</span>
                  <span><strong>Postcode</strong>{application.postcode || "Not provided"}</span>
                  <span><strong>Experience</strong>{application.experience || "Not provided"}</span>
                </div>

                <div className="admin-card-actions">
                  <button className={application.is_active === false ? "admin-approve" : "admin-reject"} disabled={accountUpdating === application.user_id} onClick={() => toggleAccountActive(application.user_id, application.is_active !== false, application.full_name || "this professional")}>{accountUpdating === application.user_id ? "Updating..." : application.is_active === false ? "Reactivate account" : "Deactivate account"}</button>
                </div>
                {application.status === "approved" && (
                  <div className="admin-actions">
                    <button
                      className="admin-approve"
                      disabled={notificationSending === application.user_id}
                      onClick={() => resendApprovalEmail(application.user_id)}
                    >
                      {notificationSending === application.user_id
                        ? "Sending email..."
                        : "Resend approval email"}
                    </button>
                  </div>
                )}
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
