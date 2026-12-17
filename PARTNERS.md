# Dhoondo for brands (partner portal)

Brands sign up at **partner.html**, add their own products (or let Dhoondo import them from their
Shopify shop with their permission), and once an admin approves the brand, its products appear in
the app's search next to everything else. It works like Foodpanda's partner portal.

## Parts

| File | What it does |
| --- | --- |
| `partner.html`, `js/partner.js`, `css/partner.css` | The portal: sign up, brand details, products, import permission |
| `owner.html`, `js/owner.js`, `css/owner.css` | The owner area: app numbers, brand approvals, start/stop imports, featured and hidden products |
| `js/picks.js` | Applies the owner's featured and hidden products in the shopper app (table `site_picks`) |
| `js/config.js` | The Supabase address and public key (empty = portal says "coming soon") |
| `js/partners.js` | Adds approved brands' products to the app (cached on the device) |
| `supabase/schema.sql` | Database tables, security rules and the photo folder |
| `scripts/import-feeds.mjs`, `.github/workflows/import-feeds.yml` | Daily import from brands' Shopify shops |

## One-time setup (free)

1. Make a free account at https://supabase.com and create a project (region: closest to Pakistan, e.g. Mumbai or Singapore).
2. **SQL Editor → New query**: paste all of `supabase/schema.sql`, put your email in the last line
   (remove the `--` in front of it) and press **Run**.
3. **Authentication → URL Configuration**: set *Site URL* to
   `https://6nmgmpzj54-coder.github.io/DHOONDO/partner.html` and add the same address under *Redirect URLs*.
4. **Project Settings → API Keys**: copy the *Project URL* and the **publishable** key into `js/config.js`.
   (Never put the *secret* key in the website.)
5. For automatic imports: in GitHub, **Settings → Secrets and variables → Actions**, add
   `SUPABASE_URL` (the project URL) and `SUPABASE_SECRET_KEY` (the secret key).

## Day to day

- A brand signs up → it shows under **Brand requests** in owner.html when you log in with your admin email → **Approve**.
- If the brand ticked the import permission, open its shop link to check it is really their website, then press **Start import**.
  The import runs every night (3:30 am Pakistan time). To run it right away: GitHub → **Actions → Import brand products → Run workflow**.
- Free Supabase projects pause after a week with no visits; any visit to the app or portal keeps it awake.

## Rules built in

- Brands can only see and change their own brand and products. They can't approve themselves or switch on their own import.
- Shoppers only see approved brands and their visible products, never contact details.
- Imports only run for brands that are approved, gave permission (name and date are recorded), and that an admin switched on.
  Changing the shop address or taking permission back switches the import off.

## Brand sales assistants

Each partner brand can switch on its own sales assistant in the portal ("Your sales assistant": name, greeting, "about the brand" text).
In the app it appears as "Chat with <name>" on the brand page and product pages. It suggests that brand's products to each shopper from
what they liked, saved, searched and bought before (all worked out on the shopper's device, no extra cost), shows the brand's sale and answers
"about the brand" with the brand's own words. Brands that haven't joined get "Ask Dhoondu about <brand>" instead, so Dhoondo never speaks as a brand that hasn't agreed.
If your Supabase project was set up before this, run `supabase/schema.sql` again in the SQL editor to add the assistant columns.
