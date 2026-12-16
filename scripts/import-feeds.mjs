// Imports products from partner brands' own Shopify shops into Dhoondo's database.
// Only for brands that (1) are approved, (2) ticked "I give Dhoondo permission" in the partner portal,
// and (3) had the import switched on by a Dhoondo admin. Runs daily from GitHub Actions
// (.github/workflows/import-feeds.yml), or by hand:
//   SUPABASE_URL=... SUPABASE_SECRET_KEY=... node scripts/import-feeds.mjs [brand-slug]
// Needs Node 20 or newer.

const URL_ = (process.env.SUPABASE_URL || "").replace(/\/$/, "");
const KEY = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || "";
const ONLY = process.argv[2] || "";
if (!URL_ || !KEY) { console.log("SUPABASE_URL and SUPABASE_SECRET_KEY are not set, so there is nothing to import yet."); process.exit(0); }

const MAX_PAGES = 40, PAGE = 250; // up to 10,000 products per brand
const UA = "DhoondoBot/1.0 (+https://6nmgmpzj54-coder.github.io/DHOONDO/partner.html; imports with the brand's permission)";
// New "sb_secret_" keys go only in the apikey header; the older service_role key also goes in Authorization.
const H = { apikey: KEY, "Content-Type": "application/json", ...(KEY.startsWith("sb_") ? {} : { Authorization: "Bearer " + KEY }) };

async function db(path, opts = {}) {
  const r = await fetch(`${URL_}/rest/v1/${path}`, { ...opts, headers: { ...H, ...(opts.headers || {}) } });
  if (!r.ok) throw new Error(`database ${r.status}: ${(await r.text()).slice(0, 300)}`);
  return r.status === 204 ? null : r.json().catch(() => null);
}

