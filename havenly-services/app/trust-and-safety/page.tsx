import Link from "next/link";

export default function TrustAndSafetyPage() {
  return (
    <main className="havenly-page trust-page">
      <header className="havenly-header">
        <div className="havenly-header-inner">
          <Link href="/" className="havenly-logo" aria-label="Havenly home">
            <span className="havenly-logo-mark">⌂</span><span className="havenly-logo-name">havenly.</span>
          </Link>
          <nav className="home-nav" aria-label="Main navigation">
            <Link href="/">Home</Link>
            <Link href="/how-it-works">How it works</Link>
            <Link href="/signup">Customer registration</Link>
            <Link href="/professional-signup">Professional registration</Link>
          </nav>
          <Link href="/login" className="home-nav-cta">Sign in</Link>
        </div>
      </header>

      <section className="trust-hero">
        <span className="havenly-eyebrow">IMPORTANT INFORMATION</span>
        <h1>Clear expectations. Safer home services.</h1>
        <p>What customers and professionals should understand before using Havenly.</p>
        <div className="trust-draft-notice">
          <strong>Pre-launch information</strong>
          <span>This page is a practical guide, not a substitute for Havenly’s final customer terms, professional agreement or privacy notice. Those documents must be completed and legally reviewed before live transactions begin.</span>
        </div>
      </section>

      <section className="trust-content">
        <article className="trust-callout">
          <span className="trust-index">01</span>
          <div>
            <h2>Havenly’s role</h2>
            <p>Havenly’s intended model is to operate as a marketplace. The customer’s service contract is with the independent professional who accepts the booking, not with Havenly. Havenly provides the online platform and booking tools and may facilitate payment where that option is available. Havenly and the professional have separate responsibilities, which must be explained in the applicable terms.</p>
            <p><strong>Before launch:</strong> display the professional’s legal or trading identity and contact details before the customer enters the service contract, and make clear when that contract is formed. Do not rely on a general marketplace disclaimer to avoid responsibilities that the law may place on Havenly.</p>
          </div>
        </article>

        <article className="trust-callout">
          <span className="trust-index">02</span>
          <div>
            <h2>Qualifications, insurance and property safety</h2>
            <p>Customers should check that a professional has the experience, qualifications and insurance appropriate to the work. Ask for evidence of public liability insurance and, where relevant, employers’ liability and professional indemnity cover.</p>
            <p>Gas work must be carried out by an appropriately registered Gas Safe engineer. Electrical work may require a qualified electrician and compliance with applicable building regulations. Havenly profile approval should not be interpreted as a qualification, insurance or background check unless the platform explicitly says which checks were completed and when.</p>
            <p><strong>Before launch:</strong> decide which documents are mandatory, who checks them, how expiry dates are monitored and what happens when a policy or qualification expires.</p>
          </div>
        </article>

        <article className="trust-callout">
          <span className="trust-index">03</span>
          <div>
            <h2>Prices, estimates and extra work</h2>
            <p>An hourly estimate based on the requested duration is not necessarily a fixed quote. Before work starts, the customer and professional should agree the job scope, rate, expected duration, minimum charges, materials, travel or call-out fees, VAT where applicable, and how additional work will be approved.</p>
            <p>Any change to the agreed price or scope should be approved by the customer before the extra work is carried out. The final checkout must make clear who receives the payment and how refunds are handled.</p>
          </div>
        </article>

        <article className="trust-callout">
          <span className="trust-index">04</span>
          <div>
            <h2>Cancellations and consumer rights</h2>
            <p>The 24-hour cancellation flag currently used in appointment management is an operational rule for identifying short-notice cancellations. It must not be described as removing or replacing statutory consumer rights.</p>
            <p>Online service contracts can carry a 14-day cancellation period. If a customer asks for the service to begin during that period, the required express request and acknowledgement must be collected. Different rules can apply where a service has been fully performed following a valid early-start request.</p>
            <p><strong>Before launch:</strong> provide the correct cancellation information and model cancellation form where required, and align the booking workflow, refund process and professional cancellation rules with the final contract.</p>
          </div>
        </article>

        <article className="trust-callout">
          <span className="trust-index">05</span>
          <div>
            <h2>Professional fees and subscriptions</h2>
            <p>The current proposed professional pricing is a one-off setup fee, a recurring monthly subscription and commission on completed or paid work, as configured by Havenly. The professional agreement must explain exactly when each charge is due, how commission is calculated, whether VAT applies, how subscription renewal works, how to cancel and what happens to open bookings after cancellation.</p>
            <p>Do not enable recurring live billing until the subscription terms, cancellation journey, receipts, failed-payment handling and refund process have been checked.</p>
          </div>
        </article>

        <article className="trust-callout">
          <span className="trust-index">06</span>
          <div>
            <h2>Personal information and access to homes</h2>
            <p>Havenly handles information that can reveal when a customer is at home and where they live. A privacy notice should explain the data collected, purposes and lawful bases, sharing with professionals and payment providers, retention periods, security, individual rights and how to raise a concern.</p>
            <p>Customers should avoid putting alarm codes, key-safe combinations or other security credentials in general booking notes. Any collection of access instructions needs a restricted, secure process and a clear deletion schedule.</p>
          </div>
        </article>

        <article className="trust-callout">
          <span className="trust-index">07</span>
          <div>
            <h2>Complaints, damage and emergencies</h2>
            <p>The final customer terms must explain how to report poor work, property damage, injury, suspected misconduct, missed appointments and payment disputes, including response times and escalation routes. Keep an auditable record of reports and outcomes.</p>
            <p>Havenly is not an emergency response service. For an immediate threat to life or safety, contact the emergency services. For urgent gas, electricity or water hazards, contact the relevant emergency provider.</p>
          </div>
        </article>
      </section>

      <section className="trust-launch-checklist">
        <span className="havenly-eyebrow">OWNER’S PRE-LAUNCH CHECKLIST</span>
        <h2>Resolve these before accepting live bookings.</h2>
        <ul>
          <li>Confirm the legal entity operating Havenly, registered address and public contact details.</li>
          <li>Obtain solicitor-reviewed customer terms, professional terms, cancellation wording and privacy notice.</li>
          <li>Make the professional’s identity, service contract formation point and direct service obligations clear before the customer confirms.</li>
          <li>Set minimum qualification, insurance and identity checks, including renewal monitoring.</li>
          <li>Complete a UK GDPR data map, retention schedule, security review and incident response plan.</li>
          <li>Complete Stripe Connect, payment, refund, chargeback and payout testing. Document Havenly’s precise role in taking and passing payment instructions.</li>
          <li>Arrange suitable business insurance, including cover appropriate to a home-services marketplace and its platform activities.</li>
        </ul>
        <p>These are launch actions, not claims that the checks or protections are already in place. Havenly’s marketplace model does not exclude liability for Havenly’s own acts, omissions or statutory obligations.</p>
        <Link href="/" className="home-trust-link">Return to Havenly home <span>→</span></Link>
      </section>

      <footer className="trust-footer"><span>© {new Date().getFullYear()} Havenly Services</span><Link href="/">Home</Link></footer>
    </main>
  );
}
