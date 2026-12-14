
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type ProfessionalProfile = {
  full_name: string | null;
  role: string;
};

type Application = {
  trade: string;
  postcode: string;
  experience: string;
  status: string;
};

export default function ProfessionalDashboard() {
  const router = useRouter();

  const [profile, setProfile] = useState<ProfessionalProfile | null>(null);
  const [application, setApplication] = useState<Application | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const supabase = createClient();

    async function loadDashboard() {
      const { data: { user }, error: authError } =
        await supabase.auth.getUser();

      if (authError || !user) {
        router.replace("/login");
        return;
      }

      const { data: profileData, error: profileError } = await supabase
        .from("profiles")
        .select("full_name, role")
        .eq("id", user.id)
        .maybeSingle();

      if (profileError || !profileData) {
        setError("We couldn't load your profile.");
        setLoading(false);
        return;
      }

      if (profileData.role !== "professional") {
        router.replace("/dashboard");
        return;
      }

      const { data: applicationData, error: applicationError } =
        await supabase
          .from("professional_applications")
          .select("trade, postcode, experience, status")
          .eq("user_id", user.id)
          .maybeSingle();

      if (applicationError) {
        setError("We couldn't load your professional application.");
      } else {
        setProfile(profileData);
        setApplication(applicationData);
      }

      setLoading(false);
    }

    loadDashboard();
  }, [router]);

  async function handleSignOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.replace("/login");
    router.refresh();
  }

  if (loading) {
    return (
      <main className="havenly-dashboard">
        <p>Loading your professional dashboard...</p>
      </main>
    );
  }

  if (error) {
    return (
      <main className="havenly-dashboard">
        <p>{error}</p>
        <Link href="/login">Return to login</Link>
      </main>
    );
  }

  return (
    <main className="havenly-dashboard">

      <header className="dashboard-header">
        <Link href="/" className="dashboard-logo">
          <span className="dashboard-logo-icon">⌂</span>
          havenly.
        </Link>

        <nav>
          <Link href="/">View website</Link>
          <button onClick={handleSignOut}>Sign out</button>
        </nav>
      </header>

      <section className="dashboard-welcome">
        <span className="dashboard-eyebrow">
          PROFESSIONAL PORTAL
        </span>

        <h1>
          Welcome, {profile?.full_name || "Professional"}.
        </h1>

        <p>
          Manage your professional presence with Havenly.
          Your next opportunity starts here.
        </p>
      </section>

      <section className="dashboard-section">
        <h2>Your professional profile</h2>

        <div className="dashboard-booking-card">
          <h3>{application?.trade || "Your trade"}</h3>

          <p>
            <strong>Service area:</strong>{" "}
            {application?.postcode || "Not provided"}
          </p>

          <p>
            <strong>Experience:</strong>{" "}
            {application?.experience || "Not provided"}
          </p>

          <p>
            <strong>Application status:</strong>{" "}
            {application?.status || "Not available"}
          </p>

          <span className="admin-application-status approved">
            Professional account
          </span>
        </div>
      </section>

      <section className="dashboard-section">
        <h2>Your work overview</h2>

        <div className="dashboard-services">

          <div className="dashboard-service-card">
            <span>📋</span>
            <h3>Job requests</h3>
            <p>
              Customer job requests will appear here when
              the booking system is connected.
            </p>
          </div>

          <div className="dashboard-service-card">
            <span>📅</span>
            <h3>Upcoming jobs</h3>
            <p>
              Keep track of your accepted customer bookings.
            </p>
          </div>

          <div className="dashboard-service-card">
            <span>⭐</span>
            <h3>Your performance</h3>
            <p>
              Your reviews and professional performance
              tools will appear here.
            </p>
          </div>

        </div>
      </section>

      <footer className="dashboard-footer">
        <Link href="/">havenly.</Link>
        <span>
          Quality home services. Trusted professionals. On demand.
        </span>
      </footer>

    </main>
  );
}
