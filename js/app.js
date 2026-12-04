// Dhoondo: search and filter products across Pakistani brands.
"use strict";

const brandById = Object.fromEntries(BRANDS.map(b => [b.id, b]));
const items = PRODUCTS.map(([brand, name, category, price, tags], id) => ({
  id, brand, name, category, price, tags,
  words: (name + " " + category + " " + tags + " " + brandById[brand].name).toLowerCase(),
}));
const CATEGORIES = ["All", ...new Set(items.map(p => p.category))];
const fmt = n => "Rs " + n.toLocaleString("en-PK");
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- spelling correction ---------- */
const VOCAB = [...new Set(items.flatMap(p => p.words.split(/[^a-z0-9-]+/)).filter(w => w.length > 2))];
function lev(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++)
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}
function fixWord(w) {
  if (SYNONYMS[w]) return SYNONYMS[w];
  if (VOCAB.includes(w) || w.length < 4) return w;
  const sing = w.replace(/e?s$/, "");
  if (VOCAB.includes(sing)) return sing;
  let best = w, bestD = w.length > 6 ? 3 : 2;
  for (const v of VOCAB) { const dd = lev(w, v); if (dd < bestD) { bestD = dd; best = v; } }
  return best;
}
function parseQuery(q) {
  const raw = q.toLowerCase().trim().split(/\s+/).filter(Boolean);
  const fixed = raw.map(fixWord);
  return { raw, fixed, corrected: fixed.join(" ") !== raw.join(" ") ? fixed.join(" ") : null };
}

/* ---------- search ---------- */
// Whole-word match (plural allowed), so "neck" doesn't match "necklace"
const wordRe = {};
const re = w => wordRe[w] || (wordRe[w] = new RegExp("(^|[^a-z0-9])" + w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "(s|es)?(?![a-z0-9])"));
function matches(p, word) { return re(word).test(p.words) || (word === "turtleneck" && p.words.includes("turtle neck")); }
function score(p, words) {
  let s = 0;
  const name = p.name.toLowerCase();
  for (const w of words) { if (re(w).test(name)) s += 3; else if (matches(p, w)) s += 1; }
  if (words.length > 1 && re(words.join(" ")).test(name)) s += 4;
  return s;
}
function search(q, f) {
  const { fixed, corrected } = parseQuery(q);
  let pool = items.filter(p => (f.category === "All" || p.category === f.category) && (!f.brand || p.brand === f.brand) && p.price <= f.maxPrice);
  if (!fixed.length) return { exact: pool, related: [], corrected: null, words: [] };
  // "turtle necklace" should not match "turtle neck sweater": every word must match
  const exact = pool.filter(p => fixed.every(w => matches(p, w)));
  const related = exact.length ? [] : pool.filter(p => fixed.some(w => matches(p, w)));
  const sorter = f.sort === "low" ? (a, b) => a.price - b.price : f.sort === "high" ? (a, b) => b.price - a.price
    : (a, b) => score(b, fixed) - score(a, fixed) || a.price - b.price;
  return { exact: exact.sort(sorter), related: related.sort(sorter), corrected, words: fixed };
}

/* ---------- UI ---------- */
const $ = id => document.getElementById(id);
const state = { category: "All", brand: "", maxPrice: 20000, sort: "best" };

$("brand").innerHTML = `<option value="">All brands (${BRANDS.length})</option>` + BRANDS.map(b => `<option value="${b.id}">${esc(b.name)}</option>`).join("");
$("cats").innerHTML = CATEGORIES.map(c => `<button type="button" class="chip${c === "All" ? " on" : ""}" data-cat="${esc(c)}">${esc(c)}</button>`).join("");

const ICONS = {
  Jewellery: '<circle cx="32" cy="38" r="12" fill="none" stroke="currentColor" stroke-width="4"/><path d="M14 10 Q32 34 50 10" fill="none" stroke="currentColor" stroke-width="3"/><circle cx="32" cy="38" r="4" fill="currentColor"/>',
  Women: '<path d="M24 8 h16 l4 10 l-6 4 v34 h-16 v-34 l-6 -4 z" fill="currentColor"/>',
  Men: '<path d="M18 12 l8 -4 h12 l8 4 l6 14 l-8 3 v27 h-24 v-27 l-8 -3 z" fill="currentColor"/>',
  Bags: '<rect x="12" y="24" width="40" height="30" rx="6" fill="currentColor"/><path d="M22 24 v-6 a10 10 0 0 1 20 0 v6" fill="none" stroke="currentColor" stroke-width="4"/>',
  Footwear: '<path d="M8 40 q4 -14 12 -14 q6 8 18 10 q14 2 18 8 v6 h-48 z" fill="currentColor"/>',
  Fragrance: '<rect x="18" y="24" width="28" height="32" rx="6" fill="currentColor"/><rect x="26" y="12" width="12" height="12" fill="currentColor"/>',
  Home: '<path d="M8 32 L32 10 L56 32 v24 h-48 z" fill="currentColor"/>',
  Kids: '<circle cx="32" cy="18" r="9" fill="currentColor"/><path d="M18 56 q0 -26 14 -26 q14 0 14 26 z" fill="currentColor"/>',
  Accessories: '<circle cx="32" cy="32" r="16" fill="none" stroke="currentColor" stroke-width="5"/><path d="M32 22 v10 l7 5" stroke="currentColor" stroke-width="4" fill="none"/>',
};
const TINTS = ["var(--t1)", "var(--t2)", "var(--t3)", "var(--t4)"];

