
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import AppointmentManager from "@/components/AppointmentManager";

type Booking = {
  id: string;
  service: string;
  postcode: string;
  description: string | null;
  preferred_date: string;
  payment_method: string;
  status: string;
};

const services = [
  { name: "Cleaning", icon: "✨" },
  { name: "Plumbing", icon: "🔧" },
  { name: "Electrical", icon: "💡" },
  { name: "Painting", icon: "🎨" },
  { name: "Handyman", icon: "🛠️" },
  { name: "Gardening", icon: "🌿" },
];

export default function DashboardPage() {
  const router = useRouter();

  const [name, setName] = useState("Customer");
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadDashboard() {
      const supabase = createClient();
      const { data: { user }, error: authError } =
        await supabase.auth.getUser();

      if (authError || !user) {
        router.replace("/login");
        return;
      }

      const { data: profile } = await supabase
        .from("profiles")
        .select("full_name")
        .eq("id", user.id)
        .maybeSingle();

      if (profile?.full_name) {
        setName(profile.full_name);
      }

      const { data, error: bookingError } = await supabase
        .from("bookings")
        .select(
          "id, service, postcode, description, preferred_date, payment_method, status"
        )
        .eq("customer_id", user.id)
        .order("preferred_date", { ascending: false });

      if (bookingError) {
        setError("We couldn't load your bookings. Please refresh the page.");
      } else {
        setBookings((data || []) as Booking[]);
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

  function formatDate(date: string) {
    if (!date) return "Date not specified";

    return new Date(date).toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  }

  function statusClass(status: string) {
    const value = status.toLowerCase();

    if (value === "completed") return "completed";
    if (value === "approved") return "approved";
    if (value === "rejected" || value === "cancelled") return "rejected";

    return "pending";
  }

  return (
    <main className="havenly-dashboard">
      <header className="dashboard-header">
        <Link href="/" className="dashboard-logo">
          <span className="dashboard-logo-icon">⌂</span>
          havenly.
        </Link>

        <nav>
          <Link href="/">Home</Link>
          <a href="#my-bookings">My bookings</a>
          <button onClick={handleSignOut}>Sign out</button>
        </nav>
      </header>

      <section className="dashboard-welcome">
        <div>
          <span className="dashboard-eyebrow">YOUR HAVENLY ACCOUNT</span>
          <h1>Welcome back, {name}.</h1>
          <p>Your home deserves the best care. What can we help with today?</p>
        </div>

        <Link href="/book-service" className="dashboard-book-button">
          Book a service
        </Link>
      </section>

      <section className="dashboard-section">
        <div className="dashboard-section-heading">
          <div>
            <span className="dashboard-eyebrow">OUR SERVICES</span>
            <h2>How can we help?</h2>
          </div>
        </div>

        <div className="dashboard-services">
          {services.map((service) => (
            <Link
              href={`/book-service?service=${encodeURIComponent(service.name)}`}
              className="dashboard-service-card"
              key={service.name}
            >
              <span>{service.icon}</span>
              <strong>{service.name}</strong>
              <small>Book this service →</small>
            </Link>
          ))}
        </div>
      </section>

      <section className="dashboard-section" id="my-bookings">
        <div className="dashboard-section-heading">
          <div>
            <span className="dashboard-eyebrow">YOUR ACTIVITY</span>
            <h2>My bookings</h2>
          </div>

          <span className="dashboard-booking-count">
            {bookings.length} {bookings.length === 1 ? "booking" : "bookings"}
          </span>
        </div>

        {loading ? (
          <div className="dashboard-empty">Loading your bookings...</div>
        ) : error ? (
          <div className="dashboard-empty">{error}</div>
        ) : bookings.length === 0 ? (
          <div className="dashboard-empty">
            <span>🏡</span>
            <h3>Your home journey starts here.</h3>
            <p>You haven't made any bookings yet.</p>
            <Link href="/book-service" className="dashboard-book-button">
              Book your first service
            </Link>
          </div>
        ) : (
          <div className="dashboard-bookings">
            {bookings.map((booking) => (
              <article className="dashboard-booking-card" key={booking.id}>
                <div className="dashboard-booking-main">
                  <div>
                    <h3>{booking.service}</h3>
                    <p>{booking.postcode}</p>
                    {booking.description && (
                      <p>{booking.description}</p>
                    )}
                  </div>

                  <span
                    className={`dashboard-status ${statusClass(booking.status)}`}
                  >
                    {booking.status}
                  </span>
                </div>

                <div className="dashboard-booking-details">
                  <span>📅 {formatDate(booking.preferred_date)}</span>
                  <span>
                    💳 {booking.payment_method || "Not specified"}
                  </span>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <AppointmentManager role="customer" />

      <footer className="dashboard-footer">
        <Link href="/">havenly.</Link>
        <span>Quality home services. Trusted professionals. On demand.</span>
        <nav className="professional-legal-links"><Link href="/legal#customer-terms">Terms</Link><Link href="/legal#privacy">Privacy</Link><Link href="/legal#cancellations">Cancellations</Link></nav>
      </footer>
    </main>
  );
}
