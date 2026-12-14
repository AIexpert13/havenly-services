
"use client";

import { useState, type FormEvent } from "react";
import { createClient } from "../../lib/supabase/client";

function HavenlyLogo() {
  return (
    <a href="/" className="havenly-logo" aria-label="Havenly home">
      <span className="havenly-logo-mark">
        <svg viewBox="0 0 40 40" fill="none" aria-hidden="true">
          <path
            d="M5 19L20 7L35 19"
            stroke="#D9BD83"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M10 17V32H30V17"
            stroke="white"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M17 32V23H23V32"
            stroke="#D9BD83"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      <span className="havenly-logo-name">
        havenly<span>.</span>
      </span>
    </a>
  );
}

export default function ProfessionalSignupPage() {
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [trade, setTrade] = useState("");
  const [postcode, setPostcode] = useState("");
  const [experience, setExperience] = useState("");
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSignup(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage("");
    setSuccess(false);
    setLoading(true);

    try {
      const supabase = createClient();

      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/login`,
          data: {
            full_name: fullName,
            phone,
            role: "professional",
            trade,
            postcode,
            experience,
          },
        },
      });

      if (error) throw error;

      setSuccess(true);
      setMessage(
        "Your application has been submitted successfully. Please check your email to confirm your account. Your professional application is pending approval."
      );
    } catch (error) {
      setSuccess(false);
      setMessage(
        error instanceof Error
          ? error.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="havenly-page">
      <header className="havenly-header">
        <div className="havenly-header-inner">
          <HavenlyLogo />
          <a href="/login" className="havenly-header-link">
            Already registered? Sign in →
          </a>
        </div>
      </header>

      <main className="havenly-main">
        <section className="havenly-intro">
          <span className="havenly-eyebrow">
            The Havenly Professional Network
          </span>

          <h1>
            Your skills.
            <br />
            Your business.
            <br />
            <span>More opportunities.</span>
          </h1>

          <p>
            Join a growing network of home service professionals. Connect
            with customers who value quality, reliability and trusted
            workmanship.
          </p>

          <div className="havenly-benefits">
            <div className="havenly-benefit">
              <div className="havenly-benefit-icon">✦</div>
              <div>
                <h3>Grow your business</h3>
                <p>
                  Introduce your services to customers looking for help
                  in their local area.
                </p>
              </div>
            </div>

            <div className="havenly-benefit">
              <div className="havenly-benefit-icon">⌂</div>
              <div>
                <h3>Join a trusted network</h3>
                <p>
                  Professional applications are reviewed before approval.
                </p>
              </div>
            </div>

            <div className="havenly-benefit">
              <div className="havenly-benefit-icon">✓</div>
              <div>
                <h3>Simple application</h3>
                <p>
                  Tell us about your trade, experience and working area.
                </p>
              </div>
            </div>
          </div>

          <div className="havenly-tagline">
            Quality home services. Trusted professionals. On demand.
          </div>
        </section>

        <section className="havenly-form-card">
          <div className="havenly-form-heading">
            <small>Become a Havenly professional</small>
            <h2>Let's get to know you.</h2>
            <p>
              Complete the details below to apply to join our professional
              network.
            </p>
          </div>

          <form onSubmit={handleSignup} className="havenly-form">
            <div className="havenly-field">
              <label htmlFor="fullName">Full name</label>
              <input
                id="fullName"
                required
                autoComplete="name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Enter your full name"
              />
            </div>

            <div className="havenly-field">
              <label htmlFor="phone">Phone number</label>
              <input
                id="phone"
                required
                type="tel"
                autoComplete="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Enter your phone number"
              />
            </div>

            <div className="havenly-field">
              <label htmlFor="email">Email address</label>
              <input
                id="email"
                required
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
              />
            </div>

            <div className="havenly-field">
              <label htmlFor="password">Create password</label>
              <input
                id="password"
                required
                type="password"
                minLength={8}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 8 characters"
              />
            </div>

            <div className="havenly-section-label">
              Your professional details
            </div>

            <div className="havenly-field">
              <label htmlFor="trade">Trade or service</label>
              <select
                id="trade"
                required
                value={trade}
                onChange={(e) => setTrade(e.target.value)}
              >
                <option value="">Select your main service</option>
                <option value="Plumbing">Plumbing</option>
                <option value="Electrical">Electrical</option>
                <option value="Cleaning">Cleaning</option>
                <option value="Gardening">Gardening</option>
                <option value="Painting and Decorating">
                  Painting and Decorating
                </option>
                <option value="Carpentry">Carpentry</option>
                <option value="Handyman">Handyman</option>
                <option value="Appliance Repair">Appliance Repair</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div className="havenly-field">
              <label htmlFor="postcode">Working postcode</label>
              <input
                id="postcode"
                required
                autoComplete="postal-code"
                value={postcode}
                onChange={(e) => setPostcode(e.target.value)}
                placeholder="e.g. MK40 1AA"
              />
            </div>

            <div className="havenly-field">
              <label htmlFor="experience">Years of experience</label>
              <select
                id="experience"
                required
                value={experience}
                onChange={(e) => setExperience(e.target.value)}
              >
                <option value="">Select your experience</option>
                <option value="Less than 1 year">Less than 1 year</option>
                <option value="1-2 years">1–2 years</option>
                <option value="3-5 years">3–5 years</option>
                <option value="6-10 years">6–10 years</option>
                <option value="10+ years">10+ years</option>
              </select>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="havenly-submit"
            >
              {loading ? "Submitting application..." : "Submit application →"}
            </button>

            {message && (
              <div
                role="status"
                className={`havenly-message ${
                  success ? "success" : "error"
                }`}
              >
                {message}
              </div>
            )}

            <p className="havenly-terms">
              By submitting your application, you agree to be contacted
              about your registration. All professional applications are
              subject to approval.
            </p>
          </form>
        </section>
      </main>

      <footer className="havenly-footer">
        © {new Date().getFullYear()} <strong>Havenly Services</strong>.
        All rights reserved.
      </footer>
    </div>
  );
}
