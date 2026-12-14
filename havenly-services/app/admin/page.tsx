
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

  const rejected = applications.filter(
    (application) => application.status === "rejected"
  ).length;

  return (
    <main className="havenly-dashboard admin-dashboard">

      <header className="dashboard-header">
        <Link href="/" className="dashboard-logo">
          <span className="dashboard-logo-icon">⌂</span>
          havenly.
          <span className="admin-brand-label">ADMIN</span>
        </Link>

        <nav>
          <Link href="/">View website</Link>
          <button onClick={handleSignOut}>Sign out</button>
        </nav>
      </header>

      <section className="admin-dashboard-hero">
        <span className="dashboard-eyebrow">
          HAVENLY MANAGEMENT
        </span>

        <h1>Welcome to your admin dashboard.</h1>

        <p>
          Manage your professional network, review applications
          and build a trusted home services marketplace.
        </p>
      </section>

      <section className="admin-stats">

        <div className="admin-stat-card">
          <span>Total applications</span>
          <strong>{applications.length}</strong>
        </div>

        <div className="admin-stat-card">
          <span>Awaiting review</span>
          <strong>{pending}</strong>
        </div>

        <div className="admin-stat-card">
          <span>Approved professionals</span>
          <strong>{approved}</strong>
        </div>

        <div className="admin-stat-card">
          <span>Rejected applications</span>
          <strong>{rejected}</strong>
        </div>

      </section>

      <section className="dashboard-section">

        <div className="admin-applications-heading">
          <span className="dashboard-eyebrow">
            PROFESSIONAL NETWORK
          </span>

          <h2>Professional applications</h2>

          <p>
            Review each applicant before granting access to
            the Havenly professional network.
          </p>
        </div>

        {loading ? (
          <div className="dashboard-empty">
            Loading applications...
          </div>
        ) : error && applications.length === 0 ? (
          <div className="dashboard-empty">
            {error}
          </div>
        ) : applications.length === 0 ? (
          <div className="dashboard-empty">
            <span>👷</span>
            <h3>No applications yet.</h3>
            <p>
              New professional applications will appear here.
            </p>
          </div>
        ) : (
          <div className="admin-application-list">

            {applications.map((application) => (

              <article
                className="admin-application-card"
                key={application.user_id}
              >

                <div className="admin-application-top">

                  <div>
                    <span className="dashboard-eyebrow">
                      PROFESSIONAL APPLICANT
                    </span>

                    <h3>{application.full_name}</h3>

                    <p>{application.trade}</p>
                    <p>Phone: {application.phone}</p>
                  </div>

                  <span
                    className={`admin-application-status ${
                      application.status
                    }`}
                  >
                    {application.status}
                  </span>

                </div>

                <div className="admin-application-details">
                  <span>📍 {application.postcode}</span>
                  <span>💼 {application.experience} experience</span>
                </div>

                {application.status === "pending" && (

                  <div className="admin-actions">

                    <button
                      className="admin-approve"
                      disabled={updating === application.user_id}
                      onClick={() =>
                        updateStatus(
                          application.user_id,
                          "approved"
                        )
                      }
                    >
                      {updating === application.user_id
                        ? "Updating..."
                        : "Approve application"}
                    </button>

                    <button
                      className="admin-reject"
                      disabled={updating === application.user_id}
                      onClick={() =>
                        updateStatus(
                          application.user_id,
                          "rejected"
                        )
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
        <span>
          Quality home services. Trusted professionals. On demand.
        </span>
      </footer>

    </main>
  );
}
