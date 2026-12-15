# Havenly Mobile

Cross-platform Havenly app foundation for iOS and Android, using Expo SDK 58, React Native and TypeScript.

## Current status

This is the first UI foundation only. It does not yet authenticate users, read or write Supabase data, create bookings, or process payments. The customer and professional landing journeys are deliberately marked as integration work rather than presenting mock functionality as live.

## Local setup

1. Install Node.js 22.13+.
2. From this folder run `npm install`.
3. Copy `.env.example` to `.env` and add the Supabase project URL and anon key.
4. Run `npx expo install --fix` and `npx expo-doctor` to align and validate native package versions.
5. Run `npx expo start` and open with a compatible Expo Go client or a development build.

## Architecture decisions

- One app with separate customer and professional journeys.
- Existing Next.js website and web admin remain in place.
- Supabase remains the shared system of record.
- Privileged Supabase service-role credentials must never be included in the mobile app.
- Stripe payments must be created and confirmed through trusted server-side endpoints and verified webhooks.
- The first mobile release will use the existing booking and payment business rules, not duplicate them in client code.

## Next integration milestones

1. Confirm live Supabase schema and role policies against the checked-in migrations.
2. Add Supabase Auth session persistence and role-aware routing.
3. Connect customer search and professional profile data.
4. Connect professional availability and booking management.
5. Integrate Stripe Connect checkout and verified payment status.
6. Add push notifications, account deletion and production hardening.
