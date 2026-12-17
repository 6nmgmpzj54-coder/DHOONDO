// Dhoondo owner area (owner.html): only for the owner, separate from the shopper app.
// Shows app numbers, brand approvals, and lets the owner feature or hide products.
// With a database (js/config.js filled in) the owner logs in and changes reach every shopper.
// Without one it runs as a preview: numbers come from the built-in catalogue and picks are saved on this device only.
"use strict";

const CFG = window.DHOONDO_CONFIG || {};
const LIVE = !!(CFG.supabaseUrl && CFG.supabaseKey);
const PICKS_KEY = "dhoondo-owner-picks";
const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const fmt = n => "Rs " + Math.round(n).toLocaleString("en-PK");
const when = t => t ? new Date(t).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "";
const cleanUrl = s => { s = (s || "").trim(); if (!s) return ""; if (!/^https?:\/\//i.test(s)) s = "https://" + s; try { return new URL(s).href; } catch (e) { return null; } };
const num = n => n.toLocaleString("en-PK");

// Mark this device as the owner's, so the shopper app shows an "Owner area" link here (and nowhere else).
try { localStorage.setItem("dhoondo-owner-device", "1"); } catch (e) { /* storage blocked */ }

const brandById = Object.fromEntries(BRANDS.map(b => [b.id, b]));
const builtIn = PRODUCTS.map(([brand, name, category, price, tags, img, url], id) => ({ id, key: "b-" + id, brand, name, category, price, tags: tags || "", img: img || "", url: url || "" }));

const app = $("#app");
const S = {
  sb: null, user: null, admin: false, ready: !LIVE, tab: "overview", note: "", authTab: "login",
  picks: { featured: [], hidden: [] }, reqs: [], counts: {}, partnerItems: [],
  q: "", cat: "All", show: "all", brand: "", limit: 60, bq: "", bshow: "all",
};

function toast(msg) {
  const t = $("#toast"); t.textContent = msg; t.classList.add("show");
  clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove("show"), 3200);
}
function friendly(err) {
  const m = (err && (err.message || err.error_description)) || String(err || "");
  if (/Invalid login/i.test(m)) return "That email and password don't match.";
  if (/Failed to fetch|NetworkError/i.test(m)) return "Couldn't reach Dhoondo's server. Check your internet and try again.";
  return m || "Something went wrong. Please try again.";
}

const allItems = () => builtIn.concat(S.partnerItems);
const isFeatured = k => S.picks.featured.includes(k);
const isHidden = k => S.picks.hidden.includes(k);

/* ---------------- picks: on this device (preview) or in the database (live) ---------------- */
function loadLocalPicks() {
  try { const o = JSON.parse(localStorage.getItem(PICKS_KEY)); if (o) S.picks = { featured: o.featured || [], hidden: o.hidden || [] }; } catch (e) { /* ignore */ }
}
async function savePick(key, change) {
  const f = change.featured ?? isFeatured(key), h = change.hidden ?? isHidden(key);
  if (LIVE) {
    const r = (f || h)
      ? await S.sb.from("site_picks").upsert({ product_key: key, featured: f, hidden: h, updated_at: new Date().toISOString() })
      : await S.sb.from("site_picks").delete().eq("product_key", key);
    if (r.error) { toast(friendly(r.error)); return false; }
  }
  S.picks.featured = S.picks.featured.filter(k => k !== key); if (f) S.picks.featured.unshift(key);
  S.picks.hidden = S.picks.hidden.filter(k => k !== key); if (h) S.picks.hidden.push(key);
  try { localStorage.setItem(PICKS_KEY, JSON.stringify(S.picks)); } catch (e) { /* ignore */ }
  return true;
}

/* ---------------- start ---------------- */
function start() {
  loadLocalPicks();
  if (!LIVE) return render();
  if (!window.supabase) { app.innerHTML = `<section class="panel"><p class="pt-msg bad">Couldn't load the sign-in system. Check your internet and refresh the page.</p></section>`; return; }
  S.sb = window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseKey);
  S.sb.auth.onAuthStateChange((ev, session) => { S.user = session ? session.user : null; setTimeout(load, 0); });
}