function card(p, i, q) {
  const b = brandById[p.brand];
  const link = "https://www.google.com/search?q=" + encodeURIComponent(`site:${b.domain} ${q || p.name}`);
  return `<article class="card" style="--d:${Math.min(i, 12) * 60}ms">
    <div class="pic" style="background:${TINTS[p.id % 4]}"><svg viewBox="0 0 64 64" aria-hidden="true">${ICONS[p.category] || ICONS.Accessories}</svg><span class="sample">Example listing</span></div>
    <div class="info">
      <span class="brand">${esc(b.name)}</span>
      <h3>${esc(p.name)}</h3>
      <div class="row"><span class="price">${fmt(p.price)}</span><span class="cat">${esc(p.category)}</span></div>
      <a class="shop" href="${link}" target="_blank" rel="noopener">Find it on ${esc(b.domain)} ↗</a>
    </div>
  </article>`;
}

function run() {
  const q = $("q").value;
  const r = search(q, state), shown = r.exact.length ? r.exact : r.related;
  const brandsWith = [...new Set(shown.map(p => p.brand))];
  const label = r.corrected || q.trim();
  $("fix").hidden = !r.corrected;
  if (r.corrected) $("fix").innerHTML = `Showing results for <b>${esc(r.corrected)}</b> <span>(you typed "${esc(q.trim())}")</span>`;
  $("summary").innerHTML = !q.trim()
    ? `<b>${shown.length}</b> products from <b>${brandsWith.length}</b> brands`
    : r.exact.length
      ? `<b>${shown.length}</b> match${shown.length === 1 ? "" : "es"} for "${esc(label)}" from <b>${brandsWith.length}</b> brand${brandsWith.length === 1 ? "" : "s"}: ${brandsWith.map(id => esc(brandById[id].name)).join(", ")}`
      : shown.length ? `No exact match for "${esc(label)}". Showing <b>${shown.length}</b> related products.` : `Nothing found for "${esc(label)}".`;
  $("results").innerHTML = shown.length ? shown.map((p, i) => card(p, i, label)).join("")
    : `<div class="empty"><b>No products match.</b> Try a shorter search, another category or a higher price limit, or search each brand's own website below.</div>`;
  const qs = label || "new arrivals";
  $("everywhere").innerHTML = BRANDS.map(b => `<a href="https://www.google.com/search?q=${encodeURIComponent(`site:${b.domain} ${qs}`)}" target="_blank" rel="noopener" class="${brandsWith.includes(b.id) ? "has" : ""}">${esc(b.name)}</a>`).join("");
  $("ev-q").textContent = qs;
  $("results").classList.remove("pop"); void $("results").offsetWidth; $("results").classList.add("pop");
}

let timer;
$("q").addEventListener("input", () => { stopDemo(); clearTimeout(timer); timer = setTimeout(run, 120); });
$("search-form").addEventListener("submit", e => { e.preventDefault(); stopDemo(); run(); });
$("cats").addEventListener("click", e => {
  const b = e.target.closest("[data-cat]"); if (!b) return;
  state.category = b.dataset.cat;
  document.querySelectorAll("#cats .chip").forEach(c => c.classList.toggle("on", c === b)); run();
});
$("brand").addEventListener("change", e => { state.brand = e.target.value; run(); });
$("sort").addEventListener("change", e => { state.sort = e.target.value; run(); });
$("price").addEventListener("input", e => { state.maxPrice = +e.target.value; $("price-val").textContent = fmt(state.maxPrice); run(); });
document.querySelectorAll("[data-try]").forEach(b => b.addEventListener("click", () => { stopDemo(); $("q").value = b.dataset.try; run(); }));

/* ---------- intro animation: types "turtle neckless" ---------- */
let demoTimers = [], demoOn = false;
function stopDemo() { if (!demoOn) return; demoOn = false; demoTimers.forEach(clearTimeout); demoTimers = []; $("q").classList.remove("typing"); }
function playDemo() {
  stopDemo(); demoOn = true;
  const text = "turtle neckless";
  $("q").value = ""; run(); $("q").classList.add("typing");
  if (reduceMotion) { $("q").value = text; $("q").classList.remove("typing"); demoOn = false; run(); return; }
  [...text].forEach((ch, i) => demoTimers.push(setTimeout(() => { $("q").value += ch; if (i === text.length - 1) { $("q").classList.remove("typing"); demoOn = false; run(); } }, 600 + i * 110)));
}
$("replay").addEventListener("click", playDemo);
playDemo();
