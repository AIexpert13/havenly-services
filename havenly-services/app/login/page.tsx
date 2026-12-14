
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

    const supabase = createClient();
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error || !data.user) {
      setError(error?.message || "We couldn't sign you in. Please try again.");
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

    const destination =
      profile?.role === "admin"
        ? "/admin"
        : profile?.role === "professional"
          ? "/professional-dashboard"
          : "/dashboard";

    router.replace(destination);
    router.refresh();
  }

  return (
    <main className="havenly-auth-page">
      <div className="havenly-auth-card">
        <Link href="/" className="havenly-logo">
          <span className="havenly-logo-icon">⌂</span>
          <span>havenly.</span>
        </Link>

        <h1>Welcome back</h1>
        <p>Sign in to your Havenly account.</p>

        <form onSubmit={handleLogin}>
          <label htmlFor="email">Email address</label>
          <input
            id="email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="you@example.com"
            required
          />

          <label htmlFor="password">Password</label>
          <input
            id="password"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Enter your password"
            required
          />

          {error && <p className="havenly-auth-error">{error}</p>}

          <button type="submit" disabled={loading}>
            {loading ? "Signing in..." : "Sign in"}
          </button>
        </form>

        <p className="havenly-auth-bottom">
          Don’t have an account? <Link href="/signup">Create one</Link>
        </p>

        <p className="havenly-auth-bottom">
          Want to work with us?{" "}
          <Link href="/professional-signup">Join as a professional</Link>
        </p>
      </div>
    </main>
  );
}
