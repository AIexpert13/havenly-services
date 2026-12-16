import Link from "next/link";
import { createClient as createServerClient } from "@/lib/supabase/server";

function HavenlyLogo() {
  return (
    <Link href="/" className="havenly-logo" aria-label="Havenly home">
      <span className="havenly-logo-mark">
        <svg viewBox="0 0 48 48" fill="none" aria-hidden="true">
          <path d="M7 22L24 8L41 22" stroke="#B99A5B" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M12 20V39H36V20" stroke="white" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M21 39V27H28V39" stroke="#B99A5B" strokeWidth="2.5" />
        </svg>
      </span>
      <span className="havenly-logo-name">havenly.</span>
    </Link>
  );
}

const services = [
  { icon: "01", title: "Cleaning", description: "A fresher, calmer space to come home to.", image: "https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=900&q=80", alt: "Professional cleaner caring for a bright home" },
  { icon: "02", title: "Plumbing", description: "Careful help with the essentials.", image: "https://images.unsplash.com/photo-1607472586893-edb57bdc0e39?auto=format&fit=crop&w=900&q=80", alt: "Plumber working on a home installation" },
  { icon: "03", title: "Electrical", description: "Reliable support for your home.", image: "https://images.unsplash.com/photo-1621905251189-08b45d6a269e?auto=format&fit=crop&w=900&q=80", alt: "Electrician carrying out residential electrical work" },
  { icon: "04", title: "Painting", description: "Thoughtful finishing touches.", image: "https://images.unsplash.com/photo-1562259949-e8e7689d7828?auto=format&fit=crop&w=900&q=80", alt: "Painter refreshing an interior wall" },
  { icon: "05", title: "Handyman", description: "The little jobs, beautifully handled.", image: "https://images.unsplash.com/photo-1621905252507-b35492cc74b4?auto=format&fit=crop&w=900&q=80", alt: "Tradesperson completing a home repair" },
  { icon: "06", title: "Gardening", description: "Make more of your outdoor space.", image: "https://images.unsplash.com/photo-1416879595882-3373a0480b5b?auto=format&fit=crop&w=900&q=80", alt: "Gardener tending a green residential garden" },
];

