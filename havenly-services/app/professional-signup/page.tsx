
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

const serviceOptions = ["Cleaning", "Plumbing", "Electrical", "Painting", "Handyman", "Gardening"];
const weekdays = [{ key: "monday", label: "Monday" }, { key: "tuesday", label: "Tuesday" }, { key: "wednesday", label: "Wednesday" }, { key: "thursday", label: "Thursday" }, { key: "friday", label: "Friday" }, { key: "saturday", label: "Saturday" }, { key: "sunday", label: "Sunday" }];
type DayAvailability = { enabled: boolean; start: string; end: string };

export default function ProfessionalSignupPage() {
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [services, setServices] = useState<string[]>(["Cleaning"]);
  const [availability, setAvailability] = useState<Record<string, DayAvailability>>(
    Object.fromEntries(weekdays.map((day) => [day.key, { enabled: false, start: "09:00", end: "17:00" }]))
  );
  const [postcode, setPostcode] = useState("");
  const [experience, setExperience] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [pricing, setPricing] = useState({ setup_fee_pence: 2499, monthly_subscription_pence: 999, commission_rate_bps: 799, subscription_free_months: 1 });

  useEffect(() => {
    async function loadPricing() {
      const supabase = createClient();
      const { data } = await supabase.from("havenly_pricing_settings").select("setup_fee_pence, monthly_subscription_pence, commission_rate_bps, subscription_free_months").eq("id", true).maybeSingle();
      if (data) setPricing(data);
    }
    loadPricing();
  }, []);

  async function handleSignup(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    const selectedDays = weekdays.filter((day) => availability[day.key]?.enabled);
    if (services.length === 0) { setError("Please select at least one service you provide."); return; }
    if (selectedDays.length === 0) { setError("Please select at least one day when you are available."); return; }
    if (selectedDays.some((day) => availability[day.key].start >= availability[day.key].end)) {
      setError("For each selected day, the finishing time must be later than the start time."); return;
    }
    setLoading(true);

    const supabase = createClient();

    const { error: signupError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/login`,
        data: {
          full_name: fullName,
          phone,
          role: "professional",
          trade: services[0],
          services,
          postcode,
          experience,
          availability: Object.fromEntries(selectedDays.map((day) => [day.key, { start: availability[day.key].start, end: availability[day.key].end }])),
        },
      },
    });

    setLoading(false);

    if (signupError) {
      setError(signupError.message);
      return;
    }

    setSuccess(true);
  }

  return (
    <main className="havenly-professional-page">

      <header className="professional-topbar">
        <Link href="/" className="professional-brand">
          <span className="professional-brand-icon">⌂</span>
          havenly<span>.</span>
        </Link>

        <Link href="/login" className="professional-top-login">
          Already registered? Sign in
        </Link>
      </header>

      <section className="professional-offer-banner" aria-label="Professional introductory offer">
        <span className="professional-offer-tag">INTRODUCTORY OFFER</span>
        <strong>{pricing.subscription_free_months} {pricing.subscription_free_months === 1 ? "month" : "months"} free. Cancel anytime.</strong>
        <p>£{(pricing.setup_fee_pence / 100).toFixed(2)} one-off setup, then £{(pricing.monthly_subscription_pence / 100).toFixed(2)} per month after your free period. No long-term commitment.</p>
      </section>

      <section className="professional-layout">

        <aside className="professional-side-panel">
          <span className="professional-side-label">
            THE HAVENLY NETWORK
          </span>

          <h1>
            Great work deserves
            <span> great opportunities.</span>
          </h1>

          <p>
            Join our growing network of home service professionals
            and connect with customers looking for quality,
            reliable service.
          </p>

          <div className="professional-benefits">

            <div>
              <span>01</span>
              <p>Build your professional presence</p>
            </div>

            <div>
              <span>02</span>
              <p>Connect with local customers</p>
            </div>

            <div>
              <span>03</span>
              <p>Grow your service business</p>
            </div>

          </div>

          <div className="professional-side-footer">
            QUALITY HOME SERVICES. TRUSTED PROFESSIONALS.
          </div>
        </aside>

        <section className="professional-form-panel">

          <div className="professional-form-heading">
            <span className="professional-form-kicker">
              PROFESSIONAL REGISTRATION
            </span>

            <h2>Join Havenly.</h2>

            <p>
              Tell us a little about yourself and your business.
            </p>
            <div className="professional-pricing-notice">
              <strong>Your introductory Havenly offer</strong>
              <p>First {pricing.subscription_free_months} {pricing.subscription_free_months === 1 ? "month" : "months"} of membership: free</p>
              <p>One-off setup fee: £{(pricing.setup_fee_pence / 100).toFixed(2)} (charged when you activate membership)</p>
              <p>Monthly membership after the free period: £{(pricing.monthly_subscription_pence / 100).toFixed(2)}</p>
              <p>Service commission: {(pricing.commission_rate_bps / 100).toFixed(2)}% of each booking</p>
              <small>Cancel anytime. Commission is deducted from your service earnings. Final charges are shown before you subscribe.</small>
            </div>
          </div>

          {success ? (

            <div className="professional-success-panel">
              <div className="professional-success-mark">✓</div>

              <h2>Application received.</h2>

              <p>
                Thank you for applying to join Havenly.
                Please check your email to confirm your account.
                Our team will review your application.
              </p>

              <Link href="/login" className="professional-submit-button">
                Continue to login
              </Link>
            </div>

          ) : (

            <form onSubmit={handleSignup} className="professional-form">

              <div className="professional-form-section-title">
                <span>01</span>
                <h3>Personal information</h3>
              </div>

              <div className="professional-fields-grid">

                <div className="professional-field">
                  <label>Full name</label>
                  <input
                    type="text"
                    placeholder="Your full name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    required
                  />
                </div>

                <div className="professional-field">
                  <label>Phone number</label>
                  <input
                    type="tel"
                    placeholder="Your phone number"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    required
                  />
                </div>

                <div className="professional-field professional-field-full">
                  <label>Email address</label>
                  <input
                    type="email"
                    placeholder="Enter your real email address"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>

                <div className="professional-field professional-field-full">
                  <label>Password</label>
                  <input
                    type="password"
                    placeholder="Create a password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    minLength={6}
                    required
                  />
                  <small>Use at least 6 characters.</small>
                </div>

              </div>

              <div className="professional-form-section-title professional-second-section">
                <span>02</span>
                <h3>Professional information</h3>
              </div>

              <div className="professional-fields-grid">

                <div className="professional-field professional-field-full">
                  <label>Services you provide</label>
                  <p className="professional-field-help">Select every service you are qualified and happy to take bookings for.</p>
                  <div className="professional-service-options">
                    {serviceOptions.map((item) => (
                      <label className="professional-service-option" key={item}>
                        <input type="checkbox" checked={services.includes(item)} onChange={(event) => setServices((current) => event.target.checked ? [...current, item] : current.filter((service) => service !== item))} />
                        <span>{item}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div className="professional-field">
                  <label>Working postcode</label>
                  <input
                    type="text"
                    placeholder="e.g. MK40 1AA"
                    value={postcode}
                    onChange={(e) => setPostcode(e.target.value)}
                    required
                  />
                </div>

                <div className="professional-field professional-field-full">
                  <label>Professional experience</label>
                  <select
                    value={experience}
                    onChange={(e) => setExperience(e.target.value)}
                    required
                  >
                    <option value="">Select your experience</option>
                    <option value="Less than 1 year">Less than 1 year</option>
                    <option value="1-2 years">1–2 years</option>
                    <option value="3-5 years">3–5 years</option>
                    <option value="5-10 years">5–10 years</option>
                    <option value="10+ years">10+ years</option>
                  </select>
                </div>

              </div>

              <div className="professional-form-section-title professional-second-section">
                <span>03</span>
                <h3>Your weekly availability</h3>
              </div>
              <p className="professional-field-help">Choose the days you can accept appointments and set your usual working hours for each day. You can update your availability later.</p>
              <div className="professional-availability-list">
                {weekdays.map((day) => (
                  <div className={"professional-availability-row " + (availability[day.key].enabled ? "is-enabled" : "")} key={day.key}>
                    <label className="professional-availability-day">
                      <input type="checkbox" checked={availability[day.key].enabled} onChange={(event) => setAvailability((current) => ({ ...current, [day.key]: { ...current[day.key], enabled: event.target.checked } }))} />
                      <span>{day.label}</span>
                    </label>
                    <div className="professional-availability-times">
                      <label><span>From</span><input aria-label={day.label + " start time"} type="time" value={availability[day.key].start} disabled={!availability[day.key].enabled} onChange={(event) => setAvailability((current) => ({ ...current, [day.key]: { ...current[day.key], start: event.target.value } }))} /></label>
                      <label><span>To</span><input aria-label={day.label + " end time"} type="time" value={availability[day.key].end} disabled={!availability[day.key].enabled} onChange={(event) => setAvailability((current) => ({ ...current, [day.key]: { ...current[day.key], end: event.target.value } }))} /></label>
                    </div>
                  </div>
                ))}
              </div>

              {error && (
                <div className="professional-error-message">
                  {error}
                </div>
              )}

              <button
                type="submit"
                className="professional-submit-button"
                disabled={loading}
              >
                {loading ? "Submitting application..." : "Submit application"}
                <span>→</span>
              </button>

              <p className="professional-form-note">
                By registering, you agree to be contacted by Havenly
                regarding your professional application.
              </p>

            </form>

          )}

        </section>

      </section>

      <footer className="professional-page-footer">
        <span>© 2026 Havenly Services</span>
        <span>Bedford, United Kingdom</span>
      </footer>

    </main>
  );
}
