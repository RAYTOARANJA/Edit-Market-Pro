# Edit Market Pro

Premium digital creative-asset marketplace built with Next.js App Router and Supabase.

## Current system

- Supabase-backed published product catalog, categories and membership pricing.
- Supabase Auth email/password registration, sign-in, password recovery and OAuth callback.
- Customer dashboard with verified purchases, wishlist, notifications, profile contact details and a protected order history.
- Public About, Contact, FAQ, Membership Pricing, License, Terms, Privacy, Cookies and Refund Policy pages.
- Single administrator gate, database role check and admin product/plan/site-setting management.
- Private product download targets and short-lived signed storage links.
- Secure PAPI hosted checkout and Stripe Checkout session creation (merchant secrets are not configured yet).
- Server-side payment notification endpoints; payment-provider integration remains disabled until the separate payment phase.
- Pending order creation with server-side price lookup.
- Administrator PDF receipts for confirmed paid orders only.
- EUR and MGA pricing fields.

## Deployment

1. Import this repository into Vercel.
2. Set `NEXT_PUBLIC_SUPABASE_URL` to the project URL.
3. Set `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` to the Supabase publishable key.
4. Set `ADMIN_EMAIL` to `editmarketpronew@gmail.com`.
5. Deploy using the `main` branch.

Never commit secret keys. The publishable key is intended for browser use because Row Level Security protects database access.

## Supabase

The current Supabase project is already provisioned. It contains the live marketplace tables, RLS policies, order and download functions, private storage bucket, categories and membership plans.

The old `0001_*` and `0002_*` scripts have been moved to `supabase/legacy/` because they describe an earlier, incompatible schema. They are archived for reference and are not active migrations. The timestamped files in `supabase/migrations/` now match the applied migration history. A complete, reproducible baseline for a brand-new Supabase project still needs to be consolidated before attempting a fresh database setup.

## Authentication

Only Google OAuth and email/password registration, sign-in and password recovery are offered. Gmail users can use the Google button or enter their Gmail address in the email/password form. Apple, Microsoft, Facebook, GitHub, Discord and phone sign-in are not offered.

The single administrator email is `editmarketpronew@gmail.com`. The database trigger grants the admin role only when Supabase confirms that email address. Customer profile updates are restricted to contact fields; customers cannot update their own role.

## Remaining work before production

- Admin category creation/editing/deletion is now implemented; media/font upload management still needs implementation.
- Finish subscription lifecycle management and plan entitlement enforcement.
- Connect and test PAPI and Stripe with merchant credentials in their sandbox environments.
- Add an email delivery provider and automate WhatsApp delivery; the current WhatsApp workflow only prepares recipient lists and manual message links.
- Run authenticated end-to-end tests with a verified administrator and customer account (the current project has no Auth users or orders yet, so real customer/admin flows cannot be fully exercised until test accounts and sample products exist).
- Verify product creation, purchase records, paid downloads, receipt PDFs and account recovery against real test data.
- Final visual redesign is intentionally postponed until the functional audit is complete.

A pending order is not a paid order. Downloads remain locked until a trusted server-side payment confirmation marks the order as paid.
