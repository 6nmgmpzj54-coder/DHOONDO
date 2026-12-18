// Dhoondo app: search, product pages, trending, profiles, sale alerts, cart, ordering from brands and the shop policies.
"use strict";

/* ================= data helpers ================= */
const brandById = Object.fromEntries(BRANDS.map(b => [b.id, b]));
// "turtle neck", "polo neck" -> "turtleneck" etc., for both product text and what people type.
const normPhrases = s => PHRASES.reduce((t, [r, v]) => t.replace(r, v), s.toLowerCase());
const SHADES = [...new Set(Object.values(COLOURS).flat())];
const SWATCH = { jet: "#111", cream: "#f3e9d2", charcoal: "#36454f", navy: "#1f2a52", camel: "#c19a6b", nude: "#e3bc9a", fawn: "#e5aa70", maroon: "#7a1f2b", burgundy: "#800020", wine: "#722f37", blush: "#f4c2c2", olive: "#6b7036", emerald: "#2e8b57", mint: "#98d8b0", mustard: "#d6a62c", lilac: "#c8a2c8", plum: "#8e4585", rust: "#b7410e", rose: "#e8a0b0", gold: "#d4af37", silver: "#c0c0c0", ivory: "#fffff0" };
const isColour = w => !!COLOURS[w] || SHADES.includes(w);
// Example colours for clothes, shoes and bags whose tags don't name any (the catalogue is example data).
const EXAMPLE_COLOURS = {
  Women: ["black", "white", "maroon", "pink", "beige", "green", "navy", "mustard", "lilac"],
  Men: ["black", "white", "navy", "grey", "brown", "olive", "maroon"],
  Kids: ["blue", "pink", "white", "yellow", "red", "green", "navy"],
  Footwear: ["black", "brown", "tan", "beige", "white", "gold", "maroon"],
  Bags: ["black", "brown", "tan", "beige", "maroon"], Accessories: ["black", "beige", "maroon", "navy", "pink"],
};
function coloursOf(id, name, category, tags) {
  if (category === "Fragrance") return [];
  const text = (name + " " + tags).toLowerCase(), found = SHADES.filter(c => new RegExp("\\b" + c + "\\b").test(text));
  if (found.length || !EXAMPLE_COLOURS[category]) return found;
  const pal = EXAMPLE_COLOURS[category], out = [];
  for (let i = 0; out.length < 3; i++) { const c = pal[(id * 5 + i * (2 + id % 2)) % pal.length]; if (!out.includes(c)) out.push(c); else if (i > 20) break; }
  return out;
}
const items = PRODUCTS.map(([brand, name, category, price, tags, img, url], id) => {
  const colours = coloursOf(id, name, category, tags);
  return {
    id, brand, name, category, price, tags, img: img || "", url: url || "", colours,
    words: normPhrases(name + " " + category + " " + tags + " " + brandById[brand].name),
    // each colour plus its main colour, so "blue" finds navy and "black" finds black
    ctext: colours.flatMap(c => [c, ...Object.keys(COLOURS).filter(f => COLOURS[f].includes(c))]).join(" "),
  };
});
const CATEGORIES = ["All", ...new Set(items.map(p => p.category))];
// The owner's picks (owner.html): products featured on the home page, and products hidden from shoppers.
// Saved on this device for a preview; js/picks.js replaces them with the online list once there is a database.
const PICKS_KEY = "dhoondo-owner-picks";
const pickKey = p => p.partner ? "p-" + p.pkey : p.ckey ? "c-" + p.ckey : "b-" + p.id;
const Picks = { featured: [], hidden: new Set() };
function setPicks(o) { Picks.featured = Array.isArray(o?.featured) ? o.featured : []; Picks.hidden = new Set(Array.isArray(o?.hidden) ? o.hidden : []); }
try { setPicks(JSON.parse(localStorage.getItem(PICKS_KEY))); } catch (e) { /* storage blocked */ }
const isShown = p => !Picks.hidden.has(pickKey(p));
const featuredProducts = () => Picks.featured.map(k => items.find(p => pickKey(p) === k)).filter(p => p && isShown(p));
const fmt = n => "Rs " + Math.round(n).toLocaleString("en-PK");
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
const $ = id => document.getElementById(id);

