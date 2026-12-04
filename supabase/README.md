# Supabase schema and migration guide

## Current production project

Project ref: `ynsuvugbeqvghktfilvi`.

The live project was inspected on 2026-12-04. Its schema uses `plans` and `subscriptions` as the single membership source of truth. It includes catalog, orders, payments, downloads, profiles, notifications, site settings, WhatsApp campaign drafts, and membership payment attempts.

## Fresh project setup

For a **new, empty Supabase project**, use `supabase/bootstrap.sql` once in the Supabase SQL Editor. It is a standalone bootstrap snapshot of the current application schema, access policies, core database functions, triggers, plan seed rows, and storage buckets.

**Do not run `supabase/legacy/0001_marketplace_core.sql`.** It describes an older incompatible schema.

**Do not run the historical incremental migration files after `bootstrap.sql`.** Those migrations belong to the already-provisioned production database history and are not a second bootstrap path.

The bootstrap does not copy Auth users, customer/order data, uploaded Storage objects, or provider secrets. Configure the new project's Auth providers and environment variables separately. Re-check the generated policies and run a security review before putting a fresh project into production.

## Existing production project

The incremental migrations in `supabase/migrations/` are the history applied to the existing project. They must not be replayed against a second schema created by the bootstrap. Existing production data is not modified by the bootstrap file because it is intended only for a separate empty project.

## Storage

- `product-files`: private delivery storage; paid customers can read only objects referenced by a verified paid order, and the administrator can manage objects.
- `site-media`: public display assets only (images, logos, short preview videos and custom fonts); public object listing is disabled and only the verified administrator can upload/update/delete.
- Large downloadable products remain external HTTPS links in `product_downloads.external_url`.
- Long preview videos should remain externally hosted to conserve storage and bandwidth.

## Membership billing

- Stripe EUR plans use recurring Checkout except lifetime plans, which are one-time payments.
- PAPI MGA plans are prepaid fixed-term memberships; automatic PAPI renewal is not implemented, so customers must renew manually.
- Membership payment attempts and PAPI notification tokens are server-only; never add customer SELECT policies to those tables.
- The four plan codes are `free`, `pro`, `pro_plus`, and `elite`. Benefit copy is stored in `plans.features` and can be edited by the administrator. Products default to individual purchase; the administrator can optionally mark a product as Pro, Pro+ or Elite-only. Higher tiers inherit lower-tier access, and membership downloads are checked server-side against active, unexpired subscriptions.
