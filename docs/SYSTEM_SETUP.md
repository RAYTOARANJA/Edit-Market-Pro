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

The publishable key is intended for browser use. RLS is the security boundary. Never place a service-role key in a variable beginning with `NEXT_PUBLIC_` or commit it to GitHub.

## Administrator account

Create or verify the account in Supabase Authentication using exactly `editmarketpronew@gmail.com`. The database trigger grants the admin role only after Supabase confirms the email address. Other email addresses remain customers.

## Authentication providers

Email/password registration and sign-in use Supabase Auth. Google, Apple and Microsoft OAuth require enabling each provider and configuring provider credentials in Supabase Authentication. Add the production callback URL:

`https://YOUR_DOMAIN/auth/callback`

For local development:

`http://localhost:3000/auth/callback`

## Payment integrations

Checkout currently creates a pending order with the product price read from the database. It does not charge a customer or mark an order paid. Stripe and PAPI require merchant credentials, verified callback/webhook endpoints and provider-specific request/response handling before live payments can be enabled.

Never unlock downloads based on a browser redirect or a client-side success message. Only a trusted provider webhook may mark a payment successful and an order paid.

## Current phase boundaries

The existing storefront layout and styles have been preserved. Functional work is being completed first; visual redesign is deferred. The payment gateways, receipt PDF generation, outgoing email/WhatsApp delivery, and complete storage upload workflow still require implementation and credentials.