export default async function Home() {
  let accountHref = "/login";
  let accountLabel = "Sign in";

  try {
    const supabase = await createServerClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (user) {
      const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .maybeSingle();

      if (profile?.role === "admin") {
        accountHref = "/admin";
        accountLabel = "Admin dashboard";
      } else if (profile?.role === "professional") {
        accountHref = "/professional-dashboard";
        accountLabel = "Professional dashboard";
      } else {
        accountHref = "/dashboard";
        accountLabel = "My dashboard";
      }
    }
  } catch {
    // Keep the public homepage available if authentication is not configured.
  }

  return (
    <main className="havenly-page">
      <header className="havenly-header">
        <div className="havenly-header-inner">
          <HavenlyLogo />
          <nav className="home-nav" aria-label="Main navigation">
            <a href="#services">Services</a>
            <Link href="/how-it-works">How it works</Link>
            <a href="#professionals">For professionals</a>
            <Link href="/trust-and-safety">Trust &amp; safety</Link>
            <Link href={accountHref}>{accountLabel}</Link>
          </nav>
          <Link href="/signup" className="home-nav-cta">Get started</Link>
        </div>
      </header>

      <section className="home-free-trial" aria-label="Havenly introductory offer">
        <span className="home-free-trial-star">✦</span>
        <div><strong>Your first month is free</strong><span> No commitment. Cancel anytime.</span></div>
        <Link href="/professional-signup">Join Havenly <b>→</b></Link>
      </section>

      <section className="home-register-band" aria-label="Choose your Havenly account">
        <div className="home-register-intro">
          <span className="havenly-eyebrow">GET STARTED</span>
          <h2>Get started with Havenly</h2>
          <p>Choose how you would like to use Havenly. It only takes a few minutes to create your account.</p>
        </div>
        <div className="home-register-options">
          <Link href="/signup" className="home-register-card">
            <span className="home-register-number">FOR CUSTOMERS</span>
            <strong>Find help for your home</strong>
            <span>Browse services, request a booking and manage appointments.</span>
            <em className="home-register-action">Create a free customer account <b>→</b></em>
          </Link>
          <Link href="/professional-signup" className="home-register-card">
            <span className="home-register-number">FOR PROFESSIONALS</span>
            <strong>Grow your home services business</strong>
            <span>Showcase your services, set your availability and manage bookings.</span>
            <em className="home-register-action">Register as a professional <b>→</b></em>
          </Link>
        </div>
        <p className="home-register-signin">Already have an account? <Link href="/login">Sign in here</Link></p>
      </section>

      <section className="home-hero">
        <div className="home-hero-content">
          <span className="havenly-eyebrow">HOME SERVICES, CONSIDERED</span>
          <h1>Make yourself at home. We’ll take care of the rest.</h1>
          <p>
            From everyday upkeep to the finishing touches, find local professionals
            for the home you love.
          </p>
          <div className="home-hero-actions">
            <Link href="/signup" className="havenly-submit home-primary">
              Find a service <span>→</span>
            </Link>
            <Link href="/professional-signup" className="home-secondary">
              Join as a professional
            </Link>
          </div>
          <div className="home-location"><span>✦</span> Starting in Bedford, England</div>
        </div>
        <div className="home-hero-art" aria-label="Illustration of a welcoming home interior">
          <div className="home-art-photo">
            <span className="home-art-caption">Thoughtful care for the place you call home.</span>
          </div>
        </div>
      </section>

      <section className="home-explainer home-explainer-compact" id="how-it-works">
        <div className="home-explainer-copy">
          <span className="havenly-eyebrow">HOW HAVENLY WORKS</span>
          <h2>Home help, without the hassle.</h2>
          <p>See how to choose a service, send a request and connect with a professional in our short narrated guide.</p>
          <Link href="/how-it-works" className="home-explainer-link">Watch the 2-minute guide <span>▶</span></Link>
        </div>
        <Link href="/how-it-works" className="home-explainer-preview" aria-label="Watch the Havenly how it works video">
          <span className="home-preview-play">▶</span>
          <span className="home-preview-label">A simpler way to care for home</span>
          <span className="home-preview-duration">2 MIN · WITH VOICE-OVER</span>
        </Link>
      </section>

      <section className="home-services" id="services">
        <div className="home-section-heading">
          <span className="havenly-eyebrow">THE HAVENLY EDIT</span>
          <h2>Everything your home needs.</h2>
          <p>Explore the services we're bringing to Bedford.</p>
        </div>
        <div className="home-service-grid">
          {services.map((service) => (
            <Link href={`/book-service?service=${encodeURIComponent(service.title)}`} className="home-service-card" key={service.title}>
              <div className="home-service-image">
                <img src={service.image} alt={service.alt} loading="lazy" />
              </div>
              <div className="home-service-copy">
                <span className="home-service-icon">{service.icon}</span>
                <h3>{service.title}</h3>
              <p>{service.description}</p>
                <span className="home-service-arrow">Explore service →</span>
              </div>
            </Link>
          ))}
        </div>
        <p className="home-coming-soon">
          Service availability will grow as we welcome professionals to Havenly.
        </p>
      </section>

      <section className="home-trust-section">
        <div className="home-section-heading">
          <span className="havenly-eyebrow">A CLEARER WAY TO BOOK</span>
          <h2>A few things worth knowing.</h2>
          <p>We want every booking to start with clear expectations.</p>
        </div>
        <div className="home-trust-grid">
          <article><span>01</span><h3>Know who does the work</h3><p>Home services are carried out by the independent professional you choose. Check their profile and ask about relevant experience before confirming.</p></article>
          <article><span>02</span><h3>Agree the job and price</h3><p>Displayed hourly estimates are based on the time selected. Confirm the scope, materials, any minimum charge and final price with the professional before work begins.</p></article>
          <article><span>03</span><h3>Choose safely</h3><p>For gas or electrical work, check the professional’s relevant registration and qualifications. Ask for evidence of appropriate insurance before work starts.</p></article>
        </div>
        <Link href="/trust-and-safety" className="home-trust-link">Read important booking and safety information <span>→</span></Link>
      </section>

      <section className="home-professionals" id="professionals">
        <div>
          <span className="havenly-eyebrow">For skilled professionals</span>
          <h2>Good work deserves to be discovered.</h2>
          <p>
            Grow your visibility, introduce your services and apply to join
            the Havenly professional community.
          </p>
          <Link href="/professional-signup" className="home-professional-link">
            Apply to join Havenly <span>→</span>
          </Link>
        </div>
        <div className="home-professional-decoration">H.</div>
      </section>

      <footer className="home-footer">
        <div className="home-footer-main">
          <div><HavenlyLogo /><p>Home services. Independent professionals. One place to arrange them.</p></div>
          <div className="home-footer-links">
            <div><strong>Customers</strong><Link href="/signup">Customer registration</Link><Link href="/login">Customer sign in</Link><Link href="/dashboard">Customer dashboard</Link><Link href="/book-service">Book a service</Link></div>
            <div><strong>Professionals</strong><Link href="/professional-signup">Professional registration</Link><Link href="/professional-dashboard">Professional dashboard</Link></div>
            <div><strong>Information</strong><Link href="/trust-and-safety">Trust &amp; safety</Link><Link href="/how-it-works">How Havenly works</Link><Link href="/login">Sign in</Link></div>
          </div>
        </div>
        <div className="home-footer-bottom">
          <small>© {new Date().getFullYear()} Havenly Services. Bedford launch.</small>
          <Link href="/">Back to top ↑</Link>
        </div>
      </footer>
    </main>
  );
}
