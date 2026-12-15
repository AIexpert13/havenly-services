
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
  { name: "Cleaning", icon: "✨", image: "https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=900&q=80", description: "A fresh, welcoming home" },
  { name: "Plumbing", icon: "🔧", image: "https://images.unsplash.com/photo-1607472586893-edb57bdc0e39?auto=format&fit=crop&w=900&q=80", description: "Repairs and installations" },
  { name: "Electrical", icon: "💡", image: "https://images.unsplash.com/photo-1621905251189-08b45d6a269e?auto=format&fit=crop&w=900&q=80", description: "Safe electrical work" },
  { name: "Painting", icon: "🎨", image: "https://images.unsplash.com/photo-1562259949-e8e7689d7828?auto=format&fit=crop&w=900&q=80", description: "Give your rooms a refresh" },
  { name: "Handyman", icon: "🛠️", image: "https://images.unsplash.com/photo-1621905252507-b35492cc74b4?auto=format&fit=crop&w=900&q=80", description: "Repairs and odd jobs" },
  { name: "Gardening", icon: "🌿", image: "https://images.unsplash.com/photo-1416879595882-3373a0480b5b?auto=format&fit=crop&w=900&q=80", description: "Care for your outdoor space" },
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
              <img className="dashboard-service-image" src={service.image} alt={service.name + " home service"} loading="lazy" />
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

      <AppointmentManager role="customer" />

      <footer className="dashboard-footer">
        <Link href="/">havenly.</Link>
        <span>Quality home services. Trusted professionals. On demand.</span>
      </footer>
    </main>
  );
}
