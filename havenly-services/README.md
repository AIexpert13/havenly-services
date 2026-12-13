# Havenly Services

A multi-market home-services marketplace starter for the UK, UAE and Bahrain.

## Current status

This repository contains the first responsive customer-facing web prototype:
- Brand-led homepage and service discovery
- Country and city selector (Bedford, London, Dubai, Manama)
- Search/filter for service categories
- Responsive desktop and mobile layout
- Initial booking-intent interaction

**Not yet implemented:** real customer/provider authentication, live availability, booking persistence, payment processing, provider onboarding, operations/admin workflows, push notifications, production analytics, native iOS/Android binaries, and legal/compliance review. Displayed prices are illustrative.

## Technology direction

- Next.js + TypeScript for the website and future API layer
- React Native + Expo for customer and professional mobile apps
- Supabase/Postgres for data, authentication and row-level security
- Vercel for web deployment and preview environments
- Payment integrations selected per launch market

## Run locally

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open http://localhost:3000.

## Deployment

1. Push this repository to a GitHub repository owned by the account that will own the Vercel project.
2. Import the repository in Vercel.
3. Set the framework to Next.js and deploy.
4. Add production environment variables only after the backend and payment providers are provisioned.

Vercel Hobby is for personal/non-commercial use; a commercial marketplace launch needs an appropriate commercial hosting plan.

## Proposed monorepo expansion

```text
apps/
  web/             # customer website + admin console
  customer-mobile/ # Expo customer app
  pro-mobile/      # Expo service professional app
packages/
  domain/          # shared types and validation
  ui/              # shared design system
  config/          # country/city/currency configuration
supabase/
  migrations/
  seed/
```

## Market configuration

Initial markets:
- UK: Bedford, London; GBP
- UAE: Dubai; AED
- Bahrain: Manama; BHD

Keep market-specific pricing, tax, legal copy, provider checks, languages, payment rails and service availability configurable rather than hard-coded.
