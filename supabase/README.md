# Supabase schema and migration guide

## Active project

The current Edit Market Pro Supabase project was provisioned before this repository's incremental migration history was fully reconstructed. The files in `supabase/migrations/` are incremental changes for that existing schema; they are not yet a complete bootstrap for an empty project.

**Do not run `supabase/legacy/0001_marketplace_core.sql` against the current project.** It describes an older schema (for example, `membership_plans` and `user_memberships`) that does not match the current application tables (`plans` and `subscriptions`).

## Current table groups

- Identity: `profiles`, Supabase Auth users.
- Catalog: `categories`, `products`, `product_downloads`.
- Commerce: `orders`, `order_items`, `payments`, `papi_payment_tokens`.
- Membership: `plans`, `subscriptions`, `membership_payment_attempts`.
- Customer area: `wishlist_items`, `notifications`, `downloads`.
- Administration: `site_settings`, `whatsapp_campaigns`.

## Storage buckets

- `product-files`: private product-delivery files. Do not use for public thumbnails or previews.
- `site-media`: public display assets only (images, software logos, short preview clips and custom fonts). Individual URLs are public; public object listing is not allowed. Only the verified administrator can upload, replace or delete objects. Bucket limit: 25 MB per file.

Large product downloads must remain external HTTP(S) links stored in `product_downloads.external_url`. Long video previews should also remain externally hosted to conserve storage and bandwidth.

## Membership behavior

- Stripe EUR plans use Checkout recurring billing except lifetime plans, which are one-time.
- PAPI MGA plans are fixed-term prepaid memberships. PAPI automatic recurring billing is not supported by this implementation; customers must renew manually.
- Stripe webhook events required for membership lifecycle: `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `customer.subscription.updated`, `customer.subscription.deleted`, `invoice.paid`, and `invoice.payment_failed`.
- PAPI sends its signed notifications to `/api/webhooks/papi`.
- `membership_payment_attempts` references `subscriptions` and is server-only because it contains PAPI notification tokens. Do not add customer SELECT policies to this table.

## Rebuilding a fresh database

A canonical, empty-project baseline migration still needs to be generated from the actual current Supabase schema. Do not reconstruct it by replaying the legacy SQL. Before creating that baseline, export/inspect the live schema and compare every table, column, function, trigger, policy and storage bucket with the application queries. The existing project and customer data must remain untouched during that work.
