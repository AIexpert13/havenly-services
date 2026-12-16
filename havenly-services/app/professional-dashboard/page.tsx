
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  BriefcaseBusiness,
  CalendarDays,
  CheckCircle2,
  Clock3,
  LogOut,
  MapPin,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import AppointmentManager from "@/components/AppointmentManager";

const dashboardWeekdays = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];
type AvailabilityDraft = Record<string, { enabled: boolean; start: string; end: string }>;

type Application = {
  trade: string | null;
  services: string[] | null;
  availability: Record<string, { start: string; end: string }> | null;
  hourly_rates: Record<string, number> | null;
  admin_rate_overrides: Record<string, number> | null;
  postcode: string | null;
  experience: string | null;
  status: string | null;
};

export default function ProfessionalDashboard() {
  const router = useRouter();
  const [name, setName] = useState("Professional");
  const [email, setEmail] = useState("");
  const [application, setApplication] = useState<Application | null>(null);
  const [availabilityDraft, setAvailabilityDraft] = useState<AvailabilityDraft>({});
  const [savingAvailability, setSavingAvailability] = useState(false);
  const [availabilityMessage, setAvailabilityMessage] = useState("");
  const [hourlyRates, setHourlyRates] = useState<Record<string, string>>({});
  const [savingRates, setSavingRates] = useState(false);
  const [ratesMessage, setRatesMessage] = useState("");
  const [platformPricing, setPlatformPricing] = useState({ setup_fee_pence: 2499, monthly_subscription_pence: 999, commission_rate_bps: 799, subscription_free_months: 1 });
  const [subscriptionStatus, setSubscriptionStatus] = useState("not_started");
  const [billingBusy, setBillingBusy] = useState(false);
  const [billingMessage, setBillingMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    async function loadDashboard() {
      const supabase = createClient();
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        router.replace("/login");
        return;
      }

      setEmail(user.email || "");

      const { data: profile } = await supabase
        .from("profiles")
        .select("full_name, role")
        .eq("id", user.id)
        .single();

      if (!profile || profile.role !== "professional") {
        router.replace("/dashboard");
        return;
      }

      setName(profile.full_name || "Professional");
      const { data: pricingData } = await supabase.from("havenly_pricing_settings").select("setup_fee_pence, monthly_subscription_pence, commission_rate_bps, subscription_free_months").eq("id", true).maybeSingle();
      if (pricingData) setPlatformPricing(pricingData);
      const { data: subscriptionData } = await supabase.from("professional_subscriptions").select("status").eq("professional_id", user.id).maybeSingle();
      if (subscriptionData?.status) setSubscriptionStatus(subscriptionData.status);

      const { data: applicationData } = await supabase
        .from("professional_applications")
        .select("trade, services, availability, hourly_rates, admin_rate_overrides, postcode, experience, status")
        .eq("user_id", user.id)
        .maybeSingle();

      setApplication(applicationData);
      setHourlyRates(Object.fromEntries((applicationData?.services || []).map((service: string) => [service, applicationData?.hourly_rates?.[service] ? (applicationData.hourly_rates[service] / 100).toFixed(2) : ""])));
      setAvailabilityDraft(Object.fromEntries(dashboardWeekdays.map((day) => [
        day,
        {
          enabled: Boolean(applicationData?.availability?.[day]),
          start: applicationData?.availability?.[day]?.start || "09:00",
          end: applicationData?.availability?.[day]?.end || "17:00",
        },
      ])));
      setLoading(false);
    }

    loadDashboard();
  }, [router]);

  async function saveAvailability() {
    setAvailabilityMessage("");
    const selectedDays = dashboardWeekdays.filter((day) => availabilityDraft[day]?.enabled);
    if (selectedDays.length === 0) {
      setAvailabilityMessage("Select at least one day when you are available.");
      return;
    }
    if (selectedDays.some((day) => availabilityDraft[day].start >= availabilityDraft[day].end)) {
      setAvailabilityMessage("Each finishing time must be later than its start time.");
      return;
    }

    setSavingAvailability(true);
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      setAvailabilityMessage("Please sign in again to update your availability.");
      setSavingAvailability(false);
      return;
    }

    const nextAvailability = Object.fromEntries(selectedDays.map((day) => [
      day,
      { start: availabilityDraft[day].start, end: availabilityDraft[day].end },
    ]));
    const { data: savedApplication, error: saveError } = await supabase
      .from("professional_applications")
      .update({ availability: nextAvailability })
      .eq("user_id", user.id)
      .select("availability")
      .maybeSingle();

    if (saveError) {
      console.error("Havenly availability save failed:", {
        code: saveError.code,
        message: saveError.message,
        details: saveError.details,
        hint: saveError.hint,
      });
      setAvailabilityMessage(
        saveError.message.includes("permission") || saveError.code === "42501"
          ? "Your availability could not be saved because your account does not have permission. Please contact Havenly support."
          : `We couldn't save your availability: ${saveError.message}`
      );
    } else if (!savedApplication) {
      console.error("Havenly availability update affected no rows. Check the professional_applications UPDATE policy and user_id.");
      setAvailabilityMessage(
        "No profile was updated. Please sign out and back in, then try again. If this continues, the Supabase availability update policy needs checking."
      );
    } else {
      const persistedAvailability = savedApplication.availability || {};
      setApplication((current) => current ? { ...current, availability: persistedAvailability } : current);
      setAvailabilityDraft(Object.fromEntries(dashboardWeekdays.map((day) => [
        day,
        {
          enabled: Boolean(persistedAvailability[day]),
          start: persistedAvailability[day]?.start || "09:00",
          end: persistedAvailability[day]?.end || "17:00",
        },
      ])));
      setAvailabilityMessage("Availability saved and confirmed. Customers can now see the days and hours you selected.");
    }
    setSavingAvailability(false);
  }

  async function saveRates() {
    setRatesMessage("");
    const serviceList = application?.services || (application?.trade ? [application.trade] : []);
    const invalid = serviceList.find((service) => !hourlyRates[service] || !Number.isFinite(Number(hourlyRates[service])) || Number(hourlyRates[service]) <= 0);
    if (invalid) {
      setRatesMessage("Enter a valid hourly rate for each service you offer.");
      return;
    }
    setSavingRates(true);
    const nextRates = Object.fromEntries(serviceList.map((service) => [service, Math.round(Number(hourlyRates[service]) * 100)]));
    const supabase = createClient();
    const { data: saved, error: saveError } = await supabase
      .from("professional_applications")
      .update({ hourly_rates: nextRates })
      .eq("user_id", (await supabase.auth.getUser()).data.user?.id)
      .select("hourly_rates")
      .maybeSingle();
    if (saveError || !saved) {
      setRatesMessage(saveError?.message || "Your rates could not be saved. Please check your account permissions.");
    } else {
      setApplication((current) => current ? { ...current, hourly_rates: saved.hourly_rates } : current);
      setRatesMessage("Your hourly rates have been saved.");
    }
    setSavingRates(false);
  }

  async function handleBilling() {
    setBillingBusy(true);
    setBillingMessage("");
    try {
      const hasBillingAccount = ["active", "trialing", "past_due", "unpaid", "incomplete", "paused"].includes(subscriptionStatus);
      const endpoint = hasBillingAccount ? "/api/stripe/billing/portal" : "/api/stripe/billing/checkout";
      const response = await fetch(endpoint, { method: "POST" });
      const result = await response.json();
      if (!response.ok || !result.url) throw new Error(result.error || "Unable to open billing.");
      window.location.href = result.url;
    } catch (error) {
      setBillingMessage(error instanceof Error ? error.message : "Unable to open billing.");
      setBillingBusy(false);
    }
  }

  async function handleSignOut() {
    setSigningOut(true);
    const supabase = createClient();
    await supabase.auth.signOut();
    router.replace("/login");
  }

  if (loading) {
    return (
      <main className="professional-dashboard-loading">
        <div className="professional-loading-mark">h.</div>
        <p>Preparing your professional dashboard...</p>
      </main>
    );
  }

  const status = application?.status || "pending";
  const approved = status === "approved";

  return (
    <main className="professional-dashboard-page">
      <header className="professional-topbar">
        <Link href="/" className="professional-brand">
          <span className="professional-brand-icon">h.</span>
          <span>havenly<span className="professional-brand-dot">.</span></span>
        </Link>

        <div className="professional-topbar-actions">
          <span className="professional-account-label">
            Professional account
          </span>
          <button
            className="professional-signout"
            onClick={handleSignOut}
            disabled={signingOut}
          >
            <LogOut size={16} />
            {signingOut ? "Signing out..." : "Sign out"}
          </button>
        </div>
      </header>

      <div className="professional-dashboard-container">
        <section className="professional-offer-banner professional-dashboard-offer" aria-label="Professional membership offer">
          <span className="professional-offer-tag">HAVENLY MEMBERSHIP</span>
          <strong>{platformPricing.subscription_free_months} {platformPricing.subscription_free_months === 1 ? "month" : "months"} free. Cancel anytime.</strong>
          <p>£{(platformPricing.setup_fee_pence / 100).toFixed(2)} one-off setup, then £{(platformPricing.monthly_subscription_pence / 100).toFixed(2)} per month. Service commission: {(platformPricing.commission_rate_bps / 100).toFixed(2)}%.</p>
          {approved && <button type="button" className="professional-offer-button" onClick={handleBilling} disabled={billingBusy}>{billingBusy ? "Opening billing..." : ["active", "trialing", "past_due", "unpaid", "incomplete", "paused"].includes(subscriptionStatus) ? "Manage membership and cancel" : "Start membership"}</button>}
          {billingMessage && <p className="professional-billing-message">{billingMessage}</p>}
        </section>

        <section className="professional-welcome">
          <div className="professional-welcome-content">
            <span className="professional-eyebrow">
              HAVENLY PROFESSIONAL PORTAL
            </span>
            <h1>Welcome back, {name.split(" ")[0]}.</h1>
            <p>
              Your professional space is ready. Manage your profile and
              keep track of your Havenly application here.
            </p>
          </div>
          <div className="professional-welcome-icon">
            <BriefcaseBusiness size={42} strokeWidth={1.3} />
          </div>
        </section>

        <section className="professional-status-card">
          <div className="professional-status-icon">
            {approved ? (
              <CheckCircle2 size={25} />
            ) : (
              <Clock3 size={25} />
            )}
          </div>

          <div className="professional-status-copy">
            <span className="professional-card-label">
              APPLICATION STATUS
            </span>
            <h2>
              {approved
                ? "Your application is approved"
                : status === "rejected"
                  ? "Application not approved"
                  : "Your application is under review"}
            </h2>
            <p>
              {approved
                ? "Your professional application has been approved by the Havenly team."
                : status === "rejected"
                  ? "Please contact the Havenly team if you need further information."
                  : "Thank you for applying. Our team will review your details and update your application."}
            </p>
          </div>

          <span
            className={`professional-status-pill professional-status-${status}`}
          >
            {status}
          </span>
        </section>

        <section className="professional-section-heading">
          <div>
            <span className="professional-card-label">YOUR ACCOUNT</span>
            <h2>Professional profile</h2>
            <p>Your registered details and service information.</p>
          </div>
        </section>

        <section className="professional-profile-grid">
          <div className="professional-info-card">
            <div className="professional-info-icon">
              <UserRound size={21} />
            </div>
            <span className="professional-card-label">FULL NAME</span>
            <strong>{name}</strong>
          </div>

          <div className="professional-info-card">
            <div className="professional-info-icon">
              <BriefcaseBusiness size={21} />
            </div>
            <span className="professional-card-label">SERVICE TRADE</span>
            <strong>{application?.services?.length ? application.services.join(", ") : application?.trade || "Not provided"}</strong>
          </div>

          <div className="professional-info-card">
            <div className="professional-info-icon">
              <MapPin size={21} />
            </div>
            <span className="professional-card-label">SERVICE AREA</span>
            <strong>{application?.postcode || "Not provided"}</strong>
          </div>

          <div className="professional-info-card">
            <div className="professional-info-icon">
              <CalendarDays size={21} />
            </div>
            <span className="professional-card-label">EXPERIENCE</span>
            <strong>{application?.experience || "Not provided"}</strong>
          </div>
        </section>

        <section className="professional-availability-profile">
          <div>
            <span className="professional-card-label">WEEKLY AVAILABILITY</span>
            <h2>When customers can book you</h2>
            <p>Keep your usual working days and hours up to date. Customers will only see you for services and times listed here.</p>
          </div>
          <div className="professional-availability-list">
            {dashboardWeekdays.map((day) => (
              <div className={"professional-availability-row " + (availabilityDraft[day]?.enabled ? "is-enabled" : "")} key={day}>
                <label className="professional-availability-day">
                  <input type="checkbox" checked={Boolean(availabilityDraft[day]?.enabled)} onChange={(event) => setAvailabilityDraft((current) => ({
                    ...current,
                    [day]: { ...(current[day] || { start: "09:00", end: "17:00" }), enabled: event.target.checked },
                  }))} />
                  <span>{day.charAt(0).toUpperCase() + day.slice(1)}</span>
                </label>
                <div className="professional-availability-times">
                  <label><span>From</span><input type="time" value={availabilityDraft[day]?.start || "09:00"} disabled={!availabilityDraft[day]?.enabled} onChange={(event) => setAvailabilityDraft((current) => ({ ...current, [day]: { ...current[day], start: event.target.value } }))} /></label>
                  <label><span>To</span><input type="time" value={availabilityDraft[day]?.end || "17:00"} disabled={!availabilityDraft[day]?.enabled} onChange={(event) => setAvailabilityDraft((current) => ({ ...current, [day]: { ...current[day], end: event.target.value } }))} /></label>
                </div>
              </div>
            ))}
          </div>
          {availabilityMessage && <p className="professional-availability-message">{availabilityMessage}</p>}
          <button type="button" className="professional-save-availability" onClick={saveAvailability} disabled={savingAvailability}>
            {savingAvailability ? "Saving..." : "Save availability"}
          </button>
        </section>

        <section className="professional-availability-profile">
          <div>
            <span className="professional-card-label">YOUR SERVICE PRICING</span>
            <h2>Set your hourly rates</h2>
            <p>Set the hourly price customers will see for each service. Havenly deducts its commission from your service earnings. Current platform charges: £{(platformPricing.setup_fee_pence / 100).toFixed(2)} one-off setup, {platformPricing.subscription_free_months} {platformPricing.subscription_free_months === 1 ? "month" : "months"} free, then £{(platformPricing.monthly_subscription_pence / 100).toFixed(2)} per month and {(platformPricing.commission_rate_bps / 100).toFixed(2)}% commission. You can cancel anytime through membership billing.</p>
          </div>
          <div className="professional-fields-grid">
<p className="professional-field-help">Your estimated earnings after Havenly commission, before any payment processing fees, are shown below for each rate.</p>
            {(application?.services || (application?.trade ? [application.trade] : [])).map((service) => (
              <label className="professional-field" key={service}>
                {service} hourly rate (£)
                <input type="number" min="1" step="0.50" value={hourlyRates[service] || ""} onChange={(event) => setHourlyRates((current) => ({ ...current, [service]: event.target.value }))} placeholder="e.g. 30.00" />
                {hourlyRates[service] && Number(hourlyRates[service]) > 0 && <small>Your rate after commission: £{(Number(hourlyRates[service]) * (1 - platformPricing.commission_rate_bps / 10000)).toFixed(2)} per hour</small>}
                {application?.admin_rate_overrides?.[service] && <small>Admin override active. Customers are charged £{(application.admin_rate_overrides[service] / 100).toFixed(2)} per hour. Your estimated earnings after commission: £{((application.admin_rate_overrides[service] / 100) * (1 - platformPricing.commission_rate_bps / 10000)).toFixed(2)} per hour. Your saved rate remains below and will apply if the override is removed.</small>}
              </label>
            ))}
          </div>
          {ratesMessage && <p className="professional-availability-message">{ratesMessage}</p>}
          <button type="button" className="professional-save-availability" onClick={saveRates} disabled={savingRates || !approved}>
            {savingRates ? "Saving rates..." : "Save hourly rates"}
          </button>
          {!approved && <p>Your rates can be saved once your application is approved.</p>}
        </section>

        <AppointmentManager role="professional" />

        <footer className="professional-dashboard-footer">
          <span>havenly<span className="professional-brand-dot">.</span></span>
          <p>Quality home services. Trusted professionals. On demand.</p>
        </footer>
      </div>
    </main>
  );
}
