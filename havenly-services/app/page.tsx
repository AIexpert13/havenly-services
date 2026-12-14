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
  { icon: "🧹", title: "Cleaning", description: "A fresher, cleaner home." },
  { icon: "🔧", title: "Plumbing", description: "Help with everyday plumbing." },
  { icon: "⚡", title: "Electrical", description: "Electrical help for your home." },
  { icon: "🎨", title: "Painting", description: "Give your space a refresh." },
  { icon: "🪛", title: "Handyman", description: "Those little jobs, taken care of." },
  { icon: "🌿", title: "Gardening", description: "Keep your outdoor space lovely." },
];

const accessLinks = [
  {
    number: "01",
    icon: "⌂",
    title: "Customer area",
    description: "Create an account, request a home service and keep track of your bookings.",
    primary: { label: "Register as a customer", href: "/signup" },
    secondary: { label: "Customer dashboard", href: "/dashboard" },
  },
  {
    number: "02",
    icon: "✳",
    title: "Professional area",
    description: "Apply to join the Havenly network and manage your professional application.",
    primary: { label: "Register as a professional", href: "/professional-signup" },
    secondary: { label: "Professional dashboard", href: "/professional-dashboard" },
  },
  {
    number: "03",
    icon: "▦",
    title: "Administration",
    description: "Review professional applications and manage customer bookings.",
    primary: { label: "Admin dashboard", href: "/admin" },
    secondary: { label: "Sign in to your account", href: "/login" },
  },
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
            <a href="#how-it-works">How it works</a>
            <a href="#professionals">For professionals</a>
            <a href="#account-links">All pages</a>
            <Link href={accountHref}>{accountLabel}</Link>
          </nav>
          <Link href="/signup" className="home-nav-cta">Get started</Link>
        </div>
      </header>

      <section className="home-hero">
        <div className="home-hero-content">
          <span className="havenly-eyebrow">A better way to care for your home</span>
          <h1>Your home, in <em>trusted</em> hands.</h1>
          <p>
            Discover convenient home services and connect with professionals
            for the jobs that make your house feel like home.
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
          <div className="home-art-card">
            <div className="home-art-sun" />
            <div className="home-art-window"><div /><div /></div>
            <div className="home-art-sofa"><span /><span /></div>
            <div className="home-art-table" />
            <div className="home-art-plant">✳</div>
          </div>
          <div className="home-art-caption">
            <span className="home-caption-star">✦</span>
            <span>Make home feel even better.</span>
          </div>
        </div>
      </section>

      <section className="home-services" id="services">
        <div className="home-section-heading">
          <span className="havenly-eyebrow">What can we help with?</span>
          <h2>Care for every corner of your home.</h2>
          <p>Explore the services we're bringing to Bedford.</p>
        </div>
        <div className="home-service-grid">
          {services.map((service) => (
            <Link href={`/book-service?service=${encodeURIComponent(service.title)}`} className="home-service-card" key={service.title}>
              <span className="home-service-icon">{service.icon}</span>
              <h3>{service.title}</h3>
              <p>{service.description}</p>
              <span className="home-service-arrow">Explore service →</span>
            </Link>
          ))}
        </div>
        <p className="home-coming-soon">
          Service availability will grow as we welcome professionals to Havenly.
        </p>
      </section>

      <section className="home-how" id="how-it-works">
        <div className="home-section-heading">
          <span className="havenly-eyebrow">Simple by design</span>
          <h2>A little help, made easy.</h2>
          <p>Our aim is to make finding home services straightforward.</p>
        </div>
        <div className="home-steps">
          <article><span>01</span><h3>Choose a service</h3><p>Tell us what needs doing around your home.</p></article>
          <article><span>02</span><h3>Share your details</h3><p>Give us the information needed for your request.</p></article>
          <article><span>03</span><h3>Take the next step</h3><p>We'll work towards connecting you with the right professional.</p></article>
        </div>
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

      <section className="home-access" id="account-links">
        <div className="home-section-heading">
          <span className="havenly-eyebrow">Havenly account access</span>
          <h2>Everything you need, all in one place.</h2>
          <p>Choose your area below. You can also sign in to access the dashboard linked to your account.</p>
        </div>
        <div className="home-access-grid">
          {accessLinks.map((item) => (
            <article className="home-access-card" key={item.number}>
              <div className="home-access-card-top">
                <span className="home-access-icon">{item.icon}</span>
                <span className="home-access-number">{item.number}</span>
              </div>
              <h3>{item.title}</h3>
              <p>{item.description}</p>
              <div className="home-access-actions">
                <Link href={item.primary.href} className="home-access-primary">{item.primary.label}<span>→</span></Link>
                <Link href={item.secondary.href} className="home-access-secondary">{item.secondary.label}</Link>
              </div>
            </article>
          ))}
        </div>
        <div className="home-access-booking">
          <div><strong>Already have a customer account?</strong><span>Sign in to request a service or view your bookings.</span></div>
          <Link href="/login">Sign in to book a service <span>→</span></Link>
        </div>
      </section>

      <footer className="home-footer">
        <div className="home-footer-main">
          <div><HavenlyLogo /><p>Quality home services. Trusted professionals. On demand.</p></div>
          <div className="home-footer-links">
            <div><strong>Customers</strong><Link href="/signup">Customer registration</Link><Link href="/login">Customer sign in</Link><Link href="/dashboard">Customer dashboard</Link><Link href="/book-service">Book a service</Link></div>
            <div><strong>Professionals</strong><Link href="/professional-signup">Professional registration</Link><Link href="/professional-dashboard">Professional dashboard</Link></div>
            <div><strong>Administration</strong><Link href="/admin">Admin dashboard</Link></div>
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
