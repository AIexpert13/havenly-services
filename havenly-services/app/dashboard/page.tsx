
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
  { name: "Cleaning", icon: "✨", description: "A fresh, welcoming home" },
  { name: "Plumbing", icon: "🔧", description: "Repairs and installations" },
  { name: "Electrical", icon: "💡", description: "Safe electrical work" },
  { name: "Painting", icon: "🎨", description: "Give your rooms a refresh" },
  { name: "Handyman", icon: "🛠️", description: "Repairs and odd jobs" },
  { name: "Gardening", icon: "🌿", description: "Care for your outdoor space" },
  { name: "Dog Walking", icon: "🐕", description: "Reliable, caring walks for your dog" },
  { name: "Window Cleaning", icon: "🪟", description: "Streak-free windows, inside and out" },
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
          <a href="#my-bookings">Manage appointments</a>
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

      <AppointmentManager role="customer" />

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
              <div className="dashboard-service-image dashboard-service-symbol" aria-hidden="true">{service.icon}</div>
              <div className="dashboard-service-copy">
                <span className="dashboard-service-icon">{service.icon}</span>
                <strong>{service.name}</strong>
                <small>{service.description}</small>
                <span className="dashboard-service-link">Find a professional →</span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <footer className="dashboard-footer">
        <Link href="/">havenly.</Link>
        <span>Quality home services. Trusted professionals. On demand.</span>
        <nav className="professional-legal-links"><Link href="/legal#customer-terms">Terms</Link><Link href="/legal#privacy">Privacy</Link><Link href="/legal#cancellations">Cancellations</Link></nav>
      </footer>
    </main>
  );
}
