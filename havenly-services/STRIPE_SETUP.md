# Havenly Stripe Connect setup (test mode first)

## Commercial configuration

- Professional setup fee: GBP 24.99, charged once at first subscription checkout.
- Professional subscription: GBP 9.99 per month.
- Booking commission: 7.99% (799 basis points).
- Introductory offer: first 30 days of the recurring membership are free; the setup fee remains payable at checkout.
- Customer booking: full amount paid online before confirmation.
- Fixed-price offers and professional quotes are both supported by the payment API.
- Connected account country is currently GB. International onboarding is deliberately not enabled yet.

## Environment variables

Add these to the Vercel Preview environment first, using Stripe test-mode credentials:

```env
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
SUPABASE_SERVICE_ROLE_KEY=...
NEXT_PUBLIC_APP_URL=https://your-preview-domain
```

Keep the existing Supabase public URL and anon key. Never expose STRIPE_SECRET_KEY or SUPABASE_SERVICE_ROLE_KEY to browser code or variables prefixed with NEXT_PUBLIC_.

## Havenly website assistant

The website includes a floating Havenly Assistant widget backed by a simple built-in FAQ. It does not call an external AI provider and does not require an API key or paid AI subscription. It answers common questions about services, booking, customer registration, professional applications and payment availability. Unknown questions receive a safe response directing visitors to the relevant website pages.

## Stripe dashboard

1. Create or use a Stripe test-mode platform account.
2. Enable Connect and Express connected accounts.
3. Configure the platform branding and support details.
4. Create a webhook endpoint at `/api/stripe/webhooks`.
5. In the Stripe Billing customer portal configuration, enable customers to cancel their subscription and review their billing details. This is required for the advertised self-service cancellation option.
6. Subscribe to `account.updated`, `checkout.session.completed`, `invoice.paid`, `invoice.payment_failed`, `customer.subscription.updated`, `customer.subscription.deleted`, and `charge.refunded`.
7. Enable Connect events for connected-account activity. Use the webhook signing secret generated for this endpoint.

## API routes included

- `POST /api/stripe/connect/account`: create a GB Express connected account for an approved professional.
- `POST /api/stripe/connect/onboarding-link`: create a Stripe-hosted onboarding link.
- `POST /api/stripe/billing/checkout`: create a Checkout subscription with the £24.99 one-time setup item and £9.99 recurring monthly item.
- `POST /api/stripe/billing/portal`: open Stripe's customer billing portal.
- `POST /api/bookings/quote`: create a quote for a booking assigned to the authenticated professional.
- `POST /api/bookings/checkout`: create a full-payment Checkout Session for a fixed-price offer or a pending quote. The direct charge is created in the connected professional account and includes a 7.99% application fee.

## Database

Review and apply `supabase/migrations/20261214_stripe_connect_marketplace.sql` in Supabase SQL Editor after taking a backup. Then apply `supabase/migrations/20261216_professional_introductory_offer.sql` to set the £24.99 setup fee, £9.99 monthly price, 7.99% commission and one-month free trial. The migrations add or update payment settings without dropping existing booking data.

## Important before customer-facing launch

This PR provides the secure server-side payment foundation. The existing booking page and dashboards still need their customer/professional payment controls wired to these endpoints, and the professional service-offer management UI needs to be added. Do not advertise online payment as available until those screens, webhook handling, refunds, and end-to-end tests have been completed.

The current connected-account onboarding is GB-only. Add countries only after confirming Stripe Connect cross-border eligibility and local compliance. Stripe processing fees are intended to be charged to the connected professional account under the selected Direct Charges configuration; confirm the exact Connect fee configuration in the Stripe platform dashboard before launch.
