# Edit Market Pro

Premium digital creative-asset marketplace built with Next.js App Router and Supabase.

## Current system

- Supabase-backed published product catalog, categories and membership pricing.
- Supabase Auth email/password registration, sign-in, password reset and OAuth callback.
- Customer dashboard with verified purchases, wishlist and profile contact details.
- Single administrator gate, database role check and admin product/plan/site-setting management.
- Private product download targets and short-lived signed storage links.
- Pending order creation with server-side price lookup.
- EUR and MGA pricing fields.

## Deployment

1. Import this repository into Vercel.
2. Set `NEXT_PUBLIC_SUPABASE_URL` to the project URL.
3. Set `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` to the Supabase publishable key.
4. Set `ADMIN_EMAIL` to `editmarketpronew@gmail.com`.
5. Deploy using the `main` branch.

Never commit secret keys. The publishable key is safe for browser use because RLS policies protect the database.

## Supabase

The current project database has already been provisioned and verified. It contains the marketplace tables, RLS policies, product-download RPCs, order-creation RPC, private storage bucket, category records and membership plan records.

Do not rerun the older migration files against the already provisioned project: they describe an earlier schema version. The current live schema is the source of truth until the migration history is consolidated into a clean, reproducible migration set.

## Remaining integrations

- Stripe and PAPI checkout sessions and verified payment webhooks require merchant credentials and provider-specific API configuration.
- Email and WhatsApp message delivery require sender/provider credentials.
- PDF receipts and complete order-management reporting remain to be finished.
- Storage uploads and additional admin content-management tools remain to be completed.
- Final visual redesign is intentionally postponed until all functional work is finished.

A pending order is not a paid order. Downloads remain locked until a trusted server-side payment confirmation marks the order as paid.
