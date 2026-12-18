"use client";

import { useState } from "react";
import Link from "next/link";
import { createClient } from "../../lib/supabase/client";

export default function SignupPage() {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("Bengaluru");
  const [address, setAddress] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSignup(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    try {
      const supabase = createClient();
      const { data: signupData, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback?next=%2Flogin%3Fconfirmed%3D1`,
          data: { full_name: name, phone, role: "customer", city, address: address.trim(), country_code: "IN", currency_code: "INR", legal_acceptance: { terms_version: "2026-12-16-v3", accepted_at: new Date().toISOString(), terms_url: "/legal#customer-terms", privacy_notice_version: "2026-12-16-v2" } },
        },
      });

      if (error) throw error;
      setMessage("Registration successful! Please check your email to confirm your account.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Registration failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="customer-signup-page">
      <header className="customer-signup-topbar">
        <Link href="/" className="professional-brand">
          <span className="professional-brand-icon">⌂</span>
          havenly<span>.</span>
        </Link>
        <Link href="/login" className="professional-top-login">
          Already have an account? Sign in
        </Link>
      </header>

      <section className="customer-signup-layout">
        <aside className="customer-signup-story">
          <span className="professional-side-label">WELCOME TO HAVENLY</span>
          <h1>A little more time for the things that feel like <em>home.</em></h1>
          <p>Create your account to compare published hourly rates, request home services and manage every appointment in one place.</p>
          <div className="customer-signup-benefits">
            <div><span>01</span><p>One place for your home service requests</p></div>
            <div><span>02</span><p>Keep track of upcoming and past bookings</p></div>
            <div><span>03</span><p>A simple way to connect with local professionals</p></div>
          </div>
          <div className="customer-signup-location">✦ &nbsp; Launching across 10 cities in Karnataka, India</div>
          <div className="customer-signup-pricing-note"><strong>Pay your professional directly</strong><p>You agree the service price with your chosen professional and pay them directly when the service is provided. Havenly does not collect or hold your service payment. Havenly's commission is paid by the professional and is not an extra charge to you.</p><strong>Clear booking prices</strong><p>Compare each approved professional’s published hourly rate and see an estimated total before sending a booking request. No online payment is taken at this stage.</p><strong>Manage every appointment</strong><p>Track requests, accept or decline proposed changes, request a new time and cancel appointments from your customer dashboard.</p></div>
        </aside>

        <section className="customer-signup-panel">
          <div className="customer-signup-heading">
            <span className="professional-form-kicker">CUSTOMER REGISTRATION</span>
            <h2>Create your account.</h2>
            <p>Just a few details to get started.</p>
          </div>

          <form onSubmit={handleSignup} className="customer-signup-form">
            <div className="customer-signup-field">
              <label htmlFor="customer-name">Full name</label>
              <input id="customer-name" type="text" autoComplete="name" placeholder="Your full name" value={name} onChange={(e) => setName(e.target.value)} required />
            </div>
            <div className="customer-signup-field">
              <label htmlFor="customer-city">City (Karnataka)</label>
              <select id="customer-city" value={city} onChange={(e) => setCity(e.target.value)} required><option value="Bengaluru">Bengaluru</option><option value="Mysuru">Mysuru</option><option value="Mangaluru">Mangaluru</option><option value="Hubballi-Dharwad">Hubballi-Dharwad</option><option value="Belagavi">Belagavi</option><option value="Kalaburagi">Kalaburagi</option><option value="Davangere">Davangere</option><option value="Ballari">Ballari</option><option value="Shivamogga">Shivamogga</option><option value="Tumakuru">Tumakuru</option></select>
            </div>
            <div className="customer-signup-field customer-signup-field-full">
              <label htmlFor="customer-address">Full address</label>
              <input id="customer-address" type="text" autoComplete="street-address" placeholder="House / flat number, street, locality" value={address} onChange={(e) => setAddress(e.target.value)} required />
            </div>
            <div className="customer-signup-field">
              <label htmlFor="customer-phone">Phone number</label>
              <input id="customer-phone" type="tel" autoComplete="tel" placeholder="Your phone number" value={phone} onChange={(e) => setPhone(e.target.value)} required />
            </div>
            <div className="customer-signup-field customer-signup-field-full">
              <label htmlFor="customer-email">Email address</label>
              <input id="customer-email" type="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </div>
            <div className="customer-signup-field customer-signup-field-full">
              <label htmlFor="customer-password">Create a password</label>
              <input id="customer-password" type="password" autoComplete="new-password" minLength={8} placeholder="At least 8 characters" value={password} onChange={(e) => setPassword(e.target.value)} required />
              <small>Use at least 8 characters.</small>
            </div>

            <div className="legal-consent-group">
              <label className="legal-consent">
                <input type="checkbox" name="customer-terms" required />
                <span>I have read and agree to the <Link href="/legal#customer-terms" target="_blank">Customer Terms and Conditions</Link>.</span>
              </label>
              <label className="legal-consent">
                <input type="checkbox" name="customer-privacy" required />
                <span>I acknowledge the <Link href="/legal#privacy" target="_blank">Privacy Notice</Link> and understand how my information is used to provide the service.</span>
              </label>
            </div>

            {message && <p className={message.startsWith("Registration successful") ? "customer-signup-success" : "professional-error-message"} role="status">{message}</p>}

            <button type="submit" className="professional-submit-button" disabled={loading}>
              {loading ? "Creating your account..." : "Create customer account"} <span>→</span>
            </button>
          </form>

          <p className="customer-signup-switch">Are you a service professional? <Link href="/professional-signup">Apply to join Havenly</Link></p>
          <p className="customer-signup-terms">You can review our <Link href="/legal#cancellations">Cancellation Policy</Link> and <Link href="/legal#complaints">Complaints Process</Link> before making a booking.</p>
        </section>
      </section>

      <footer className="professional-page-footer">
        <span>© {new Date().getFullYear()} Havenly Services</span>
        <span>Quality home services. Trusted professionals. On demand.</span>
      </footer>
    </main>
  );
}
