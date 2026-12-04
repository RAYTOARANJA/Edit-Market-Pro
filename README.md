# Edit Market Pro

Premium digital creative-asset marketplace built with Next.js App Router.

## Current project

The repository contains the first storefront prototype and the initial secure Supabase system foundation.

### Storefront prototype
- Responsive marketplace, category navigation and product detail pages
- Search, category/software filters and sorting
- Product catalog preview and separate MGA/EUR display prices
- Initial customer dashboard and admin workspace UI

### System foundation added
- Supabase browser/server clients
- Supabase Auth email/password and OAuth sign-in wiring
- Auth callback route
- Middleware protection for customer dashboard and single-admin routes
- Supabase migration for profiles, categories, products, private download targets, orders, memberships, wishlist, notifications and site settings
- Row Level Security policies and single-admin allowlist
- Purchase-verified download endpoint with short-lived private-storage links
- Setup instructions in `docs/SYSTEM_SETUP.md`

## Local development

1. Install dependencies:

```bash
npm install
```

2. Copy `.env.example` to `.env.local` and add the Supabase project URL and anon key.

3. Run the Supabase migration from the SQL Editor:

all SQL files in `supabase/migrations/`, in numeric order

4. Start the development server:

```bash
npm run dev
```

## Deployment

Import this repository into Vercel. Add the same Supabase public environment variables in Vercel before deploying. See `docs/SYSTEM_SETUP.md` for administrator and OAuth callback configuration.

## Important phase boundaries

- The payment providers and payment webhooks are not connected yet.
- The download endpoint only releases products attached to orders whose status has been verified as `paid`. No browser-only action can mark an order paid.
- The membership plans are seeded, but their final access-versus-discount rule still needs confirmation.
- The existing dashboard and admin screens still need their full database CRUD wiring.
- Email/password registration and sign-in are connected to Supabase; profile editing and the full order/receipt workflow remain to be completed.
- The final visual design refinement is a separate phase.

Do not treat this prototype as a completed production marketplace until the remaining workflows have been implemented and tested.

Administrator email: `editmarketpronew@gmail.com`