// Dhoondo categories, guessed from the shop's product type, tags and title.
const RULES = [
  ["Fragrance", /\b(perfume|fragrance|attar|body mist|eau de|cologne|edp|edt)\b/],
  ["Jewellery", /\b(jewel+e?ry|necklace|earring|ring|bracelet|bangle|pendant|anklet|jhumka|choker)s?\b/],
  ["Footwear", /\b(shoe|sandal|slipper|heel|sneaker|khussa|chappal|loafer|boot|pump|mule|footwear|flats)s?\b/],
  ["Bags", /\b(bag|handbag|clutch|tote|wallet|purse|backpack|pouch)s?\b/],
  ["Home", /\b(bed ?sheet|duvet|cushion|towel|curtain|home|decor|quilt|pillow|throw|table ?linen)s?\b/],
  ["Kids", /\b(kid|kids|boy|boys|girl|girls|baby|infant|toddler|junior)s?\b/],
  ["Accessories", /\b(scarf|stole|shawl|belt|cap|hat|sunglass|watch|tie|socks|hijab|accessor(y|ies))\b/],
  ["Men", /\b(men|mens|man|gents|male|shalwar kameez men|waistcoat|kurta men)\b/],
];
const TYPE_DEFAULT = { Women: "Women", Men: "Men", Kids: "Kids", Jewellery: "Jewellery", Shoes: "Footwear", Bags: "Bags", Beauty: "Fragrance", Home: "Home", Designer: "Women" };
function categoryOf(p, brand) {
  const text = [p.product_type, (p.tags || []).join(" "), p.title].join(" ").toLowerCase().replace(/[’']/g, "");
  for (const [cat, re] of RULES) if (re.test(text)) return cat;
  if (/\b(women|womens|ladies|lawn|unstitched|stitched|kurti|dupatta|abaya|saree|frock)\b/.test(text)) return "Women";
  const first = (brand.types || "").split(/\s+/).find(t => TYPE_DEFAULT[t]);
  return first ? TYPE_DEFAULT[first] : "Women";
}

function toRow(p, brand, origin) {
  const vs = p.variants || [];
  if (!vs.length) return null;
  const prices = vs.map(v => +v.price).filter(n => n >= 0), now = Math.min(...prices);
  const cmp = Math.max(0, ...vs.map(v => +v.compare_at_price || 0));
  const opts = (p.options || []).flatMap(o => /colou?r/i.test(o.name) ? o.values || [] : []);
  const tags = [...new Set([p.product_type, ...(p.tags || []), ...opts].filter(Boolean).map(s => String(s).trim()))].join(", ").slice(0, 1000);
  return {
    brand_id: brand.id, source: "feed", external_id: String(p.id),
    title: String(p.title || "").trim().slice(0, 140) || "Untitled",
    category: categoryOf(p, brand),
    price: Math.round(cmp > now ? cmp : now), sale_price: cmp > now ? Math.round(now) : null,
    tags, image_url: (p.images && p.images[0] && p.images[0].src) || null,
    product_url: `${origin}/products/${p.handle}`,
    in_stock: vs.some(v => v.available !== false), active: true,
  };
}

async function shopifyProducts(origin) {
  const all = [];
  for (let page = 1; page <= MAX_PAGES; page++) {
    const r = await fetch(`${origin}/products.json?limit=${PAGE}&page=${page}`, { headers: { "User-Agent": UA, Accept: "application/json" } });
    if (r.status === 404) throw new Error("this website doesn't look like a Shopify shop (no product list found)");
    if (!r.ok) throw new Error(`the shop answered ${r.status}`);
    const j = await r.json().catch(() => null);
    if (!j || !Array.isArray(j.products)) throw new Error("the shop's product list couldn't be read");
    all.push(...j.products);
    if (j.products.length < PAGE) break;
    await new Promise(res => setTimeout(res, 800)); // be gentle with the brand's website
  }
  return all;
}

async function importBrand(b) {
  const origin = new URL(/^https?:/i.test(b.feed_url) ? b.feed_url : "https://" + b.feed_url).origin;
  const list = await shopifyProducts(origin);
  const rows = list.filter(p => p.published_at !== null).map(p => toRow(p, b, origin)).filter(Boolean);
  for (let i = 0; i < rows.length; i += 500) {
    await db("partner_products?on_conflict=brand_id,external_id", {
      method: "POST", body: JSON.stringify(rows.slice(i, i + 500)),
      headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
    });
  }
  // Products that left the shop stop showing in Dhoondo (kept, so they come back if the brand re-lists them).
  const seen = new Set(rows.map(r => r.external_id));
  const existing = await db(`partner_products?select=id,external_id&brand_id=eq.${b.id}&source=eq.feed&active=eq.true`);
  const gone = existing.filter(r => !seen.has(r.external_id)).map(r => r.id);
  for (let i = 0; i < gone.length; i += 200) {
    await db(`partner_products?id=in.(${gone.slice(i, i + 200).join(",")})`, { method: "PATCH", body: JSON.stringify({ active: false }), headers: { Prefer: "return=minimal" } });
  }
  return `${rows.length} products updated${gone.length ? `, ${gone.length} no longer in the shop` : ""}`;
}

const brands = await db("partner_brands?select=id,name,slug,types,feed_url&status=eq.approved&feed_permission=eq.true&feed_enabled=eq.true&feed_url=not.is.null" + (ONLY ? `&slug=eq.${encodeURIComponent(ONLY)}` : ""));
console.log(`${brands.length} brand(s) with import switched on.`);
let failed = 0;
for (const b of brands) {
  let result;
  try { result = await importBrand(b); console.log(`✓ ${b.name}: ${result}`); }
  catch (e) { failed++; result = "Problem: " + e.message; console.log(`✗ ${b.name}: ${e.message}`); }
  await db(`partner_brands?id=eq.${b.id}`, { method: "PATCH", body: JSON.stringify({ feed_last_run: new Date().toISOString(), feed_last_result: result.slice(0, 300) }), headers: { Prefer: "return=minimal" } });
}
if (failed) console.log(`${failed} brand(s) had a problem; see above. Their result is shown to them in the partner portal.`);
