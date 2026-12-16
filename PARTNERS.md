# Dhoondo for brands (partner portal)

Brands sign up at **partner.html**, add their own products (or let Dhoondo import them from their
Shopify shop with their permission), and once an admin approves the brand, its products appear in
the app's search next to everything else. It works like Foodpanda's partner portal.

All brand data is stored on Dhoondo's own server in Pakistan. Setup and day-to-day steps: [server/README.md](server/README.md).

| File | What it does |
| --- | --- |
| `partner.html`, `js/partner.js`, `css/partner.css` | The portal: sign up, brand details, products, import permission, admin list |
| `js/config.js` | The server's address (empty = portal says "coming soon", app shows only examples) |
| `js/partners.js` | Adds approved brands' products to the app (kept on the device for offline use) |
| `server/` | The server: database tables and rules, nightly Shopify import, setup script |

Rules built in: brands only see and change their own brand and products; they can't approve themselves
or switch on their own import; shoppers never see contact details; imports only run for approved brands
that gave permission (name and date recorded) and that an admin switched on. Changing the shop address
or taking permission back switches the import off.
