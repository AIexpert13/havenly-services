
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Application = {
  user_id: string;
  trade: string;
  postcode: string;
  experience: string;
  status: string;
  full_name?: string;
  phone?: string;
};

export default function AdminPage() {
  const router = useRouter();

  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updating, setUpdating] = useState("");

  useEffect(() => {
    const supabase = createClient();

    async function loadApplications() {
      const { data: { user }, error: authError } =
        await supabase.auth.getUser();

      if (authError || !user) {
        router.replace("/login");
        return;
      }

      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .maybeSingle();

      if (profileError || profile?.role !== "admin") {
        router.replace("/dashboard");
        return;
      }

      const { data, error: applicationError } = await supabase
        .from("professional_applications")
        .select("user_id, trade, postcode, experience, status");

      if (applicationError) {
        setError(applicationError.message);
        setLoading(false);
        return;
      }

      const applicationList = (data || []) as Application[];
      const userIds = applicationList.map((item) => item.user_id);

      if (userIds.length > 0) {
        const { data: profiles, error: profilesError } = await supabase
          .from("profiles")
          .select("id, full_name, phone")
          .in("id", userIds);

        if (profilesError) {
          setError(profilesError.message);
          setLoading(false);
          return;
        }

        const profileMap = new Map(
          (profiles || []).map((profile) => [profile.id, profile])
        );

        applicationList.forEach((application) => {
          const applicant = profileMap.get(application.user_id);
          application.full_name = applicant?.full_name || "Not provided";
          application.phone = applicant?.phone || "Not provided";
        });
      }

      setApplications(applicationList);
      setLoading(false);
    }

    loadApplications();
  }, [router]);

  async function updateStatus(
    userId: string,
    status: "approved" | "rejected"
  ) {
    setError("");
    setUpdating(userId);

    const supabase = createClient();

    const { error: updateError } = await supabase
      .from("professional_applications")
      .update({ status })
      .eq("user_id", userId);

    if (updateError) {
      setError(updateError.message);
      setUpdating("");
      return;
    }

    setApplications((current) =>
      current.map((application) =>
        application.user_id === userId
          ? { ...application, status }
          : application
      )
    );

    setUpdating("");
  }

  async function handleSignOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.replace("/login");
    router.refresh();
  }

  const pending = applications.filter(
    (application) => application.status === "pending"
  ).length;

  const approved = applications.filter(
    (application) => application.status === "approved"
  ).length;

  return (
    <main className="havenly-dashboard">
      <header className="dashboard-header">
        <Link href="/" className="dashboard-logo">
          <span className="dashboard-logo-icon">⌂</span>
          havenly.
        </Link>

        <nav>
          <Link href="/">Home</Link>
          <button onClick={handleSignOut}>Sign out</button>
        </nav>
      </header>

      <section className="dashboard-welcome">
        <div>
          <span className="dashboard-eyebrow">HAVENLY MANAGEMENT</span>
          <h1>Admin dashboard.</h1>
          <p>Manage professional applications and grow your network.</p>
        </div>
      </section>

      <section className="dashboard-section">
        <div className="dashboard-section-heading">
          <div>
            <span className="dashboard-eyebrow">PROFESSIONAL NETWORK</span>
            <h2>Applications overview</h2>
          </div>
        </div>

        <div className="dashboard-services">
          <div className="dashboard-service-card">
            <strong>{applications.length}</strong>
            <small>Total applications</small>
          </div>

          <div className="dashboard-service-card">
            <strong>{pending}</strong>
            <small>Awaiting review</small>
          </div>

          <div className="dashboard-service-card">
            <strong>{approved}</strong>
            <small>Approved professionals</small>
          </div>
        </div>
      </section>

      <section className="dashboard-section">
        <div className="dashboard-section-heading">
          <div>
            <span className="dashboard-eyebrow">REVIEW CENTRE</span>
            <h2>Professional applications</h2>
          </div>
        </div>

        {loading ? (
          <div className="dashboard-empty">
            Loading applications...
          </div>
        ) : error && applications.length === 0 ? (
          <div className="dashboard-empty">{error}</div>
        ) : applications.length === 0 ? (
          <div className="dashboard-empty">
            <span>👷</span>
            <h3>No applications yet.</h3>
            <p>New professional applications will appear here.</p>
          </div>
        ) : (
          <div className="dashboard-bookings">
            {applications.map((application) => (
              <article
                className="dashboard-booking-card"
                key={application.user_id}
              >
                <div className="dashboard-booking-main">
                  <div>
                    <h3>{application.full_name}</h3>
                    <p>{application.trade}</p>
                    <p>{application.phone}</p>
                  </div>

                  <span className={`dashboard-status ${
                    application.status === "approved"
                      ? "approved"
                      : application.status === "rejected"
                      ? "rejected"
                      : "pending"
                  }`}>
                    {application.status}
                  </span>
                </div>

                <div className="dashboard-booking-details">
                  <span>📍 {application.postcode}</span>
                  <span>💼 {application.experience} experience</span>
                </div>

                {application.status === "pending" && (
                  <div className="admin-actions">
                    <button
                      className="admin-approve"
                      disabled={updating === application.user_id}
                      onClick={() =>
                        updateStatus(application.user_id, "approved")
                      }
                    >
                      {updating === application.user_id
                        ? "Updating..."
                        : "Approve"}
                    </button>

                    <button
                      className="admin-reject"
                      disabled={updating === application.user_id}
                      onClick={() =>
                        updateStatus(application.user_id, "rejected")
                      }
                    >
                      Reject
                    </button>
                  </div>
                )}
              </article>
            ))}
          </div>
        )}

        {error && applications.length > 0 && (
          <p className="havenly-auth-error">{error}</p>
        )}
      </section>

      <footer className="dashboard-footer">
        <Link href="/">havenly.</Link>
        <span>Quality home services. Trusted professionals. On demand.</span>
      </footer>
    </main>
  );
}
