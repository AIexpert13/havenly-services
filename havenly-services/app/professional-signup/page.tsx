
"use client";

import { useState } from "react";
import { createClient } from "../../lib/supabase/client";
import {
  ArrowRight,
  CheckCircle2,
  ShieldCheck,
  BriefcaseBusiness,
  Clock3,
  Star,
} from "lucide-react";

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
        "Your application has been submitted! Please check your email to confirm your account. Your professional application is pending approval."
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

  const inputClass =
    "mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-[#B99A5B] focus:ring-2 focus:ring-[#B99A5B]/15";

  const labelClass = "text-sm font-medium text-slate-700";

  return (
    <main className="min-h-screen bg-[#F7F5F0]">
      <header className="border-b border-[#E9E4D9] bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">
          <a href="/" className="text-2xl font-bold tracking-tight text-[#17334C]">
            havenly<span className="text-[#B99A5B]">.</span>
          </a>
          <a
            href="/login"
            className="text-sm font-medium text-[#17334C] transition hover:text-[#B99A5B]"
          >
            Already registered? Sign in
          </a>
        </div>
      </header>

      <div className="mx-auto grid max-w-7xl gap-12 px-6 py-12 lg:grid-cols-[0.9fr_1.1fr] lg:gap-20 lg:py-20">
        <section className="flex flex-col justify-center">
          <span className="mb-5 inline-flex w-fit items-center gap-2 rounded-full border border-[#D9C9A7] bg-[#F1EBDD] px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[#80683D]">
            <Star size={14} />
            The Havenly Professional Network
          </span>

          <h1 className="max-w-xl text-4xl font-semibold leading-tight tracking-tight text-[#17334C] sm:text-5xl">
            Grow your business with
            <span className="text-[#B99A5B]"> Havenly.</span>
          </h1>

          <p className="mt-6 max-w-lg text-base leading-8 text-slate-600">
            Connect with customers looking for trusted home service
            professionals. Tell us about your experience and take the next
            step in growing your business.
          </p>

          <div className="mt-10 space-y-6">
            <div className="flex gap-4">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#EDE8DC] text-[#80683D]">
                <BriefcaseBusiness size={21} />
              </div>
              <div>
                <h3 className="font-semibold text-[#17334C]">
                  More opportunities
                </h3>
                <p className="mt-1 text-sm leading-6 text-slate-600">
                  Introduce your services to customers in your local area.
                </p>
              </div>
            </div>

            <div className="flex gap-4">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#EDE8DC] text-[#80683D]">
                <ShieldCheck size={21} />
              </div>
              <div>
                <h3 className="font-semibold text-[#17334C]">
                  A trusted network
                </h3>
                <p className="mt-1 text-sm leading-6 text-slate-600">
                  Applications are reviewed before professionals are approved.
                </p>
              </div>
            </div>

            <div className="flex gap-4">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#EDE8DC] text-[#80683D]">
                <Clock3 size={21} />
              </div>
              <div>
                <h3 className="font-semibold text-[#17334C]">
                  Simple application
                </h3>
                <p className="mt-1 text-sm leading-6 text-slate-600">
                  Share your details and submit your application online.
                </p>
              </div>
            </div>
          </div>

          <p className="mt-12 border-t border-[#E5DFD2] pt-6 text-sm text-slate-500">
            Quality home services. Trusted professionals. On demand.
          </p>
        </section>

        <section className="rounded-2xl border border-[#E9E4D9] bg-white p-6 shadow-[0_12px_50px_rgba(23,51,76,0.06)] sm:p-9">
          <div className="mb-8">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#A1844E]">
              Professional application
            </p>
            <h2 className="mt-3 text-2xl font-semibold tracking-tight text-[#17334C]">
              Let's get to know you
            </h2>
            <p className="mt-2 text-sm leading-6 text-slate-500">
              Complete your details below to apply to join Havenly.
            </p>
          </div>

          <form onSubmit={handleSignup} className="space-y-5">
            <div>
              <label className={labelClass}>Full name</label>
              <input
                required
                autoComplete="name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className={inputClass}
                placeholder="Enter your full name"
              />
            </div>

            <div>
              <label className={labelClass}>Phone number</label>
              <input
                required
                type="tel"
                autoComplete="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className={inputClass}
                placeholder="Enter your phone number"
              />
            </div>

            <div>
              <label className={labelClass}>Email address</label>
              <input
                required
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={inputClass}
                placeholder="you@example.com"
              />
            </div>

            <div>
              <label className={labelClass}>Create password</label>
              <input
                required
                type="password"
                minLength={8}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={inputClass}
                placeholder="At least 8 characters"
              />
            </div>

            <div className="border-t border-slate-100 pt-5">
              <p className="mb-5 text-sm font-semibold text-[#17334C]">
                Your professional details
              </p>

              <div className="space-y-5">
                <div>
                  <label className={labelClass}>Trade or service</label>
                  <select
                    required
                    value={trade}
                    onChange={(e) => setTrade(e.target.value)}
                    className={inputClass}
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

                <div>
                  <label className={labelClass}>Working postcode</label>
                  <input
                    required
                    autoComplete="postal-code"
                    value={postcode}
                    onChange={(e) => setPostcode(e.target.value)}
                    className={inputClass}
                    placeholder="e.g. MK40 1AA"
                  />
                </div>

                <div>
                  <label className={labelClass}>Years of experience</label>
                  <select
                    required
                    value={experience}
                    onChange={(e) => setExperience(e.target.value)}
                    className={inputClass}
                  >
                    <option value="">Select your experience</option>
                    <option value="Less than 1 year">Less than 1 year</option>
                    <option value="1-2 years">1–2 years</option>
                    <option value="3-5 years">3–5 years</option>
                    <option value="6-10 years">6–10 years</option>
                    <option value="10+ years">10+ years</option>
                  </select>
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-3 rounded-xl bg-[#17334C] px-6 py-4 text-sm font-semibold text-white shadow-sm transition hover:bg-[#244761] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Submitting application..." : "Submit application"}
              {!loading && <ArrowRight size={17} />}
            </button>

            {message && (
              <div
                role="status"
                className={`flex gap-3 rounded-xl border p-4 text-sm leading-6 ${
                  message.startsWith("Your application")
                    ? "border-green-200 bg-green-50 text-green-800"
                    : "border-red-200 bg-red-50 text-red-800"
                }`}
              >
                {message.startsWith("Your application") && (
                  <CheckCircle2 className="mt-1 shrink-0" size={18} />
                )}
                <span>{message}</span>
              </div>
            )}

            <p className="text-center text-xs leading-5 text-slate-500">
              By submitting, you agree to be contacted about your professional
              application. Your application remains subject to approval.
            </p>
          </form>
        </section>
      </div>

      <footer className="border-t border-[#E9E4D9] bg-white px-6 py-6 text-center text-xs text-slate-500">
        © {new Date().getFullYear()} Havenly Services. All rights reserved.
      </footer>
    </main>
  );
}
