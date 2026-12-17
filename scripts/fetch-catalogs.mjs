// Fetches real products from popular brands' PUBLIC Shopify product lists (/products.json)
// and writes data/catalog.js for the app. Shoppers see the brand's real name, photo and price,
// and "Buy" opens the product on the brand's own website.
// Rules: skips brands listed as "off" in data/catalog-settings.json, and any site whose robots.txt
// disallows the product list. Photos are not copied: the app loads them from the brand's own site.
// Run: node scripts/fetch-catalogs.mjs   (Node 20+; runs nightly in GitHub Actions)
import fs from "node:fs"; import vm from "node:vm";

const ROOT = new URL("..", import.meta.url).pathname;
const settings = JSON.parse(fs.readFileSync(ROOT + "data/catalog-settings.json", "utf8"));
const OFF = new Set(settings.off || []), MAX = settings.maxPerBrand || 120;
const UA = "DhoondoBot/1.0 (+https://6nmgmpzj54-coder.github.io/DHOONDO/; product search that links shoppers to the brand's own site)";
const ctx = {}; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(ROOT + "js/data.js", "utf8") + ";this.BRANDS=BRANDS;", ctx);
const BRANDS = ctx.BRANDS;

const RULES = [
  ["Fragrance", /\b(perfume|fragrance|attar|body mist|eau de|cologne|edp|edt)\b/],
  ["Jewellery", /\b(jewel+e?ry|necklace|earrings?|rings?|bracelets?|bangles?|pendant|anklet|jhumkas?|choker)\b/],
  ["Footwear", /\b(shoes?|sandals?|slippers?|heels?|sneakers?|khussas?|chappals?|loafers?|boots?|pumps?|mules?|footwear|flats)\b/],
  ["Bags", /\b(bags?|handbags?|clutch|totes?|wallets?|purses?|backpacks?|pouch)\b/],
  ["Home", /\b(bed ?sheets?|duvets?|cushions?|towels?|curtains?|home|decor|quilts?|pillows?|table ?linen)\b/],
  ["Kids", /\b(kids?|boys?|girls?|baby|infant|toddler|junior)\b/],
  ["Accessories", /\b(scarf|stoles?|shawls?|belts?|caps?|hats?|sunglasses|watch(es)?|ties?|socks|hijabs?|accessor(y|ies))\b/],
  ["Men", /\b(men|mens|man|gents|male|waistcoats?)\b/],
];
const TYPE_DEFAULT = { Women: "Women", Men: "Men", Kids: "Kids", Jewellery: "Jewellery", Shoes: "Footwear", Beauty: "Fragrance", Home: "Home", Designer: "Women" };
function categoryOf(p, b) {
  const text = [p.product_type, (p.tags || []).join(" "), p.title].join(" ").toLowerCase().replace(/[’']/g, "");
  for (const [cat, re] of RULES) if (re.test(text)) return cat;
  if (/\b(women|womens|ladies|lawn|unstitched|stitched|kurti|dupatta|abaya|saree|frock)\b/.test(text)) return "Women";
  const first = (b.types || "").split(/\s+/).find(t => TYPE_DEFAULT[t]);
  return first ? TYPE_DEFAULT[first] : "Women";
}

// robots.txt: the rules for our name, or else for everyone ("*"). Longest matching rule wins.
function allowed(robots, path) {
  const groups = []; let cur = null, lastWasAgent = false;
  for (const raw of robots.split(/\r?\n/)) {
    const line = raw.replace(/#.*/, "").trim(); const m = line.match(/^([a-z-]+)\s*:\s*(.*)$/i); if (!m) continue;
    const k = m[1].toLowerCase(), v = m[2].trim();
    if (k === "user-agent") { if (!lastWasAgent) groups.push(cur = { agents: [], rules: [] }); cur.agents.push(v.toLowerCase()); lastWasAgent = true; }
    else { lastWasAgent = false; if (cur && (k === "allow" || k === "disallow")) cur.rules.push([k, v]); }
  }
  const mine = groups.filter(g => g.agents.some(a => a !== "*" && "dhoondobot".includes(a)));
  const use = mine.length ? mine : groups.filter(g => g.agents.includes("*"));
  let best = null;
  for (const g of use) for (const [k, v] of g.rules) {
    if (!v) continue;
    const re = new RegExp("^" + v.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*").replace(/\\\$$/, "$"));
    if (re.test(path) && (!best || v.length > best[1].length || (v.length === best[1].length && k === "allow"))) best = [k, v];
  }
  return !best || best[0] === "allow";
}

const get = (url, ms = 20000) => fetch(url, { headers: { "User-Agent": UA, Accept: "application/json,text/plain,*/*" }, redirect: "follow", signal: AbortSignal.timeout(ms) });
const sleep = ms => new Promise(r => setTimeout(r, ms));
function originOf(b) {
  const s = b.search && !/google\.com/.test(b.search) ? b.search : "https://www." + b.domain.replace(/^www\./, "");
  return new URL(s).origin;
}
const img = u => !u ? "" : /cdn\.shopify\.com|\/cdn\/shop\//.test(u) ? u + (u.includes("?") ? "&" : "?") + "width=600" : u;

async function brandProducts(b) {
  let origin = originOf(b);
  const rob = await get(origin + "/robots.txt").catch(() => null);
  if (rob && rob.ok) { origin = new URL(rob.url).origin; if (!allowed(await rob.text(), "/products.json")) return { status: "skipped: the site's robots.txt asks not to" }; }
  const rows = [];
  for (let page = 1; rows.length < MAX && page <= Math.ceil(MAX / 250) + 1; page++) {
    const r = await get(`${origin}/products.json?limit=250&page=${page}`).catch(e => ({ ok: false, status: e.name }));
    if (!r.ok) return rows.length ? { rows } : { status: `not available (${r.status})` };
    const j = await r.json().catch(() => null);
    if (!j || !Array.isArray(j.products)) return rows.length ? { rows } : { status: "not a Shopify shop" };
    for (const p of j.products) {
      const vs = p.variants || []; if (!vs.length || !p.handle) continue;
      const now = Math.min(...vs.map(v => +v.price).filter(n => n > 0)); if (!isFinite(now)) continue;
      const was = Math.max(0, ...vs.map(v => +v.compare_at_price || 0));
      const colours = (p.options || []).filter(o => /colou?r/i.test(o.name)).flatMap(o => o.values || []);
      const tags = [...new Set([p.product_type, ...(p.tags || []), ...colours].filter(Boolean).map(s => String(s).trim().toLowerCase()))]
        .filter(t => t.length < 30 && !/[:_]/.test(t)).slice(0, 20).join(" ") + (vs.some(v => v.available !== false) ? "" : " sold out");
      rows.push([String(p.title).trim().slice(0, 140), categoryOf(p, b), Math.round(now), tags, img(p.images?.[0]?.src), `${origin}/products/${p.handle}`, was > now ? Math.round(was) : 0, String(p.id)]);
      if (rows.length >= MAX) break;
    }
    if (j.products.length < 250) break;
    await sleep(1000);
  }
  return rows.length ? { rows } : { status: "no products found" };
}

const out = {}, report = {};
for (const b of BRANDS) {
  if (OFF.has(b.id)) { report[b.id] = "off (switched off in catalog-settings.json)"; continue; }
  try { const r = await brandProducts(b); if (r.rows) { out[b.id] = r.rows; report[b.id] = `${r.rows.length} products`; } else report[b.id] = r.status; }
  catch (e) { report[b.id] = "error: " + e.message; }
  console.log(`${b.name}: ${report[b.id]}`);
  await sleep(500);
}
const total = Object.values(out).reduce((n, r) => n + r.length, 0);
const stamp = new Date().toISOString();
fs.writeFileSync(ROOT + "data/catalog.js",
  `// Real products from brands' public online shops, fetched ${stamp} by scripts/fetch-catalogs.mjs. Do not edit by hand.\n` +
  `// Each row: [name, category, price, search words, photo on the brand's site, product page, price before sale, shop id]\n` +
  `window.BRAND_CATALOG = ${JSON.stringify({ fetched: stamp, brands: out })};\n`);
fs.writeFileSync(ROOT + "data/catalog-report.json", JSON.stringify({ fetched: stamp, total, brands: report }, null, 1) + "\n");
console.log(`\n${Object.keys(out).length} brands, ${total} products.`);
