# Edit Market Pro — System foundation

This repository is being connected in phases. This phase establishes the marketplace data model and account/security foundation. Payment providers and the visual redesign are intentionally out of scope for this phase.

## 1. Supabase project

1. Create a Supabase project.
2. Open **SQL Editor** and run the complete migration:
   all SQL files in `supabase/migrations/`, in numeric order (`0001`, then `0002`).
3. In **Project Settings → API**, copy the Project URL and anon/public key.
4. In your local project, create `.env.local` from `.env.example` and fill in those values.
5. Keep all real environment values out of GitHub. Never put a service-role key in a browser variable.

Required environment values:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `ADMIN_EMAIL` (the migration and app default to `editmarketpronew@gmail.com`)

Add the same public Supabase values to the Vercel project's Environment Variables before deployment.

## 2. Administrator

Create/verify the administrator account in Supabase Authentication using exactly:

`editmarketpronew@gmail.com`

The application middleware allows that email into `/admin`. The database migration independently maintains an allowlist and uses it in Row Level Security policies. No other customer email is an administrator.

## 3. Authentication providers

Email/password sign-in uses Supabase Auth. For Google, Apple and Microsoft sign-in, enable each provider in **Authentication → Sign In / Providers**, configure its provider credentials, and add the production callback URL:

`https://YOUR_DOMAIN/auth/callback`

For local development, also add:

`http://localhost:3000/auth/callback`

The callback route exchanges the one-time authorization code for a Supabase session.

## 4. Data model created

- Profiles with email, name and WhatsApp contact
- Categories and published/draft products
- EUR and MGA product prices, compatibility and formats
- Up to multiple private download targets per product
- Orders and order items with pending/paid/failed/refunded states
- Free, Pro, Pro+ and Elite membership plan records
- Customer memberships, wishlist and notifications
- Site settings and a single-admin allowlist

Membership plan prices are seeded with the values discussed so far. Benefits are stored as editable JSON and still need the final access/discount rule confirmed before membership entitlements are activated.

## 5. Download protection

The API route `/api/downloads/[downloadId]` checks the authenticated user and calls a database function that only returns a download target when that user owns a product in an order marked `paid`. Files stored in the private `product-files` bucket receive a short-lived signed URL.

The payment integration is not connected yet. Therefore, no order should be marked paid manually from the browser, and the download endpoint will not unlock a pending order. A trusted payment webhook will be added in the later payment phase.

## 6. Current phase boundaries

This is the backend foundation, not a finished production marketplace yet. Remaining system work includes wiring product management and customer pages to the database, finishing account registration/profile screens, order creation and receipts, and completing the admin CRUD workflows. The next separate phases are visual design refinement and payment-provider integration.
