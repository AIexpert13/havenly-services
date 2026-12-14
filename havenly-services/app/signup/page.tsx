
"use client";

import { useState } from "react";
import Link from "next/link";
import { createClient } from "../../lib/supabase/client";

export default function SignupPage() {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSignup(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    try {
      const supabase = createClient();

      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/login`,
          data: {
            full_name: name,
            phone,
            role: "customer"
          }
        }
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
    <main className="mx-auto max-w-md p-8">
      <div className="mx-auto mb-6 flex max-w-md items-center justify-between">
        <Link href="/" className="font-semibold text-slate-700">← Havenly home</Link>
        <Link href="/login" className="font-semibold text-slate-700">Already registered? Sign in</Link>
      </div>
      <h1 className="mb-6 text-3xl font-bold">Create your Havenly account</h1>

      <form onSubmit={handleSignup} className="space-y-4">
        <input
          required
          placeholder="Full name"
          className="w-full rounded border p-3"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />

        <input
          required
          placeholder="Phone number"
          className="w-full rounded border p-3"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
        />

        <input
          required
          type="email"
          placeholder="Email address"
          className="w-full rounded border p-3"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />

        <input
          required
          type="password"
          minLength={8}
          placeholder="Password (at least 8 characters)"
          className="w-full rounded border p-3"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />

        <button
          disabled={loading}
          className="w-full rounded bg-black p-3 text-white disabled:opacity-50"
        >
          {loading ? "Creating account..." : "Create account"}
        </button>
      </form>

      {message && <p className="mt-4" role="status">{message}</p>}
      <p className="mt-6 text-sm text-slate-600">
        Are you a service professional?{" "}
        <Link href="/professional-signup" className="font-semibold underline">Apply to join Havenly</Link>
      </p>
    </main>
  );
}