async function load() {
  renderNav();
  if (!S.user) { S.admin = false; S.ready = true; return render(); }
  const sb = S.sb, a = await sb.rpc("is_admin");
  S.admin = !!a.data;
  if (!S.admin) { S.ready = true; return render(); }
  const [all, pc, picks, cat] = await Promise.all([
    sb.from("partner_brands").select("*").order("created_at", { ascending: false }),
    sb.from("partner_products").select("brand_id"),
    sb.from("site_picks").select("*").order("updated_at", { ascending: false }),
    sb.from("catalog_products").select("id,brand_id,title,category,price,sale_price,tags,image_url").limit(5000),
  ]);
  S.reqs = all.data || []; S.counts = {};
  (pc.data || []).forEach(r => { S.counts[r.brand_id] = (S.counts[r.brand_id] || 0) + 1; });
  if (picks.data) S.picks = { featured: picks.data.filter(r => r.featured).map(r => r.product_key), hidden: picks.data.filter(r => r.hidden).map(r => r.product_key) };
  const nameOf = Object.fromEntries(S.reqs.map(b => [b.id, b.name]));
  S.partnerItems = (cat.data || []).map(p => ({ key: "p-" + p.id, brand: "", brandName: nameOf[p.brand_id] || "Partner brand", name: p.title, category: p.category,
    price: p.sale_price != null && p.sale_price < p.price ? p.sale_price : p.price, tags: p.tags || "", img: p.image_url || "", partner: true }));
  S.ready = true; render();
}

function renderNav() {
  $("#ow-nav").innerHTML = `<a class="btn small" href="./">Open shopper app</a>${S.user ? `<button class="btn small" data-act="logout">Log out</button>` : ""}`;
}

/* ---------------- views ---------------- */
const TABS = [["overview", "Overview"], ["products", "Products"], ["brands", "Brands"], ["requests", "Brand requests"], ["setup", "What needs the database"]];

