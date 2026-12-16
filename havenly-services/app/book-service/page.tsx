
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

const services = [
  "Cleaning",
  "Plumbing",
  "Electrical",
  "Painting",
  "Handyman",
  "Gardening",
];

export default function BookServicePage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [checkingUser, setCheckingUser] = useState(true);
  const [error, setError] = useState("");
  const [service, setService] = useState("Cleaning");
  const [postcode, setPostcode] = useState("");
  const [address, setAddress] = useState("");
  const [description, setDescription] = useState("");
  const [preferredDate, setPreferredDate] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("cash");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const selectedService = params.get("service");

    if (selectedService && services.includes(selectedService)) {
      setService(selectedService);
    }

    async function checkUser() {
      const supabase = createClient();
      const { data } = await supabase.auth.getUser();

      if (!data.user) {
        router.replace(`/login?next=${encodeURIComponent(window.location.pathname + window.location.search)}`);
        return;
      }

      setCheckingUser(false);
    }

    checkUser();
  }, [router]);

  async function handleBooking(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setLoading(true);

    const supabase = createClient();
    const { data: userData, error: userError } =
      await supabase.auth.getUser();

    if (userError || !userData.user) {
      setError("Please log in before making a booking.");
      setLoading(false);
      router.push(`/login?next=${encodeURIComponent(window.location.pathname + window.location.search)}`);
      return;
    }

    const { error: bookingError } = await supabase
      .from("bookings")
      .insert({
        customer_id: userData.user.id,
        service,
        address: address.trim(),
        postcode: postcode.trim(),
        description: description.trim(),
        preferred_date: preferredDate,
        payment_method: paymentMethod,
        status: "requested",
      });

    if (bookingError) {
      setError(bookingError.message);
      setLoading(false);
      return;
    }

    router.push("/dashboard");
    router.refresh();
  }

  if (checkingUser) {
    return <main className="havenly-auth-page">Loading...</main>;
  }

  return (
    <main className="havenly-auth-page">
      <div className="havenly-auth-card booking-card">
        <Link href="/" className="booking-back">
          ← Back to home
        </Link>

        <div className="havenly-logo">
          <span className="havenly-logo-icon">H</span>
          <span>havenly.</span>
        </div>

        <h1>Book a home service</h1>
        <p className="booking-intro">
          Tell us what you need and where you need it.
        </p>

        <form onSubmit={handleBooking}>
          <label>Choose a service</label>
          <select
            value={service}
            onChange={(e) => setService(e.target.value)}
            required
          >
            {services.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>

          <label>Full home address</label>
          <input
            type="text"
            placeholder="House number, street, town"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            required
          />

          <label>Postcode</label>
          <input
            type="text"
            placeholder="e.g. MK40 1AA"
            value={postcode}
            onChange={(e) => setPostcode(e.target.value)}
            required
          />

          <label>Describe the work you need</label>
          <textarea
            placeholder="Tell us a little about the job..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={4}
            required
          />

          <label>Preferred date</label>
          <input
            type="date"
            min={new Date().toLocaleDateString("en-CA")}
            value={preferredDate}
            onChange={(e) => setPreferredDate(e.target.value)}
            required
          />

          <label>Payment method</label>
          <select
            value={paymentMethod}
            onChange={(e) => setPaymentMethod(e.target.value)}
            required
          >
            <option value="cash">Cash</option>
            <option value="online">Online payment</option>
          </select>

          {paymentMethod === "online" && (
            <p className="booking-notice">
              Online payment is not available yet. Selecting it records
              your preference only; no payment will be taken.
            </p>
          )}

          {error && <p className="havenly-auth-error">{error}</p>}

          <button type="submit" disabled={loading}>
            {loading ? "Submitting..." : "Submit booking"}
          </button>
        </form>

        <p className="booking-footer">
          Your booking will be submitted with requested status. Please review our <Link href="/legal#cancellations">cancellation and refund policy</Link> before submitting.
        </p>
      </div>
    </main>
  );
}
