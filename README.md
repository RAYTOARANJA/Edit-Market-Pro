# Edit Market Pro

Premium digital creative-asset marketplace built with Next.js App Router and Supabase.

## Current system

- Supabase-backed published product catalog, categories and membership pricing.
- Supabase Auth email/password registration, sign-in, password recovery and OAuth callback.
- Customer dashboard with verified purchases, wishlist, notifications, profile contact details and a protected order history.
- Public About, Contact, FAQ, Membership Pricing, License, Terms, Privacy, Cookies and Refund Policy pages.
- Single administrator gate, database role check and admin product/plan/site-setting management.
- Private product download targets and short-lived signed storage links.
- Secure PAPI hosted checkout and Stripe Checkout for digital products.
- Membership checkout: recurring Stripe plans, fixed-duration PAPI plans, membership status, cancellation and customer self-service.
- Server-side payment notifications and membership lifecycle updates.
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

The old `0001_*` and `0002_*` scripts have been moved to `supabase/legacy/` because they describe an earlier, incompatible schema. They are archived for reference and are not active migrations. The timestamped files in `supabase/migrations/` now include the applied security, media storage and membership additions. A complete, reproducible baseline for a brand-new Supabase project still needs to be consolidated before attempting a fresh database setup.

## Authentication

Email/password registration, sign-in and password recovery are implemented. Google, Apple and Microsoft buttons require the corresponding OAuth providers and credentials to be enabled in Supabase Auth.

The single administrator email is `editmarketpronew@gmail.com`. The database trigger grants the admin role only when Supabase confirms that email address. Customer profile updates are restricted to contact fields; customers cannot update their own role.

## Functional work in progress

- Admin can set image/video URLs or upload small site images, logos, thumbnails, preview clips and custom fonts to the `site-media` bucket. YouTube, Vimeo, and direct MP4/WEBM video URLs are supported. Large videos should remain externally hosted.
- Custom font files (TTF, OTF, WOFF, WOFF2) can be registered and selected for headings/body text.
- Product cards and product pages use admin-provided thumbnail and preview media.
- Memberships use Stripe recurring billing for EUR. PAPI membership payments are fixed-term prepaid plans and require the customer to renew manually; PAPI automatic recurring billing is not implemented.
- The admin can view membership records and schedule Stripe cancellation at the end of the paid period.

## Remaining work before production

- Complete entitlement checks so every Pro/Pro+/Elite feature is enforced consistently throughout the application.
- Connect and test PAPI and Stripe with merchant credentials in their sandbox environments.
- Add an email delivery provider and automate WhatsApp delivery; the current WhatsApp workflow only prepares recipient lists and manual message links.
- Run authenticated end-to-end tests with a verified administrator and customer account (the current project has no Auth users or orders yet, so real customer/admin flows cannot be fully exercised until test accounts and sample products exist).
- Verify product creation, purchase records, paid downloads, receipt PDFs and account recovery against real test data.
- Final visual redesign is intentionally postponed until the functional audit is complete.

A pending order is not a paid order. Downloads remain locked until a trusted server-side payment confirmation marks the order as paid.
