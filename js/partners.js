// Real products from partner brands (brands that signed up on partner.html and were approved).
// Loaded after app.js: adds the partner brands and products to the app's lists, then redraws.
// The last list is kept on this device, so partner products also show offline and on the first paint.
"use strict";

(() => {
  const CFG = window.DHOONDO_CONFIG || {};
  const API = (CFG.apiUrl || "").replace(/\/$/, "");
  if (!API || typeof items === "undefined") return;
  const KEY = "dhoondo-partners", BASE_ITEMS = items.length, BASE_BRANDS = BRANDS.length;
  const hostOf = u => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch (e) { return ""; } };
  const sameBrand = (pb, b) => b.id === pb.slug || (hostOf(pb.website) && hostOf(pb.website) === b.domain.replace(/^www\./, ""));
  // Brand page types ("Women Shoes …") from what the brand ticked in the portal.
  const TYPE_FIX = { Bags: "Accessories" };

  function apply(data) {
    if (!data || !Array.isArray(data.brands) || !Array.isArray(data.products)) return;
    // Take out what a previous call added, so the lists can be rebuilt.
    BRANDS.splice(BASE_BRANDS).forEach(b => delete brandById[b.id]);
    items.splice(BASE_ITEMS);
    const idFor = {};
    data.brands.forEach(pb => {
      const known = BRANDS.find(b => sameBrand(pb, b));
      if (known) { known.partner = true; idFor[pb.id] = known.id; return; }
      const domain = hostOf(pb.website) || pb.slug + ".pk", id = "p-" + pb.slug;
      const b = { id, name: pb.name, domain, partner: true, logo: pb.logo_url || "",
        search: "https://www.google.com/search?q=site%3A" + encodeURIComponent(domain) + "+",
        types: (pb.types || "").split(/\s+/).map(t => TYPE_FIX[t] || t).join(" ") };
      BRANDS.push(b); brandById[id] = b; idFor[pb.id] = id;
    });
    data.products.forEach(p => {
      const brand = idFor[p.brand_id]; if (!brand) return;
      const id = items.length, price = p.sale_price && p.sale_price < p.price ? p.sale_price : p.price;
      const tags = (p.tags || "").replace(/,/g, " ") + (p.in_stock ? "" : " sold out");
      const colours = typeof coloursOf === "function" ? coloursOf(id, p.title, p.category, tags) : [];
      items.push({
        id, brand, name: p.title, category: p.category, price, was: price < p.price ? p.price : 0, tags, img: !p.image_url ? "" : p.image_url.startsWith("/") ? API + p.image_url : p.image_url, url: p.product_url || "",
        colours, partner: true, inStock: p.in_stock,
        words: normPhrases(p.title + " " + p.category + " " + tags + " " + brandById[brand].name),
        ctext: colours.flatMap(c => [c, ...Object.keys(COLOURS).filter(f => COLOURS[f].includes(c))]).join(" "),
      });
    });
  }

  let cached = null;
  try { cached = JSON.parse(localStorage.getItem(KEY)); } catch (e) { /* storage blocked */ }
  if (cached) { apply(cached); render(); }

  // Dhoondo's own server in Pakistan (PocketBase); reads every page of a public list.
  const list = async (col, fields) => {
    const out = [];
    for (let page = 1; page < 40; page++) {
      const r = await fetch(`${API}/api/collections/${col}/records?page=${page}&perPage=500&skipTotal=1&sort=created&fields=${fields}`);
      if (!r.ok) throw new Error("HTTP " + r.status);
      const j = await r.json(); out.push(...j.items); if (j.items.length < 500) break;
    }
    return out;
  };
  Promise.all([
    list("catalog_brands", "id,name,slug,website,types"),
    list("catalog_products", "id,brand_id,title,category,price,sale_price,tags,image_url,product_url,in_stock"),
  ]).then(([brands, products]) => {
    const fresh = { brands, products };
    if (JSON.stringify(fresh) === JSON.stringify(cached)) return;
    try { localStorage.setItem(KEY, JSON.stringify(fresh)); } catch (e) { /* too big or blocked: still show it now */ }
    apply(fresh); render();
  }).catch(() => { /* offline or server down: keep the built-in and saved lists */ });
})();
