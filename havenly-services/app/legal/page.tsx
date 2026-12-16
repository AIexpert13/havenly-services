import Link from "next/link";
import type { ReactNode } from "react";

export const metadata = {
  title: "Legal information | Havenly Services",
  description: "Havenly customer and professional terms, privacy, cookies, cancellations and complaints information."
};

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return <section className="legal-document-section" id={id}><h2>{title}</h2>{children}</section>;
}

export default function LegalPage() {
  return (
    <main className="legal-page">
      <header className="legal-header"><Link href="/" className="professional-brand"><span className="professional-brand-icon">⌂</span>havenly<span>.</span></Link><Link href="/">Back to Havenly</Link></header>
      <div className="legal-hero"><span className="professional-form-kicker">HAVENLY SERVICES</span><h1>Legal information</h1><p>Clear information about using Havenly, working with us and how personal information is handled.</p><small>Document version 1.0 · 16 December 2026 · Draft for legal review</small></div>
      <nav className="legal-index" aria-label="Legal documents">
        <a href="#customer-terms">Customer terms</a><a href="#professional-terms">Professional terms</a><a href="#privacy">Privacy notice</a><a href="#cookies">Cookies</a><a href="#cancellations">Cancellations and refunds</a><a href="#complaints">Complaints</a>
      </nav>
      <article className="legal-document">
        <div className="legal-review-notice"><strong>Important before public launch</strong><p>These are platform terms and policy drafts prepared for Havenly's current service model. The legal identity and contact details of the operating business, final payment/refund arrangements, insurance requirements and operational procedures must be confirmed by Havenly and reviewed by a UK solicitor or data-protection specialist before these documents are treated as final.</p></div>

        <Section id="customer-terms" title="1. Customer Terms and Conditions">
          <p>These terms govern your use of the Havenly website and account as a customer. By creating an account or using the platform, you agree to these terms. If you do not agree, do not use the platform.</p>
          <h3>1.1 What Havenly does</h3><p>Havenly provides an online platform intended to help customers find and request home services from independent service professionals. Unless a booking confirmation expressly says otherwise, Havenly acts as a platform facilitating introductions and booking administration. The professional, not Havenly, is responsible for carrying out the agreed work.</p>
          <h3>1.2 Accounts and information</h3><p>You must be at least 18, provide accurate and current information, keep your login details secure and tell us if you believe your account has been accessed without permission. You must not misuse the platform, submit false requests or use it for unlawful purposes.</p>
          <h3>1.3 Requests and bookings</h3><p>A service request is not a confirmed appointment until the platform or the professional clearly confirms it. Before a booking is confirmed, check the service description, scope, price, address, appointment details and any conditions supplied by the professional. Changes to the work or price should be agreed before additional work is undertaken.</p>
          <h3>1.4 Payments</h3><p>Any customer price, deposit, payment schedule or platform fee will be shown before you commit to a paid booking. Do not make an off-platform payment unless the booking instructions expressly permit it. Payment processing may be provided by a third-party payment provider and is subject to that provider's terms.</p>
          <h3>1.5 Your responsibilities</h3><p>Provide safe and reasonable access to the property, explain relevant risks or special requirements, secure pets where appropriate and treat professionals respectfully. You must not request work that is illegal or outside the professional's stated competence.</p>
          <h3>1.6 Quality, damage and safety</h3><p>Professionals are responsible for the standard, safety and lawful performance of their work, including any required qualifications, permissions and insurance. Havenly does not itself perform home repairs, cleaning or other trade services. This wording does not remove any rights you have under applicable consumer law or any responsibility that cannot legally be excluded.</p>
          <h3>1.7 Suspension and termination</h3><p>We may restrict or suspend access where reasonably necessary to investigate suspected fraud, abuse, safety concerns, unlawful activity or a material breach of these terms. We will aim to act fairly and explain the reason where it is appropriate and lawful to do so.</p>
          <h3>1.8 Consumer rights and liability</h3><p>Nothing in these terms limits statutory consumer rights or excludes liability for death or personal injury caused by negligence, fraud, fraudulent misrepresentation or any other liability that cannot lawfully be limited. Any other limitation of liability must be reasonable and permitted by law.</p>
          <h3>1.9 Changes and governing law</h3><p>We may update these terms and will publish the current version and date here. The laws of England and Wales apply, subject to any mandatory consumer protections that apply where you live.</p>
        </Section>

        <Section id="professional-terms" title="2. Professional Terms and Conditions">
          <p>These terms apply to independent professionals who apply to join or use the Havenly platform. Registration does not guarantee acceptance, leads, bookings or earnings.</p>
          <h3>2.1 Independent business</h3><p>You operate your own independent business and are not an employee, worker, partner or agent of Havenly. You are responsible for your tax, National Insurance, business registrations, licences, qualifications, permits and legal obligations.</p>
          <h3>2.2 Accurate profile and competence</h3><p>You must provide accurate identity, business, service, experience and contact information; only offer work you are competent and authorised to perform; keep your availability current; and promptly tell Havenly about material changes. You must not make misleading claims about qualifications, checks or insurance.</p>
          <h3>2.3 Customer work and conduct</h3><p>You are responsible for agreeing the scope, price, timing and requirements of each job with the customer, delivering the work with reasonable care and skill, complying with health and safety law, protecting customer property and data, and communicating promptly about delays or changes. Do not begin additional chargeable work without the customer's agreement.</p>
          <h3>2.4 Insurance and checks</h3><p>You must hold any insurance required by law or reasonably necessary for the services you provide and provide evidence if requested. Havenly's review of an application must not be represented as a guarantee of competence, identity, criminal-record status, insurance or quality unless a specific check has actually been completed and its scope is clearly stated.</p>
          <h3>2.5 Fees and commission</h3><p>The introductory offer and fees are displayed on the professional registration page and may be changed prospectively by Havenly. Your applicable one-time setup fee, free membership period, monthly subscription and service commission are the amounts displayed and expressly accepted by you at the point of registration or subscription. The fee summary recorded with your account is the reference for the offer you accepted. Any VAT, payment timing, renewal date, failed-payment handling and refund terms must be shown before payment is taken. VAT treatment, payment timing, renewal date, failed payments and any refunds must be displayed before payment is taken. Commission applies only as described in the relevant booking/payment flow.</p>
          <h3>2.6 Customer payments and cancellations</h3><p>Follow the payment and booking process presented by Havenly. Do not collect a platform-managed payment twice or misrepresent a payment as received. Honour confirmed appointments or promptly agree changes with the customer. The cancellation and refund terms for each booking must be made clear before confirmation.</p>
          <h3>2.7 Customer information and confidentiality</h3><p>Use customer information only to respond to the request and perform the booking. Keep it secure, do not sell or disclose it, and delete or return it when no longer needed unless the law requires retention. Where you determine the purposes and means of processing customer information for your own business, you may have separate controller obligations under data protection law.</p>
          <h3>2.8 Reviews, content and suspension</h3><p>You must not manipulate reviews, harass customers, discriminate unlawfully or upload content you do not have rights to use. Havenly may review reports and restrict accounts where there are credible safety, fraud, legal or serious conduct concerns.</p>
          <h3>2.9 Ending membership</h3><p>You may request cancellation of your membership using the account or contact route made available by Havenly. The effective date, any final subscription payment, outstanding commission and treatment of bookings already accepted must be confirmed clearly. Cancellation does not remove obligations relating to existing bookings or amounts already due.</p>
        </Section>

        <Section id="privacy" title="3. Privacy Notice">
          <p>Havenly should identify the legal entity operating the service and its contact details here before launch. That entity will generally be the data controller for personal information processed to operate the platform.</p>
          <h3>3.1 Information we may collect</h3><p>Depending on how you use the platform, this may include name, email address, phone number, account role, service address or postcode, booking details, professional service and experience information, communications, support requests, account activity and payment status. Full card details should be handled by the payment provider, not stored by Havenly unless a compliant payment architecture expressly requires it.</p>
          <h3>3.2 Why information is used</h3><p>Information is used to create and secure accounts, connect customers and professionals, manage requests and bookings, communicate about services, administer fees and payments, prevent fraud and abuse, provide support, meet legal obligations and improve the platform.</p>
          <h3>3.3 Lawful bases</h3><p>Depending on the purpose, the lawful basis may be taking steps at your request or performing a contract, complying with a legal obligation, pursuing legitimate interests such as platform security and service administration, or consent where consent is required. Marketing consent should be separate, optional and withdrawable.</p>
          <h3>3.4 Sharing and processors</h3><p>Information may be shared with the other party to a booking to the extent needed to arrange and perform the service, and with service providers such as hosting, database, authentication, email and payment providers. Providers should be subject to appropriate contractual and security safeguards. Information may also be disclosed where required by law.</p>
          <h3>3.5 Retention and international transfers</h3><p>Information should be retained only for as long as necessary for the purposes described, including legitimate accounting, dispute and legal requirements. Where information is transferred outside the UK, appropriate UK data-transfer safeguards must be in place where required.</p>
          <h3>3.6 Your rights</h3><p>Subject to legal conditions and exemptions, you may request access, correction, deletion, restriction, portability or object to certain processing. You may withdraw consent where processing relies on consent. You can also complain to the Information Commissioner's Office (ICO). The operating business must publish a working privacy contact route before launch.</p>
          <h3>3.7 Security and incidents</h3><p>Havenly should apply appropriate technical and organisational measures to protect personal information and assess and report personal-data breaches in accordance with applicable law.</p>
        </Section>

        <Section id="cookies" title="4. Cookie Policy">
          <p>The website may use strictly necessary technologies to provide account sign-in, security and core site functions. Any analytics, advertising or other non-essential cookies or similar technologies must not be set before valid consent where UK law requires consent.</p>
          <p>Before launch, Havenly must inventory the cookies and third-party scripts actually used, explain their purpose and duration, provide a clear consent choice, make rejection as easy as acceptance, and allow users to change or withdraw their choice. Browser settings can also be used to manage cookies, although blocking necessary cookies may affect site functionality.</p>
        </Section>

        <Section id="cancellations" title="5. Cancellations, refunds and rescheduling">
          <p>The current booking workflow allows cancellation without a fee up to 24 hours before the appointment. Cancellations within 24 hours can still be requested, but are flagged for Havenly review. The platform does not automatically apply a late-cancellation charge. A professional must not impose a new cancellation charge after confirmation unless it was clearly disclosed and lawfully agreed.</p>
          <p>Customers and professionals can request cancellation or rescheduling from their appointment dashboard. The other party must respond to rescheduling requests. Professionals should promptly respond to cancellation requests and must not mark work as completed if it was not performed. Refund eligibility depends on whether any payment was actually taken, the booking terms, what service was supplied, the reason for cancellation and statutory consumer rights.</p>
          <p>For services booked online, statutory cancellation rights may apply. There are exceptions and special rules, including for certain services scheduled for a specific date or period and where a customer asks for a service to begin during a cancellation period. Havenly must provide the legally required information and obtain any required express request or acknowledgement. This policy does not remove statutory rights.</p>
          <p><strong>Operational item to complete:</strong> confirm the support escalation and any refund handling before enabling online payments. The current booking request workflow records payment preference only and does not take payment automatically.</p>
        </Section>

        <Section id="complaints" title="6. Complaints and dispute handling">
          <p>If you have a concern, first use the booking or account support route to provide the booking reference, a clear description and any relevant photographs or messages. Do not include payment-card details or unnecessary sensitive information.</p>
          <p>Havenly should acknowledge complaints, assess urgent safety concerns promptly, gather information from the parties, explain the outcome and record any agreed resolution. Complaints about the quality or safety of work may need to be addressed directly with the independent professional as well as with Havenly. Nothing here limits your right to pursue statutory remedies or seek advice from an appropriate consumer body.</p>
          <p><strong>Operational item to complete:</strong> publish the Havenly complaints email or support contact, expected response times and escalation route before launch.</p>
        </Section>

        <div className="legal-document-end"><p>Last updated: 16 December 2026. Version: 2026-12-16-v1.</p><p>These documents are drafts for review and should not be treated as a substitute for advice on Havenly's final operating model.</p><Link href="/">Return to Havenly home</Link></div>
      </article>
      <footer className="professional-page-footer"><span>© {new Date().getFullYear()} Havenly Services</span><span>Bedford, United Kingdom</span></footer>
    </main>
  );
}
