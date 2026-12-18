// Real products from partner brands (brands that signed up on partner.html and were approved).
// Loaded after app.js: adds the partner brands and products to the app's lists, then redraws.
// The last list is kept on this device, so partner products also show offline and on the first paint.
"use strict";

(() => {
  const CFG = window.DHOONDO_CONFIG || {};
  if (!CFG.supabaseUrl || !CFG.supabaseKey || typeof items === "undefined") return;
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
      const bot = { on: pb.bot_on !== false, name: pb.bot_name || "", greeting: pb.bot_greeting || "", pitch: pb.bot_pitch || "", colour: pb.bot_colour || "" };
      const wa = /^\+?\d{10,15}$/.test((pb.order_whatsapp || "").replace(/[\s-]/g, "")) ? pb.order_whatsapp : "";
      if (known) { Object.assign(known, { partner: true, bot, pid: pb.id, orderWhatsapp: wa }); idFor[pb.id] = known.id; return; }
      const domain = hostOf(pb.website) || pb.slug + ".pk", id = "p-" + pb.slug;
      const b = { id, name: pb.name, domain, partner: true, bot, pid: pb.id, orderWhatsapp: wa, logo: pb.logo_url || "",
        search: "https://www.google.com/search?q=site%3A" + encodeURIComponent(domain) + "+",
        types: (pb.types || "").split(/\s+/).map(t => TYPE_FIX[t] || t).join(" ") };
      BRANDS.push(b); brandById[id] = b; idFor[pb.id] = id;
    });
    data.products.forEach(p => {
      const brand = idFor[p.brand_id]; if (!brand) return;
      const id = items.length, price = p.sale_price != null && p.sale_price < p.price ? p.sale_price : p.price;
      const tags = (p.tags || "").replace(/,/g, " ") + (p.in_stock ? "" : " sold out");
      const colours = typeof coloursOf === "function" ? coloursOf(id, p.title, p.category, tags) : [];
      items.push({
        id, brand, name: p.title, category: p.category, price, was: price < p.price ? p.price : 0, tags, img: p.image_url || "", url: p.product_url || "",
        colours, partner: true, pkey: p.id, inStock: p.in_stock,
        words: normPhrases(p.title + " " + p.category + " " + tags + " " + brandById[brand].name),
        ctext: colours.flatMap(c => [c, ...Object.keys(COLOURS).filter(f => COLOURS[f].includes(c))]).join(" "),
      });
    });
  }

  let cached = null;
  try { cached = JSON.parse(localStorage.getItem(KEY)); } catch (e) { /* storage blocked */ }
  if (cached) { apply(cached); render(); }

  const get = path => fetch(CFG.supabaseUrl.replace(/\/$/, "") + "/rest/v1/" + path, { headers: { apikey: CFG.supabaseKey } })
    .then(r => { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); });
  Promise.all([
    get("catalog_brands?select=id,name,slug,website,types,logo_url,bot_on,bot_name,bot_greeting,bot_pitch,bot_colour,order_whatsapp&order=created_at"),
    get("catalog_products?select=id,brand_id,title,category,price,sale_price,tags,image_url,product_url,in_stock&order=created_at&limit=5000"),
  ]).then(([brands, products]) => {
    const fresh = { brands, products };
    if (JSON.stringify(fresh) === JSON.stringify(cached)) return;
    try { localStorage.setItem(KEY, JSON.stringify(fresh)); } catch (e) { /* too big or blocked: still show it now */ }
    apply(fresh); render();
  }).catch(() => { /* offline or server down: keep the built-in and saved lists */ });
})();
