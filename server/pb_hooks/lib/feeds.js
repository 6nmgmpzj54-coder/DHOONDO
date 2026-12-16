// Copies products from partner brands' own Shopify shops into Dhoondo.
// Only for brands that are approved, gave permission in the portal, and had the import switched on by an admin.
const PAGE = 250, MAX_PAGES = 40;
const UA = "DhoondoBot/1.0 (imports with the brand's permission)";
const RULES = [
  ["Fragrance", /\b(perfume|fragrance|attar|body mist|eau de|cologne|edp|edt)\b/],
  ["Jewellery", /\b(jewel+e?ry|necklace|earring|ring|bracelet|bangle|pendant|anklet|jhumka|choker)s?\b/],
  ["Footwear", /\b(shoe|sandal|slipper|heel|sneaker|khussa|chappal|loafer|boot|pump|mule|footwear|flats)s?\b/],
  ["Bags", /\b(bag|handbag|clutch|tote|wallet|purse|backpack|pouch)s?\b/],
  ["Home", /\b(bed ?sheet|duvet|cushion|towel|curtain|home|decor|quilt|pillow|throw|table ?linen)s?\b/],
  ["Kids", /\b(kid|kids|boy|boys|girl|girls|baby|infant|toddler|junior)s?\b/],
  ["Accessories", /\b(scarf|stole|shawl|belt|cap|hat|sunglass|watch|tie|socks|hijab|accessory|accessories)\b/],
  ["Men", /\b(men|mens|man|gents|male|waistcoat)\b/],
];
const TYPE_DEFAULT = { Women: "Women", Men: "Men", Kids: "Kids", Jewellery: "Jewellery", Shoes: "Footwear", Bags: "Bags", Beauty: "Fragrance", Home: "Home", Designer: "Women" };

function categoryOf(p, types) {
  const text = [p.product_type, (p.tags || []).join(" "), p.title].join(" ").toLowerCase().replace(/[’']/g, "");
  for (let i = 0; i < RULES.length; i++) if (RULES[i][1].test(text)) return RULES[i][0];
  if (/\b(women|womens|ladies|lawn|unstitched|stitched|kurti|dupatta|abaya|saree|frock)\b/.test(text)) return "Women";
  const first = (types || "").split(/\s+/).filter(t => TYPE_DEFAULT[t])[0];
  return first ? TYPE_DEFAULT[first] : "Women";
}

function originOf(u) {
  u = String(u || "").trim(); if (!/^https?:\/\//i.test(u)) u = "https://" + u;
  const m = u.match(/^(https?:\/\/[^\/?#]+)/i); if (!m) throw new Error("the shop address isn't valid");
  return m[1].toLowerCase();
}

function fetchAll(origin) {
  const all = [];
  for (let page = 1; page <= MAX_PAGES; page++) {
    const res = $http.send({ url: `${origin}/products.json?limit=${PAGE}&page=${page}`, method: "GET", headers: { "User-Agent": UA, "Accept": "application/json" }, timeout: 60 });
    if (res.statusCode === 404) throw new Error("this website doesn't look like a Shopify shop (no product list found)");
    if (res.statusCode !== 200) throw new Error("the shop answered " + res.statusCode);
    const j = res.json;
    if (!j || !j.products) throw new Error("the shop's product list couldn't be read");
    for (let i = 0; i < j.products.length; i++) all.push(j.products[i]);
    if (j.products.length < PAGE) break;
    sleep(800); // be gentle with the brand's website
  }
  return all;
}

function importBrand(app, b) {
  const origin = originOf(b.getString("feed_url")), list = fetchAll(origin), col = app.findCollectionByNameOrId("products");
  const seen = {}; let n = 0;
  app.runInTransaction((tx) => {
    for (let i = 0; i < list.length; i++) {
      const p = list[i], vs = p.variants || [];
      if (!vs.length || p.published_at === null) continue;
      const prices = vs.map(v => +v.price).filter(x => x >= 0), now = Math.min.apply(null, prices);
      const cmp = Math.max.apply(null, [0].concat(vs.map(v => +v.compare_at_price || 0)));
      const colours = [].concat.apply([], (p.options || []).map(o => /colou?r/i.test(o.name) ? (o.values || []) : []));
      const tagset = {}; [p.product_type].concat(p.tags || [], colours).forEach(t => { t = String(t || "").trim(); if (t) tagset[t] = 1; });
      const ext = String(p.id); seen[ext] = 1;
      let rec;
      try { rec = tx.findFirstRecordByFilter("products", "brand = {:b} && external_id = {:x}", { b: b.id, x: ext }); }
      catch (e) { rec = new Record(col); rec.set("brand", b.id); rec.set("source", "feed"); rec.set("external_id", ext); }
      rec.set("title", String(p.title || "Untitled").trim().slice(0, 140));
      rec.set("category", categoryOf(p, b.getString("types")));
      rec.set("price", Math.round(cmp > now ? cmp : now));
      rec.set("sale_price", cmp > now ? Math.round(now) : 0);
      rec.set("tags", Object.keys(tagset).join(", ").slice(0, 1000));
      rec.set("image_url", (p.images && p.images[0] && p.images[0].src) || "");
      rec.set("product_url", `${origin}/products/${p.handle}`);
      rec.set("in_stock", vs.some(v => v.available !== false));
      rec.set("active", true);
      tx.save(rec); n++;
    }
  });
  // Products that left the shop stop showing (kept, so they come back if re-listed).
  let gone = 0;
  const old = app.findRecordsByFilter("products", "brand = {:b} && source = 'feed' && active = true", "", 0, 0, { b: b.id });
  for (let i = 0; i < old.length; i++) if (!seen[old[i].getString("external_id")]) { old[i].set("active", false); app.save(old[i]); gone++; }
  return n + " products updated" + (gone ? ", " + gone + " no longer in the shop" : "");
}

module.exports = {
  categoryOf, originOf,
  importAll(app, onlyId) {
    let filter = "status = 'approved' && feed_permission = true && feed_enabled = true && feed_url != ''";
    if (onlyId) filter += " && id = {:id}";
    const brands = app.findRecordsByFilter("brands", filter, "", 0, 0, { id: onlyId || "" });
    const out = [];
    for (let i = 0; i < brands.length; i++) {
      const b = brands[i]; let result;
      try { result = importBrand(app, b); } catch (e) { result = "Problem: " + (e && e.message ? e.message : e); }
      b.set("feed_last_run", new DateTime()); b.set("feed_last_result", String(result).slice(0, 300)); app.save(b);
      app.logger().info("dhoondo import", "brand", b.getString("name"), "result", result);
      out.push({ brand: b.getString("name"), result });
    }
    return out;
  },
};
