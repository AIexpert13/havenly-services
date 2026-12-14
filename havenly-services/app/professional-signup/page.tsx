
"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function ProfessionalSignupPage() {
  const router = useRouter();

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [trade, setTrade] = useState("Cleaning");
  const [postcode, setPostcode] = useState("");
  const [experience, setExperience] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  async function handleSignup(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError("");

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
          trade,
          postcode,
          experience,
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
    <main className="havenly-auth-page">
      <div className="professional-signup-wrapper">

        <Link href="/" className="professional-back-link">
          ← Back to Havenly
        </Link>

        <div className="professional-signup-card">

          <Link href="/" className="havenly-logo">
            <span className="havenly-logo-icon">⌂</span>
            havenly.
          </Link>

          {success ? (
            <div className="professional-success">
              <div className="professional-success-icon">✓</div>

              <span className="dashboard-eyebrow">
                APPLICATION RECEIVED
              </span>

              <h1>Thank you for applying.</h1>

              <p>
                We've received your professional registration.
                Please check your email to confirm your account.
                Your application will be reviewed by our team.
              </p>

              <Link href="/login" className="professional-submit">
                Go to login
              </Link>
            </div>
          ) : (
            <>
              <span className="dashboard-eyebrow">
                JOIN OUR PROFESSIONAL NETWORK
              </span>

              <h1>Grow your business with Havenly.</h1>

              <p className="professional-intro">
                Connect with customers looking for trusted
                home service professionals in Bedford.
              </p>

              <form
                className="professional-signup-form"
                onSubmit={handleSignup}
              >
                <div className="professional-form-section">
                  <h2>Personal details</h2>

                  <label>Full name</label>
                  <input
                    type="text"
                    placeholder="Your full name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    required
                  />

                  <label>Phone number</label>
                  <input
                    type="tel"
                    placeholder="Your contact number"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    required
                  />

                  <label>Email address</label>
                  <input
                    type="email"
                    placeholder="Your real email address"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />

                  <label>Password</label>
                  <input
                    type="password"
                    placeholder="Create a password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    minLength={6}
                    required
                  />
                </div>

                <div className="professional-form-section">
                  <h2>Professional details</h2>

                  <label>Your trade</label>
                  <select
                    value={trade}
                    onChange={(e) => setTrade(e.target.value)}
                    required
                  >
                    <option value="Cleaning">Cleaning</option>
                    <option value="Plumbing">Plumbing</option>
                    <option value="Electrical">Electrical</option>
                    <option value="Painting">Painting</option>
                    <option value="Handyman">Handyman</option>
                    <option value="Gardening">Gardening</option>
                    <option value="Other">Other</option>
                  </select>

                  <label>Postcode</label>
                  <input
                    type="text"
                    placeholder="Your working postcode"
                    value={postcode}
                    onChange={(e) => setPostcode(e.target.value)}
                    required
                  />

                  <label>Experience</label>
                  <select
                    value={experience}
                    onChange={(e) => setExperience(e.target.value)}
                    required
                  >
                    <option value="">Select experience</option>
                    <option value="Less than 1 year">Less than 1 year</option>
                    <option value="1-2 years">1–2 years</option>
                    <option value="3-5 years">3–5 years</option>
                    <option value="5-10 years">5–10 years</option>
                    <option value="10+ years">10+ years</option>
                  </select>
                </div>

                {error && (
                  <p className="professional-form-error">{error}</p>
                )}

                <button
                  type="submit"
                  className="professional-submit"
                  disabled={loading}
                >
                  {loading ? "Submitting..." : "Submit application"}
                </button>

                <p className="professional-terms">
                  By registering, you agree to be contacted by
                  Havenly regarding your professional application.
                </p>
              </form>

              <p className="professional-login">
                Already registered? <Link href="/login">Sign in</Link>
              </p>
            </>
          )}

        </div>
      </div>
    </main>
  );
}
