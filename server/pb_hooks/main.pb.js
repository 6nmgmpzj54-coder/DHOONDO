/// <reference path="../pb_data/types.d.ts" />
// Dhoondo partner rules that the database rules alone can't express.

// A new brand always starts "waiting for approval", with import off, owned by whoever made it.
onRecordCreateRequest((e) => {
  const lib = require(`${__hooks}/lib/rules.js`);
  if (!lib.isAdmin(e)) {
    e.record.set("owner", e.auth ? e.auth.id : "");
    e.record.set("status", "pending");
    e.record.set("feed_enabled", false);
    e.record.set("feed_last_run", "");
    e.record.set("feed_last_result", "");
  }
  if (!e.record.getString("status")) e.record.set("status", "pending");
  lib.permissionStamp(e.record, null);
  e.next();
}, "brands");

// Brands can't approve themselves or switch on their own import. Changing the shop address or
// taking back permission switches the import off until an admin checks it again.
onRecordUpdateRequest((e) => {
  const lib = require(`${__hooks}/lib/rules.js`);
  const old = e.record.original();
  if (!lib.isAdmin(e)) {
    for (const f of ["owner", "status", "feed_enabled", "feed_last_run", "feed_last_result", "feed_permission_at"]) e.record.set(f, old.get(f));
    if (e.record.getString("feed_url") !== old.getString("feed_url")) e.record.set("feed_enabled", false);
  }
  lib.permissionStamp(e.record, old);
  e.next();
}, "brands");

// Products: brands add their own ("manual"); only the importer makes "feed" products.
onRecordCreateRequest((e) => {
  const lib = require(`${__hooks}/lib/rules.js`);
  if (!lib.isAdmin(e)) { e.record.set("source", "manual"); e.record.set("external_id", ""); }
  if (!e.record.getString("source")) e.record.set("source", "manual");
  e.record.set("active", true);
  lib.checkPrices(e.record);
  e.next();
}, "products");

onRecordUpdateRequest((e) => {
  const lib = require(`${__hooks}/lib/rules.js`);
  const old = e.record.original();
  if (!lib.isAdmin(e)) {
    for (const f of ["brand", "source", "external_id", "active"]) e.record.set(f, old.get(f));
    // Products from the brand's shop are updated by the import; the brand can only hide or show them.
    if (old.getString("source") === "feed") {
      const hidden = e.record.getBool("hidden");
      for (const f of ["title", "category", "price", "sale_price", "tags", "image_url", "product_url", "in_stock"]) e.record.set(f, old.get(f));
      e.record.set("hidden", hidden);
    }
  }
  lib.checkPrices(e.record);
  e.next();
}, "products");

// Nightly import from brands' own Shopify shops (3:30 am Pakistan time = 22:30 UTC).
cronAdd("dhoondo-feeds", "30 22 * * *", () => {
  require(`${__hooks}/lib/feeds.js`).importAll($app, "");
});

// "Run import now" button for admins in the portal.
routerAdd("POST", "/api/dhoondo/import/{id}", (e) => {
  if (!require(`${__hooks}/lib/rules.js`).isAdmin(e)) throw new ForbiddenError("Only the Dhoondo team can run imports.");
  const results = require(`${__hooks}/lib/feeds.js`).importAll($app, e.request.pathValue("id"));
  return e.json(200, { results });
}, $apis.requireAuth());

// Who is an admin (used by the portal to show the team's list).
routerAdd("GET", "/api/dhoondo/me", (e) => {
  return e.json(200, { admin: require(`${__hooks}/lib/rules.js`).isAdmin(e) });
}, $apis.requireAuth());
