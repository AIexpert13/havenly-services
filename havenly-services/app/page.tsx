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
  { icon: "07", title: "Dog Walking", description: "Reliable, caring walks for your four-legged companions." },
  { icon: "08", title: "Window Cleaning", description: "Streak-free windows that brighten your home." },
  { icon: "09", title: "Pet Sitting", description: "Thoughtful care for your pets while you are away." },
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
  let pricing = { setup_fee_pence: 2499, monthly_subscription_pence: 999, commission_rate_bps: 799, subscription_free_months: 1 };
  try {
    const supabase = await createServerClient();
    const { data } = await supabase.from("havenly_pricing_settings")
      .select("setup_fee_pence, monthly_subscription_pence, commission_rate_bps, subscription_free_months")
      .eq("id", true).maybeSingle();
    if (data) pricing = data;
  } catch {
    // Keep the published introductory offer visible if pricing is temporarily unavailable.
  }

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
            <Link href="/signup">Customer registration</Link>
            <Link href="/professional-signup">Professional registration</Link>
            <Link href={accountHref}>{accountLabel}</Link>
          </nav>
          <Link href="/professional-signup" className="home-nav-cta">Join for free</Link>
        </div>
      </header>

      <section className="home-quick-register" aria-label="Havenly launch offers">
        <div className="home-quick-register-copy">
          <span className="home-quick-register-kicker">✨ THE HAVENLY BEDFORD LAUNCH OFFER</span>
          <strong>More help for your home. More opportunities for local professionals.</strong>
          <div className="home-quick-register-benefits">
            <span><b>Customers:</b> Register and use Havenly for free. Browse local professionals and book the services you need. You pay the professional for the service.</span>
            <span><b>Professionals:</b> Join Havenly and get your first month free.</span>
          </div>
        </div>
        <div className="home-quick-register-actions">
          <Link href="/signup" className="home-quick-customer">I'm a customer <span>→</span></Link>
          <Link href="/professional-signup" className="home-quick-professional">I'm a professional <span>→</span></Link>
        </div>
      </section>

      <section className="home-hero">
        <div className="home-hero-content">
          <span className="havenly-eyebrow">HOME SERVICES, CONSIDERED</span>
          <h1>Make yourself at home. We’ll take care of the rest.</h1>
          <p>
            From everyday upkeep to pet care, find trusted local help for the home and companions you love. Create an account and book through Havenly for free. You pay the professional directly for the service.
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



      <section className="home-customer-free" aria-label="Free for customers">
        <div className="home-customer-free-mark">£0</div>
        <div>
          <span className="havenly-eyebrow">FOR CUSTOMERS</span>
          <h2>Havenly is completely free for customers.</h2>
          <p>No customer subscription, no registration fee and no Havenly booking fee. Create an account and request services at no cost. You only pay the professional for the service you agree with them.</p>
        </div>
        <Link href="/signup" className="home-customer-free-cta">Create your free account <span>→</span></Link>
      </section>

      <section className="home-flyer-promo" aria-label="Discover Havenly services">
        <div className="home-flyer-promo-copy">
          <span className="havenly-eyebrow">YOUR HOME, OUR TRUSTED NETWORK</span>
          <h2>One place for the help your home needs.</h2>
          <p>From cleaning and repairs to gardening and dog walking, discover local services and request the help you need through Havenly.</p>
          <div className="home-flyer-promo-actions">
            <Link href="/book-service" className="home-flyer-primary">Browse services <span>→</span></Link>
            <Link href="/professional-signup" className="home-flyer-secondary">Join as a professional</Link>
          </div>
          <small>Starting in Bedford, England</small>
        </div>
        <Link href="/book-service" className="home-flyer-image-link" aria-label="View Havenly services and start a booking">
          <img src="/HavenlyFlyer.webp" alt="Havenly Services promotional flyer showing cleaning, electrical, plumbing, dog walking, gardening, painting and handyman services" />
          <span>Explore Havenly services <span aria-hidden="true">↗</span></span>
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
            <Link href={`/book-service?service=${encodeURIComponent(service.title)}`} className={`home-service-card${service.title === "Dog Walking" ? " home-service-card-dog" : service.title === "Window Cleaning" ? " home-service-card-window" : service.title === "Pet Sitting" ? " home-service-card-pets" : ""}`} key={service.title}>
              {service.title === "Pet Sitting" && (
                <img className="home-service-pets-image" src="/images/PetSitting.png" alt="A happy dog and cat relaxing together at home" loading="lazy" />
              )}
              {service.title === "Dog Walking" && (
                <img
                  className="home-service-dog-image"
                  src="/images/Dogwalking.png"
                  alt="Dog walker enjoying an outdoor walk with a happy dog"
                  loading="lazy"
                />
              )}
              {service.title === "Window Cleaning" && (
                <img
                  className="home-service-window-image"
                  src="/images/window-cleaning.png"
                  alt="Professional window cleaner washing a home's exterior windows"
                  loading="lazy"
                />
              )}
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

      <section className="home-public-pricing" id="professional-pricing">
        <div className="home-public-pricing-heading">
          <span className="havenly-eyebrow">A clear, simple offer</span>
          <h2>Join Havenly as a professional.</h2>
          <p>Start with an introductory free month. Cancel anytime.</p>
        </div>
        <div className="home-public-pricing-grid">
          <article><span>INTRODUCTORY OFFER</span><strong>{pricing.subscription_free_months} {pricing.subscription_free_months === 1 ? "month" : "months"} free</strong><small>Membership trial</small></article>
          <article><span>ONE-TIME</span><strong>£{(pricing.setup_fee_pence / 100).toFixed(2)}</strong><small>Setup fee</small></article>
          <article><span>AFTER YOUR FREE PERIOD</span><strong>£{(pricing.monthly_subscription_pence / 100).toFixed(2)}</strong><small>Monthly subscription</small></article>
          <article><span>PER COMPLETED BOOKING</span><strong>{(pricing.commission_rate_bps / 100).toFixed(2)}%</strong><small>Service commission</small></article>
        </div>
        <p className="home-public-pricing-note">No long-term commitment. Commission is deducted from your service earnings.</p>
        <Link href="/professional-signup" className="home-public-pricing-cta">Join for free <span>→</span></Link>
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
            <div><strong>Legal</strong><Link href="/legal#customer-terms">Customer terms</Link><Link href="/legal#professional-terms">Professional terms</Link><Link href="/legal#privacy">Privacy notice</Link><Link href="/legal#cookies">Cookie policy</Link><Link href="/legal#cancellations">Cancellations & refunds</Link><Link href="/legal#complaints">Complaints</Link></div>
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
