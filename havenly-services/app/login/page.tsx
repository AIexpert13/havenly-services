"use client";

import { useState, FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const supabase = createClient();
      const { data, error: loginError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (loginError || !data.user) {
        setError(loginError?.message || "We couldn't sign you in. Please try again.");
        setLoading(false);
        return;
      }

      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", data.user.id)
        .maybeSingle();

      if (profileError) {
        setError("You're signed in, but we couldn't load your account. Please try again.");
        setLoading(false);
        return;
      }

      const roleDestination =
        profile?.role === "admin"
          ? "/admin"
          : profile?.role === "professional"
            ? "/professional-dashboard"
            : "/dashboard";

      const requestedDestination = new URLSearchParams(window.location.search).get("next");
      const safeDestination =
        requestedDestination?.startsWith("/") && !requestedDestination.startsWith("//")
          ? requestedDestination
          : roleDestination;

      router.replace(safeDestination);
      router.refresh();
    } catch (loginError) {
      setError(loginError instanceof Error ? loginError.message : "We couldn't sign you in. Please try again.");
      setLoading(false);
    }
  }

  return (
    <main className="havenly-auth-page">
      <div className="havenly-auth-card">
        <Link href="/" className="havenly-logo">
          <span className="havenly-logo-icon">⌂</span>
          <span>havenly.</span>
        </Link>

        <span className="professional-form-kicker">YOUR HAVENLY ACCOUNT</span>
        <h1>Welcome back</h1>
        <p>Sign in to manage your home services and bookings.</p>

        <form onSubmit={handleLogin}>
          <label htmlFor="email">Email address</label>
          <input id="email" type="email" autoComplete="email" value={email}
            onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" required />

          <label htmlFor="password">Password</label>
          <input id="password" type="password" autoComplete="current-password" value={password}
            onChange={(event) => setPassword(event.target.value)} placeholder="Enter your password" required />

          {error && <p className="havenly-auth-error" role="alert">{error}</p>}

          <button type="submit" disabled={loading}>
            {loading ? "Signing in..." : "Sign in"}
          </button>
        </form>

        <p className="havenly-auth-bottom">
          Don’t have a customer account? <Link href="/signup">Register here</Link>
        </p>
        <p className="havenly-auth-bottom">
          Want to work with us? <Link href="/professional-signup">Join as a professional</Link>
        </p>
        <p className="havenly-auth-bottom"><Link href="/">← Back to Havenly home</Link></p>
      </div>
    </main>
  );
}
