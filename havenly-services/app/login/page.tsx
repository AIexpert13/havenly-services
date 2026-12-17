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
  const [notice, setNotice] = useState("");
  const [canResend, setCanResend] = useState(false);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");
    setCanResend(false);
    setLoading(true);

    try {
      const supabase = createClient();
      const { data, error: loginError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (loginError || !data.user) {
        const message = loginError?.message || "We couldn't sign you in. Please try again.";
        setError(message);
        setCanResend(message.toLowerCase().includes("email not confirmed"));
        setLoading(false);
        return;
      }

      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("role, is_active")
        .eq("id", data.user.id)
        .maybeSingle();

      if (profileError) {
        setError("You're signed in, but we couldn't load your account. Please try again.");
        setLoading(false);
        return;
      }

      if (profile?.role === "professional") {
        const { data: application, error: applicationError } = await supabase
          .from("professional_applications")
          .select("status")
          .eq("user_id", data.user.id)
          .maybeSingle();

        if (applicationError || application?.status !== "approved") {
          await supabase.auth.signOut();
          setError(applicationError
            ? "We could not verify your application status. Please contact Havenly."
            : application?.status === "rejected"
              ? "Your professional application has not been approved. Please contact Havenly if you need more information."
              : "Your professional application is awaiting admin approval. You can sign in once it has been approved.");
          setLoading(false);
          return;
        }
      }

      if (profile?.is_active === false) {
        await supabase.auth.signOut();
        setError("This Havenly account has been deactivated. Please contact Havenly support if you believe this is a mistake.");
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

  async function resendConfirmation() {
    setError("");
    setNotice("");
    setResending(true);
    try {
      const supabase = createClient();
      const { error: resendError } = await supabase.auth.resend({
        type: "signup",
        email: email.trim(),
        options: { emailRedirectTo: `${window.location.origin}/login` },
      });
      if (resendError) {
        setError(resendError.message);
      } else {
        setNotice("Confirmation email sent. Please check your inbox and spam folder.");
      }
    } catch (resendError) {
      setError(resendError instanceof Error ? resendError.message : "We couldn't resend the confirmation email.");
    } finally {
      setResending(false);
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
        {typeof window !== "undefined" && new URLSearchParams(window.location.search).get("deactivated") === "1" && <p className="havenly-auth-error" role="alert">This Havenly account has been deactivated. Please contact support if you believe this is a mistake.</p>}
        {typeof window !== "undefined" && new URLSearchParams(window.location.search).get("registered") === "customer" && <p className="customer-signup-success" role="status">Your customer registration has been received. Please check your email and confirm your address, then sign in here.</p>}
        {typeof window !== "undefined" && new URLSearchParams(window.location.search).get("registered") === "professional" && <p className="customer-signup-success" role="status">Your professional application has been received. Please confirm your email. Your account will be available to sign in once Havenly has approved your application.</p>}
        {typeof window !== "undefined" && new URLSearchParams(window.location.search).get("confirmed") === "1" && <p className="customer-signup-success" role="status">Email confirmed. Please sign in to continue.</p>}
        {typeof window !== "undefined" && new URLSearchParams(window.location.search).get("confirmationError") === "1" && <p className="havenly-auth-error" role="alert">We could not confirm your email. Please use the latest confirmation email or request another one.</p>}

        <form onSubmit={handleLogin}>
          <label htmlFor="email">Email address</label>
          <input id="email" type="email" autoComplete="email" value={email}
            onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" required />

          <label htmlFor="password">Password</label>
          <input id="password" type="password" autoComplete="current-password" value={password}
            onChange={(event) => setPassword(event.target.value)} placeholder="Enter your password" required />

          {error && <p className="havenly-auth-error" role="alert">{error}</p>}
          {notice && <p className="customer-signup-success" role="status">{notice}</p>}

          <button type="submit" disabled={loading}>
            {loading ? "Signing in..." : "Sign in"}
          </button>
        </form>

        {canResend && (
          <p className="havenly-auth-bottom">
            Haven't received the confirmation email?{" "}
            <button type="button" onClick={resendConfirmation} disabled={resending || !email.trim()}>
              {resending ? "Sending..." : "Resend confirmation email"}
            </button>
          </p>
        )}

        <p className="havenly-auth-bottom">
          Don’t have a customer account? <Link href="/signup">Register here</Link>
        </p>
        <p className="havenly-auth-bottom">
          Want to work with us? <Link href="/professional-signup">Join as a professional</Link>
        </p>
        <p className="havenly-auth-bottom"><Link href="/">← Back to Havenly home</Link></p>
      </div>
    <footer className="auth-legal-links"><Link href="/legal#customer-terms">Terms</Link><Link href="/legal#privacy">Privacy</Link><Link href="/legal#cookies">Cookies</Link></footer>
    </main>
  );
}
