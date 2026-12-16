/// <reference path="../pb_data/types.d.ts" />
// Dhoondo partner database: brands, their products, admins, and the public catalogue views.
migrate((app) => {
  const users = app.findCollectionByNameOrId("users");
  // Anyone may sign up; people only see and change their own account.
  users.listRule = "id = @request.auth.id";
  users.viewRule = "id = @request.auth.id";
  users.createRule = "";
  users.updateRule = "id = @request.auth.id";
  users.deleteRule = "id = @request.auth.id";
  // The "forgot password" email opens the brand portal, not PocketBase's own dashboard.
  users.resetPasswordTemplate.subject = "Choose a new password for Dhoondo for brands";
  users.resetPasswordTemplate.body = "<p>Hello,</p><p>Tap the link below to choose a new password for your Dhoondo brand account.</p>" +
    "<p><a href=\"https://6nmgmpzj54-coder.github.io/DHOONDO/partner.html?reset={TOKEN}\">Choose a new password</a></p>" +
    "<p>If you didn't ask for this, you can ignore this email.</p><p>The Dhoondo team</p>";
  app.save(users);

  // Admins: add a person here (from the PocketBase dashboard) to let them approve brands.
  const admins = new Collection({
    type: "base", name: "admins",
    listRule: null, viewRule: null, createRule: null, updateRule: null, deleteRule: null,
    fields: [{ name: "user", type: "relation", collectionId: users.id, required: true, maxSelect: 1, cascadeDelete: true }],
    indexes: ["CREATE UNIQUE INDEX idx_admins_user ON admins (user)"],
  });
  app.save(admins);

  const ADMIN = "@collection.admins.user ?= @request.auth.id";
  const brands = new Collection({
    type: "base", name: "brands",
    listRule: `owner = @request.auth.id || ${ADMIN}`,
    viewRule: `owner = @request.auth.id || ${ADMIN}`,
    createRule: `@request.auth.id != "" && owner = @request.auth.id`,
    updateRule: `owner = @request.auth.id || ${ADMIN}`,
    deleteRule: `owner = @request.auth.id || ${ADMIN}`,
    fields: [
      { name: "owner", type: "relation", collectionId: users.id, required: true, maxSelect: 1, cascadeDelete: true },
      { name: "name", type: "text", required: true, max: 80 },
      { name: "slug", type: "text", required: true, pattern: "^[a-z0-9-]{2,40}$" },
      { name: "website", type: "text", max: 300 },
      { name: "types", type: "text", max: 200 },
      { name: "contact_name", type: "text", max: 100 },
      { name: "phone", type: "text", max: 40 },
      { name: "city", type: "text", max: 60 },
      { name: "agreed_terms_at", type: "date" },
      { name: "status", type: "select", values: ["pending", "approved", "rejected"], maxSelect: 1 },
      { name: "feed_url", type: "text", max: 300 },
      { name: "feed_permission", type: "bool" },
      { name: "feed_permission_by", type: "text", max: 100 },
      { name: "feed_permission_at", type: "date" },
      { name: "feed_enabled", type: "bool" },
      { name: "feed_last_run", type: "date" },
      { name: "feed_last_result", type: "text", max: 300 },
      { name: "created", type: "autodate", onCreate: true, onUpdate: false },
      { name: "updated", type: "autodate", onCreate: true, onUpdate: true },
    ],
    indexes: ["CREATE UNIQUE INDEX idx_brands_slug ON brands (slug)", "CREATE UNIQUE INDEX idx_brands_owner ON brands (owner)"],
  });
  app.save(brands);

  const OWN = `brand.owner = @request.auth.id || ${ADMIN}`;
  const products = new Collection({
    type: "base", name: "products",
    listRule: OWN, viewRule: OWN, createRule: OWN, updateRule: OWN, deleteRule: OWN,
    fields: [
      { name: "brand", type: "relation", collectionId: brands.id, required: true, maxSelect: 1, cascadeDelete: true },
      { name: "title", type: "text", required: true, max: 140 },
      { name: "category", type: "select", required: true, maxSelect: 1, values: ["Women", "Men", "Kids", "Jewellery", "Accessories", "Bags", "Footwear", "Fragrance", "Home"] },
      { name: "price", type: "number", required: true, min: 0, onlyInt: true },
      { name: "sale_price", type: "number", min: 0, onlyInt: true },
      { name: "tags", type: "text", max: 1000 },
      { name: "image", type: "file", maxSelect: 1, maxSize: 3145728, mimeTypes: ["image/jpeg", "image/png", "image/webp"] },
      { name: "image_url", type: "text", max: 600 },
      { name: "product_url", type: "text", max: 600 },
      { name: "in_stock", type: "bool" },
      { name: "active", type: "bool" },
      { name: "hidden", type: "bool" },
      { name: "source", type: "select", values: ["manual", "feed"], maxSelect: 1 },
      { name: "external_id", type: "text", max: 60 },
      { name: "created", type: "autodate", onCreate: true, onUpdate: false },
      { name: "updated", type: "autodate", onCreate: true, onUpdate: true },
    ],
    indexes: [
      "CREATE INDEX idx_products_brand ON products (brand)",
      "CREATE UNIQUE INDEX idx_products_ext ON products (brand, external_id) WHERE external_id != ''",
    ],
  });
  app.save(products);

  // What shoppers see: approved brands and their visible products, without contact details.
  app.save(new Collection({
    type: "view", name: "catalog_brands", listRule: "", viewRule: "",
    viewQuery: "SELECT id, name, slug, website, types, created FROM brands WHERE status = 'approved'",
  }));
  app.save(new Collection({
    type: "view", name: "catalog_products", listRule: "", viewRule: "",
    viewQuery: `SELECT p.id, p.brand AS brand_id, p.title, p.category, p.price, p.sale_price, p.tags,
        (CASE WHEN p.image != '' THEN '/api/files/products/' || p.id || '/' || p.image ELSE p.image_url END) AS image_url,
        p.product_url, p.in_stock, p.created
      FROM products p JOIN brands b ON b.id = p.brand
      WHERE b.status = 'approved' AND p.active = TRUE AND p.hidden = FALSE`,
  }));
}, (app) => {
  for (const n of ["catalog_products", "catalog_brands", "products", "brands", "admins"]) {
    try { app.delete(app.findCollectionByNameOrId(n)); } catch (e) { /* already gone */ }
  }
});
