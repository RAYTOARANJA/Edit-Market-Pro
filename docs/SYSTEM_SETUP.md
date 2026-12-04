# Edit Market Pro — system setup

## Existing Supabase project

Project URL: `https://ynsuvugbeqvghktfilvi.supabase.co`

The current Supabase project has already been provisioned. The schema includes profiles, categories, products, private product delivery records, plans, orders, order items, payments, subscriptions, downloads, notifications, site settings, WhatsApp campaigns, wishlist items and product download targets.

Row Level Security is enabled. Public visitors can read only active categories, published products and active plans. Customers can read their own profile, orders, wishlist and downloads. Administrator operations are checked against the verified admin profile role.

The private `product-files` bucket remains reserved for product delivery. Product download links are not exposed through public product queries. The download API verifies ownership of a paid order before redirecting to an external URL or short-lived storage URL. The public `site-media` bucket is separate and is used only for display images, logos, small preview clips and custom fonts. Uploads are restricted by Storage RLS to the verified administrator; public reads are enabled for individual asset URLs, while public listing is disabled. The bucket limit is 25 MB per file. Use external video URLs for long previews to conserve storage and bandwidth.

## Environment variables

Add these variables to Vercel for Production, Preview and Development:

- `NEXT_PUBLIC_SUPABASE_URL=https://ynsuvugbeqvghktfilvi.supabase.co`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_xm3flc_Y_VS49m1cDfe7HA_rlfnQvC1`
- `ADMIN_EMAIL=editmarketpronew@gmail.com`

The publishable key is intended for browser use. RLS is the security boundary. Add the following server-only secrets in Vercel (never use the `NEXT_PUBLIC_` prefix and never commit their values): `SUPABASE_SERVICE_ROLE_KEY`, `PAPI_API_KEY`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`. Also set `NEXT_PUBLIC_SITE_URL=https://editmarketpro.com`.

## Administrator account

Create or verify the account in Supabase Authentication using exactly `editmarketpronew@gmail.com`. The database trigger grants the admin role only after Supabase confirms the email address. Other email addresses remain customers.

## Authentication providers

Email/password registration and sign-in use Supabase Auth. Google, Apple and Microsoft OAuth require enabling each provider and configuring provider credentials in Supabase Authentication. Add the production callback URL:

`https://YOUR_DOMAIN/auth/callback`

For local development:

`http://localhost:3000/auth/callback`

## Payment integrations

Product checkout creates pending orders from server-calculated prices. PAPI hosted checkout is used for MGA and can show MVola, Airtel Money, Orange Money and BRED/Visa when enabled in the PAPI merchant dashboard. Stripe Checkout is used for EUR. Membership checkout is separate: Stripe supports recurring EUR billing intervals; PAPI membership purchases are prepaid fixed-duration plans and must be renewed manually (no automatic PAPI renewal). Configure PAPI notification URL as `https://editmarketpro.com/api/webhooks/papi` and Stripe webhook URL as `https://editmarketpro.com/api/webhooks/stripe`. For membership lifecycle updates, subscribe the Stripe webhook to `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `customer.subscription.updated`, `customer.subscription.deleted`, `invoice.paid` and `invoice.payment_failed` in addition to the product checkout events. Add the PAPI API key, Stripe secret key, Stripe webhook signing secret and Supabase service-role key to Vercel server-side environment variables. Test thoroughly before live transactions.

Never unlock downloads based on a browser redirect or a client-side success message. Only a trusted provider webhook may mark a payment successful and an order paid.

## Media and custom fonts

From the Admin workspace, the administrator can paste external URLs or upload display assets:
- Home hero video and fallback image.
- Marketplace and category banners/video.
- Inspiration collection images.
- Software logos (After Effects, Premiere Pro, DaVinci Resolve, Final Cut Pro, Photoshop and Cinema 4D).
- Product thumbnails and preview videos.
- Custom font files: TTF, OTF, WOFF and WOFF2.

YouTube, Vimeo, Dailymotion and direct HTTP(S) video URLs are supported for previews. Direct MP4/WEBM uploads are limited to 25 MB; images are limited to 8 MB and fonts to 5 MB. Prefer external video links for long videos.

Uploaded font files are registered in the storefront settings. The administrator can choose a heading font and body font. These selections apply globally; finer per-element typography controls remain part of the later design phase.

## Current phase boundaries

The existing storefront design has been preserved. Functional work is being completed first; visual redesign is deferred. WhatsApp automatic delivery remains postponed; the current dashboard prepares campaigns and recipient links. Admin users can download PDF receipts for confirmed paid orders from the Orders and receipts section.
