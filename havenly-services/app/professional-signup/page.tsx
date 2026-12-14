
"use client";

import { useState } from "react";
import { createClient } from "../../lib/supabase/client";

export default function ProfessionalSignupPage() {
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [trade, setTrade] = useState("");
  const [postcode, setPostcode] = useState("");
  const [experience, setExperience] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSignup(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage("");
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

      setMessage(
        "Application submitted successfully! Please check your email to confirm your account. Your professional application is pending approval."
      );
    } catch (error) {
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
    <main className="min-h-screen bg-gray-50 px-4 py-12">
      <div className="mx-auto max-w-xl rounded-2xl bg-white p-8 shadow-sm">
        <h1 className="mb-2 text-3xl font-bold text-gray-900">
          Become a Havenly Professional
        </h1>

        <p className="mb-8 text-gray-600">
          Join our trusted network of home service professionals.
        </p>

        <form onSubmit={handleSignup} className="space-y-5">
          <div>
            <label className="mb-1 block text-sm font-medium">
              Full name
            </label>
            <input
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full rounded-lg border p-3"
              placeholder="Your full name"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium">
              Phone number
            </label>
            <input
              required
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full rounded-lg border p-3"
              placeholder="Your phone number"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium">
              Email address
            </label>
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-lg border p-3"
              placeholder="you@example.com"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium">
              Password
            </label>
            <input
              required
              type="password"
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-lg border p-3"
              placeholder="At least 8 characters"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium">
              Trade / Service
            </label>
            <select
              required
              value={trade}
              onChange={(e) => setTrade(e.target.value)}
              className="w-full rounded-lg border bg-white p-3"
            >
              <option value="">Select your trade</option>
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

          <div>
            <label className="mb-1 block text-sm font-medium">
              Postcode
            </label>
            <input
              required
              value={postcode}
              onChange={(e) => setPostcode(e.target.value)}
              className="w-full rounded-lg border p-3"
              placeholder="Your working postcode"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium">
              Years of experience
            </label>
            <select
              required
              value={experience}
              onChange={(e) => setExperience(e.target.value)}
              className="w-full rounded-lg border bg-white p-3"
            >
              <option value="">Select experience</option>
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
            className="w-full rounded-lg bg-blue-900 p-3 font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
          >
            {loading ? "Submitting..." : "Submit Professional Application"}
          </button>

          {message && (
            <p className="rounded-lg bg-gray-100 p-4 text-sm text-gray-800">
              {message}
            </p>
          )}
        </form>
      </div>
    </main>
  );
}