// Partner brands send their real sale price (p.was is the price before the sale). Built-in brands have no sales:
// Dhoondo doesn't make up sales for brands that haven't joined.
function saleFor(p) {
  if (p.was && p.was > p.price) return { brand: p.brand, title: "On sale", percent: Math.round((1 - p.price / p.was) * 100), real: true };
  return SALES.find(s => s.brand === p.brand && (!s.category || s.category === p.category)) || null;
}
// Every brand with a sale right now: Dhoondo's own SALES list plus real sale prices from brand catalogues
// (one entry per brand: how many items, the biggest discount). Worked out again only when products change.
let salesCache = { n: -1, list: [] };
function allSales() {
  const key = items.length + ":" + Picks.hidden.size;
  if (salesCache.n === key) return salesCache.list;
  const by = {};
  for (const p of items) {
    if (!(p.was && p.was > p.price) || !isShown(p)) continue;
    const pct = Math.round((1 - p.price / p.was) * 100); if (pct < 1) continue;
    const e = by[p.brand] || (by[p.brand] = { brand: p.brand, title: "On sale", percent: 0, count: 0, real: true });
    e.count++; e.percent = Math.max(e.percent, pct);
  }
  const list = [...SALES, ...Object.values(by).filter(e => !SALES.some(x => x.brand === e.brand)).sort((a, b) => b.count - a.count)];
  salesCache = { n: key, list };
  return list;
}
const origOf = p => p.was && p.was > p.price ? p.was : p.price;
function priceOf(p) { const s = saleFor(p); return s && !s.real ? Math.round(p.price * (1 - s.percent / 100) / 10) * 10 : p.price; }
// Your own photos: added on a product page, shrunk to a small JPEG and saved only in this browser.
// For photos everyone sees, put the picture in images/products/ and add its path as the 6th value in data.js.
const PHOTO_KEY = "dhoondo-photos";
let myPhotos = {};
try { myPhotos = JSON.parse(localStorage.getItem(PHOTO_KEY)) || {}; } catch (e) { /* storage blocked */ }
function saveMyPhotos() { try { localStorage.setItem(PHOTO_KEY, JSON.stringify(myPhotos)); return true; } catch (e) { return false; } }
function addMyPhoto(pid, file) {
  if (!file || !/^image\//.test(file.type)) { toast("That file isn't a picture. Choose a JPG, PNG or WebP photo."); return; }
  const url = URL.createObjectURL(file), im = new Image();
  im.onload = () => {
    const max = 800, k = Math.min(1, max / Math.max(im.width, im.height)), c = document.createElement("canvas");
    c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
    c.getContext("2d").drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
    const old = myPhotos[pid]; myPhotos[pid] = c.toDataURL("image/jpeg", 0.82);
    if (!saveMyPhotos()) { old ? myPhotos[pid] = old : delete myPhotos[pid]; toast("This browser is out of space for photos. Remove some of your photos and try again."); return; }
    Voice.sfx("pop"); Voice.say("Ooh, what a nice photo!", { clip: "photo" }); toast("Photo added. It shows on this device only."); render();
  };
  im.onerror = () => { URL.revokeObjectURL(url); toast("Couldn't open that picture. Try another photo."); };
  im.src = url;
}
function pic(p) {
  if (myPhotos[p.id]) return `<img src="${myPhotos[p.id]}" alt="${esc(p.name)}" loading="lazy">`;
  return p.img ? `<img src="${esc(p.img)}" alt="${esc(p.name)}" loading="lazy" referrerpolicy="no-referrer" data-pid="${p.id}">` : studioPhoto(p) || productArt(p);
}
// If a photo link doesn't load (wrong address, or the site blocks it), show the drawing instead.
document.addEventListener("error", e => { const im = e.target; if (im.tagName === "IMG" && im.dataset.pid) im.outerHTML = productArt(items[+im.dataset.pid]); }, true);
// Links to the real product: Google Images and Google search limited to the brand's own website.
// Style ideas: each look's products, looked up by name (see looks.js).
const looks = LOOKS.map(l => ({ ...l, products: l.items.map(n => items.find(p => p.name === n)).filter(Boolean) }));
const lookById = Object.fromEntries(looks.map(l => [l.id, l]));
const lookTotal = l => l.products.reduce((s, p) => s + priceOf(p), 0);
// Pinterest search for more ideas like this. Opens Pinterest in a new tab; nothing is copied into the app.
const pinLink = q => "https://www.pinterest.com/search/pins/?q=" + encodeURIComponent(q);
const photosLink = p => "https://www.google.com/search?tbm=isch&q=" + encodeURIComponent(`site:${brandById[p.brand].domain} ${p.name.replace(/\(.*?\)/g, "")}`);
// The product on the brand's own website: its exact page if data.js has one, otherwise the site's own search for it.
const searchWords = p => p.name.replace(/\(.*?\)/g, "").replace(/\b(men's|women's|kids|boys)\b/gi, "").replace(/\s+/g, " ").trim();
const shopLink = p => p.url || brandById[p.brand].search + encodeURIComponent(searchWords(p));
// Brands that match a search's category, for "Search more brand websites".
const BRAND_TYPES = ["All", "Women", "Men", "Kids", "Designer", "Shoes", "Jewellery", "Beauty", "Home"];
const CAT_TYPE = { Women: "Women", Men: "Men", Kids: "Kids", Footwear: "Shoes", Jewellery: "Jewellery", Accessories: "Jewellery", Fragrance: "Beauty", Home: "Home" };
const brandHas = (b, t) => t === "All" || b.types.split(" ").includes(t);
const brandSearchLink = (b, q) => b.search + encodeURIComponent(q);
// "Narrow it down": tap a colour, material, fit, sleeve length, occasion or price to add it to the search.
function refinePanel(r) {
  const secs = ui.category !== "All" ? [ui.category] : r.cats; if (!ui.q.trim() || !secs.length) return "";
  const words = r.words || [], clothes = secs.some(c => ["Women", "Men", "Kids", "Footwear", "Bags", "Accessories"].includes(c));
  const groups = [...(clothes || secs.includes("Jewellery") ? [{ group: "Colour", list: Object.keys(COLOURS).filter(c => clothes || c === "gold" || c === "silver") }] : []), ...REQUIREMENTS.filter(g => g.for.some(c => secs.includes(c)))];
  const row = g => `<div class="rf-row"><span class="lbl">${g.group}</span><div class="rf-chips">${g.list.map(e => { const terms = e.split("|"), name = terms[0], on = terms.some(t => words.includes(normPhrases(t)));
    return `<button type="button" class="chip small${on ? " on" : ""}" data-act="refine" data-w="${esc(name)}" aria-pressed="${on}">${esc(cap(name))}</button>`; }).join("")}</div></div>`;
  const prices = `<div class="rf-row"><span class="lbl">Price</span><div class="rf-chips">${[2000, 3000, 5000, 10000, 15000].map(n => `<button type="button" class="chip small${ui.maxPrice === n ? " on" : ""}" data-act="refine-price" data-p="${n}">Under ${fmt(n)}</button>`).join("")}</div></div>`;
  return `<details class="panel refine" open><summary>Narrow it down <span class="muted small">Tap what you want. You can also type it, like “black leather jacket slim fit under 15000”.</span></summary>${groups.map(row).join("")}${prices}</details>`;
}
function toggleRefine(w) {
  const terms = (AGROUP[normPhrases(w)] || [normPhrases(w)]).sort((a, b) => b.length - a.length);
  const has = terms.some(t => tokenize(priceLimits(ui.q).q).map(fixWord).includes(t)) || (isColour(w) && search(ui.q, ui).words?.includes(w));
  let q = ui.q;
  if (has) for (const t of terms) q = q.replace(new RegExp("(^|\\s)" + t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "(?=\\s|$)", "ig"), " ");
  else q = q.trim() + " " + w;
  doSearch(q.replace(/\s+/g, " ").trim());
}
function moreBrandSites(q, have, cats = []) {
  // A known kind of product: every brand that sells that section (e.g. all shoe brands for "khussa").
  if (!CAT_TYPE[ui.category] && cats.length) {
    const kinds = [...new Set(cats.flatMap(c => TYPE_BRANDS[c] || []))], list = BRANDS.filter(b => !have.includes(b.id) && kinds.some(k => brandHas(b, k)));
    if (!list.length) return "";
    return `<section class="panel more-sites"><h2>Search “${esc(q)}” on ${have.length ? "more " : ""}brand websites</h2><p class="muted">${list.length} ${have.length ? "more " : ""}brands sell this. Each opens that brand's own website in a new tab.</p>
    <div class="has-brands">${list.map(b => `<a class="bchip" href="${brandSearchLink(b, q)}" target="_blank" rel="noopener">${monogram(b, "xs")}${esc(b.name)}</a>`).join("")}</div></section>`;
  }
  const t = CAT_TYPE[ui.category] || (/shoe|khussa|chappal|heel|sneaker|sandal/.test(q) ? "Shoes" : /perfume|fragrance|mist|attar|cologne|cream|serum|soap|shampoo/.test(q) ? "Beauty" : /cushion|towel|bedsheet|duvet|sofa|chair|table|curtain/.test(q) ? "Home" : /\bmen\b|mens|gents|shalwar kameez|waistcoat/.test(q) ? "Men" : /kids|baby|girl|boy/.test(q) ? "Kids" : "Women");
  const list = BRANDS.filter(b => !have.includes(b.id) && brandHas(b, t));
  if (!list.length) return "";
  return `<section class="panel more-sites"><h2>Search “${esc(q)}” on more brand websites</h2><p class="muted">${list.length} more ${t === "Women" ? "" : t.toLowerCase() + " "}brands. Each opens that brand's own website in a new tab.</p>
    <div class="has-brands">${list.map(b => `<a class="bchip" href="${brandSearchLink(b, q)}" target="_blank" rel="noopener">${monogram(b, "xs")}${esc(b.name)}</a>`).join("")}</div></section>`;
}
// Brands whose name matches what was typed: names starting with it first (one letter is enough), then names containing it.
function brandMatches(q) {
  q = q.trim().toLowerCase().replace(/[^a-z0-9 ]/g, ""); if (!q) return [];
  const starts = BRANDS.filter(b => b.name.toLowerCase().split(/[^a-z0-9]+/).some(w => w.startsWith(q)) || b.name.toLowerCase().startsWith(q));
  const has = q.length > 1 ? BRANDS.filter(b => !starts.includes(b) && b.name.toLowerCase().replace(/[^a-z0-9 ]/g, "").includes(q)) : [];
  return [...starts, ...has];
}
const mainType = b => b.types.split(" ")[0];
// Brands grouped under headings by what they sell.
function brandGroups(list, link = b => `#brand-${b.id}`) {
  const groups = {}; list.forEach(b => (groups[mainType(b)] = groups[mainType(b)] || []).push(b));
  return BRAND_TYPES.filter(t => groups[t]).map(t => `<div class="bgroup"><h3>${t === "Shoes" || t === "Beauty" || t === "Home" || t === "Designer" || t === "Jewellery" ? t : t + "'s wear"}</h3><div class="has-brands">${groups[t].map(b => `<a class="bchip" href="${link(b)}">${monogram(b, "xs")}${esc(b.name)}</a>`).join("")}</div></div>`).join("");
}
// The list that drops down under a search box while typing.
// It sits on top of the page (not inside the box), so the blue banner can't cut it off.
let suggestFor = null;
function placeSuggest() {
  const box = document.querySelector(".suggest"); if (!box || !suggestFor) return;
  const r = suggestFor.closest("form").getBoundingClientRect();
  box.style.left = r.left + "px"; box.style.top = r.bottom + 6 + "px"; box.style.width = r.width + "px";
  box.style.maxHeight = Math.max(160, innerHeight - r.bottom - (innerWidth < 760 ? 76 : 16)) + "px";
}
function showSuggest(input) {
  let box = document.querySelector(".suggest");
  const q = input.value.trim(), products = input.id === "home-q", list = products ? productNameMatches(q).slice(0, 40) : brandMatches(q).slice(0, 24);
  if (!q || !list.length) { hideSuggest(); return; }
  if (!box) { box = document.createElement("div"); box.className = "suggest"; box.setAttribute("role", "listbox"); document.body.appendChild(box); }
  suggestFor = input;
  box.innerHTML = `<button type="button" class="sg-all" data-sg="all">${ICON.search} Search products for “${esc(q)}”</button><p class="sg-h">${products ? "Products" : "Brands"} ${q.length === 1 ? `starting with “${esc(q.toUpperCase())}”` : `matching “${esc(q)}”`}</p>${products ? productGroups(list) : brandGroups(list)}`;
  placeSuggest();
}
addEventListener("scroll", placeSuggest, { passive: true }); addEventListener("hashchange", () => hideSuggest()); addEventListener("resize", placeSuggest);
// Product names matching what was typed: names with a word starting with it first, then names containing it.
function productNameMatches(q) {
  q = q.trim().toLowerCase(); if (!q) return [];
  const nq = normPhrases(q), hit = n => n.includes(q) || normPhrases(n).includes(nq);
  const names = new Map(); items.forEach(p => { if (!names.has(p.name)) names.set(p.name, p.category); });
  const all = [...names].map(([name, category]) => ({ name, category, n: items.filter(p => p.name === name).length }));
  const words = n => n.toLowerCase().split(/[^a-z0-9']+/);
  const starts = all.filter(x => words(x.name).some(w => w.startsWith(q)) || x.name.toLowerCase().startsWith(q));
  const has = q.length > 1 ? all.filter(x => !starts.includes(x) && hit(x.name.toLowerCase())) : [];
  // Every kind of product, even ones with no example yet, found by any of its names.
  const seen = new Set(all.map(x => x.name.toLowerCase() + "|" + x.category)), tStarts = [], tHas = [];
  for (const t of TYPES) {
    const key = t.name.toLowerCase() + "|" + t.cat; if (seen.has(key)) continue;
    const st = t.terms.some(w => words(w).some(x => x.startsWith(q)) || w.startsWith(nq)), hs = !st && q.length > 1 && t.terms.some(w => w.includes(nq));
    if (st || hs) { seen.add(key); (st ? tStarts : tHas).push({ name: cap(t.name), category: t.cat, type: t }); }
  }
  return [...starts, ...tStarts, ...has, ...tHas];
}
const cap = s => s[0].toUpperCase() + s.slice(1);
function productGroups(list) {
  const groups = {}; list.forEach(x => (groups[x.category] = groups[x.category] || []).push(x));
  return [...new Set([...SECTIONS, ...CATEGORIES])].filter(c => groups[c]).map(c => `<div class="bgroup"><h3>${esc(c)}</h3><div class="has-brands">${groups[c].map(x => `<button type="button" class="bchip pchip" data-sg-q="${esc(x.name)}">${esc(x.name)}${x.n > 1 ? `<span class="muted"> · ${x.n} brands</span>` : ""}</button>`).join("")}</div></div>`).join("");
}
function hideSuggest() { document.querySelectorAll(".suggest").forEach(x => x.remove()); suggestFor = null; }
// The brand's salesman: Dhoondu dressed in the brand's colours. Partner brands name him (and pick his colour) in the
// partner portal; for other brands he's "Dhoondu at <brand>", Dhoondo's own helper, so we never speak for the brand.
function salesmanName(b) { return b.partner && b.bot && b.bot.on !== false ? (b.bot.name || b.name + " Dhoondu") : "Dhoondu at " + b.name; }
function brandBotBtn(b, small) {
  return `<button type="button" class="btn${small ? " small" : ""} bot-btn" data-act="brand-bot" data-brand="${b.id}"><span class="bot-face">${mascot({ brand: b })}</span>Ask ${esc(salesmanName(b))}</button>`;
}
// Brand page: the salesman stands next to the products and waves you over.
function salesmanStand(b, count) {
  const own = b.partner && b.bot && b.bot.on !== false;
  // A real reason to chat: an actual sale, or the brand's lowest price in Dhoondo. Never made-up stock or deadlines.
  const list = items.filter(p => p.brand === b.id && isShown(p)), sale = list.filter(p => p.was > p.price);
  const best = sale.length ? Math.max(...sale.map(p => Math.round((1 - p.price / p.was) * 100))) : 0;
  const low = list.length ? Math.min(...list.map(priceOf)) : 0;
  const hook = sale.length ? `${sale.length} ${sale.length === 1 ? "piece is" : "pieces are"} on sale, up to ${best}% off. Let me show you the best deals!`
    : low ? `Prices start at ${fmt(low)}. Tell me what you like and I'll find your perfect piece.` : `Ask me about ${b.name}.`;
  const line = own && b.bot.greeting ? b.bot.greeting : `Hi! I'm ${salesmanName(b)}. ${count ? hook : `Ask me about ${b.name}.`}`;
  return `<button type="button" class="salesman" data-act="brand-bot" data-brand="${b.id}" aria-label="Chat with ${esc(salesmanName(b))}">
    <span class="sm-art">${mascot({ brand: b })}</span>
    <span class="sm-bubble"><b>${esc(salesmanName(b))}</b><span>${esc(line)}</span><span class="sm-go">Chat with me →</span><small>${own ? `${esc(b.name)}'s salesman on Dhoondo` : `Dhoondo's helper, not run by ${esc(b.name)}`}</small></span></button>`;
}
function monogram(b, size = "") {
  const hue = [...b.id].reduce((h, c) => h + c.charCodeAt(0), 0) % 360;
  return `<span class="mono ${size}" style="--h:${hue}">${esc(b.name.replace(/[^A-Za-z]/g, "").slice(0, 2))}</span>`;
}

/* ================= spelling + search ================= */
const VOCAB = [...new Set([...items.flatMap(p => (p.words + " " + p.ctext).split(/[^a-z0-9-]+/)), ...SHADES, ...Object.keys(COLOURS), ...WORD_GROUPS.flat(), ...Object.values(PRODUCT_TYPES).flat().flatMap(e => e.toLowerCase().split(/[|\s]+/)), ...REQUIREMENTS.flatMap(g => g.list).flatMap(e => e.split(/[|\s]+/))].filter(w => w.length > 2 && !w.includes("'")))];
function lev(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++)
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}
function fixWord(w) {
  if (TGROUP[w] || AGROUP[w]) return w;
  if (SYNONYMS[w]) return SYNONYMS[w];
  if (VOCAB.includes(w) || w.length < 4) return w;
  const sing = w.replace(/e?s$/, "");
  if (VOCAB.includes(sing)) return sing;
  let best = w, bestD = w.length > 6 ? 3 : 2;
  for (const v of VOCAB) { const dd = lev(w, v); if (dd < bestD) { bestD = dd; best = v; } }
  return best;
}
const wordRe = {};
const re = w => wordRe[w] || (wordRe[w] = new RegExp("(^|[^a-z0-9])" + w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "(s|es)?(?![a-z0-9])"));
const GROUP = {}; WORD_GROUPS.forEach(g => g.forEach(w => GROUP[w] = g));
// Every kind of product people search for (js/types.js). A typed name finds products under any of its other names.
const SECTIONS = ["Women", "Men", "Kids", "Footwear", "Bags", "Jewellery", "Accessories", "Fragrance", "Beauty", "Home"];
// "men's kurta" and "kurta for men" are searched as "men" + "kurta", so they don't bring up women's kurtis.
const GENDER = /^(men's|women's|girls'|boys'|kids)\s+|\s+for (men|women)$/g;
const TYPES = Object.entries(PRODUCT_TYPES).flatMap(([cat, list]) => list.map(e => { const terms = [...new Set(e.split("|").map(t => normPhrases(t.trim()).replace(GENDER, "")))]; return { name: e.split("|")[0], cat, terms }; }));
const TGROUP = {};
TYPES.forEach(t => t.terms.forEach(w => { if (!isColour(w)) TGROUP[w] = [...new Set([...(TGROUP[w] || [w]), ...t.terms])]; }));
// Requirements (material, fit, sleeves, occasion...) from js/types.js, each with its other names.
const AGROUP = {}, REQ_NAME = {};
REQUIREMENTS.forEach(g => g.list.forEach(e => { const terms = e.split("|").map(t => normPhrases(t)); terms.forEach(w => { AGROUP[w] = [...new Set([...(AGROUP[w] || []), ...terms])]; REQ_NAME[w] = terms[0]; }); }));
const isReq = w => isColour(w) || !!AGROUP[w];
const known = w => !!(TGROUP[w] || AGROUP[w] || GROUP[w] || isColour(w));
// Two-word names read as one thing ("peshawari chappal", "slim fit"), longest first. Names made of words that are
// each known on their own ("leather jacket" = leather + jacket) are split, so each part can match on its own.
const MULTI = [...new Set([...Object.keys(TGROUP), ...Object.keys(AGROUP)])].filter(w => w.includes(" ") && !w.split(" ").every(known)).sort((a, b) => b.length - a.length);
const typesOf = w => TYPES.filter(t => t.terms.includes(w));
// How many brands have an example of this kind of product in its own section (searched the same way as the search box).
const typeCounts = {};
const typeBrandCount = t => typeCounts[t.cat + t.name] ??= new Set(search(t.name, { category: CATEGORIES.includes(t.cat) ? t.cat : "All", brand: "", maxPrice: 1e9, saleOnly: false, sort: "trend" }).exact.map(p => p.brand)).size;
// A colour word must be one of the product's colours (or in its name); any other word can be any word of its group.
const matches = (p, w) => isColour(w) ? re(w).test(p.ctext) || re(w).test(p.name.toLowerCase()) : [...new Set([...(TGROUP[w] || []), ...(AGROUP[w] || []), ...(GROUP[w] || [w])])].some(x => re(x).test(p.words));
// Split a search into words, keeping known two-word product names (like "maxi dress") together.
function tokenize(q) {
  let s = " " + normPhrases(q).replace(/\b(men's|mens|man|gents)\b/g, "men").replace(/\b(women's|womens|woman|ladies)\b/g, "women").replace(/[^a-z0-9'\- ]/g, " ").replace(/\s+/g, " ") + " ";
  for (const m of MULTI) if (s.includes(" " + m + " ")) s = s.split(" " + m + " ").join(" " + m.replace(/ /g, "\u0001") + " ");
  return s.trim().split(" ").map(w => w.replace(/\u0001/g, " ")).filter(w => w && !STOP_WORDS.has(w));
}
function score(p, words) {
  const name = p.name.toLowerCase(); let s = 0;
  for (const w of words) s += re(w).test(name) || (w.includes(" ") && w.split(" ").every(x => re(x).test(name))) ? 3 : matches(p, w) ? 1 : 0;
  if (words.length > 1 && re(words.join(" ")).test(name)) s += 4;
  return s;
}
// Little words like "for" or "with" are skipped, so "perfume for men" finds men's perfumes.
// Everyday filler in a described search ("I need a nice black jacket for my brother") is skipped.
const STOP_WORDS = new Set(["for", "the", "a", "an", "and", "with", "in", "of", "to", "on", "me", "my", "i", "want", "show", "some", "please", "any", "best", "new",
  "need", "needs", "looking", "look", "find", "get", "buy", "search", "searching", "something", "thing", "things", "like", "that", "which", "is", "are", "it", "its",
  "nice", "good", "beautiful", "pretty", "cute", "stylish", "latest", "trendy", "cheap", "affordable", "budget", "quality", "brand", "brands", "online", "pakistan",
  "can", "you", "u", "pls", "plz", "chahiye", "chahye", "ka", "ki", "ke", "ko", "aur", "wala", "wali", "walay", "or", "also", "very", "really", "one", "ones", "piece", "item", "items",
  "brother", "sister", "mother", "mom", "father", "dad", "husband", "wife", "friend", "son", "daughter", "myself", "gift"]);
// "under 5000", "below 5k", "less than rs 3,000", "above 2000", "5000 se kam".
function priceLimits(q) {
  let max = Infinity, min = 0;
  const num = (n, k) => parseFloat(n.replace(/,/g, "")) * (k ? 1000 : 1);
  q = q.toLowerCase().replace(/\b(under|below|less than|upto|up to|within|max|maximum|not more than|budget|budget of)\s*(rs\.?|pkr)?\s*([\d,.]+)\s*(k|thousand|hazar)?\b/g, (m, a, r, n, k) => { max = num(n, k); return " "; })
    .replace(/\b(rs\.?|pkr)?\s*([\d,.]+)\s*(k|thousand|hazar)?\s*(se kam|or less|and below|tak)\b/g, (m, r, n, k) => { max = num(n, k); return " "; })
    .replace(/\b(above|over|more than|min|minimum|at least)\s*(rs\.?|pkr)?\s*([\d,.]+)\s*(k|thousand|hazar)?\b/g, (m, a, r, n, k) => { min = num(n, k); return " "; });
  return { q, max, min };
}
function search(q, f) {
  const lim = priceLimits(q), raw = tokenize(lim.q), words = raw.map(fixWord);
  // Only say "you typed..." for real spelling fixes, not for plurals like perfumes → perfume.
  const same = (w, f) => w === f || w === f + "s" || w === f + "es" || w.replace(/'s$/, "") === f;
  const corrected = raw.some((w, i) => !same(w, words[i])) ? words.join(" ") : null;
  const maxP = Math.min(f.maxPrice, lim.max), priceText = lim.max < Infinity ? ` under ${fmt(lim.max)}` : lim.min ? ` over ${fmt(lim.min)}` : "";
  const pool = items.filter(p => isShown(p) && (f.category === "All" || p.category === f.category) && (!f.brand || p.brand === f.brand) && priceOf(p) <= maxP && priceOf(p) >= lim.min && (!f.saleOnly || saleFor(p)));
  const sorter = f.sort === "low" ? (a, b) => priceOf(a) - priceOf(b) : f.sort === "high" ? (a, b) => priceOf(b) - priceOf(a)
    : f.sort === "trend" ? (a, b) => trend(b) - trend(a) : (a, b) => score(b, words) - score(a, words) || trend(b) - trend(a);
  if (!words.length) return { exact: pool.sort(sorter), related: [], close: [], corrected: null, label: priceText.trim(), cats: [], priceText };
  const typeWords = words.filter(w => TGROUP[w] && !isColour(w)), cats = [...new Set(typeWords.flatMap(w => typesOf(w).map(t => t.cat)))];
  const label = words.join(" ") + priceText;
  // Every brand's products are searched together, so the results are one list across all brands.
  const exact = pool.filter(p => words.every(w => matches(p, w)));
  // Close options: the same kind of product with some of the details, most details first.
  const got = p => words.filter(w => matches(p, w)).length;
  const close = pool.filter(p => !exact.includes(p) && (typeWords.length ? typeWords.every(w => matches(p, w)) : got(p) > 0))
    .map(p => [p, got(p)]).sort((a, b) => b[1] - a[1] || score(b[0], words) - score(a[0], words) || trend(b[0]) - trend(a[0]));
  const closeList = (typeWords.length ? close : close.filter(c => c[1] === close[0][1])).map(c => c[0]);
  let related = [], note = "";
  if (!exact.length) {
    related = closeList;
    const missing = words.filter(w => related.length && !related.some(p => matches(p, w)));
    note = related.length ? `Nothing matches all of “${label}” yet${missing.length ? ` (no ${missing.join(", ")})` : ""}. Showing the closest ${related.length}, best first.`
      : typeWords.length ? `No example ${label} in Dhoondo yet. Search it on every brand's website below.` : "";
  }
  return { exact: exact.sort(sorter), related, close: exact.length ? closeList : [], corrected, note, cats, label, priceText, words };
}

/* ================= trending (example popularity + this user's views) ================= */
function baseViews(p) { return (p.id * 7919 + p.brand.length * 131) % 900 + 120; }
function trend(p) { const me = Store.me(); const s = saleFor(p); return baseViews(p) * (s ? 1 + s.percent / 100 : 1) + ((me && me.views[p.id]) || 0) * 60; }
function trendingProducts(n) { return items.filter(isShown).sort((a, b) => trend(b) - trend(a)).slice(0, n); }
function trendingBrands() {
  const t = {}; items.forEach(p => t[p.brand] = (t[p.brand] || 0) + trend(p));
  const rows = Object.entries(t).sort((a, b) => b[1] - a[1]);
  const max = rows[0][1];
  return rows.map(([id, v], i) => ({ b: brandById[id], v, pct: v / max, change: ((id.length * 17 + i * 7) % 23) - 6 }));
}

/* ================= notifications ================= */
function notifications() {
  const me = Store.me(); if (!me) return [];
  const list = allSales().filter(s => me.following.includes(s.brand)).map(s => ({
    id: "sale-" + s.brand, brand: s.brand, title: `${brandById[s.brand].name}: ${s.real ? "sale on now" : s.title}`,
    body: saleLine(s), href: "#brand-" + s.brand, kind: "sale",
  }));
  if (!me.following.length) list.push({ id: "tip-follow", title: "Get sale alerts", body: "Follow your favourite brands and the sale alert character will tell you when they have a sale.", href: "#brands", kind: "tip" });
  return list;
}
const unread = () => { const me = Store.me(); return me ? notifications().filter(n => !me.read.includes(n.id)) : []; };
function browserNotify(title, body) {
  const me = Store.me();
  try { if (me && me.browserAlerts && "Notification" in window && Notification.permission === "granted") new Notification(title, { body }); } catch (e) { /* not allowed here */ }
}
async function enableBrowserAlerts() {
  try {
    if (!("Notification" in window)) throw new Error("unsupported");
    const perm = await Notification.requestPermission();
    if (perm !== "granted") throw new Error(perm);
    Store.update(p => p.browserAlerts = true); toast("Alerts are on. You'll get a notification when a brand you follow has a sale.");
    browserNotify("Dhoondo alerts are on", "We'll tell you when your brands go on sale.");
  } catch (e) {
    toast("This browser blocked notifications here. They work when the app runs on its own website, such as GitHub Pages. In-app alerts still work.");
  }
  render();
}

/* ================= cart ================= */
const cartCount = () => { const me = Store.me(); return me ? me.cart.reduce((s, c) => s + c.qty, 0) : 0; };
function addToCart(pid, size, qty = 1) {
  if (!ensureProfile()) return;
  const p = items[pid];
  if (SIZES[p.category] && !size) { location.hash = "#product-" + pid; toast("Pick a size first."); return; }
  Store.update(me => { const ex = me.cart.find(c => c.pid === pid && c.size === (size || "")); ex ? ex.qty += qty : me.cart.push({ pid, size: size || "", qty }); });
  flyToCart(); Voice.sfx("cart"); setTimeout(() => Voice.say("Added to your cart!", { clip: "cart", bubble: false }), 450); toast(`Added to cart: ${p.name}${size ? " (" + size + ")" : ""}`, "#cart", "View cart"); bumpBadges();
}
// The product picture shrinks and flies in an arc into the cart icon.
function flyToCart() {
  const src = (ui.lastClick && ui.lastClick.closest(".pcard")?.querySelector(".pimg")) || document.querySelector(".pdp-pic");
  const cart = [...document.querySelectorAll('a[href="#cart"]')].find(el => el.offsetParent && el.getBoundingClientRect().width);
  if (!src || !cart || reduceMotion || !document.body.animate) return;
  const a = src.getBoundingClientRect(), b = cart.getBoundingClientRect();
  const fly = document.createElement("div"); fly.className = "fly";
  fly.innerHTML = (src.querySelector("svg.art, img") || src).outerHTML;
  Object.assign(fly.style, { left: a.left + "px", top: a.top + "px", width: a.width + "px", height: a.height + "px" });
  document.body.appendChild(fly);
  const dx = b.left + b.width / 2 - (a.left + a.width / 2), dy = b.top + b.height / 2 - (a.top + a.height / 2);
  const anim = fly.animate([
    { transform: "translate(0,0) scale(1)", opacity: 1 },
    { transform: `translate(${dx * 0.45}px, ${dy * 0.45 - 120}px) scale(.45) rotate(-12deg)`, opacity: 1, offset: 0.45 },
    { transform: `translate(${dx}px, ${dy}px) scale(.06) rotate(20deg)`, opacity: .6 },
  ], { duration: 800, easing: "cubic-bezier(.5,0,.6,1)" });
  anim.onfinish = () => { fly.remove(); cart.classList.remove("cart-bump"); void cart.offsetWidth; cart.classList.add("cart-bump"); };
}
function cartTotals(cart) {
  const sub = cart.reduce((s, c) => s + priceOf(items[c.pid]) * c.qty, 0);
  const orig = cart.reduce((s, c) => s + origOf(items[c.pid]) * c.qty, 0);
  return { sub, saved: orig - sub };
}

/* ================= UI shell ================= */
const ui = { occasion: "All", q: "", category: "All", brand: "", maxPrice: 20000, sort: "best", saleOnly: false, size: "", qty: 1, confirmDel: null, onModel: false, btype: "All", bletter: "", pcat: "All", pletter: "" };

function bumpBadges() {
  const me = Store.me(), n = unread().length, c = cartCount();
  for (const el of document.querySelectorAll("[data-badge=notif]")) { el.textContent = n; el.hidden = !n; }
  for (const el of document.querySelectorAll("[data-badge=cart]")) { el.textContent = c; el.hidden = !c; }
  const saleBadge = document.querySelector("[data-badge=sales]"); if (saleBadge) saleBadge.hidden = !unread().some(x => x.kind === "sale");
  const av = $("avatar");
  av.innerHTML = me ? `<span class="av" style="background:${me.color}">${esc(me.name.slice(0, 1).toUpperCase())}</span>` : `<span class="av guest">?</span>`;
}
let toastTimer;
function toast(msg, href, label) {
  const t = $("toast");
  t.innerHTML = `<span>${esc(msg)}</span>${href ? `<a href="${href}">${esc(label)}</a>` : ""}`;
  t.classList.add("show"); clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove("show"), 4200);
}

// Product cards show the item, and on hover a model wearing it (unless the person added their own photo).
const modelCache = {};
function modelPreview(p) {
  if (myPhotos[p.id] || p.img) return "";
  return modelCache[p.id] ?? (modelCache[p.id] = altModel(p));
}

function productCard(p, i = 0) {
  const me = Store.me(), s = saleFor(p), b = brandById[p.brand], wished = me && me.wishlist.includes(p.id);
  return `<article class="pcard" style="--d:${Math.min(i, 12) * 45}ms">
    <a class="pimg${modelPreview(p) ? " has-model" : ""}" href="#product-${p.id}" aria-label="${esc(p.name)} by ${esc(b.name)}">${pic(p)}${modelPreview(p) ? `<span class="card-alt">${modelPreview(p)}</span>` : ""}${s ? `<span class="off">-${s.percent}%</span>` : ""}</a>
    <button class="heart${wished ? " on" : ""}" type="button" data-act="wish" data-pid="${p.id}" aria-label="${wished ? "Remove from" : "Add to"} wishlist" aria-pressed="${!!wished}">${ICON.heart}</button>
    <div class="pbody">
      <a class="pbrand" href="#brand-${b.id}">${esc(b.name)}</a>
      <a class="pname" href="#product-${p.id}">${esc(p.name)}</a>
      ${p.colours.length ? `<span class="pdots" title="Colours: ${p.colours.join(", ")}">${p.colours.map(c => `<i style="background:${SWATCH[c] || c}"></i>`).join("")}<span>${p.colours.map(c => c[0].toUpperCase() + c.slice(1)).join(" · ")}</span></span>` : ""}
      <a class="plink" href="${shopLink(p)}" target="_blank" rel="noopener">View on ${esc(b.domain)} ↗</a>
      <div class="prow"><span class="price">${fmt(priceOf(p))}</span>${s ? `<s>${fmt(origOf(p))}</s>` : ""}</div>
      <button class="btn small block" type="button" data-act="add" data-pid="${p.id}">${SIZES[p.category] ? "Choose size" : "Add to cart"}</button>
    </div>
  </article>`;
}
const grid = list => `<div class="pgrid anim">${list.filter(isShown).map(productCard).join("")}</div>`;

const ICON = {
  style: '<svg viewBox="0 0 24 24"><path d="M12 3l1.8 4.7L18.5 9l-4.7 1.8L12 15.5l-1.8-4.7L5.5 9l4.7-1.3zM18.5 15l.9 2.1 2.1.9-2.1.9-.9 2.1-.9-2.1-2.1-.9 2.1-.9z"/></svg>',
  heart: '<svg viewBox="0 0 24 24"><path d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 3 4.5 6.7 4.5c2.1 0 3.6 1.1 4.3 2.4.7-1.3 2.2-2.4 4.3-2.4 3.7 0 5.8 3.9 4.3 7.3C19.5 16.4 12 21 12 21z"/></svg>',
  bell: '<svg viewBox="0 0 24 24"><path d="M6 16V11a6 6 0 1 1 12 0v5l2 2H4l2-2zM10 20a2 2 0 0 0 4 0"/></svg>',
  cart: '<svg viewBox="0 0 24 24"><path d="M3 4h2l2.4 11h11.2L21 7H6.2M9 20a1 1 0 1 0 0-2 1 1 0 0 0 0 2zM18 20a1 1 0 1 0 0-2 1 1 0 0 0 0 2z"/></svg>',
  home: '<svg viewBox="0 0 24 24"><path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/></svg>',
  search: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>',
  fire: '<svg viewBox="0 0 24 24"><path d="M12 22c4.4 0 7-3 7-7 0-4.5-4-6.5-4-11-3 2-4 4.5-4 7-1.5-1-2-2.5-2-4C6 9 5 11.5 5 15c0 4 2.6 7 7 7z"/></svg>',
  user: '<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/></svg>',
  check: '<svg viewBox="0 0 52 52"><circle cx="26" cy="26" r="24" fill="none"/><path fill="none" d="M15 27l7 7 15-16"/></svg>',
  lock: '<svg viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',
};

/* ================= sale alert character (home banner) ================= */
// Dhoondo has two characters: Dhoondu the guide (corner button: talks, picks, chat) and the sale alert
// character here, whose only job is telling shoppers about sales, brands they follow first.
function saleAlertHero(me) {
  const sales = allSales(), mine = me ? sales.filter(s => me.following.includes(s.brand)) : [];
  const text = mine.length ? `Sale alert! ${mine.length === 1 ? brandById[mine[0].brand].name + " has" : mine.length + " of your brands have"} a sale on. Tap me!`
    : sales.length ? `Sale alert! ${sales.length} ${sales.length === 1 ? "brand has" : "brands have"} sales on now. Tap me!`
    : "I'm the sale alert! Follow brands and I'll shout when they have a sale.";
  return `<div class="hero-buddy sale-buddy"><span class="hb-bubble">${esc(text)}</span><button type="button" class="hb-btn" data-act="sale-alert" aria-label="Sale alert: show brand sales">${mascot({ sale: true, sign: mine.length || sales.length ? (mine.length || sales.length) + (((mine.length || sales.length) === 1) ? " BRAND" : " BRANDS") : "SOON" })}</button><span class="hb-name">Sale alert</span></div>`;
}

/* ================= views ================= */
const views = {
  home() {
    const me = Store.me(), hr = new Date().getHours();
    const hello = hr < 12 ? "Good morning" : hr < 17 ? "Good afternoon" : "Good evening";
    const follow = me && me.following.length ? items.filter(p => me.following.includes(p.brand)).sort((a, b) => trend(b) - trend(a)).slice(0, 8) : [];
    return `
    <section class="hero-card">
      <div><p class="eyebrow">${hello}${me && !me.guest ? ", " + esc(me.name.split(" ")[0]) : ""}</p>
      <h1>What are you looking for today?</h1>
      <form class="bigsearch" data-form="home-search" role="search"><span class="ico">${ICON.search}</span><input id="home-q" type="search" placeholder="Try “turtle necklace”, “lawn suit”, “khussa”" aria-label="Search all brands" autocomplete="off"><button class="btn primary" type="submit">Search</button></form>
      <div class="quick">${["turtle necklace", "jhumka", "lawn suit", "hoodie", "perfume"].map(t => `<button type="button" class="pill" data-act="q" data-q="${t}">${t}</button>`).join("")}</div></div>
      <div class="hero-side">${saleAlertHero(me)}
      <div class="hero-stats"><div><b>${BRANDS.length}</b><span>brands</span></div><div><b>${items.length}</b><span>products</span></div><div><b>${typeof TYPES !== "undefined" ? new Set(TYPES.map(t => t.name)).size : CATEGORIES.length - 1}</b><span>kinds of product</span></div></div></div>
    </section>

    ${featuredProducts().length ? `<div class="sec-head"><h2>Dhoondo picks</h2></div>${grid(featuredProducts().slice(0, 8))}` : ""}

    ${SALES.length ? `<div class="sec-head"><h2>Sales on now</h2><a href="#sales">See all</a></div>
    <div class="rail">${SALES.map(saleCard).join("")}</div>` : ""}

    <div class="sec-head"><h2>Shop by category</h2><a href="#products">All products A–Z</a></div>
    <div class="cats">${CATEGORIES.slice(1).map(c => { const p = items.find(x => x.category === c); return `<button type="button" class="cat" data-act="cat" data-cat="${esc(c)}"><span class="cat-pic">${pic(p)}</span><span>${esc(c)}</span></button>`; }).join("")}</div>

    <div class="sec-head"><h2>${ICON.fire} Popular picks</h2><a href="#trending">See all</a></div>
    ${grid(trendingProducts(8))}

    <div class="two">
      <section class="panel"><div class="sec-head tight"><h2>Brands to explore</h2><a href="#brands">All brands</a></div>${brandBars(5)}</section>
      <section class="panel"><div class="sec-head tight"><h2>Get sale alerts</h2><a href="#brands">All brands</a></div>
        <p class="muted">Follow brands and we'll tell you when they share a sale on Dhoondo.</p>
        <div class="follow-grid">${BRANDS.slice(0, 8).map(followChip).join("")}</div></section>
    </div>
    ${follow.length ? `<div class="sec-head"><h2>From brands you follow</h2></div>${grid(follow)}` : ""}`;
  },

  search() {
    const r = search(ui.q, ui), shown = r.exact.length ? r.exact : r.related;
    const brandsWith = [...new Set(shown.map(p => p.brand))];
    const label = r.label || ui.q.trim();
    const brandSel = `<option value="">All brands</option>` + BRANDS.map(b => `<option value="${b.id}"${ui.brand === b.id ? " selected" : ""}>${esc(b.name)}</option>`).join("");
    return `
    <form class="bigsearch" data-form="search" role="search"><span class="ico">${ICON.search}</span><input id="search-q" type="search" value="${esc(ui.q)}" placeholder="Search products across all brands" aria-label="Search all brands" autocomplete="off"><button class="btn primary" type="submit">Search</button></form>
    <div class="filters">
      <div class="chips" role="group" aria-label="Category">${CATEGORIES.map(c => `<button type="button" class="chip${ui.category === c ? " on" : ""}" data-act="cat" data-cat="${esc(c)}">${esc(c)}</button>`).join("")}</div>
      ${ui.category === "Fragrance" || /perfume|fragrance|mist|attar|cologne|parfum|toilette/.test(label) ? `<div class="chips sub" role="group" aria-label="Fragrance type">${[["All fragrances", "fragrance"], ["For women", "perfume women"], ["For men", "perfume men"], ["Body mists", "body mist"], ["Attar & oud", "oud"], ["Gift sets", "gift set"]].map(([t, q]) => `<button type="button" class="chip${(r.label || "") === q ? " on" : ""}" data-act="q" data-q="${q}">${t}</button>`).join("")}</div>` : ""}
      <div class="frow">
        <select id="f-brand" aria-label="Brand">${brandSel}</select>
        <label class="range" for="f-price">Up to <b>${fmt(ui.maxPrice)}</b><input id="f-price" type="range" min="500" max="20000" step="500" value="${ui.maxPrice}"></label>
        <label class="toggle" for="f-sale"><input id="f-sale" type="checkbox"${ui.saleOnly ? " checked" : ""}> On sale only</label>
        <select id="f-sort" aria-label="Sort">${[["best", "Best match"], ["trend", "Trending"], ["low", "Price: low to high"], ["high", "Price: high to low"]].map(([v, t]) => `<option value="${v}"${ui.sort === v ? " selected" : ""}>${t}</option>`).join("")}</select>
      </div>
    </div>
    ${refinePanel(r)}
    ${(() => { const bm = brandMatches(ui.q); return bm.length ? `<section class="panel brand-hits"><h2>Brands ${ui.q.trim().length === 1 ? `starting with “${esc(ui.q.trim().toUpperCase())}”` : `matching “${esc(ui.q.trim())}”`}</h2>${brandGroups(bm)}</section>` : ""; })()}
    ${r.corrected ? `<p class="fix">Showing results for <b>${esc(r.corrected)}</b> · you typed “${esc(ui.q.trim())}”</p>` : ""}
    <div class="found">
      <p>${!ui.q.trim() ? `<b>${shown.length}</b> products from <b>${brandsWith.length}</b> brands`
        : r.exact.length ? `<b>${shown.length}</b> result${shown.length === 1 ? "" : "s"} for “${esc(label)}” from <b>${brandsWith.length}</b> brand${brandsWith.length === 1 ? "" : "s"}`
        : shown.length ? (r.note ? esc(r.note) : `No exact match for “${esc(label)}”. Showing <b>${shown.length}</b> related products.`) : r.note ? esc(r.note) : brandMatches(ui.q).length ? `` : `Nothing found for “${esc(label)}”.`}</p>
      ${ui.q.trim() && brandsWith.length ? `<div class="has-brands"><span class="muted">Available at:</span> ${brandsWith.map(id => `<a class="bchip" href="#brand-${id}">${monogram(brandById[id], "xs")}${esc(brandById[id].name)}</a>`).join("")}</div>` : ""}
    </div>
    ${!shown.length && brandMatches(ui.q).some(b => items.some(p => p.brand === b.id)) ? `<h2 class="sub-h">Products from these brands</h2>${grid(items.filter(p => brandMatches(ui.q).some(b => b.id === p.brand)))}` : shown.length ? grid(shown) + (r.close.length ? `<div class="sec-head"><h2>More options close to your search</h2></div><p class="muted">The same kind of product with some of what you described, closest first.</p>${grid(r.close.slice(0, 40))}` : "") : `${r.cats.length ? "" : `<div class="empty with-buddy"><span class="empty-buddy">${mascot({ sad: true })}</span><div><b>Dhoondu couldn't find that.</b><br>Try a shorter search, another category or a higher price limit.</div></div>`}`}
    ${ui.q.trim() ? moreBrandSites((r.words || []).join(" ") || label, brandsWith, r.cats) : ""}
    <p class="muted small all-link">Not sure what to search? <a href="#products">See every product A–Z</a></p>`;
  },

  trending() {
    return `<div class="sec-head"><h1>${ICON.fire} Trending</h1></div>
    <p class="muted">A mix of Dhoondo's picks and what you've been looking at. Real shopper trends will show here once brands and shoppers are on Dhoondo.</p>
    <div class="two">
      <section class="panel"><div class="sec-head tight"><h2>Brands to explore</h2></div>${brandBars(BRANDS.length)}</section>
      <section class="panel"><div class="sec-head tight"><h2>Top 5 products</h2></div>
        <ol class="toplist">${trendingProducts(5).map((p, i) => `<li><span class="rank">${i + 1}</span><a class="tpic" href="#product-${p.id}">${pic(p)}</a><div><a href="#product-${p.id}" class="pname">${esc(p.name)}</a><span class="muted">${esc(brandById[p.brand].name)} · ${fmt(priceOf(p))}</span></div></li>`).join("")}</ol></section>
    </div>
    <div class="sec-head"><h2>Trending products</h2></div>${grid(trendingProducts(24))}`;
  },

  sales() {
    const onSale = items.filter(p => isShown(p) && saleFor(p)).sort((a, b) => trend(b) - trend(a));
    return `<div class="sec-head"><h1>Sales on now</h1></div>${SALES.length ? `<div class="sale-grid">${SALES.map(saleCard).join("")}</div>` : ""}
      ${onSale.length ? `<div class="sec-head"><h2>Everything on sale</h2></div>${grid(onSale)}` : `<div class="empty with-buddy"><span class="empty-buddy">${mascot()}</span><div><b>No sales on Dhoondo yet.</b><br>When brands join Dhoondo and share their sales, they'll show here. Follow your favourite brands to hear first.</div></div>`}`;
  },

  // Every kind of product people can search for, A to Z, by section. Tapping one searches all brands for it.
  products() {
    const all = TYPES.filter((t, i) => TYPES.findIndex(x => x.name === t.name && x.cat === t.cat) === i);
    const letters = [...new Set(all.map(t => t.name[0].toUpperCase()))].sort();
    const list = all.filter(t => (ui.pcat === "All" || t.cat === ui.pcat) && (!ui.pletter || t.name[0].toUpperCase() === ui.pletter)).sort((a, b) => a.name.localeCompare(b.name));
    const groups = {}; list.forEach(t => (groups[t.cat] = groups[t.cat] || []).push(t));
    return `<div class="sec-head"><h1>All products A–Z</h1></div><p class="muted">${all.length} kinds of products from all ${BRANDS.length} brands. Tap one to see it from every brand. Other names work too, like “jooti” for khussa or “kala” for black.</p>
      <div class="chips" role="group" aria-label="Section">${["All", ...SECTIONS].map(c => `<button type="button" class="chip${ui.pcat === c ? " on" : ""}" data-act="pcat" data-c="${c}">${c === "All" ? "Everything" : c}</button>`).join("")}</div>
      <div class="letters" role="group" aria-label="Products by first letter"><button type="button" class="${ui.pletter ? "" : "on"}" data-act="pletter" data-l="">All</button>${letters.map(l => `<button type="button" class="${ui.pletter === l ? "on" : ""}" data-act="pletter" data-l="${l}">${l}</button>`).join("")}</div>
      ${SECTIONS.filter(c => groups[c]).map(c => `<section class="panel type-group"><h2>${esc(c)} <span class="muted">${groups[c].length}</span></h2><div class="has-brands">${groups[c].map(t => { const n = typeBrandCount(t); return `<button type="button" class="bchip pchip" data-act="qcat" data-q="${esc(t.name)}" data-cat="${CATEGORIES.includes(t.cat) ? t.cat : "All"}">${esc(cap(t.name))}${n ? `<span class="muted"> · ${n} brand${n === 1 ? "" : "s"}</span>` : ""}</button>`; }).join("")}</div></section>`).join("") || `<p class="muted">Nothing starts with that letter here.</p>`}`;
  },

  brands() {
    const letters = [...new Set(BRANDS.map(b => b.name[0].toUpperCase()))].sort();
    const list = BRANDS.filter(b => brandHas(b, ui.btype) && (!ui.bletter || b.name[0].toUpperCase() === ui.bletter)).sort((a, c) => a.name.localeCompare(c.name));
    return `<div class="sec-head"><h1>Brands</h1></div><p class="muted">${BRANDS.length} Pakistani brands. Follow a brand to get a notification when it has a sale.</p>
      <form class="bigsearch slim" role="search" onsubmit="return false"><span class="ico">${ICON.search}</span><input id="brand-q" type="search" placeholder="Find a brand" aria-label="Find a brand" autocomplete="off"></form>
      <div class="chips" role="group" aria-label="Brand type">${BRAND_TYPES.map(t => `<button type="button" class="chip${ui.btype === t ? " on" : ""}" data-act="btype" data-t="${t}">${t === "All" ? "All brands" : t}</button>`).join("")}</div>
      <div class="letters" role="group" aria-label="Brands by first letter"><button type="button" class="${ui.bletter ? "" : "on"}" data-act="bletter" data-l="">All</button>${letters.map(l => `<button type="button" class="${ui.bletter === l ? "on" : ""}" data-act="bletter" data-l="${l}">${l}</button>`).join("")}</div>
      <div class="brand-list">${list.map(b => { const n = items.filter(p => p.brand === b.id).length, s = SALES.find(x => x.brand === b.id);
        return `<div class="brow" data-name="${esc(b.name.toLowerCase())}"><a href="#brand-${b.id}" class="bname">${monogram(b)}<span><b>${esc(b.name)}</b><span class="muted">${n ? `${n} products` : esc(b.types.split(" ").join(" · "))}${s ? ` · <span class="saletag">${s.percent}% off</span>` : ""}</span></span></a>${followBtn(b.id)}</div>`; }).join("")}</div>
      <p class="muted none-found" id="brand-none" hidden>No brand by that name yet.</p>`;
  },

  brand(id) {
    const b = brandById[id]; if (!b) return views.notfound();
    const s = SALES.find(x => x.brand === id), list = items.filter(p => p.brand === id).sort((a, c) => trend(c) - trend(a));
    return `<section class="brand-head">${monogram(b, "lg")}<div><h1>${esc(b.name)}</h1><p class="muted">${list.length ? `${list.length} products` : esc(b.types.split(" ").join(" · "))} · <a href="https://${b.domain}" target="_blank" rel="noopener">${esc(b.domain)}</a></p></div><div class="brand-acts">${followBtn(id)}</div></section>
      ${salesmanStand(b, list.length)}
      ${b.partner ? `<p class="partner-note"><span class="partner-tag">Dhoondo partner</span> ${esc(b.name)} lists its own products on Dhoondo.</p>` : `<p class="not-linked">${esc(b.name)} hasn't joined Dhoondo and isn't linked with or endorsing us. The products below are examples to help you search; check real products and prices on <a href="https://${b.domain}" target="_blank" rel="noopener">${esc(b.domain)}</a>.</p>`}
      ${s ? `<div class="banner">${s.title}: <b>${s.percent}% off</b> ${s.category ? s.category.toLowerCase() : "everything"} · ends in ${s.endsInDays} days</div>` : ""}
      <form class="bigsearch slim" data-form="brand-site" data-b="${b.id}" role="search"><span class="ico">${ICON.search}</span><input id="brand-site-q" type="search" placeholder="Search the ${esc(b.name)} website" aria-label="Search the ${esc(b.name)} website" autocomplete="off"><button class="btn primary" type="submit">Search</button></form>
      ${list.length ? grid(list) : `<div class="empty with-buddy"><span class="empty-buddy">${mascot()}</span><div><b>No example products from ${esc(b.name)} yet.</b><br>Search their website above, or <a href="https://${b.domain}" target="_blank" rel="noopener">visit ${esc(b.domain)}</a>.</div></div>`}`;
  },

  product(pid) {
    const p = items[+pid]; if (!p) return views.notfound();
    Store.update(me => me.views[p.id] = (me.views[p.id] || 0) + 1);
    const me = Store.me(), b = brandById[p.brand], s = saleFor(p), wished = me && me.wishlist.includes(p.id), sizes = SIZES[p.category];
    const type = artType(p.name, p.category);
    const others = items.filter(x => x.brand !== p.brand && artType(x.name, x.category) === type).sort((a, c) => priceOf(a) - priceOf(c));
    const more = items.filter(x => x.brand === p.brand && x.id !== p.id).slice(0, 4);
    const model = myPhotos[p.id] || p.img ? "" : altModel(p), aiPic = !myPhotos[p.id] && !p.img && /images\/(products|fragrance|models)\//.test(pic(p));
    return `<nav class="crumbs"><a href="#home">Home</a> / <a href="#brand-${b.id}">${esc(b.name)}</a> / <span>${esc(p.name)}</span></nav>
    <section class="pdp">
      <div class="pdp-media"><div class="pdp-pic${model && ui.onModel ? " show-model" : ""}">${pic(p)}${aiPic ? `<span class="ai-tag">Example photo (AI)</span>` : ""}${model ? `<span class="model-pic">${model}<span class="ai-tag">Example model photo (AI)</span></span>` : ""}${s ? `<span class="off big">-${s.percent}%</span>` : ""}</div>
        ${model ? `<div class="pv-tabs" role="tablist" aria-label="Picture"><button type="button" role="tab" data-act="pv" data-v="item" aria-selected="${!ui.onModel}" class="${ui.onModel ? "" : "on"}"><span class="pv-thumb">${pic(p)}</span>Product</button><button type="button" role="tab" data-act="pv" data-v="model" aria-selected="${!!ui.onModel}" class="${ui.onModel ? "on" : ""}"><span class="pv-thumb">${model}</span>On model</button></div>` : ""}
        <div class="my-photo"><label class="btn small" for="photo-${p.id}">📷 ${myPhotos[p.id] ? "Change photo" : "Add your own photo"}</label><input id="photo-${p.id}" class="vh" type="file" accept="image/*" data-photo="${p.id}">
          ${myPhotos[p.id] ? `<button class="link" type="button" data-act="photo-del" data-pid="${p.id}">Remove my photo</button>` : ""}<span class="muted small">Saved on this device only.</span></div></div>
      <div class="pdp-info">
        <a class="soldby" href="#brand-${b.id}">${monogram(b, "sm")}<span>From <b>${esc(b.name)}</b>${b.partner ? ` <span class="partner-tag">Dhoondo partner</span>` : ""}</span></a> ${brandBotBtn(b, true)}
        <h1>${esc(p.name)}</h1>
        <div class="pdp-price"><span class="price lg">${fmt(priceOf(p))}</span>${s ? `<s>${fmt(origOf(p))}</s><span class="saletag">${esc(s.title)} · ${s.percent}% off</span>` : ""}</div>
        <p class="muted">${esc(p.category)}${p.partner ? "" : " · Example product and price"}</p>
        ${p.colours.length ? `<div class="opt"><span class="lbl">Colours</span><div class="swatches">${p.colours.map(c => `<span class="swatch"><i style="background:${SWATCH[c] || c}"></i>${c[0].toUpperCase() + c.slice(1)}</span>`).join("")}</div></div>` : ""}
        ${sizes ? `<div class="opt"><span class="lbl">Size</span><div class="sizes" role="group" aria-label="Size">${sizes.map(z => `<button type="button" class="size${ui.size === z ? " on" : ""}" data-act="size" data-size="${z}">${z}</button>`).join("")}</div></div>` : ""}
        <div class="opt"><span class="lbl">Quantity</span><div class="qty"><button type="button" data-act="pqty" data-d="-1" aria-label="Less">−</button><span>${ui.qty}</span><button type="button" data-act="pqty" data-d="1" aria-label="More">+</button></div></div>
        <div class="buy"><button class="btn primary lg" type="button" data-act="add-pdp" data-pid="${p.id}">Add to cart</button><a class="btn dark lg" href="${shopLink(p)}" target="_blank" rel="noopener" data-act="buy-site" data-pid="${p.id}">Buy on ${esc(b.name)}'s website ↗</a>
          <button class="btn icon${wished ? " on" : ""}" type="button" data-act="wish" data-pid="${p.id}" aria-label="Wishlist" aria-pressed="${!!wished}">${ICON.heart}</button></div>
        <p class="brand-terms">${ICON.lock} You buy from ${esc(b.name)} directly. Price, stock, delivery, payment and returns are set by ${esc(b.name)}: check them on their website before you pay. <a href="#returns">How buying works</a></p>
        ${b.partner ? "" : p.real ? `<p class="not-linked">${esc(b.name)} hasn't joined Dhoondo and isn't linked with us. This product, photo and price come from ${esc(b.name)}'s own website and update every night; check the latest price there.</p>` : `<p class="not-linked">${esc(b.name)} hasn't joined Dhoondo and isn't linked with us. This is an example product to help you search; the real one may differ.</p>`}
        <div class="real-links"><span class="lbl">See the real product</span>
          <div class="rl-row"><a class="btn dark" href="${shopLink(p)}" target="_blank" rel="noopener">${p.url ? "Open this product" : "View it"} on ${esc(b.domain)} ↗</a><a class="btn" href="${photosLink(p)}" target="_blank" rel="noopener">📷 Real photos ↗</a></div>
          <p class="muted small">${p.url ? `Opens this product's page on ${esc(b.name)}'s own website.` : `Opens ${esc(b.name)}'s own website search for “${esc(searchWords(p))}”, so you see their real matching products, photos and prices.`} ${myPhotos[p.id] ? "The picture above is your own photo." : p.img ? "" : "The pictures here are drawings and example AI model photos, not the exact product."}</p></div>
      </div>
    </section>
    ${styleWith(p)}
    <section class="panel">
      <div class="sec-head tight"><h2>Which brands have this?</h2></div>
      <p class="muted">${others.length ? `Besides ${esc(b.name)}, ${others.length === 1 ? "1 more brand has" : `${new Set(others.map(o => o.brand)).size} more brands have`} something similar:` : `Only ${esc(b.name)} has this kind of product right now.`}</p>
      <div class="compare">${[p, ...others].slice(0, 8).map(x => `<a href="#product-${x.id}" class="cmp${x.id === p.id ? " cur" : ""}"><span class="cpic">${pic(x)}</span><span><b>${esc(brandById[x.brand].name)}</b><span class="muted">${esc(x.name)}</span></span><span class="price">${fmt(priceOf(x))}</span></a>`).join("")}</div>
    </section>
    ${more.length ? `<div class="sec-head"><h2>More from ${esc(b.name)}</h2><a href="#brand-${b.id}">See all</a></div>${grid(more)}` : ""}`;
  },

  wishlist() {
    const me = Store.me(), list = me ? me.wishlist.map(i => items[i]) : [], saved = me ? (me.looks || []).map(id => lookById[id]).filter(Boolean) : [];
    return `<div class="sec-head"><h1>Wishlist</h1></div>${list.length ? grid(list) : `<div class="empty"><b>Nothing saved yet.</b> Tap the heart on any product to save it here.</div>`}
    ${saved.length ? `<div class="sec-head"><h2>${ICON.style} Your style board</h2><a href="#style">More looks</a></div>${board(saved)}` : ""}`;
  },

  // Style ideas: Pinterest-style boards of complete looks, filtered by occasion.
  style() {
    const list = ui.occasion === "All" ? looks : looks.filter(l => l.occasion === ui.occasion);
    return `<div class="style-head"><div><h1>${ICON.style} Style ideas</h1>
      <p class="muted">Complete looks put together from Pakistani brands, inspired by Pinterest boards. Tap a look to shop every piece, or save it to your board.</p></div>
      <a class="btn" href="${pinLink(ui.occasion === "All" ? "pakistani outfit and jewellery ideas" : `pakistani ${ui.occasion} outfit ideas`)}" target="_blank" rel="noopener">Browse ${ui.occasion === "All" ? "" : esc(ui.occasion) + " "}ideas on Pinterest ↗</a></div>
    <div class="chips occ" role="group" aria-label="Occasion">${OCCASIONS.map(o => `<button type="button" class="chip${ui.occasion === o ? " on" : ""}" data-act="occ" data-occ="${esc(o)}">${esc(o)}</button>`).join("")}</div>
    ${board(list)}`;
  },

  look(id) {
    const l = lookById[id]; if (!l) return views.notfound();
    const me = Store.me(), saved = me && (me.looks || []).includes(l.id);
    const easy = l.products.filter(p => !SIZES[p.category]), sized = l.products.filter(p => SIZES[p.category]);
    const more = looks.filter(x => x.id !== l.id && x.occasion === l.occasion).concat(looks.filter(x => x.id !== l.id && x.occasion !== l.occasion)).slice(0, 4);
    return `<nav class="crumbs"><a href="#home">Home</a> / <a href="#style">Style ideas</a> / <span>${esc(l.title)}</span></nav>
    <section class="look-hero">
      <div class="look-media">${lookModelArt(l) ? `<div class="look-model">${lookModelArt(l)}<span class="model-tag">Example model photo (AI)</span></div>` : ""}<div class="look-pic lay-b big">${l.products.slice(0, 4).map(p => `<a href="#product-${p.id}">${pic(p)}</a>`).join("")}</div></div>
      <div class="look-info"><span class="look-tag">${esc(l.occasion)}</span><h1>${esc(l.title)}</h1>
        <div class="dots big">${l.colors.map(c => `<i style="background:${c}"></i>`).join("")}<span class="muted">Mood colours</span></div>
        <p class="tip"><b>Styling tip:</b> ${esc(l.tip)}</p>
        <p class="price lg">${fmt(lookTotal(l))} <span class="muted small">for all ${l.products.length} pieces</span></p>
        <div class="buy">${easy.length ? `<button class="btn primary lg" type="button" data-act="add-look" data-look="${l.id}">Add ${sized.length ? easy.length + " pieces" : "the whole look"} to cart</button>` : ""}
          <button class="btn icon${saved ? " on" : ""}" type="button" data-act="save-look" data-look="${l.id}" aria-label="${saved ? "Remove look from" : "Save look to"} your board" aria-pressed="${!!saved}">${ICON.heart}</button></div>
        ${sized.length ? `<p class="muted small">${sized.map(p => esc(p.name)).join(", ")} ${sized.length === 1 ? "needs" : "need"} a size: pick it on the product below.</p>` : ""}
        <a class="pin-link" href="${pinLink(l.pin)}" target="_blank" rel="noopener">More ideas like this on Pinterest ↗</a></div>
    </section>
    <div class="sec-head"><h2>Shop the look</h2></div>${grid(l.products)}
    <div class="sec-head"><h2>More looks</h2><a href="#style">See all</a></div>${board(more)}`;
  },

  notifications() {
    const me = Store.me(), list = notifications();
    const html = `<div class="sec-head"><h1>Notifications</h1>${list.length ? `<button class="btn small" type="button" data-act="read-all">Mark all as read</button>` : ""}</div>
      <div class="panel alerts-setup"><div><b>Phone and desktop alerts</b><p class="muted">${me && me.browserAlerts ? "On. You'll get a notification when a brand you follow starts a sale." : "Get a notification even when this tab is in the background."}</p></div>
      ${me && me.browserAlerts ? `<span class="saletag">On</span>` : `<button class="btn" type="button" data-act="alerts">Turn on alerts</button>`}</div>
      <div class="nlist">${list.length ? list.map(n => `<a class="note-item ${n.kind}${me.read.includes(n.id) ? "" : " unread"}" href="${n.href}" data-act="read" data-nid="${n.id}">
        ${n.brand ? monogram(brandById[n.brand], "sm") : `<span class="mono sm" style="--h:330">${n.kind === "order" ? "✓" : "★"}</span>`}<span><b>${esc(n.title)}</b><span class="muted">${esc(n.body)}</span></span></a>`).join("")
        : `<div class="empty">No notifications. Follow brands to hear about their sales.</div>`}</div>`;
    return html;
  },

  cart() {
    const me = Store.me(), cart = me ? me.cart : [];
    if (!cart.length) return `<div class="sec-head"><h1>Cart</h1></div><div class="empty"><b>Your cart is empty.</b> <a href="#search">Find something you like</a>.</div>`;
    const { sub, saved } = cartTotals(cart);
    const byBrand = {}; cart.forEach((c, i) => (byBrand[items[c.pid].brand] = byBrand[items[c.pid].brand] || []).push([c, i]));
    return `<div class="sec-head"><h1>Cart</h1><span class="muted">${cartCount()} items from ${Object.keys(byBrand).length} brand${Object.keys(byBrand).length > 1 ? "s" : ""}</span></div>
    <div class="checkout-grid"><div class="stack">${Object.entries(byBrand).map(([bid, rows]) => `<section class="panel"><div class="soldby">${monogram(brandById[bid], "sm")}<span>From <b>${esc(brandById[bid].name)}</b></span></div>
      ${rows.map(([c, i]) => { const p = items[c.pid]; return `<div class="line"><a class="lpic" href="#product-${p.id}">${pic(p)}</a><div class="lmain"><a class="pname" href="#product-${p.id}">${esc(p.name)}</a><span class="muted">${c.size ? "Size " + esc(c.size) + " · " : ""}${fmt(priceOf(p))} each</span>
        <div class="qty sm"><button type="button" data-act="cqty" data-i="${i}" data-d="-1" aria-label="Less">−</button><span>${c.qty}</span><button type="button" data-act="cqty" data-i="${i}" data-d="1" aria-label="More">+</button></div></div>
        <div class="lend"><b>${fmt(priceOf(p) * c.qty)}</b><button class="link" type="button" data-act="cdel" data-i="${i}">Remove</button></div></div>`; }).join("")}</section>`).join("")}</div>
      <aside class="panel summary">${summaryRows(sub, saved)}<a class="btn primary lg block" href="#checkout">Order from the brands</a><p class="muted small">${ICON.lock} Dhoondo doesn't take payments. You order and pay each brand directly.</p></aside></div>`;
  },

  // Ordering: Dhoondo doesn't sell or take payments yet. Each brand's items are ordered from the brand itself,
  // on its own website, or on WhatsApp for partner brands that gave an order number. Each order request is kept
  // in the shopper's profile and, once Dhoondo's database is set up (js/orders.js), saved there for the brand too.
  checkout() {
    const me = Store.me(); if (!me || !me.cart.length) return views.cart();
    const byBrand = {}; me.cart.forEach((c, i) => (byBrand[items[c.pid].brand] = byBrand[items[c.pid].brand] || []).push([c, i]));
    return `<div class="sec-head"><h1>Order from the brands</h1></div>
    <p class="demo-note">${ICON.lock} Dhoondo helps you find things; you buy from each brand directly. Price, stock, delivery charges, payment and returns are set by the brand, so check them before you pay.</p>
    <div class="stack">${Object.entries(byBrand).map(([bid, rows]) => { const b = brandById[bid], sub = rows.reduce((t, [c]) => t + priceOf(items[c.pid]) * c.qty, 0);
      return `<section class="panel order-brand"><div class="soldby">${monogram(b, "sm")}<span>From <b>${esc(b.name)}</b>${b.partner ? ` <span class="partner-tag">Dhoondo partner</span>` : ""}</span></div>
      ${rows.map(([c]) => { const p = items[c.pid]; return `<div class="line"><a class="lpic" href="#product-${p.id}">${pic(p)}</a><div class="lmain"><a class="pname" href="#product-${p.id}">${esc(p.name)}</a><span class="muted">${c.size ? "Size " + esc(c.size) + " · " : ""}${c.qty} × ${fmt(priceOf(p))}${p.partner || p.real ? "" : " (example price)"}</span></div>
        <div class="lend"><a class="btn small" href="${shopLink(p)}" target="_blank" rel="noopener" data-act="order-site" data-b="${bid}">${p.url ? "Buy" : "Find it"} on ${esc(b.domain)} ↗</a></div></div>`; }).join("")}
      <div class="order-acts">${b.orderWhatsapp ? `<a class="btn wa" href="${waLink(b, rows)}" target="_blank" rel="noopener" data-act="order-wa" data-b="${bid}">Order all on WhatsApp ↗</a>` : ""}
        <button class="btn" type="button" data-act="brand-done" data-b="${bid}">I've ordered these, clear them</button><span class="muted small">About ${fmt(sub)} before delivery</span></div>
      ${b.partner ? "" : `<p class="not-linked small">${esc(b.name)} hasn't joined Dhoondo and isn't linked with us, so this opens their website search. The exact item and price there may differ.</p>`}</section>`; }).join("")}</div>`;
  },

  order(id) {
    const me = Store.me(), o = me && me.orders.find(x => x.id === id); if (!o) return views.notfound();
    const when = new Date(o.date).toLocaleString("en-PK", { dateStyle: "medium", timeStyle: "short" });
    const rows = o.items.filter(i => items[i.pid]).map(i => `<div class="sline"><span>${i.qty} × ${esc(items[i.pid].name)}${i.size ? " (" + esc(i.size) + ")" : ""}</span><b>${fmt(i.price * i.qty)}</b></div>`).join("");
    if (!o.channel) return `<section class="success"><h1>Order ${esc(o.id)}</h1><p class="muted">${when}</p></section>
      <p class="demo-note">This was a practice order from Dhoondo's preview. No real order was sent to any brand and no money was charged.</p>
      <aside class="panel summary">${rows}<a class="btn block" href="#home">Keep shopping</a></aside>`;
    const b = brandById[o.brand] || { name: o.brandName || "the brand", domain: "" };
    return `<section class="success"><h1>Order request ${esc(o.id)}</h1><p class="muted">${when} · ${o.channel === "whatsapp" ? "Sent to " + esc(b.name) + " on WhatsApp" : "Opened on " + esc(b.domain || b.name)}</p></section>
    <div class="checkout-grid"><section class="panel"><h2>What happens next</h2>
      <p>${o.channel === "whatsapp" ? `${esc(b.name)} replies to you on WhatsApp to confirm the price, delivery and payment.` : `You finish the order and payment on ${esc(b.name)}'s website. ${esc(b.name)} sends you their own confirmation.`}</p>
      <p class="muted">Questions about delivery, payment or returns go to ${esc(b.name)}. If something went wrong with Dhoondo itself, <a href="#contact">contact us</a>.</p></section>
    <aside class="panel summary">${rows}<div class="sline total"><span>About</span><b>${fmt(o.total)}</b></div><p class="muted small">Delivery charges are added by the brand.</p><a class="btn block" href="#home">Keep shopping</a></aside></div>`;
  },

  profile() {
    const me = Store.me(); if (!me) return `<div class="empty"><b>No profile yet.</b> <button class="btn primary" type="button" data-act="new-profile">Create a profile</button></div>`;
    const others = Store.all().filter(p => p.id !== me.id);
    return `<section class="profile-head"><span class="av xl" style="background:${me.color}">${esc(me.name.slice(0, 1).toUpperCase())}</span><div><h1>${esc(me.name)}</h1><p class="muted">${me.guest ? "Guest profile on this device" : [me.city, me.email].filter(Boolean).map(esc).join(" · ") || "Your profile"}</p></div></section>
    <div class="stats"><a href="#orders" class="stat"><b>${me.orders.length}</b><span>Orders</span></a><a href="#wishlist" class="stat"><b>${me.wishlist.length}</b><span>Wishlist</span></a><a href="#brands" class="stat"><b>${me.following.length}</b><span>Following</span></a><a href="#cart" class="stat"><b>${cartCount()}</b><span>In cart</span></a></div>
    <div class="two">
      <form class="panel" data-form="profile"><h2>Your details</h2><div class="fgrid">
        <label for="p-name">Name<input id="p-name" value="${esc(me.guest ? "" : me.name)}" placeholder="Your name" autocomplete="name"></label>
        <label for="p-email">Email<input id="p-email" type="email" value="${esc(me.email)}" autocomplete="email"></label>
        <label for="p-phone">Mobile<input id="p-phone" value="${esc(me.phone)}" inputmode="tel" autocomplete="tel"></label>
        <label for="p-city">City<input id="p-city" value="${esc(me.city)}" autocomplete="address-level2"></label>
        <label class="wide" for="p-address">Delivery address<input id="p-address" value="${esc(me.address)}" autocomplete="street-address"></label></div>
        <button class="btn primary" type="submit">Save details</button></form>
      <div class="stack">
        <section class="panel"><h2>Sale alerts</h2><p class="muted">Following ${me.following.length} brand${me.following.length === 1 ? "" : "s"}.</p><div class="follow-grid">${BRANDS.map(followChip).join("")}</div>
          ${me.browserAlerts ? `<p class="muted small">Phone and desktop alerts are on.</p>` : `<button class="btn" type="button" data-act="alerts">Turn on phone and desktop alerts</button>`}</section>
        <section class="panel get-app"><h2>Get the app</h2>${installHelp()}</section>
        ${(() => { try { return localStorage.getItem("dhoondo-owner-device") === "1"; } catch (e) { return false; } })() ? `<section class="panel"><h2>Owner area</h2><p class="muted">Only shown on devices where the owner area has been opened. Shoppers don't see this.</p><a class="btn primary" href="owner.html">Open the owner area</a></section>` : ""}
        <section class="panel sound-set"><h2>Sound and music</h2>
          <label class="toggle" for="s-voice"><input id="s-voice" type="checkbox"${Voice.muted ? "" : " checked"}> Dhoondu's voice and sound effects</label>
          <label class="toggle" for="s-music"><input id="s-music" type="checkbox"${Voice.musicPref && !Voice.muted ? " checked" : ""}${Voice.muted ? " disabled" : ""}> Background music</label>
          <p class="lbl">Background melody</p>
          <div class="melodies" role="radiogroup" aria-label="Background melody">${Voice.melodies.map((n, i) => `<button type="button" class="chip${Voice.melody === i ? " on" : ""}" role="radio" aria-checked="${Voice.melody === i}" data-act="melody" data-i="${i}">${Voice.melody === i ? "♪ " : ""}${esc(n)}</button>`).join("")}</div>
          <p class="muted small">${Voice.muted ? "All sound is off until you close Dhoondo. It comes back on next time you open it." : "Tap a melody to hear it. Your choice is saved on this device."}</p></section>
      </div>
    </div>
    <section class="panel" id="orders"><h2>Orders</h2>${me.orders.length ? me.orders.slice().reverse().map(o => `<a class="order-row" href="#order-${o.id}"><b>${esc(o.id)}</b><span class="muted">${new Date(o.date).toLocaleDateString("en-PK")} · ${o.channel ? esc((brandById[o.brand] || {}).name || o.brandName || "") + (o.channel === "whatsapp" ? " · WhatsApp" : " · brand website") : "practice order"} · ${o.items.reduce((s, i) => s + i.qty, 0)} items</span><b>${fmt(o.total)}</b></a>`).join("") : `<p class="muted">No orders yet. When you order from a brand through Dhoondo, it's listed here.</p>`}</section>
    <section class="panel"><h2>Profiles on this device</h2><div class="profiles">${others.map(p => `<button class="prof" type="button" data-act="switch" data-id="${p.id}"><span class="av" style="background:${p.color}">${esc(p.name.slice(0, 1).toUpperCase())}</span>${esc(p.name)}</button>`).join("")}
      <button class="prof add" type="button" data-act="new-profile">+ Add profile</button></div>
      ${ui.confirmDel === me.id ? `<div class="confirm">Delete ${esc(me.name)}'s profile, cart and orders from this device? <button class="btn danger small" type="button" data-act="del-yes">Delete</button> <button class="btn small" type="button" data-act="del-no">Cancel</button></div>`
        : `<button class="link danger" type="button" data-act="del-profile">Delete this profile</button>`}</section>`;
  },

  notfound() { return `<div class="empty"><b>Page not found.</b> <a href="#home">Go home</a></div>`; },
};
views.orders = views.profile;

// A Pinterest-style pin: a collage of the look's pieces, its mood colours and a save heart.
// "Style it with" on a product page: the other pieces from looks that use this product.
function styleWith(p) {
  const ls = looks.filter(l => l.products.includes(p));
  const pins = `<a class="pin-link" href="${pinLink(searchWords(p) + " outfit styling ideas")}" target="_blank" rel="noopener">Styling ideas for this on Pinterest ↗</a>`;
  if (!ls.length) return `<section class="panel style-with"><div class="sec-head tight"><h2>${ICON.style} How to style it</h2></div>${pins}</section>`;
  const l = ls[0], rest = l.products.filter(x => x !== p);
  return `<section class="panel style-with"><div class="sec-head tight"><h2>${ICON.style} Style it with</h2><a href="#look-${l.id}">See the “${esc(l.title)}” look</a></div>
    <div class="compare">${rest.map(x => `<a href="#product-${x.id}" class="cmp"><span class="cpic">${pic(x)}</span><span><b>${esc(brandById[x.brand].name)}</b><span class="muted">${esc(x.name)}</span><span class="price">${fmt(priceOf(x))}</span></span></a>`).join("")}</div>
    ${ls.length > 1 ? `<p class="muted small">Also in: ${ls.slice(1).map(x => `<a href="#look-${x.id}">${esc(x.title)}</a>`).join(", ")}</p>` : ""}${pins}</section>`;
}
function lookCard(l, i = 0) {
  const me = Store.me(), saved = me && (me.looks || []).includes(l.id), ps = l.products;
  const lay = ["lay-a", "lay-b", "lay-c"][i % 3], shown = ps.slice(0, lay === "lay-b" ? 4 : lay === "lay-a" ? 3 : 4);
  return `<article class="look">
    <a class="look-pic ${lay}" href="#look-${l.id}" aria-label="${esc(l.title)}: see the look">${shown.map(p => `<span>${pic(p)}</span>`).join("")}</a>
    <button class="heart${saved ? " on" : ""}" type="button" data-act="save-look" data-look="${l.id}" aria-label="${saved ? "Remove look from" : "Save look to"} your board" aria-pressed="${!!saved}">${ICON.heart}</button>
    <div class="look-body"><span class="look-tag">${esc(l.occasion)}</span><a href="#look-${l.id}"><b>${esc(l.title)}</b></a>
      <span class="look-meta"><span class="dots">${l.colors.map(c => `<i style="background:${c}"></i>`).join("")}</span><span class="muted">${ps.length} pieces · ${fmt(lookTotal(l))}</span></span>
      <a class="pin-link" href="${pinLink(l.pin)}" target="_blank" rel="noopener">More ideas on Pinterest ↗</a></div>
  </article>`;
}
const board = list => `<div class="board">${list.map(lookCard).join("")}</div>`;
function saleCard(s) {
  const b = brandById[s.brand], sample = items.find(p => p.brand === s.brand && (!s.category || p.category === s.category));
  return `<a class="sale" href="#brand-${b.id}"><span class="sale-pic">${pic(sample)}</span><span class="sale-body">${monogram(b, "sm")}<b>${esc(b.name)}</b><span class="sale-pct">${s.percent}% OFF</span><span>${esc(s.title)}${s.category ? " · " + esc(s.category) : ""}</span><span class="muted small">Ends in ${s.endsInDays} days</span></span></a>`;
}
function brandBars(n) {
  return `<ol class="bars">${trendingBrands().slice(0, n).map(({ b }, i) => `<li><span class="rank">${i + 1}</span><a href="#brand-${b.id}" class="bname">${monogram(b, "xs")}${esc(b.name)}</a><span class="muted small">${esc(b.types.split(" ").slice(0, 3).join(" · "))}</span></li>`).join("")}</ol>`;
}
function followBtn(id) {
  const me = Store.me(), on = me && me.following.includes(id);
  return `<button class="btn ${on ? "" : "primary"} follow" type="button" data-act="follow" data-brand="${id}" aria-pressed="${!!on}">${ICON.bell}${on ? "Following" : "Follow"}</button>`;
}
function followChip(b) {
  const me = Store.me(), on = me && me.following.includes(b.id);
  return `<button class="fchip${on ? " on" : ""}" type="button" data-act="follow" data-brand="${b.id}" aria-pressed="${!!on}">${monogram(b, "xs")}${esc(b.name)}${on ? " ✓" : ""}</button>`;
}
function summaryRows(sub, saved) {
  return `<h2>Order summary</h2><div class="sline"><span>Items</span><b>${fmt(sub + saved)}</b></div>${saved ? `<div class="sline save"><span>Sale savings</span><b>−${fmt(saved)}</b></div>` : ""}
    <div class="sline"><span>Delivery</span><b>Set by each brand</b></div><div class="sline total"><span>About</span><b>${fmt(sub)}</b></div>`;
}
// A WhatsApp message to the brand listing this brand's items from the cart. The shopper sends it themselves.
function waLink(b, rows) {
  const me = Store.me() || {}, lines = rows.map(([c], i) => { const p = items[c.pid]; return `${i + 1}. ${p.name}${c.size ? " (size " + c.size + ")" : ""} × ${c.qty}${p.url ? " " + p.url : ""}`; });
  const text = [`Assalam o Alaikum ${b.name}! I found these on Dhoondo and would like to order:`, ...lines, "",
    me.name && !me.guest ? `Name: ${me.name}` : "", me.city ? `City: ${me.city}` : "", "Please confirm the price, delivery charges and how to pay. Thank you!"].filter((l, i, a) => l || a[i - 1]).join("\n");
  return "https://wa.me/" + b.orderWhatsapp.replace(/\D/g, "") + "?text=" + encodeURIComponent(text);
}
// Keeps an order request in the shopper's profile (once per brand per visit to the order page) and sends it to Dhoondo's database when there is one.
let orderedNow = {};
function recordOrder(bid, channel) {
  const me = Store.me(); if (!me) return;
  const rows = me.cart.filter(c => items[c.pid].brand === bid); if (!rows.length) return;
  const key = bid + channel + JSON.stringify(rows); if (orderedNow[key]) return; orderedNow[key] = 1;
  const b = brandById[bid], id = "DH-" + Date.now().toString(36).slice(-6).toUpperCase();
  const o = { id, date: Date.now(), brand: bid, brandName: b.name, channel, items: rows.map(c => ({ pid: c.pid, size: c.size, qty: c.qty, price: priceOf(items[c.pid]) })) };
  o.total = o.items.reduce((t, i) => t + i.price * i.qty, 0);
  Store.update(p => p.orders.push(o));
  if (window.Orders) Orders.send(o, b, rows.map(c => items[c.pid]));
}

/* ================= router ================= */
function route() {
  const h = location.hash.slice(1) || "home";
  const m = h.match(/^(product|brand|order|look)-(.+)$/);
  return m ? { name: m[1], arg: m[2] } : { name: views[h] ? h : "notfound", arg: null };
}
let lastRoute = "", lastShown = "";
// Page animations: the page slides in, sections float up as they scroll into view,
// the hero numbers count up, and the home banner twinkles.
const revealer = "IntersectionObserver" in window && !reduceMotion ? new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); revealer.unobserve(e.target); } }), { rootMargin: "0px 0px -40px 0px" }) : null;
function animateView(newPage) {
  if (reduceMotion) return;
  const v = $("view");
  if (newPage) { v.classList.remove("enter"); void v.offsetWidth; v.classList.add("enter"); }
  if (revealer && newPage) document.querySelectorAll("#view > .panel, #view > .two, #view > .rail, #view > .cats, #view > .sec-head, #view .board, #view .compare").forEach((el, i) => {
    if (el.getBoundingClientRect().top > innerHeight * 0.85) { el.classList.add("reveal"); revealer.observe(el); }
  });
  if (!newPage) return;
  document.querySelectorAll(".hero-stats b").forEach(b => {
    const end = +b.textContent; if (!end) return; const t0 = performance.now();
    const step = t => { const k = Math.min(1, (t - t0) / 900); b.textContent = Math.round(end * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  });
  const hero = document.querySelector(".hero-card");
  if (hero && !hero.querySelector(".twinkle")) hero.insertAdjacentHTML("beforeend", Array.from({ length: 10 }, (_, i) => `<i class="twinkle" style="left:${(i * 37) % 95 + 2}%;top:${(i * 53) % 85 + 5}%;animation-delay:${(i * 0.45).toFixed(2)}s"></i>`).join(""));
}
// A ripple spreads from where you tap a button.
document.addEventListener("pointerdown", e => {
  if (reduceMotion) return;
  const b = e.target.closest && e.target.closest(".btn, .chip, .pill"); if (!b) return;
  const r = b.getBoundingClientRect(), d = Math.max(r.width, r.height), s = document.createElement("span");
  s.className = "ripple"; Object.assign(s.style, { width: d + "px", height: d + "px", left: e.clientX - r.left - d / 2 + "px", top: e.clientY - r.top - d / 2 + "px" });
  if (getComputedStyle(b).position === "static") b.style.position = "relative";
  b.style.overflow = "hidden"; b.appendChild(s); setTimeout(() => s.remove(), 650);
});
function render() {
  const r = route(), key = r.name + ":" + r.arg;
  if (key !== lastRoute) { if (r.name === "product") { ui.size = ""; ui.qty = 1; } if (r.name === "look" && lookById[r.arg]) Voice.say(`Ooh, ${lookById[r.arg].title}! I love this look.`, { clip: "look" }); }
  $("view").innerHTML = views[r.name](r.arg);
  document.querySelectorAll("[data-nav]").forEach(a => a.classList.toggle("on", a.dataset.nav === r.name || (r.name === "orders" && a.dataset.nav === "profile")));
  bumpBadges();
  if (key !== lastRoute) { window.scrollTo(0, 0); lastRoute = key; }
  watchArt();
  animateView(key !== lastShown); lastShown = key;
  if (r.name === "orders") document.getElementById("orders")?.scrollIntoView();
}
addEventListener("hashchange", render);

// Pause product animations that are off screen, so long pages stay smooth.
const artObserver = "IntersectionObserver" in window ? new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle("paused", !e.isIntersecting)), { rootMargin: "100px" }) : null;
function watchArt() { if (artObserver) document.querySelectorAll("#view svg.art").forEach(el => artObserver.observe(el)); }

// Tilt a product picture towards the pointer, with a moving light reflection.
document.addEventListener("pointermove", e => {
  const el = e.target.closest && e.target.closest(".pimg, .pdp-pic"); if (!el || e.pointerType === "touch" || reduceMotion) return;
  const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
  el.style.setProperty("--ty", ((x - 0.5) * 16).toFixed(1) + "deg"); el.style.setProperty("--tx", ((0.5 - y) * 16).toFixed(1) + "deg");
  el.style.setProperty("--gx", (x * 100).toFixed(0) + "%"); el.style.setProperty("--gy", (y * 100).toFixed(0) + "%"); el.style.setProperty("--go", 1);
});
document.addEventListener("pointerout", e => {
  const el = e.target.closest && e.target.closest(".pimg, .pdp-pic"); if (!el || el.contains(e.relatedTarget)) return;
  ["--tx", "--ty", "--go"].forEach(v => el.style.removeProperty(v));
});

/* ================= events ================= */
function ensureProfile() { if (Store.me()) return true; openProfileModal(); return false; }
function doSearch(q) { ui.q = q; if (location.hash !== "#search") location.hash = "#search"; else render(); talkSearch(); }
// Dhoondo says what the search found, or looks sad when nothing matches.
function talkSearch() {
  const q = ui.q.trim(); if (!q) return;
  const r = search(q, ui), n = r.exact.length, k = new Set(r.exact.map(p => p.brand)).size, label = r.label || q;
  const fix = r.corrected ? `Did you mean ${r.corrected}? ` : "", bm = brandMatches(q);
  if (q.length === 1 && bm.length) { Voice.sfx("found"); Voice.say(`Here are ${bm.length} ${bm.length === 1 ? "brand" : "brands"} starting with ${q.toUpperCase()}!`, { clip: /^[a-z]$/i.test(q) ? "letter-" + q.toLowerCase() : "" }); }
  else if (n) { Voice.sfx("found"); Voice.say(`${fix}I found ${n} ${n === 1 ? "match" : "matches"} for ${label}, from ${k} ${k === 1 ? "brand" : "brands"}!`, { clip: "found" }); }
  else if (r.related.length) { Voice.sfx("pop"); Voice.say(`Hmm, no exact match for ${label}. But here are ${r.related.length} things you might like.`, { clip: "related" }); }
  else if (r.cats.length) { Voice.sfx("pop"); Voice.say(`I don't have ${label} here yet. Tap a brand to search their website!`, { clip: "not-here" }); }
  else { Voice.sfx("sad"); Voice.say(`Oh no! I couldn't find ${label}. Try another word.`, { clip: "notfound" }); }
}

document.addEventListener("click", e => {
  const sgq = e.target.closest("[data-sg-q]");
  if (sgq) { const q = sgq.dataset.sgQ; if (suggestFor) suggestFor.value = q; hideSuggest(); doSearch(q); return; }
  if (e.target.closest("[data-sg=all]") && suggestFor) { const f = suggestFor.closest("form"); hideSuggest(); f.requestSubmit(); return; }
  if (!e.target.closest(".suggest, #top-q, #home-q") || e.target.closest(".suggest a")) setTimeout(hideSuggest, 0);
  const t = e.target.closest("[data-act]"); if (!t) return;
  ui.lastClick = t;
  const a = t.dataset.act, pid = t.dataset.pid !== undefined ? +t.dataset.pid : null;
  if (a === "wish") { if (!ensureProfile()) return; Voice.sfx("pop"); Store.update(me => { const i = me.wishlist.indexOf(pid); i < 0 ? me.wishlist.push(pid) : me.wishlist.splice(i, 1); }); toast(Store.me().wishlist.includes(pid) ? "Saved to your wishlist." : "Removed from your wishlist.", "#wishlist", "Wishlist"); render(); }
  else if (a === "add") addToCart(pid);
  else if (a === "add-pdp") {
    if (SIZES[items[pid].category] && !ui.size) { toast("Pick a size first."); document.querySelector(".sizes")?.classList.add("shake"); setTimeout(() => document.querySelector(".sizes")?.classList.remove("shake"), 500); return; }
    addToCart(pid, ui.size, ui.qty);
  }
  else if (a === "size") { ui.size = t.dataset.size; render(); }
  else if (a === "pqty") { ui.qty = Math.max(1, Math.min(10, ui.qty + +t.dataset.d)); render(); }
  else if (a === "cqty") { Store.update(me => { const c = me.cart[+t.dataset.i]; c.qty = Math.max(1, Math.min(10, c.qty + +t.dataset.d)); }); render(); }
  else if (a === "cdel") { Store.update(me => me.cart.splice(+t.dataset.i, 1)); render(); }
  else if (a === "follow") {
    if (!ensureProfile()) return;
    const id = t.dataset.brand; let now;
    Store.update(me => { const i = me.following.indexOf(id); now = i < 0; now ? me.following.push(id) : me.following.splice(i, 1); });
    const s = allSales().find(x => x.brand === id);
    if (now && s) { celebrateSale(s, brandById[id].name); browserNotify(`${brandById[id].name}: sale on now`, saleLine(s)); }
    else toast(now ? `Following ${brandById[id].name}. We'll tell you when they have a sale.` : `Stopped following ${brandById[id].name}.`);
    render();
  }
  else if (a === "btype") { ui.btype = t.dataset.t; render(); }
  else if (a === "pcat") { ui.pcat = t.dataset.c; render(); }
  else if (a === "pletter") { ui.pletter = t.dataset.l; render(); }
  else if (a === "bletter") { ui.bletter = t.dataset.l; render(); }
  else if (a === "cat") { ui.category = t.dataset.cat; doSearch(ui.q); }
  else if (a === "q") doSearch(t.dataset.q);
  else if (a === "refine") toggleRefine(t.dataset.w);
  else if (a === "refine-price") { ui.maxPrice = ui.maxPrice === +t.dataset.p ? 20000 : +t.dataset.p; render(); }
  else if (a === "qcat") { ui.category = t.dataset.cat; doSearch(t.dataset.q); }
  else if (a === "read") Store.update(me => { if (!me.read.includes(t.dataset.nid)) me.read.push(t.dataset.nid); });
  else if (a === "read-all") { Store.update(me => notifications().forEach(n => me.read.includes(n.id) || me.read.push(n.id))); render(); }
  else if (a === "alerts") enableBrowserAlerts();
  else if (a === "pv") { ui.onModel = t.dataset.v === "model"; const box = document.querySelector(".pdp-pic"); box && box.classList.toggle("show-model", ui.onModel); document.querySelectorAll(".pv-tabs button").forEach(b => { const on = b.dataset.v === t.dataset.v; b.classList.toggle("on", on); b.setAttribute("aria-selected", on); }); if (ui.onModel) Voice.say("Ta-da! How does it look?", { clip: "on-model" }); }
  else if (a === "photo-del") { delete myPhotos[pid]; saveMyPhotos(); toast("Your photo was removed. The drawing is back."); render(); }
  else if (a === "install" && installPrompt) { installPrompt.prompt(); installPrompt.userChoice.finally(() => { installPrompt = null; render(); }); }
  else if (a === "occ") { ui.occasion = t.dataset.occ; render(); }
  else if (a === "save-look") {
    if (!ensureProfile()) return;
    const id = t.dataset.look; let now;
    Store.update(me => { me.looks = me.looks || []; const i = me.looks.indexOf(id); now = i < 0; now ? me.looks.push(id) : me.looks.splice(i, 1); });
    Voice.sfx("pop"); toast(now ? `Saved “${lookById[id].title}” to your board.` : "Removed from your board.", "#wishlist", "Your board"); render();
  }
  else if (a === "add-look") {
    if (!ensureProfile()) return;
    const l = lookById[t.dataset.look], easy = l.products.filter(p => !SIZES[p.category]);
    Store.update(me => easy.forEach(p => { const ex = me.cart.find(c => c.pid === p.id && !c.size); ex ? ex.qty++ : me.cart.push({ pid: p.id, size: "", qty: 1 }); }));
    Voice.sfx("cart"); Voice.say("Added the look to your cart!", { clip: "look-cart", bubble: false });
    toast(`Added ${easy.length} pieces to your cart.`, "#cart", "View cart"); bumpBadges(); render();
  }
  else if (a === "melody") { Voice.setMelody(+t.dataset.i); render(); }
  else if (a === "buddy") { Voice.sfx("boing"); Buddy.open(); }
  else if (a === "sale-alert") { Voice.sfx("boing"); nextSale(); }
  else if (a === "brand-bot") { Voice.sfx("boing"); Buddy.open({ brand: t.dataset.brand }); }
  else if (a === "order-site" || a === "order-wa") recordOrder(t.dataset.b, a === "order-wa" ? "whatsapp" : "website");
  else if (a === "buy-site") { const p = items[+t.dataset.pid]; if (p && window.Orders) Orders.click(p, brandById[p.brand]); }
  else if (a === "brand-done") { const bid = t.dataset.b; Store.update(me => me.cart = me.cart.filter(c => items[c.pid].brand !== bid)); toast(`${brandById[bid].name} items cleared from your cart.`); render(); }
  else if (a === "switch") { Store.switchTo(t.dataset.id); toast(`Switched to ${Store.me().name}.`); render(); }
  else if (a === "new-profile") openProfileModal();
  else if (a === "del-profile") { ui.confirmDel = Store.me().id; render(); }
  else if (a === "del-no") { ui.confirmDel = null; render(); }
  else if (a === "del-yes") { const n = Store.me().name; Store.remove(Store.me().id); ui.confirmDel = null; toast(`Deleted ${n}'s profile.`); if (!Store.me()) openProfileModal(); render(); }
});

document.addEventListener("submit", e => {
  const f = e.target.dataset.form; if (!f) return; e.preventDefault(); hideSuggest();
  if (f === "home-search") doSearch($("home-q").value);
  else if (f === "brand-site") { const q = $("brand-site-q").value.trim(), b = brandById[e.target.dataset.b]; window.open(q ? brandSearchLink(b, q) : "https://" + b.domain, "_blank", "noopener"); }
  else if (f === "search") { ui.q = $("search-q").value; render(); talkSearch(); }
  else if (f === "top-search") { doSearch($("top-q").value); $("top-q").blur(); }
  else if (f === "profile") {
    const name = $("p-name").value.trim();
    Store.update(me => { if (name) { me.name = name; me.guest = false; } me.email = $("p-email").value.trim(); me.phone = $("p-phone").value.trim(); me.city = $("p-city").value.trim(); me.address = $("p-address").value.trim(); });
    toast("Details saved."); render();
  }
  else if (f === "onboard") {
    const name = $("o-name").value.trim(), err = $("o-err");
    if (!name) { err.textContent = "Enter your name, or continue as a guest."; $("o-name").focus(); return; }
    const following = [...document.querySelectorAll("#o-brands input:checked")].map(i => i.value);
    Store.create({ name, city: $("o-city").value.trim(), following }); closeProfileModal(); render(); welcome();
  }
});
let searchTimer;
document.addEventListener("input", e => {
  const id = e.target.id;
  if (id === "search-q") { clearTimeout(searchTimer); searchTimer = setTimeout(() => { ui.q = e.target.value; const pos = e.target.selectionStart; render(); const el = $("search-q"); el.focus(); el.setSelectionRange(pos, pos); }, 250); }
  else if (id === "top-q" || id === "home-q") showSuggest(e.target);
  else if (id === "brand-q") { const q = e.target.value.trim().toLowerCase(); let n = 0; document.querySelectorAll(".brow").forEach(r => { const on = !q || r.dataset.name.includes(q); r.hidden = !on; n += on; }); $("brand-none").hidden = n > 0; }
  else if (id === "f-price") { ui.maxPrice = +e.target.value; render(); $("f-price").focus(); }
});
document.addEventListener("change", e => {
  const id = e.target.id;
  if (id === "f-brand") { ui.brand = e.target.value; render(); }
  else if (id === "f-sort") { ui.sort = e.target.value; render(); }
  else if (id === "f-sale") { ui.saleOnly = e.target.checked; render(); }
  else if (e.target.dataset.photo) addMyPhoto(+e.target.dataset.photo, e.target.files[0]);
  else if (id === "s-voice") Voice.setMuted(!e.target.checked);
  else if (id === "s-music") { Voice.setMusic(e.target.checked); render(); }
});
// Keep the Profile page's sound settings in step with the speaker button.
Voice.onChange = () => { if (route().name === "profile") render(); };

/* ================= profile modal ================= */
function openProfileModal() {
  const m = $("modal");
  m.innerHTML = `<form class="sheet" data-form="onboard" aria-labelledby="o-title">
    <h2 id="o-title">Create your profile</h2><p class="muted">Your cart, wishlist, orders and sale alerts are saved to your profile on this device.</p>
    <div class="fgrid"><label class="wide" for="o-name">Your name<input id="o-name" autocomplete="name" placeholder="Ayesha Khan"></label><label class="wide" for="o-city">City<input id="o-city" autocomplete="address-level2" placeholder="Karachi"></label></div>
    <p class="lbl">Get sale alerts from</p><div class="follow-grid" id="o-brands">${BRANDS.slice(0, 9).map((b, i) => `<label class="fchip check"><input type="checkbox" value="${b.id}"${i < 3 ? " checked" : ""}>${monogram(b, "xs")}${esc(b.name)}</label>`).join("")}</div>
    <p class="err" id="o-err" role="alert"></p>
    <div class="sheet-actions"><button class="btn primary lg" type="submit">Create profile</button><button class="btn lg" type="button" id="o-guest">Continue as guest</button></div></form>`;
  m.hidden = false; setTimeout(() => $("o-name").focus(), 50);
  $("o-guest").addEventListener("click", () => { Store.create({ name: "Guest", guest: true }); closeProfileModal(); render(); welcome(); });
}
function closeProfileModal() { $("modal").hidden = true; $("modal").innerHTML = ""; }
$("modal").addEventListener("click", e => { if (e.target.id === "modal" && Store.me()) closeProfileModal(); });
addEventListener("keydown", e => { if (e.key === "Escape" && !$("modal").hidden && Store.me()) closeProfileModal(); });

function welcome() {
  const n = unread().find(x => x.kind === "sale");
  if (n) { setTimeout(() => { celebrateSale(allSales().find(x => x.brand === n.brand), brandById[n.brand].name); browserNotify(n.title, n.body); }, 500); }
}
// Tapping the sale alert character shows the next sale: brands you follow first, then the rest.
let saleIdx = 0;
function nextSale() {
  const me = Store.me(), f = me ? me.following : [];
  const all = allSales(), list = [...all.filter(x => f.includes(x.brand)), ...all.filter(x => !f.includes(x.brand))];
  if (!list.length) { toast("No brand sales right now. Follow your favourite brands and I'll tell you when they have one!"); return; }
  let sale = list[saleIdx++ % list.length];
  if (sale.brand === $("sale-pop").dataset.brand) sale = list[saleIdx++ % list.length];
  celebrateSale(sale, brandById[sale.brand].name);
}

/* ================= splash animation ================= */
function splash(done) {
  const s = $("splash");
  if (reduceMotion) { s.remove(); done(); return; }
  let finished = false;
  const end = () => { if (finished) return; finished = true; s.classList.add("leave"); setTimeout(() => { s.remove(); done(); }, 500); };
  // Dhoondo says its name and salam as the app opens. Browsers only allow sound after a tap,
  // so unless this browser allows sound straight away, the opening screen waits for a tap.
  // The opening screen stays until Dhoondo has finished talking, so you can watch it speak. A second tap skips.
  const talkThenEnd = () => { s.classList.add("talk"); const k = s.querySelector(".sp-skip"); if (k) k.textContent = "Tap to skip"; greet(() => setTimeout(end, 400)); setTimeout(end, 9000); };
  if (Voice.muted) { s.addEventListener("click", end); setTimeout(end, 2600); }
  else if (Voice.tryAutoplay()) { setTimeout(talkThenEnd, 900); s.addEventListener("click", end); }
  else {
    s.classList.add("wait");
    s.querySelector(".sp-skip").textContent = "Tap to start";
    s.addEventListener("click", () => { if (s.classList.contains("talk")) end(); else talkThenEnd(); });
  }
}

/* ================= install as an app ================= */
// Browsers that support it (Chrome, Edge, Samsung Internet) give us an install prompt to show on a tap.
let installPrompt = null;
const isInstalled = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
addEventListener("beforeinstallprompt", e => { e.preventDefault(); installPrompt = e; if (route().name === "profile") render(); });
addEventListener("appinstalled", () => { installPrompt = null; toast("Dhoondo is installed! Find it on your home screen."); Voice.say("Yay! Now I live on your home screen!", { clip: "installed" }); if (route().name === "profile") render(); });
if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => {});
function installHelp() {
  if (isInstalled()) return `<p class="muted">You're using the installed Dhoondo app. 🎉</p>`;
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
  return `<p class="muted">Install Dhoondo to get its own icon on your phone or computer. It opens full screen like a normal app, and works without internet for pages you've already visited.</p>
    ${installPrompt ? `<button class="btn primary" type="button" data-act="install">⬇ Install Dhoondo</button>`
      : ios ? `<p class="small"><b>On iPhone or iPad:</b> open this site in Safari, tap the <b>Share</b> button, then <b>Add to Home Screen</b>.</p>`
      : `<p class="small"><b>On Android:</b> open the browser menu (⋮) and tap <b>Install app</b> or <b>Add to Home screen</b>.<br><b>On a computer:</b> in Chrome or Edge, click the install icon at the right end of the address bar.</p>`}`;
}

$("buddy-art").innerHTML = mascot();
// Dhoondo calls out its own name, then says salam. Also used the first time the person taps or types.
// On the opening screen its words also appear in a bubble over its head.
function greet(onDone) {
  const me = Store.me(), name = me && !me.guest ? " " + me.name : "", line = `Hi${name}! I'm Dhoondu. What should I dhoondo for you?`;
  const sp = document.querySelector("#splash .sp-say"), show = t => { if (sp) { sp.textContent = t; sp.classList.remove("pop"); void sp.offsetWidth; sp.classList.add("pop"); } };
  Voice.sfx("jingle");
  show("Dhoondo!");
  Voice.say("Dhoondo!", { clip: "dhoondo", rate: 0.95, bubble: !sp, onend: () => show(line) });
  Voice.say(line, { clip: "hi", queue: true, bubble: !sp, onend: onDone });
}
Voice.onFirstTouch = greet;
render();
splash(() => { if (!Store.me()) openProfileModal(); else welcome(); });
