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
  { icon: "01", title: "Cleaning", description: "A fresher, calmer space to come home to." },
  { icon: "02", title: "Plumbing", description: "Careful help with the essentials." },
  { icon: "03", title: "Electrical", description: "Reliable support for your home." },
  { icon: "04", title: "Painting", description: "Thoughtful finishing touches." },
  { icon: "05", title: "Handyman", description: "The little jobs, beautifully handled." },
  { icon: "06", title: "Gardening", description: "Make more of your outdoor space." },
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
          <span className="havenly-eyebrow">HOME SERVICES, CONSIDERED</span>
          <h1>Make yourself at home. We’ll take care of the rest.</h1>
          <p>
            From everyday upkeep to the finishing touches, find trusted help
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

      <section className="home-explainer" aria-labelledby="home-explainer-title">
        <div className="home-explainer-copy">
          <span className="havenly-eyebrow">HOW HAVENLY WORKS</span>
          <h2 id="home-explainer-title">A better way to look after home.</h2>
          <p>From finding the right service to getting the job taken care of, getting help starts here.</p>
          <Link href="/book-service" className="home-explainer-link">Explore services <span>→</span></Link>
        </div>
        <div className="home-explainer-stage" role="img" aria-label="An animated guide showing how to choose a home service, send a request, connect with a professional and enjoy a cared-for home">
          <div className="home-explainer-scene">
            <div className="explainer-window">
              <div className="explainer-window-top"><span></span><span></span><span></span><b>YOUR HOME, IN GOOD HANDS</b></div>
              <div className="explainer-home-art">
                <div className="explainer-sun"></div>
                <div className="explainer-house"><div className="explainer-roof"></div><div className="explainer-door"></div><div className="explainer-window-left"></div><div className="explainer-window-right"></div></div>
                <div className="explainer-ground"></div>
                <div className="explainer-plant">✳</div>
              </div>
              <div className="explainer-progress"><i></i><i></i><i></i><i></i></div>
            </div>
            <div className="explainer-step-card step-one"><span>01</span><div><strong>Choose a service</strong><small>Cleaning, repairs and more</small></div><b>⌂</b></div>
            <div className="explainer-step-card step-two"><span>02</span><div><strong>Send your request</strong><small>Tell us what you need</small></div><b>✓</b></div>
            <div className="explainer-step-card step-three"><span>03</span><div><strong>Meet your professional</strong><small>Take the next step with confidence</small></div><b>✳</b></div>
            <div className="explainer-step-card step-four"><span>04</span><div><strong>Feel at home</strong><small>Enjoy a little more peace of mind</small></div><b>♡</b></div>
          </div>
          <p className="home-explainer-caption"><span className="explainer-live-dot"></span> Four simple steps. A little more ease at home.</p>
        </div>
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
