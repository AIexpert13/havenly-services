# Havenly Stripe Connect setup (test mode first)

## Commercial configuration

- Professional setup fee: GBP 49.00, charged once at first subscription checkout.
- Professional subscription: GBP 19.99 per month.
- Booking commission: 12% (1200 basis points).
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
OPENAI_API_KEY=...
OPENAI_CHAT_MODEL=gpt-5-mini
```

Keep the existing Supabase public URL and anon key. Never expose STRIPE_SECRET_KEY or SUPABASE_SERVICE_ROLE_KEY to browser code or variables prefixed with NEXT_PUBLIC_.

## Havenly website assistant

The website includes a floating Havenly Assistant chat widget and a server-side `/api/chat` route using the OpenAI Responses API. Add `OPENAI_API_KEY` to Vercel Preview to enable AI answers. `OPENAI_CHAT_MODEL` is optional and defaults to `gpt-5-mini`. Keep the API key server-side only, set an appropriate usage budget in the OpenAI platform, and test the assistant's answers before enabling it on Production. The assistant is limited to Havenly topics and is instructed not to collect payment details, passwords or full home addresses.

## Stripe dashboard

1. Create or use a Stripe test-mode platform account.
2. Enable Connect and Express connected accounts.
3. Configure the platform branding and support details.
4. Create a webhook endpoint at `/api/stripe/webhooks`.
5. Subscribe to `account.updated`, `checkout.session.completed`, `invoice.paid`, `invoice.payment_failed`, `customer.subscription.updated`, `customer.subscription.deleted`, and `charge.refunded`.
6. Enable Connect events for connected-account activity. Use the webhook signing secret generated for this endpoint.

## API routes included

- `POST /api/stripe/connect/account`: create a GB Express connected account for an approved professional.
- `POST /api/stripe/connect/onboarding-link`: create a Stripe-hosted onboarding link.
- `POST /api/stripe/billing/checkout`: create a Checkout subscription with the £49 one-time setup item and £19.99 recurring monthly item.
- `POST /api/stripe/billing/portal`: open Stripe's customer billing portal.
- `POST /api/bookings/quote`: create a quote for a booking assigned to the authenticated professional.
- `POST /api/bookings/checkout`: create a full-payment Checkout Session for a fixed-price offer or a pending quote. The direct charge is created in the connected professional account and includes a 12% application fee.

## Database

Review and apply `supabase/migrations/20261214_stripe_connect_marketplace.sql` in Supabase SQL Editor after taking a backup. The migration adds payment tables and booking fields without dropping existing data.

## Important before customer-facing launch

This PR provides the secure server-side payment foundation. The existing booking page and dashboards still need their customer/professional payment controls wired to these endpoints, and the professional service-offer management UI needs to be added. The Havenly website assistant is included but requires an OpenAI API key in Vercel Preview before it can answer visitors. Do not advertise online payment as available until those screens, webhook handling, refunds, and end-to-end tests have been completed.

The current connected-account onboarding is GB-only. Add countries only after confirming Stripe Connect cross-border eligibility and local compliance. Stripe processing fees are intended to be charged to the connected professional account under the selected Direct Charges configuration; confirm the exact Connect fee configuration in the Stripe platform dashboard before launch.
