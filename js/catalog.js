// Real products from popular brands' public online shops (data/catalog.js, refreshed every night).
// Shown only when DHOONDO_CONFIG.liveCatalog is true, or as a private preview on a device that opened
// the app with ?preview=1 (?preview=0 turns the preview off). Loaded after app.js, before partners.js.
"use strict";
(() => {
  const CFG = window.DHOONDO_CONFIG || {}, CAT = window.BRAND_CATALOG;
  const q = new URLSearchParams(location.search).get("preview");
  try { if (q === "1") localStorage.setItem("dhoondo-catalog-preview", "1"); if (q === "0") localStorage.removeItem("dhoondo-catalog-preview"); } catch (e) { /* storage blocked */ }
  let preview = q === "1"; try { preview = preview || localStorage.getItem("dhoondo-catalog-preview") === "1"; } catch (e) { /* ignore */ }
  if (!CAT || !CAT.brands || typeof items === "undefined" || !(CFG.liveCatalog || preview)) return;
  window.CATALOG_PREVIEW = !CFG.liveCatalog;
  for (const [brand, rows] of Object.entries(CAT.brands)) {
    const b = brandById[brand]; if (!b) continue;
    b.realCatalog = true;
    for (const [name, category, price, tags, img, url, was, sid] of rows) {
      const id = items.length, colours = coloursOf(id, name, category, tags);
      items.push({
        id, brand, name, category, price, was: was || 0, tags, img: img || "", url, colours, real: true, ckey: brand + "-" + sid,
        inStock: !/\bsold out$/.test(tags),
        words: normPhrases(name + " " + category + " " + tags + " " + b.name),
        ctext: colours.flatMap(c => [c, ...Object.keys(COLOURS).filter(f => COLOURS[f].includes(c))]).join(" "),
      });
    }
  }
  render();
})();
