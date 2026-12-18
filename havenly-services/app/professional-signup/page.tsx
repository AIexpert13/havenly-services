
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";


export default function ProfessionalSignupPage() {
  const router = useRouter();
  const [pricing, setPricing] = useState({ setup_fee_pence: 499900, monthly_subscription_pence: 99900, commission_rate_bps: 790, subscription_free_months: 1 });
  useEffect(() => {
    async function loadPricing() {
      const supabase = createClient();
      const { data } = await supabase.from("havenly_pricing_settings")
        .select("setup_fee_pence, monthly_subscription_pence, commission_rate_bps, subscription_free_months")
        .eq("id", true).maybeSingle();
      if (data) setPricing(data);
    }
    loadPricing();
  }, []);

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [smsOptIn, setSmsOptIn] = useState(false);
  const [city, setCity] = useState("Bengaluru");
  const [address, setAddress] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [trade, setTrade] = useState("Cleaning");
  const [postcode, setPostcode] = useState("");
  const [experience, setExperience] = useState("");
  const [walkTypes, setWalkTypes] = useState<string[]>(["Solo walks"]);
  const [walkDuration, setWalkDuration] = useState("30 minutes");
  const [dogSizes, setDogSizes] = useState<string[]>(["Small", "Medium"]);
  const [handlingExperience, setHandlingExperience] = useState("");
  const [reactiveDogs, setReactiveDogs] = useState("No");
  const [windowTypes, setWindowTypes] = useState<string[]>(["External"]);
  const [windowAccess, setWindowAccess] = useState("Ground and first floor");
  const [windowEquipment, setWindowEquipment] = useState("Water-fed pole system");
  const [windowInsurance, setWindowInsurance] = useState("Yes");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  async function handleSignup(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (trade === "Window Cleaning" && windowTypes.length === 0) {
      setError("Select at least one type of window cleaning you offer.");
      return;
    }
    if (trade === "Dog Walking" && (walkTypes.length === 0 || dogSizes.length === 0)) {
      setError("Select at least one walk type and one dog size.");
      return;
    }
    setLoading(true);
    setError("");

    const supabase = createClient();
    const dogWalkingProfile = trade === "Dog Walking" ? {
      walk_types: walkTypes,
      preferred_duration: walkDuration,
      dog_sizes: dogSizes,
      handling_experience: handlingExperience.trim(),
      reactive_dogs: reactiveDogs,
    } : null;
    const windowCleaningProfile = trade === "Window Cleaning" ? {
      cleaning_types: windowTypes,
      access_levels: windowAccess,
      equipment: windowEquipment,
      public_liability_insurance: windowInsurance,
    } : null;
    const applicationExperience = trade === "Dog Walking"
      ? `${experience} | Dog walking profile: ${walkTypes.join(", ")}; ${walkDuration}; dog sizes: ${dogSizes.join(", ")}; handling experience: ${handlingExperience.trim() || "Not provided"}; reactive dogs: ${reactiveDogs}.`
      : trade === "Window Cleaning"
        ? `${experience} | Window cleaning profile: ${windowTypes.join(", ")}; access: ${windowAccess}; equipment: ${windowEquipment}; public liability insurance: ${windowInsurance}.`
        : experience;

    const { data: signupData, error: signupError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/login`,
        data: {
          full_name: fullName,
          phone,
          sms_notifications_opt_in: smsOptIn,
          city,
          address: address.trim(),
          country_code: "IN",
          currency_code: "INR",
          role: "professional",
          trade,
          postcode,
          experience: applicationExperience,
          dog_walking_profile: dogWalkingProfile,
          window_cleaning_profile: windowCleaningProfile,
          legal_acceptance: { terms_version: "2026-12-16-v3", accepted_at: new Date().toISOString(), terms_url: "/legal#professional-terms", privacy_notice_version: "2026-12-16-v2", pricing_accepted: { setup_fee_pence: pricing.setup_fee_pence, monthly_subscription_pence: pricing.monthly_subscription_pence, commission_rate_bps: pricing.commission_rate_bps, subscription_free_months: pricing.subscription_free_months } },
        },
      },
    });

    setLoading(false);

    if (signupError) {
      setError(signupError.message);
      return;
    }

    if (signupData.user?.identities?.length === 0) {
      setError("This email address is already registered. Please sign in instead, or use a different email address.");
      return;
    }

    if (signupData.user?.id) {
      try {
        const notificationResponse = await fetch("/api/notifications/professional-application-submitted", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ userId: signupData.user.id }),
        });
        if (!notificationResponse.ok) console.error("Havenly admin notification failed:", await notificationResponse.text());
      } catch (notificationError) { console.error("Havenly admin notification request failed:", notificationError); }
    }
    router.replace("/login?registered=professional");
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
        <p>₹{(pricing.setup_fee_pence / 100).toFixed(2)} one-off setup, then ₹{(pricing.monthly_subscription_pence / 100).toFixed(2)} per month after your free period.</p>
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
              <strong>Your Havenly professional fees</strong>
              <p>First {pricing.subscription_free_months} {pricing.subscription_free_months === 1 ? "month" : "months"} of membership: free</p>
              <p>One-time setup fee: ₹{(pricing.setup_fee_pence / 100).toFixed(2)}</p>
              <p>Monthly subscription after the free period: ₹{(pricing.monthly_subscription_pence / 100).toFixed(2)}</p>
              <p>Service commission: {(pricing.commission_rate_bps / 100).toFixed(2)}% of the agreed service value</p>
              <small>Customers pay you directly when you provide the service. Havenly does not collect or hold the customer's service payment. You pay Havenly only the agreed commission on the service value, plus the setup fee and monthly subscription shown above. The commission is not an extra charge to the customer. The commission settlement method and timing will be confirmed before you take bookings.</small>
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

                <div className="professional-field">
                  <label>Service category</label>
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
                    <option value="Dog Walking">Dog Walking</option>
                    <option value="Window Cleaning">Window Cleaning</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div className="professional-field">
                  <label>City (Karnataka)</label>
                  <select value={city} onChange={(e) => setCity(e.target.value)} required><option value="Bengaluru">Bengaluru</option><option value="Mysuru">Mysuru</option><option value="Mangaluru">Mangaluru</option><option value="Hubballi-Dharwad">Hubballi-Dharwad</option><option value="Belagavi">Belagavi</option><option value="Kalaburagi">Kalaburagi</option><option value="Davangere">Davangere</option><option value="Ballari">Ballari</option><option value="Shivamogga">Shivamogga</option><option value="Tumakuru">Tumakuru</option></select>
                </div>
                <div className="professional-field professional-field-full">
                  <label>Business / working address</label>
                  <input type="text" autoComplete="street-address" placeholder="Shop / house number, street, locality" value={address} onChange={(e) => setAddress(e.target.value)} required />
                </div>

                <div className="professional-field">
                  <label>Working PIN code</label>
                  <input
                    type="text"
                    placeholder="e.g. 560001"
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

              {trade === "Window Cleaning" && (
                <section className="professional-availability-profile" aria-label="Window cleaning profile details">
                  <div>
                    <span className="professional-card-label">WINDOW CLEANING PROFILE</span>
                    <h3>Show customers what you can take on</h3>
                    <p>Share the types of cleans, access and equipment you can support. These details help customers understand your service and help Havenly review your application.</p>
                  </div>
                  <div className="professional-fields-grid">
                    <fieldset className="professional-field professional-field-full">
                      <legend>Types of window cleaning offered</legend>
                      {["External", "Internal", "Frames and sills", "Conservatories", "Commercial premises"].map((item) => (
                        <label key={item} className="legal-consent"><input type="checkbox" checked={windowTypes.includes(item)} onChange={(event) => setWindowTypes((current) => event.target.checked ? [...current, item] : current.filter((value) => value !== item))} /> <span>{item}</span></label>
                      ))}
                    </fieldset>
                    <label className="professional-field">Typical access supported
                      <select value={windowAccess} onChange={(event) => setWindowAccess(event.target.value)}>
                        <option>Ground floor only</option><option>Ground and first floor</option><option>Up to three storeys</option><option>Commercial / specialist access (details in experience)</option>
                      </select>
                    </label>
                    <label className="professional-field">Equipment used
                      <select value={windowEquipment} onChange={(event) => setWindowEquipment(event.target.value)}>
                        <option>Water-fed pole system</option><option>Traditional squeegee and applicator</option><option>Both water-fed pole and traditional methods</option><option>Other professional equipment</option>
                      </select>
                    </label>
                    <label className="professional-field">Public liability insurance
                      <select value={windowInsurance} onChange={(event) => setWindowInsurance(event.target.value)}>
                        <option>Yes</option><option>No</option><option>Application in progress</option>
                      </select>
                    </label>
                  </div>
                </section>
              )}

              {trade === "Dog Walking" && (
                <section className="professional-availability-profile" aria-label="Dog walking profile details">
                  <div>
                    <span className="professional-card-label">DOG WALKING PROFILE</span>
                    <h3>Tell customers about your walks</h3>
                    <p>These details help Havenly understand the dog-walking services you offer. Your application will be reviewed before your profile is listed.</p>
                  </div>
                  <div className="professional-fields-grid">
                    <fieldset className="professional-field professional-field-full">
                      <legend>Types of walks offered</legend>
                      {["Solo walks", "Group walks", "Puppy walks", "Drop-in visits"].map((item) => (
                        <label key={item} className="legal-consent"><input type="checkbox" checked={walkTypes.includes(item)} onChange={(event) => setWalkTypes((current) => event.target.checked ? [...current, item] : current.filter((value) => value !== item))} /> <span>{item}</span></label>
                      ))}
                    </fieldset>
                    <label className="professional-field">Preferred walk duration
                      <select value={walkDuration} onChange={(event) => setWalkDuration(event.target.value)}>
                        <option>30 minutes</option><option>45 minutes</option><option>60 minutes</option><option>90 minutes</option><option>2 hours</option>
                      </select>
                    </label>
                    <fieldset className="professional-field professional-field-full">
                      <legend>Dog sizes you are comfortable handling</legend>
                      {["Small", "Medium", "Large", "Giant"].map((item) => (
                        <label key={item} className="legal-consent"><input type="checkbox" checked={dogSizes.includes(item)} onChange={(event) => setDogSizes((current) => event.target.checked ? [...current, item] : current.filter((value) => value !== item))} /> <span>{item}</span></label>
                      ))}
                    </fieldset>
                    <label className="professional-field professional-field-full">Dog-handling experience
                      <textarea value={handlingExperience} onChange={(event) => setHandlingExperience(event.target.value)} rows={3} maxLength={1000} placeholder="Describe your experience with different breeds, ages, training needs and group walks." />
                    </label>
                    <label className="professional-field">Are you comfortable walking reactive or nervous dogs?
                      <select value={reactiveDogs} onChange={(event) => setReactiveDogs(event.target.value)}><option>No</option><option>Yes, with suitable assessment</option><option>Yes, experienced</option></select>
                    </label>
                  </div>
                  {(walkTypes.length === 0 || dogSizes.length === 0) && <p className="professional-error-message">Select at least one walk type and one dog size.</p>}
                </section>
              )}

              {error && (
                <div className="professional-error-message">
                  {error}
                </div>
              )}

              <div className="legal-consent-group">
                <label className="legal-consent"><input type="checkbox" name="professional-terms" required /><span>I have read and agree to the <Link href="/legal#professional-terms" target="_blank">Professional Terms and Conditions</Link>, including the fees shown above.</span></label>
                <label className="legal-consent"><input type="checkbox" name="professional-privacy" required /><span>I acknowledge the <Link href="/legal#privacy" target="_blank">Privacy Notice</Link>.</span></label>
                <label className="legal-consent"><input type="checkbox" checked={smsOptIn} onChange={(event) => setSmsOptIn(event.target.checked)} /><span>I agree to receive an SMS from Havenly about my application approval and account access. This is optional and I can change my preference by contacting Havenly.</span></label>
              </div>

              <button
                type="submit"
                className="professional-submit-button"
                disabled={loading}
              >
                {loading ? "Submitting application..." : "Submit application"}
                <span>→</span>
              </button>

              <p className="professional-form-note">Your application will be reviewed before your professional profile is made available. Please ensure the information you provide is accurate.</p>

            </form>

          )}

        </section>

      </section>

      <footer className="professional-page-footer">
        <span>© {new Date().getFullYear()} Havenly Services</span>
        <span><Link href="/legal#professional-terms">Professional terms</Link> · <Link href="/legal#privacy">Privacy</Link> · <Link href="/legal#cookies">Cookies</Link></span>
      </footer>

    </main>
  );
}
