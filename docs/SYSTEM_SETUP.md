# Edit Market Pro — system setup

## Existing Supabase project

Project URL: `https://ynsuvugbeqvghktfilvi.supabase.co`

The current Supabase project has already been provisioned. The schema includes profiles, categories, products, private product delivery records, plans, orders, order items, payments, subscriptions, downloads, notifications, site settings, WhatsApp campaigns, wishlist items and product download targets.

Row Level Security is enabled. Public visitors can read only active categories, published products and active plans. Customers can read their own profile, orders, wishlist and downloads. Administrator operations are checked against the verified admin profile role.

The private `product-files` bucket is reserved for product assets. Product download links are not exposed through public product queries. The download API verifies ownership of a paid order before redirecting to an external URL or short-lived storage URL.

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

Checkout creates pending orders from server-calculated prices. PAPI hosted checkout is used for MGA and can show MVola, Airtel Money, Orange Money and BRED/Visa when enabled in the PAPI merchant dashboard. Stripe Checkout is used for EUR. Configure PAPI notification URL as `https://editmarketpro.com/api/webhooks/papi` and Stripe webhook URL as `https://editmarketpro.com/api/webhooks/stripe`. Add the PAPI API key, Stripe secret key, Stripe webhook signing secret and Supabase service-role key to Vercel server-side environment variables. Test thoroughly before live transactions.

Never unlock downloads based on a browser redirect or a client-side success message. Only a trusted provider webhook may mark a payment successful and an order paid.

## Current phase boundaries

The existing storefront layout and styles have been preserved. Functional work is being completed first; visual redesign is deferred. Outgoing email/WhatsApp delivery and the complete storage upload workflow still require implementation and provider credentials. Admin users can download order receipt PDFs from the Orders and receipts section.
