# Havenly India deployment

This branch is the Karnataka, India variant of Havenly. Keep it separate from the UK `main` deployment.

## India configuration

- Country: India (`IN`)
- Currency: INR (`₹`)
- One-time professional setup: ₹4,999
- Monthly professional subscription: ₹999 after the existing one-month introductory period
- Service commission: 7.9%
- Money values in database integer columns ending in `_pence` are stored as minor units. For this India deployment, those values are paise (100 paise = ₹1).

## Supported registration and booking cities

Bengaluru, Mysuru, Mangaluru, Hubballi-Dharwad, Belagavi, Kalaburagi, Davangere, Ballari, Shivamogga and Tumakuru.

The UI restricts customer, professional and booking city selection to this list. The database migration seeds the same allowlist, and the auth trigger and booking validation reject unsupported cities.

## Database isolation

1. Create a separate Supabase project or a Supabase development branch dedicated to India.
2. Do not apply the India migration to the existing UK production database.
3. Apply `supabase/migrations/20261217_havenly_india_karnataka.sql` to the India database after the existing Havenly schema and migrations have been installed.
4. Configure the India deployment's `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` to point only to that India database.
5. Keep UK and India authentication users, bookings, professional profiles, pricing and payment-provider configuration separate.

## Deployment isolation

Connect the India deployment to branch `feature/havenly-india-karnataka` in the hosting provider and configure its India Supabase environment variables there. Keep the UK production deployment connected to `main`.

Before public launch, review the India legal terms, privacy notice, tax treatment, payment flows and local compliance with qualified Indian advisers. This branch's legal page is a starting localisation, not legal advice.
