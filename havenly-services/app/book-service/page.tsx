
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
  "Dog Walking",
  "Window Cleaning",
  "Cat & Dog Sitting",
];

const serviceIcons: Record<string, string> = {
  Cleaning: "✨", Plumbing: "🔧", Electrical: "💡", Painting: "🎨", Handyman: "🛠️", Gardening: "🌿", "Dog Walking": "🐕", "Window Cleaning": "🪟", "Cat & Dog Sitting": "🐾",
};

type MatchingProfessional = {
  id: string;
  full_name: string;
  trade: string;
  services: string[];
  postcode: string;
  experience: string | null;
  availability: Record<string, { start: string; end: string }>;
  hourly_rate_pence: number | null;
};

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
  const [preferredTime, setPreferredTime] = useState("");
  const [durationHours, setDurationHours] = useState("2");
  const [professionals, setProfessionals] = useState<MatchingProfessional[]>([]);
  const [selectedProfessionalId, setSelectedProfessionalId] = useState("");
  const [searchingProfessionals, setSearchingProfessionals] = useState(false);
  const [professionalSearchError, setProfessionalSearchError] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [commissionRateBps, setCommissionRateBps] = useState(799);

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

      const { data: pricing } = await supabase.from("havenly_pricing_settings").select("commission_rate_bps").eq("id", true).maybeSingle();
      if (pricing) setCommissionRateBps(pricing.commission_rate_bps);
      setCheckingUser(false);
    }

    checkUser();
  }, [router]);


  useEffect(() => {
    setSelectedProfessionalId("");
    setProfessionals([]);
    setProfessionalSearchError("");

    if (!service || !preferredDate || !preferredTime) return;

    let active = true;
    setSearchingProfessionals(true);

    async function findProfessionals() {
      const supabase = createClient();
      const { data, error: searchError } = await supabase.rpc(
        "find_available_professionals",
        { p_service: service, p_date: preferredDate, p_time: preferredTime, p_duration_minutes: Math.round(Number(durationHours) * 60) }
      );

      if (!active) return;
      if (searchError) {
        setProfessionalSearchError("We couldn't check professional availability. Please try again.");
        setProfessionals([]);
      } else {
        setProfessionals(((data || []) as MatchingProfessional[]).filter((professional) => Number(professional.hourly_rate_pence) > 0));
      }
      setSearchingProfessionals(false);
    }

    findProfessionals();
    return () => { active = false; };
  }, [service, preferredDate, preferredTime, durationHours]);

  async function handleBooking(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    if (professionals.length > 0 && !selectedProfessionalId) {
      setError("Please choose one of the available professionals before submitting.");
      return;
    }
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
        preferred_time: preferredTime || null,
        duration_minutes: Math.round(Number(durationHours) * 60),
        professional_id: selectedProfessionalId || null,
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
          Tell us what you need and where you need it. You will see the professional’s hourly rate and estimated total before submitting your request.
        </p>

        {service === "Dog Walking" && (
          <div className="booking-dog-feature">
            <img src="/images/Dogwalking.png" alt="Havenly dog walking service" />
            <div>
              <strong>Happy walks, caring companions.</strong>
              <span>Tell us about your dog so we can help connect you with a suitable local walker.</span>
            </div>
          </div>
        )}
        {service === "Cat & Dog Sitting" && (
          <div className="booking-dog-feature">
            <div>
              <strong>Care for the pets you love.</strong>
              <span>Tell us whether you need cat care, dog sitting or both, and include feeding routines, medication, visit frequency and any special instructions.</span>
            </div>
          </div>
        )}
        {service === "Window Cleaning" && (
          <div className="booking-window-feature">
            <img src="/images/window-cleaning.png" alt="Professional window cleaner at work" />
            <div>
              <strong>Brighter views, beautifully clean windows.</strong>
              <span>Tell us whether you need an external clean, an internal clean or both, and let us know about access to upper floors.</span>
            </div>
          </div>
        )}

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

          <label>{service === "Dog Walking" ? "Tell us about your dog and walking needs" : service === "Cat & Dog Sitting" ? "Tell us about your pets and the care they need" : "Describe the work you need"}</label>
          <textarea
            placeholder={service === "Dog Walking" ? "Please include your dog’s breed and size, number of dogs, temperament, walking preferences and any important care instructions..." : service === "Cat & Dog Sitting" ? "Please include whether you have cats, dogs or both; how many pets; their ages and temperaments; feeding routines; medication needs; preferred visit frequency; and emergency contact or vet details. Please do not include alarm codes or keys here." : "Tell us a little about the job..."}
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

          <label>Preferred start time</label>
          <input
            type="time"
            value={preferredTime}
            onChange={(e) => setPreferredTime(e.target.value)}
            required
          />

          <label>Estimated time needed</label>
          <select value={durationHours} onChange={(e) => setDurationHours(e.target.value)} required>
            <option value="0.5">30 minutes</option>
            <option value="1">1 hour</option>
            <option value="1.5">1.5 hours</option>
            <option value="2">2 hours</option>
            <option value="2.5">2.5 hours</option>
            <option value="3">3 hours</option>
            <option value="4">4 hours</option>
            <option value="5">5 hours</option>
            <option value="6">6 hours</option>
            <option value="8">8 hours</option>
          </select>

          <section className="booking-professional-matches" aria-live="polite">
            <h2>Matching professionals</h2>
            <p>We show approved professionals who provide {service} and whose listed working hours cover your selected day and time. Your preferred time is a request, not a confirmed appointment.</p>
            {!preferredDate || !preferredTime ? (
              <p className="booking-match-hint">Choose your preferred date and time to see matching professionals.</p>
            ) : searchingProfessionals ? (
              <p className="booking-match-hint">Checking professional availability...</p>
            ) : professionalSearchError ? (
              <p className="havenly-auth-error">{professionalSearchError}</p>
            ) : professionals.length === 0 ? (
              <p className="booking-match-hint">No approved {service.toLowerCase()} professionals with a published hourly rate are available for this date, time and duration. You can still submit an unassigned request and Havenly can follow up to agree the price.</p>
            ) : (
              <div className="booking-professional-list">
                {professionals.map((professional) => (
                  <button
                    type="button"
                    key={professional.id}
                    className={"booking-professional-card" + (selectedProfessionalId === professional.id ? " is-selected" : "")}
                    aria-pressed={selectedProfessionalId === professional.id}
                    onClick={() => setSelectedProfessionalId(professional.id)}
                  >
                    <span className="booking-professional-photo booking-professional-symbol" aria-hidden="true">{serviceIcons[service] || "⌂"}</span>
                    <span className="booking-professional-details">
                      <strong>{professional.full_name}</strong>
                      <small>{professional.services?.length ? professional.services.join(" · ") : professional.trade}</small>
                      <small>{professional.postcode} · {professional.experience || "Experience not listed"}</small>
                      <small>£{(professional.hourly_rate_pence! / 100).toFixed(2)} per hour</small>
                    </span>
                    <span className="booking-professional-choice">{selectedProfessionalId === professional.id ? "Selected ✓" : "Select"}</span>
                  </button>
                ))}
              </div>
            )}
          </section>

          {(() => {
            const selected = professionals.find((professional) => professional.id === selectedProfessionalId);
            if (!selected?.hourly_rate_pence) return null;
            const total = Math.round(selected.hourly_rate_pence * Number(durationHours));
            return (
              <section className="booking-professional-matches">
                <h2>Estimated price</h2>
                <p>{durationHours} hour(s) × £{(selected.hourly_rate_pence / 100).toFixed(2)} per hour</p>
                <strong>Estimated customer total: £{(total / 100).toFixed(2)}</strong>
                <p className="booking-match-hint">The professional's rate includes Havenly's platform commission. The {(commissionRateBps / 100).toFixed(2)}% commission is deducted from the professional's earnings, not added as a separate customer fee. Final cost may change if the agreed work takes longer or a quote is accepted.</p>
              </section>
            );
          })()}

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
          Your booking will be submitted as a request. The price shown is an estimate based on the selected professional’s published hourly rate and requested duration. The professional must accept the request before it becomes a confirmed appointment. No online payment is taken at this stage. Please read our <Link href="/legal#cancellations">cancellation and refund policy</Link>.
        </p>
      </div>
    </main>
  );
}