function render() {
  renderNav();
  if (!S.ready) return (app.innerHTML = `<p class="muted">Loading…</p>`);
  if (LIVE && !S.user) return (app.innerHTML = loginView());
  if (LIVE && !S.admin) return (app.innerHTML = `<section class="panel"><h2>This account isn't the owner</h2><p class="muted">The owner area is only for the Dhoondo owner. Brands manage their products on the <a href="partner.html">brand page</a>.</p></section>`);
  const waiting = S.reqs.filter(b => b.status === "pending").length;
  app.innerHTML = `${LIVE ? "" : `<p class="pt-msg warn"><b>Preview.</b> Dhoondo has no database yet, so what you change here is saved on this device only and shoppers don't see it. Open Dhoondo on this device to check how your picks look. Once the database is set up, the same buttons change the app for everyone.</p>`}
    <nav class="ow-tabs" aria-label="Owner sections">${TABS.map(([id, t]) => `<button class="chip${S.tab === id ? " on" : ""}" data-tab="${id}">${t}${id === "requests" && waiting ? ` <span class="ow-count">${waiting}</span>` : ""}</button>`).join("")}</nav>
    ${views[S.tab]()}`;
}

function loginView() {
  const reset = S.authTab === "reset";
  return `<section class="panel"><h2>Owner log in</h2>
    ${S.note ? `<p class="pt-msg">${esc(S.note)}</p>` : ""}
    <form class="pt-form" data-form="${reset ? "reset" : "login"}">
      <label>Email<input name="email" type="email" autocomplete="email" required></label>
      ${reset ? "" : `<label>Password<input name="password" type="password" autocomplete="current-password" required></label>`}
      <button class="btn primary lg">${reset ? "Send reset link" : "Log in"}</button>
      <button type="button" class="btn" data-auth="${reset ? "login" : "reset"}">${reset ? "Back to log in" : "Forgot password?"}</button>
    </form></section>`;
}

const tile = (n, label, sub = "", href = "") => `<${href ? `button type="button" data-tab="${href}"` : "div"} class="ow-tile"><b>${n}</b><span>${label}</span>${sub ? `<small>${sub}</small>` : ""}</${href ? "button" : "div"}>`;
const needsDb = label => `<div class="ow-tile na"><b>—</b><span>${label}</span><small>Needs the database</small></div>`;

const views = {
  overview() {
    const list = allItems(), withProducts = new Set(builtIn.map(p => p.brand)).size;
    const cats = {}; list.forEach(p => cats[p.category] = (cats[p.category] || 0) + 1);
    const catRows = Object.entries(cats).sort((a, b) => b[1] - a[1]), maxC = catRows[0][1];
    const per = {}; builtIn.forEach(p => per[p.brand] = (per[p.brand] || 0) + 1);
    const top = Object.entries(per).sort((a, b) => b[1] - a[1]).slice(0, 6), maxB = top[0][1];
    const live = S.reqs.filter(b => b.status === "approved").length, waiting = S.reqs.filter(b => b.status === "pending").length;
    const noProducts = BRANDS.length - withProducts;
    return `<section class="ow-tiles">
        ${tile(num(BRANDS.length + S.reqs.filter(b => b.status === "approved" && !BRANDS.some(x => x.id === b.slug)).length), "brands in the app", `${withProducts} with example products`, "brands")}
        ${tile(num(list.length), "products", S.partnerItems.length ? `${num(S.partnerItems.length)} from partner brands` : "all are example products", "products")}
        ${tile(S.picks.featured.length, "featured on home", "", "products")}
        ${tile(S.picks.hidden.length, "hidden from shoppers", "", "products")}
        ${tile(SALES.length, "brand sales", "only real ones from partner brands")}
        ${LIVE ? tile(waiting, "brands waiting for approval", `${live} partner brand${live === 1 ? "" : "s"} live`, "requests") : needsDb("brands waiting for approval")}
        ${needsDb("shoppers")}
        ${needsDb("searches this week")}
      </section>
      <div class="two">
        <section class="panel"><h2>Products by category</h2>${catRows.map(([c, n]) => bar(c, n, maxC)).join("")}</section>
        <section class="panel"><h2>Brands with the most products</h2>${top.map(([id, n]) => bar(brandById[id]?.name || id, n, maxB)).join("")}</section>
      </div>
      <section class="panel"><h2>To do</h2><ul class="ow-todo">
        ${LIVE && waiting ? `<li><button class="link" data-tab="requests">${waiting} brand${waiting === 1 ? " is" : "s are"} waiting for approval</button></li>` : ""}
        ${noProducts ? `<li><button class="link" data-act="bfilter" data-v="none">${noProducts} brand${noProducts === 1 ? " has" : "s have"} no products yet</button>. Shoppers are sent to those brands' own websites to search.</li>` : ""}
        <li>All ${num(builtIn.length)} built-in products are examples. Replace them with real products as brands join. Made-up sales and delivery promises were removed.</li>
        ${LIVE ? "" : `<li><button class="link" data-tab="setup">Set up the database</button> so brand sign-ups, approvals and your picks work for everyone.</li>`}
      </ul></section>`;
  },

  products() {
    const cats = ["All", ...new Set(allItems().map(p => p.category))];
    return `<section class="panel">
      <p class="muted small">Feature a product to put it in “Dhoondo picks” at the top of the shopper home page (newest first, up to 8). Hide a product to take it out of search and lists.</p>
      <div class="ow-find"><input type="search" id="ow-q" placeholder="Find a product or brand" value="${esc(S.q)}" aria-label="Find a product or brand" autocomplete="off">
        <select id="ow-show" aria-label="Show">${[["all", "All products"], ["featured", "Featured only"], ["hidden", "Hidden only"]].map(([v, t]) => `<option value="${v}"${S.show === v ? " selected" : ""}>${t}</option>`).join("")}</select>
        <select id="ow-brand" aria-label="Brand"><option value="">All brands</option>${BRANDS.filter(b => builtIn.some(p => p.brand === b.id)).map(b => `<option value="${b.id}"${S.brand === b.id ? " selected" : ""}>${esc(b.name)}</option>`).join("")}</select></div>
      <div class="chips ow-cats">${cats.map(c => `<button type="button" class="chip${S.cat === c ? " on" : ""}" data-act="cat" data-v="${esc(c)}">${esc(c)}</button>`).join("")}</div>
      <div id="ow-plist">${productList()}</div></section>`;
  },

  brands() {
    return `<section class="panel">
      <div class="ow-find"><input type="search" id="ow-bq" placeholder="Find a brand" value="${esc(S.bq)}" aria-label="Find a brand" autocomplete="off">
        <select id="ow-bshow" aria-label="Show">${[["all", "All brands"], ["has", "With products"], ["none", "No products yet"]].map(([v, t]) => `<option value="${v}"${S.bshow === v ? " selected" : ""}>${t}</option>`).join("")}</select></div>
      <div id="ow-blist">${brandList()}</div></section>`;
  },

  requests() {
    if (!LIVE) return `<section class="panel"><h2>Brand requests</h2>
      <p class="muted">When a brand signs up on the <a href="partner.html">brand page</a>, it will show here with its contact details, website and products. You approve it to put its products in the app, or reject it. You can also switch on the daily import from the brand's online shop once they give permission.</p>
      <p class="pt-msg warn">Brand sign-up says “Coming soon” until the database is set up, so there are no requests yet.</p></section>`;
    const rows = S.reqs.map(b => `<div class="pt-item">
      <div><div class="t">${esc(b.name)} <span class="pt-badge ${b.status}">${b.status === "pending" ? "waiting" : b.status}</span>${b.feed_enabled ? `<span class="pt-badge on">import on</span>` : ""}</div>
        <div class="s">${esc(b.contact_name)} · ${esc(b.phone)} · ${esc(b.city)} · ${b.website ? `<a href="${esc(cleanUrl(b.website) || "#")}" target="_blank" rel="noopener">${esc(b.website)}</a>` : "no website"} · ${S.counts[b.id] || 0} products · joined ${when(b.created_at)}</div>
        <div class="s">${b.feed_permission ? `Import permission from ${esc(b.feed_permission_by || "?")} on ${when(b.feed_permission_at)} for ${b.feed_url ? `<a href="${esc((cleanUrl(b.feed_url) || "").replace(/\/?$/, "/products.json"))}" target="_blank" rel="noopener">${esc(b.feed_url)}</a>` : "no address"}` : "No import permission"}${b.feed_last_run ? ` · last import ${when(b.feed_last_run)}: ${esc(b.feed_last_result)}` : ""}</div></div>
      <div class="a">
        ${b.status !== "approved" ? `<button class="btn small primary" data-act="status" data-v="approved" data-id="${b.id}">Approve</button>` : ""}
        ${b.status !== "rejected" ? `<button class="btn small" data-act="status" data-v="rejected" data-id="${b.id}">${b.status === "approved" ? "Take offline" : "Reject"}</button>` : ""}
        ${b.feed_permission && b.feed_url ? `<button class="btn small" data-act="feed" data-id="${b.id}">${b.feed_enabled ? "Stop import" : "Start import"}</button>` : ""}
      </div></div>`).join("");
    return `<section class="panel pt-admin"><h2>Brand requests (${S.reqs.length})</h2>
      <p class="muted small">Approve a brand to put its products in the app. Start an import only after you have opened the shop link and checked it's the brand's real website.</p>
      <div class="pt-list">${rows || `<p class="muted">No brands have signed up yet.</p>`}</div></section>`;
  },

  setup() {
    const row = (what, now, later) => `<tr><td><b>${what}</b></td><td>${now}</td><td>${later}</td></tr>`;
    return `<section class="panel"><h2>What works now, and what needs the database</h2>
      <p class="muted">Dhoondo is a website with no database yet. A database is an online store of information shared by every phone. Until it is set up, anything that has to reach other people can't be saved anywhere they can see it.</p>
      <div class="ow-table"><table><thead><tr><th></th><th>Now (no database)</th><th>With the database</th></tr></thead><tbody>
        ${row("Owner area", "Anyone who finds this page sees the same preview. Nothing private is in it.", "Only your owner email can log in.")}
        ${row("App numbers", "Brands, products, categories and sales from the built-in catalogue.", "Also brand sign-ups and partner products.")}
        ${row("Featured and hidden products", "Saved on this device only, as a preview.", "Change the app for every shopper.")}
        ${row("Brand requests", "Brand sign-up says “Coming soon”.", "Brands sign up, you approve or reject them here.")}
        ${row("Imports from brand shops", "Off.", "You switch them on per brand after checking the shop.")}
        ${row("Orders", "Shoppers order on the brand's website (or WhatsApp for partner brands). Each order request is kept in the shopper's profile only.", "Each order request is also saved, without the shopper's name or phone, so brands see them in the partner portal.")}
        ${row("Shopper numbers and searches", "Not possible: each shopper's profile stays on their own phone.", "Possible as a next step: count searches and taps to brand websites (needs a privacy notice).")}
      </tbody></table></div>
      <p class="muted small">Which database: you said brand data should be kept inside Pakistan. A Pakistan server version is ready and waiting for you to pick the hosting. The steps are in PARTNERS.md.</p></section>`;
  },
};

function bar(label, n, max) {
  return `<div class="ow-bar"><span>${esc(label)}</span><i style="--w:${Math.max(4, Math.round(n / max * 100))}%"></i><b>${n}</b></div>`;
}

function thumb(p) {
  if (p.img) return `<img src="${esc(p.img)}" alt="" loading="lazy" referrerpolicy="no-referrer">`;
  try { const h = typeof studioPhoto === "function" && !p.partner ? studioPhoto(p) : ""; if (h) return h; } catch (e) { /* fall back */ }
  return `<span class="ph">${esc((p.name || "?")[0])}</span>`;
}

function productList() {
  const q = S.q.trim().toLowerCase();
  const list = allItems().filter(p => (S.cat === "All" || p.category === S.cat) && (!S.brand || p.brand === S.brand)
    && (S.show === "all" || (S.show === "featured" ? isFeatured(p.key) : isHidden(p.key)))
    && (!q || (p.name + " " + (brandById[p.brand]?.name || p.brandName || "") + " " + p.tags).toLowerCase().includes(q)));
  if (S.show === "featured") list.sort((a, b) => S.picks.featured.indexOf(a.key) - S.picks.featured.indexOf(b.key));
  const rows = list.slice(0, S.limit).map(p => {
    const f = isFeatured(p.key), h = isHidden(p.key);
    return `<div class="pt-item${h ? " ow-hid" : ""}">
      <span class="ow-thumb">${thumb(p)}</span>
      <div><div class="t">${esc(p.name)}${f ? `<span class="pt-badge on">featured</span>` : ""}${h ? `<span class="pt-badge rejected">hidden</span>` : ""}${p.partner ? `<span class="pt-badge">partner</span>` : ""}</div>
        <div class="s">${esc(brandById[p.brand]?.name || p.brandName || "")} · ${esc(p.category)} · ${fmt(p.price)}${p.partner ? "" : ` · <a href="./#product-${p.id}" target="_blank" rel="noopener">see in app</a>`}</div></div>
      <div class="a"><button class="btn small${f ? " primary" : ""}" data-act="feature" data-k="${p.key}" aria-pressed="${f}">${f ? "★ Featured" : "☆ Feature"}</button>
        <button class="btn small" data-act="hide" data-k="${p.key}" aria-pressed="${h}">${h ? "Show again" : "Hide"}</button></div></div>`;
  }).join("");
  return `<p class="muted small">${num(list.length)} product${list.length === 1 ? "" : "s"}</p><div class="pt-list">${rows || `<p class="muted">Nothing matches.</p>`}</div>
    ${list.length > S.limit ? `<button class="btn block ow-more" data-act="more">Show more (${num(list.length - S.limit)} left)</button>` : ""}`;
}

function brandList() {
  const q = S.bq.trim().toLowerCase(), per = {};
  builtIn.forEach(p => per[p.brand] = (per[p.brand] || 0) + 1);
  const list = BRANDS.filter(b => (!q || (b.name + " " + b.domain).toLowerCase().includes(q)) && (S.bshow === "all" || (S.bshow === "has" ? per[b.id] : !per[b.id])))
    .sort((a, b) => a.name.localeCompare(b.name));
  const partnerSlugs = new Set(S.reqs.filter(b => b.status === "approved").map(b => b.slug));
  return `<p class="muted small">${list.length} brand${list.length === 1 ? "" : "s"}</p><div class="pt-list">${list.map(b => `<div class="pt-item ow-brand">
      <div><div class="t">${esc(b.name)}${partnerSlugs.has(b.id) ? `<span class="pt-badge on">partner</span>` : ""}</div>
        <div class="s"><a href="https://${esc(b.domain)}" target="_blank" rel="noopener">${esc(b.domain)}</a> · ${esc(b.types)} · ${per[b.id] ? `${per[b.id]} example products` : "no products yet"}</div></div>
      <div class="a">${per[b.id] ? `<button class="btn small" data-act="brandprod" data-v="${b.id}">See products</button>` : ""}<a class="btn small" href="./#brand-${b.id}" target="_blank" rel="noopener">Shopper page</a></div></div>`).join("")}</div>`;
}

/* ---------------- events ---------------- */
document.addEventListener("click", async e => {
  const t = e.target.closest("[data-tab],[data-act],[data-auth]"); if (!t) return;
  if (t.dataset.auth) { S.authTab = t.dataset.auth; S.note = ""; return render(); }
  if (t.dataset.tab) { S.tab = t.dataset.tab; render(); return scrollTo(0, 0); }
  const act = t.dataset.act, v = t.dataset.v;
  if (act === "logout") { await S.sb.auth.signOut(); return; }
  if (act === "cat") { S.cat = v; S.limit = 60; return render(); }
  if (act === "more") { S.limit += 60; return ($("#ow-plist").innerHTML = productList()); }
  if (act === "bfilter") { S.tab = "brands"; S.bshow = v; S.bq = ""; return render(); }
  if (act === "brandprod") { S.tab = "products"; S.brand = v; S.cat = "All"; S.q = ""; S.show = "all"; render(); return scrollTo(0, 0); }
  if (act === "feature" || act === "hide") {
    const k = t.dataset.k, ok = await savePick(k, act === "feature" ? { featured: !isFeatured(k) } : { hidden: !isHidden(k) });
    if (!ok) return;
    toast(act === "feature" ? (isFeatured(k) ? "Featured on the home page." : "No longer featured.") : (isHidden(k) ? "Hidden from shoppers." : "Shoppers can see it again."));
    return ($("#ow-plist").innerHTML = productList());
  }
  if (act === "status") {
    const r = await S.sb.from("partner_brands").update({ status: v }).eq("id", t.dataset.id);
    if (r.error) return toast(friendly(r.error)); toast(v === "approved" ? "Brand approved. Its products are now in the app." : "Brand is offline."); return load();
  }
  if (act === "feed") {
    const b = S.reqs.find(x => x.id === t.dataset.id), r = await S.sb.from("partner_brands").update({ feed_enabled: !b.feed_enabled }).eq("id", b.id);
    if (r.error) return toast(friendly(r.error)); toast(b.feed_enabled ? "Import stopped." : "Import switched on. It runs once a day."); return load();
  }
});

document.addEventListener("input", e => {
  if (e.target.id === "ow-q") { S.q = e.target.value; S.limit = 60; $("#ow-plist").innerHTML = productList(); }
  if (e.target.id === "ow-bq") { S.bq = e.target.value; $("#ow-blist").innerHTML = brandList(); }
});
document.addEventListener("change", e => {
  if (e.target.id === "ow-show") { S.show = e.target.value; S.limit = 60; $("#ow-plist").innerHTML = productList(); }
  if (e.target.id === "ow-brand") { S.brand = e.target.value; S.limit = 60; $("#ow-plist").innerHTML = productList(); }
  if (e.target.id === "ow-bshow") { S.bshow = e.target.value; $("#ow-blist").innerHTML = brandList(); }
});

document.addEventListener("submit", async e => {
  const f = e.target.closest("form[data-form]"); if (!f) return;
  e.preventDefault();
  const d = new FormData(f), btn = f.querySelector("button:not([type=button])");
  btn.disabled = true;
  try {
    if (f.dataset.form === "login") {
      const r = await S.sb.auth.signInWithPassword({ email: d.get("email").trim(), password: d.get("password") });
      if (r.error) throw r.error;
    } else {
      const r = await S.sb.auth.resetPasswordForEmail(d.get("email").trim(), { redirectTo: location.origin + location.pathname.replace(/owner\.html$/, "partner.html") });
      if (r.error) throw r.error;
      S.note = "If that email has an account, we've sent it a link to choose a new password."; S.authTab = "login"; render();
    }
  } catch (err) { toast(friendly(err)); }
  btn.disabled = false;
});

start();
