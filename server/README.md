# Dhoondo's partner server (in Pakistan)

Brand accounts, their products and product photos are stored on Dhoondo's own server in Pakistan,
using [PocketBase](https://pocketbase.io) (one free program: database, logins and file storage).
The app pages stay on GitHub Pages; they hold no brand data.

## What's here

| Path | What it does |
| --- | --- |
| `pb_migrations/` | Creates the tables: brands, products, admins, and the public catalogue lists |
| `pb_hooks/main.pb.js` | Rules: brands can't approve themselves or switch on their own import; nightly import; "Import now" |
| `pb_hooks/lib/feeds.js` | Copies products from a brand's Shopify shop (only with permission and after an admin switches it on) |
| `setup.sh` | Installs everything on a new Ubuntu server, with https and daily backups |

## Setting it up

1. Rent a small Ubuntu server in Pakistan (2 GB RAM is plenty) and buy a web address, e.g. `dhoondo.pk`.
2. At the domain seller, add an **A record**: `api` → the server's IP address.
3. Copy this `server` folder to the server and run `sudo bash setup.sh api.dhoondo.pk`.
4. Make the dashboard login it prints, open `https://api.dhoondo.pk/_/` and log in.
5. Sign up once on `partner.html` with your own email, then in the dashboard open **admins → New record**
   and pick your account. You now see the "Dhoondo team" list in the portal.
6. Put `https://api.dhoondo.pk` in `js/config.js` (`apiUrl`) and publish the site.
7. Optional, for "Forgot password" emails: dashboard **Settings → Mail settings**, add an email account
   (e.g. a Gmail app password or a free Brevo account).

## Day to day

- New brands appear in the "Dhoondo team" list on partner.html. **Approve** puts their products in the app.
- If a brand gave import permission, open its shop link to check it's really theirs, then **Start import**
  (runs every night at 3:30 am Pakistan time) or **Import now**.
- Backups are in `/var/backups/dhoondo` on the server (14 days).
