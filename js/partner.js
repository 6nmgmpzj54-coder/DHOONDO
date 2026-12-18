// Dhoondo for brands (partner.html): brands sign up, add their own products, and can let
// Dhoondo import their products automatically from their own online shop.
// The owner (emails in the admin_emails table) approves brands in the owner area, owner.html.
"use strict";

const CFG = window.DHOONDO_CONFIG || {};
const CATEGORIES = ["Women", "Men", "Kids", "Jewellery", "Accessories", "Bags", "Footwear", "Fragrance", "Home"];
const TYPES = ["Women", "Men", "Kids", "Jewellery", "Shoes", "Bags", "Beauty", "Home", "Designer"];
const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const fmt = n => "Rs " + Math.round(n).toLocaleString("en-PK");
const when = t => t ? new Date(t).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "";
const slugify = s => s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40);
const cleanUrl = s => { s = (s || "").trim(); if (!s) return ""; if (!/^https?:\/\//i.test(s)) s = "https://" + s; try { return new URL(s).href; } catch (e) { return null; } };

const app = $("#app");
const S = { sb: null, user: null, brand: null, products: [], admin: false, view: "dash", edit: null, authTab: "signup", note: "" };

function toast(msg) {
  const t = $("#toast"); t.textContent = msg; t.classList.add("show");
  clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove("show"), 3200);
}
function friendly(err) {
  const m = (err && (err.message || err.error_description)) || String(err || "");
  if (/duplicate key.*slug/i.test(m)) return "Another brand already uses that link name. Try a slightly different one.";
  if (/one_per_owner/i.test(m)) return "This account already has a brand.";
  if (/Invalid login/i.test(m)) return "That email and password don't match. Check them, or reset your password.";
  if (/Email not confirmed/i.test(m)) return "Please confirm your email first. Open the link we sent you, then log in.";
  if (/password.*(6|characters)/i.test(m)) return "Use a password of at least 8 characters.";
  if (/Failed to fetch|NetworkError/i.test(m)) return "Couldn't reach Dhoondo's server. Check your internet and try again.";
  return m || "Something went wrong. Please try again.";
}
function busy(btn, on) { if (btn) { btn.disabled = on; if (on) { btn.dataset.t = btn.textContent; btn.textContent = "Please wait…"; } else if (btn.dataset.t) btn.textContent = btn.dataset.t; } }

/* ---------------- start ---------------- */
function start() {
  if (!CFG.supabaseUrl || !CFG.supabaseKey) {
    app.innerHTML = `${intro()}<section class="panel"><h2>Coming soon</h2><p class="muted">Brand sign-up opens very soon. Please check back shortly.</p></section>`;
    return;
  }
  if (!window.supabase) { app.innerHTML = `<section class="panel"><p class="pt-msg bad">Couldn't load the sign-in system. Check your internet and refresh the page.</p></section>`; return; }
  S.sb = window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseKey);
  S.sb.auth.onAuthStateChange((ev, session) => {
    S.user = session ? session.user : null;
    if (ev === "PASSWORD_RECOVERY") S.view = "newpass";
    setTimeout(load, 0); // don't call the database from inside this callback
  });
}

async function load() {
  renderNav();
  if (!S.user) { S.brand = null; return render(); }
  const sb = S.sb;
  const [b, a] = await Promise.all([sb.from("partner_brands").select("*").eq("owner", S.user.id).maybeSingle(), sb.rpc("is_admin")]);
  if (b.error) { app.innerHTML = `<section class="panel"><p class="pt-msg bad">${esc(friendly(b.error))}</p></section>`; return; }
  S.brand = b.data; S.admin = !!a.data;
  if (S.brand) {
    const p = await sb.from("partner_products").select("*").eq("brand_id", S.brand.id).order("created_at", { ascending: false });
    S.products = p.data || [];
    const o = await sb.from("order_requests").select("*").eq("brand_id", S.brand.id).order("created_at", { ascending: false }).limit(50);
    S.orders = o.error ? null : o.data || [];
  } else { S.products = []; S.orders = []; }
  render();
}

function renderNav() {
  $("#pt-nav").innerHTML = S.user
    ? `<span class="muted small hide-sm">${esc(S.user.email)}</span><button class="btn small" data-act="logout">Log out</button>`
    : `<a class="btn small" href="./">Open Dhoondo</a>`;
}

/* ---------------- views ---------------- */
function intro() {
  return `<section class="pt-hero"><h1>Sell to every Dhoondo shopper</h1>
    <p>List your brand on Dhoondo, like restaurants list on Foodpanda. Shoppers search every Pakistani brand in one place, find your products, and buy on your own website. Listing is free.</p></section>
    <div class="pt-steps">
      <div><b>1. Sign up</b><span class="muted small">Make an account and tell us about your brand.</span></div>
      <div><b>2. Add products</b><span class="muted small">Add them one by one, or let Dhoondo copy them from your online shop with your permission.</span></div>
      <div><b>3. Go live</b><span class="muted small">Once we approve your brand, your products show in Dhoondo's search.</span></div>
    </div>`;
}

function render() {
  if (S.view === "newpass" && S.user) return (app.innerHTML = newPassView());
  if (!S.user) return (app.innerHTML = intro() + authView());
  if (S.admin && !S.brand) return (app.innerHTML = ownerLink());
  if (!S.brand || S.view === "brandform") return (app.innerHTML = (S.brand ? "" : intro()) + brandForm(S.brand));
  if (S.view === "product") return (app.innerHTML = productForm(S.edit));
  app.innerHTML = dashboard() + (S.admin ? ownerLink() : "");
}

function authView() {
  const up = S.authTab === "signup", reset = S.authTab === "reset";
  return `<section class="panel">
    <div class="pt-tabs"><button class="chip${up ? " on" : ""}" data-tab="signup">Sign up</button><button class="chip${S.authTab === "login" ? " on" : ""}" data-tab="login">Log in</button></div>
    ${S.note ? `<p class="pt-msg">${esc(S.note)}</p>` : ""}
    <form class="pt-form" data-form="${reset ? "reset" : up ? "signup" : "login"}">
      <label>Email<input name="email" type="email" autocomplete="email" required></label>
      ${reset ? "" : `<label>Password<input name="password" type="password" minlength="8" autocomplete="${up ? "new-password" : "current-password"}" required>${up ? `<span class="hint">At least 8 characters.</span>` : ""}</label>`}
      <button class="btn primary lg">${reset ? "Send reset link" : up ? "Create my account" : "Log in"}</button>
      ${up ? "" : reset ? `<button type="button" class="btn" data-tab="login">Back to log in</button>` : `<button type="button" class="btn" data-tab="reset">Forgot password?</button>`}
    </form></section>`;
}

function newPassView() {
  return `<section class="panel"><h2>Choose a new password</h2><form class="pt-form" data-form="newpass">
    <label>New password<input name="password" type="password" minlength="8" autocomplete="new-password" required></label>
    <button class="btn primary lg">Save password</button></form></section>`;
}

function brandForm(b) {
  const types = (b?.types || "").split(/\s+/);
  return `<section class="panel"><h2>${b ? "Brand details" : "Tell us about your brand"}</h2>
    <form class="pt-form" data-form="brand">
      <div class="row">
        <label>Brand name<input name="name" required maxlength="80" value="${esc(b?.name)}"></label>
        <label>Brand website<input name="website" placeholder="www.yourbrand.pk" value="${esc(b?.website)}"></label>
      </div>
      ${b ? "" : `<label>Short link name<input name="slug" required pattern="[a-z0-9-]{2,40}" placeholder="yourbrand"><span class="hint">Small letters, numbers and dashes. Shown to Dhoondo, not to shoppers.</span></label>`}
      <div><p class="lbl">What do you sell?</p><div class="pt-types">${TYPES.map(t => `<label><input type="checkbox" name="types" value="${t}"${types.includes(t) ? " checked" : ""}>${t}</label>`).join("")}</div></div>
      <div class="row">
        <label>Your name<input name="contact_name" required value="${esc(b?.contact_name)}"></label>
        <label>Phone or WhatsApp<input name="phone" type="tel" required value="${esc(b?.phone)}"></label>
        <label>City<input name="city" value="${esc(b?.city)}"></label>
      </div>
      <p class="hint">Your name and phone number are only seen by the Dhoondo team, never by shoppers.</p>
      ${b ? "" : `<label class="check"><input type="checkbox" name="terms" required><span>I work for this brand and can list its products. The product names, prices, photos and links I add are correct, and Dhoondo may show them in its app and link shoppers to our website.</span></label>`}
      <div class="row"><button class="btn primary lg">${b ? "Save details" : "Send for approval"}</button>${b ? `<button type="button" class="btn lg" data-act="back">Cancel</button>` : ""}</div>
    </form></section>`;
}

function statusMsg(b) {
  if (b.status === "approved") return `<p class="pt-msg good"><b>Your brand is live.</b> Your products show in Dhoondo's search.</p>`;
  if (b.status === "rejected") return `<p class="pt-msg bad"><b>Your brand wasn't approved.</b> Please contact the Dhoondo team for details.</p>`;
  return `<p class="pt-msg warn"><b>Waiting for approval.</b> You can add products now. They show in Dhoondo once the team approves your brand, usually within 2 working days.</p>`;
}

function dashboard() {
  const b = S.brand, P = S.products;
  const list = P.length ? P.map(p => `<div class="pt-item">
      ${p.image_url ? `<img src="${esc(p.image_url)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : `<span class="ph"></span>`}
      <div><div class="t">${esc(p.title)}${p.source === "feed" ? `<span class="pt-badge">from your shop</span>` : ""}${p.hidden ? `<span class="pt-badge">hidden</span>` : ""}${!p.active ? `<span class="pt-badge">no longer in your shop</span>` : ""}${!p.in_stock ? `<span class="pt-badge">sold out</span>` : ""}</div>
        <div class="s">${esc(p.category)} · ${p.sale_price != null && p.sale_price < p.price ? `<s>${fmt(p.price)}</s> ${fmt(p.sale_price)}` : fmt(p.price)}</div></div>
      <div class="a">${p.source === "feed"
        ? `<button class="btn small" data-act="hide" data-id="${p.id}">${p.hidden ? "Show" : "Hide"}</button>`
        : `<button class="btn small" data-act="edit" data-id="${p.id}">Edit</button><button class="btn small" data-act="hide" data-id="${p.id}">${p.hidden ? "Show" : "Hide"}</button><button class="btn small" data-act="del" data-id="${p.id}">Delete</button>`}</div>
    </div>`).join("") : `<p class="muted">No products yet. Add your first one, or switch on automatic import below.</p>`;
  return `<section class="panel"><div class="pt-head"><h2>${esc(b.name)} <span class="pt-badge ${b.status}">${b.status === "approved" ? "Live" : b.status === "rejected" ? "Not approved" : "Waiting for approval"}</span></h2>
      <button class="btn small" data-act="brandform">Edit brand details</button></div>${statusMsg(b)}</section>
    <section class="panel"><div class="pt-head"><h2>Your products (${P.length})</h2><button class="btn primary" data-act="add">+ Add a product</button></div>
      <div class="pt-list">${list}</div></section>
    ${feedPanel(b)}
    ${ordersPanel(b)}
    ${botPanel(b)}`;
}

// Orders Dhoondo sends the brand: a WhatsApp number for orders, and the order requests shoppers made.
function ordersPanel(b) {
  const O = S.orders, status = { sent: "New", confirmed: "Confirmed", delivered: "Delivered", cancelled: "Cancelled" };
  const list = O === null ? `<p class="pt-msg warn">The order list isn't switched on yet. Ask the Dhoondo team to re-run supabase/schema.sql.</p>`
    : O.length ? O.map(o => `<div class="pt-item"><div><div class="t">${esc(o.ref)} · ${o.channel === "whatsapp" ? "WhatsApp" : "your website"} <span class="pt-badge">${status[o.status] || esc(o.status)}</span></div>
        <div class="s">${when(o.created_at)} · ${(o.items || []).map(i => `${i.qty} × ${esc(i.name)}${i.size ? " (" + esc(i.size) + ")" : ""}`).join(", ")} · about ${fmt(o.total)}</div></div>
        <div class="a">${o.status === "sent" ? `<button class="btn small" data-act="ostatus" data-id="${o.id}" data-s="confirmed">Confirmed</button><button class="btn small" data-act="ostatus" data-id="${o.id}" data-s="cancelled">Cancelled</button>`
          : o.status === "confirmed" ? `<button class="btn small" data-act="ostatus" data-id="${o.id}" data-s="delivered">Delivered</button>` : ""}</div></div>`).join("")
    : `<p class="muted">No orders yet. When shoppers order your products through Dhoondo, they're listed here.</p>`;
  return `<section class="panel"><h2>Orders from Dhoondo</h2>
    <p class="muted">Shoppers order your products on your website, or on WhatsApp if you add a number below. You handle the price, delivery, payment and returns as usual.</p>
    <form class="pt-form" data-form="orders">
      <label>WhatsApp number for orders<input name="order_whatsapp" type="tel" placeholder="+92 300 1234567" value="${esc(b.order_whatsapp)}"><span class="hint">Optional. Shoppers see this number and can send you their order on WhatsApp. Leave it empty to send shoppers only to your website.</span></label>
      <div class="row"><button class="btn primary">Save</button></div>
    </form>
    <div class="pt-list">${list}</div></section>`;
}

// The brand's own sales assistant inside the Dhoondo app. It recommends this brand's products to each shopper
// from what that shopper has liked before, and answers with the brand's own words below.
function botPanel(b) {
  const on = b.bot_on !== false, name = b.bot_name || b.name + " Dhoondu", colour = /^#[0-9a-f]{6}$/i.test(b.bot_colour || "") ? b.bot_colour : "#367dd9";
  return `<section class="panel"><h2>Your salesman</h2>
    <p class="muted">Shoppers meet your own salesman, Dhoondo's character Dhoondu dressed in your brand colour with your name badge, on your brand page and product pages. He suggests your products to each shopper based on what they've liked, saved and searched before, shows your sales, and uses the words you write here.</p>
    <div class="pt-salesman"><span class="pt-sm-art">${salesmanArt(b, colour)}</span><span class="muted">How shoppers see him</span></div>
    <form class="pt-form" data-form="bot">
      <label class="check"><input type="checkbox" name="bot_on"${on ? " checked" : ""}><span>Show my salesman in Dhoondo</span></label>
      <label>Salesman's name<input name="bot_name" maxlength="40" placeholder="${esc(b.name)} Dhoondu" value="${esc(b.bot_name)}"></label>
      <label>Brand colour<input type="color" name="bot_colour" value="${colour}"><span class="hint">His body takes this colour. Very dark or very light colours are softened so his face stays clear.</span></label>
      <label>Greeting<input name="bot_greeting" maxlength="200" placeholder="Hi! I'm ${esc(name)}. Let me help you find your perfect outfit." value="${esc(b.bot_greeting)}"></label>
      <label>About your brand<textarea name="bot_pitch" rows="3" maxlength="400" placeholder="What makes you special: fabrics, free delivery, exchange policy, new collections…">${esc(b.bot_pitch)}</textarea><span class="hint">Shown when a shopper taps “About the brand”. Only write what's true; shoppers will rely on it.</span></label>
      <div class="row"><button class="btn primary lg">Save salesman</button></div>
    </form></section>`;
}
// Preview of the salesman, drawn by the same code the shopper app uses (js/mascot.js).
function salesmanArt(b, colour) {
  return typeof mascot === "function" ? mascot({ brand: { id: b.slug || b.name, name: b.name, partner: true, bot: { colour } } }) : "";
}

function feedState(b) {
  if (!b.feed_permission) return `<p class="pt-msg">Automatic import is <b>off</b>.</p>`;
  if (!b.feed_enabled) return `<p class="pt-msg warn">Thanks, permission given ${b.feed_permission_by ? "by " + esc(b.feed_permission_by) + " " : ""}on ${when(b.feed_permission_at)}. The Dhoondo team will check your shop and switch the import on.</p>`;
  return `<p class="pt-msg good"><b>Automatic import is on.</b> Dhoondo updates your products once a day.${b.feed_last_run ? ` Last update ${when(b.feed_last_run)}: ${esc(b.feed_last_result || "")}` : " The first update runs within a day."}</p>`;
}

function feedPanel(b) {
  return `<section class="panel"><h2>Automatic import from your online shop</h2>
    <p class="muted">If your website runs on Shopify, Dhoondo can copy your product names, prices, photos and links from it every day, so you don't have to add them by hand. New products appear and sold-out ones update by themselves. We only do this with your permission, and you can switch it off at any time.</p>
    ${feedState(b)}
    <form class="pt-form" data-form="feed">
      <label>Your shop's website address<input name="feed_url" placeholder="www.yourbrand.pk" value="${esc(b.feed_url || b.website)}"></label>
      <label class="check"><input type="checkbox" name="feed_permission"${b.feed_permission ? " checked" : ""}><span>I am allowed to decide this for ${esc(b.name)}, and I give Dhoondo permission to copy our product names, prices, photos and links from this website and show them in the Dhoondo app, linking shoppers to our website. We can take this permission back by unticking this box.</span></label>
      <label>Your full name (the person giving permission)<input name="feed_permission_by" value="${esc(b.feed_permission_by || b.contact_name)}"></label>
      <button class="btn primary">Save</button>
    </form></section>`;
}

function productForm(p) {
  return `<section class="panel"><h2>${p ? "Edit product" : "Add a product"}</h2>
    <form class="pt-form" data-form="product">
      <label>Product name<input name="title" required maxlength="140" value="${esc(p?.title)}" placeholder="e.g. Black Embroidered Lawn Kurta"></label>
      <div class="row">
        <label>Category<select name="category" required>${CATEGORIES.map(c => `<option${p?.category === c ? " selected" : ""}>${c}</option>`).join("")}</select></label>
        <label>Price (Rs)<input name="price" type="number" min="0" step="1" required value="${esc(p?.price)}"></label>
        <label>Sale price (Rs)<input name="sale_price" type="number" min="0" step="1" value="${esc(p?.sale_price)}"><span class="hint">Only if it's on sale.</span></label>
      </div>
      <div class="row" style="align-items:end">
        <label>Photo<input name="photo" type="file" accept="image/jpeg,image/png,image/webp"><span class="hint">A clear photo of the product. JPG, PNG or WebP.</span></label>
        <img class="pt-preview" id="pt-prev" alt="" ${p?.image_url ? `src="${esc(p.image_url)}"` : "hidden"}>
      </div>
      <input type="hidden" name="image_url" value="${esc(p?.image_url)}">
      <label>Link to this product on your website<input name="product_url" value="${esc(p?.product_url)}" placeholder="https://www.yourbrand.pk/products/..."><span class="hint">Shoppers tap "Buy" in Dhoondo and land on this page.</span></label>
      <label>Search words<textarea name="tags" placeholder="black, lawn, embroidered, kurta, summer, 2 piece">${esc(p?.tags)}</textarea><span class="hint">Colours, fabric and words shoppers might type. Separate them with commas.</span></label>
      <label class="check"><input type="checkbox" name="in_stock"${!p || p.in_stock ? " checked" : ""}><span>In stock</span></label>
      <div class="row"><button class="btn primary lg">${p ? "Save changes" : "Add product"}</button><button type="button" class="btn lg" data-act="back">Cancel</button></div>
    </form></section>`;
}

function ownerLink() {
  return `<section class="panel"><h2>You're the Dhoondo owner</h2><p class="muted">Brand approvals, featured products and app numbers are in the owner area.</p>
    <a class="btn primary" href="owner.html">Open the owner area</a></section>`;
}

/* ---------------- photos: shrink before upload ---------------- */
function shrink(file) {
  return new Promise((res, rej) => {
    if (!file || !/^image\//.test(file.type)) return rej(new Error("That file isn't a picture. Choose a JPG, PNG or WebP photo."));
    const url = URL.createObjectURL(file), im = new Image();
    im.onload = () => {
      const max = 1400, k = Math.min(1, max / Math.max(im.width, im.height)), c = document.createElement("canvas");
      c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
      c.getContext("2d").drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
      c.toBlob(b => b ? res(b) : rej(new Error("Couldn't read that picture.")), "image/jpeg", 0.85);
    };
    im.onerror = () => { URL.revokeObjectURL(url); rej(new Error("Couldn't open that picture. Try another photo.")); };
    im.src = url;
  });
}

/* ---------------- events ---------------- */
document.addEventListener("click", async e => {
  const t = e.target.closest("[data-tab],[data-act]"); if (!t) return;
  if (t.dataset.tab) { e.preventDefault(); S.authTab = t.dataset.tab; S.note = ""; return render(); }
  const act = t.dataset.act, id = t.dataset.id, sb = S.sb;
  if (act === "logout") { await sb.auth.signOut(); S.view = "dash"; return; }
  if (act === "back") { S.view = "dash"; S.edit = null; return render(); }
  if (act === "brandform") { S.view = "brandform"; return render(); }
  if (act === "add") { S.view = "product"; S.edit = null; render(); return scrollTo(0, 0); }
  if (act === "edit") { S.view = "product"; S.edit = S.products.find(p => p.id === id); render(); return scrollTo(0, 0); }
  if (act === "hide") {
    const p = S.products.find(x => x.id === id), r = await sb.from("partner_products").update({ hidden: !p.hidden }).eq("id", id);
    if (r.error) return toast(friendly(r.error)); toast(p.hidden ? "It shows in Dhoondo again." : "Hidden from Dhoondo."); return load();
  }
  if (act === "ostatus") {
    const r = await sb.from("order_requests").update({ status: t.dataset.s }).eq("id", id);
    if (r.error) return toast(friendly(r.error)); toast("Order updated."); return load();
  }
  if (act === "del") {
    if (t.dataset.sure !== "1") { t.dataset.sure = "1"; t.textContent = "Tap again to delete"; return; }
    const r = await sb.from("partner_products").delete().eq("id", id);
    if (r.error) return toast(friendly(r.error)); toast("Product deleted."); return load();
  }
});

// Live preview while the brand picks its salesman's colour.
document.addEventListener("input", e => {
  if (e.target.name !== "bot_colour" || !S.brand) return;
  const art = $(".pt-sm-art"); if (art) art.innerHTML = salesmanArt(S.brand, e.target.value);
});

document.addEventListener("change", e => {
  if (e.target.name !== "photo") return;
  const f = e.target.files[0], prev = $("#pt-prev"); if (!f || !prev) return;
  prev.src = URL.createObjectURL(f); prev.hidden = false;
});

document.addEventListener("submit", async e => {
  const f = e.target.closest("form[data-form]"); if (!f) return;
  e.preventDefault();
  const kind = f.dataset.form, d = new FormData(f), btn = f.querySelector("button:not([type=button])"), sb = S.sb;
  busy(btn, true);
  try {
    if (kind === "signup") {
      const r = await sb.auth.signUp({ email: d.get("email").trim(), password: d.get("password"), options: { emailRedirectTo: location.origin + location.pathname } });
      if (r.error) throw r.error;
      if (!r.data.session) { S.note = "Almost done! We sent you an email. Open the link in it to confirm your account, then come back and log in."; S.authTab = "login"; render(); }
    } else if (kind === "login") {
      const r = await sb.auth.signInWithPassword({ email: d.get("email").trim(), password: d.get("password") });
      if (r.error) throw r.error;
    } else if (kind === "reset") {
      const r = await sb.auth.resetPasswordForEmail(d.get("email").trim(), { redirectTo: location.origin + location.pathname });
      if (r.error) throw r.error;
      S.note = "If that email has an account, we've sent it a link to choose a new password."; S.authTab = "login"; render();
    } else if (kind === "newpass") {
      const r = await sb.auth.updateUser({ password: d.get("password") });
      if (r.error) throw r.error;
      S.view = "dash"; toast("Password saved."); await load();
    } else if (kind === "brand") {
      const web = cleanUrl(d.get("website"));
      if (web === null) throw new Error("That website address doesn't look right. Try something like www.yourbrand.pk");
      const row = { name: d.get("name").trim(), website: web, types: d.getAll("types").join(" "), contact_name: d.get("contact_name").trim(), phone: d.get("phone").trim(), city: (d.get("city") || "").trim() };
      if (S.brand) {
        const r = await sb.from("partner_brands").update(row).eq("id", S.brand.id); if (r.error) throw r.error;
        toast("Details saved.");
      } else {
        row.slug = slugify(d.get("slug") || row.name); row.agreed_terms_at = new Date().toISOString(); row.feed_url = web;
        const r = await sb.from("partner_brands").insert(row); if (r.error) throw r.error;
        toast("Thanks! Your brand is waiting for approval. Add your products now.");
      }
      S.view = "dash"; await load();
    } else if (kind === "orders") {
      const n = (d.get("order_whatsapp") || "").trim();
      if (n && !/^\+?[0-9 -]{10,20}$/.test(n)) throw new Error("Enter the WhatsApp number with digits only, like +92 300 1234567.");
      const r = await sb.from("partner_brands").update({ order_whatsapp: n || null }).eq("id", S.brand.id);
      if (r.error) throw r.error;
      toast("Order settings saved."); await load();
    } else if (kind === "bot") {
      const t = k => (d.get(k) || "").trim() || null;
      const r = await sb.from("partner_brands").update({ bot_on: d.get("bot_on") === "on", bot_name: t("bot_name"), bot_colour: /^#[0-9a-f]{6}$/i.test(d.get("bot_colour") || "") ? d.get("bot_colour") : null, bot_greeting: t("bot_greeting"), bot_pitch: t("bot_pitch") }).eq("id", S.brand.id);
      if (r.error) throw r.error;
      toast("Salesman saved."); await load();
    } else if (kind === "feed") {
      const url = cleanUrl(d.get("feed_url")), perm = d.get("feed_permission") === "on", by = (d.get("feed_permission_by") || "").trim();
      if (url === null || (perm && !url)) throw new Error("Please enter your shop's website address, like www.yourbrand.pk");
      if (perm && by.length < 3) throw new Error("Please write your full name so we know who gave permission.");
      const r = await sb.from("partner_brands").update({ feed_url: url, feed_permission: perm, feed_permission_by: perm ? by : null }).eq("id", S.brand.id);
      if (r.error) throw r.error;
      toast(perm ? "Saved. The Dhoondo team will switch the import on after a quick check." : "Automatic import is off."); await load();
    } else if (kind === "product") {
      const price = Math.round(+d.get("price")), sale = d.get("sale_price") === "" ? null : Math.round(+d.get("sale_price"));
      if (sale != null && sale >= price) throw new Error("The sale price should be lower than the normal price.");
      const link = cleanUrl(d.get("product_url")); if (link === null) throw new Error("That product link doesn't look right. Copy it from your website's address bar.");
      let image = d.get("image_url") || null; const file = d.get("photo");
      if (file && file.size) {
        const blob = await shrink(file), path = `${S.brand.id}/${Date.now()}-${Math.random().toString(36).slice(2, 7)}.jpg`;
        const up = await sb.storage.from("product-images").upload(path, blob, { contentType: "image/jpeg" }); if (up.error) throw up.error;
        image = sb.storage.from("product-images").getPublicUrl(path).data.publicUrl;
      }
      const row = { title: d.get("title").trim(), category: d.get("category"), price, sale_price: sale, image_url: image, product_url: link || null, tags: (d.get("tags") || "").trim(), in_stock: d.get("in_stock") === "on" };
      const r = S.edit ? await sb.from("partner_products").update(row).eq("id", S.edit.id) : await sb.from("partner_products").insert({ ...row, brand_id: S.brand.id, source: "manual" });
      if (r.error) throw r.error;
      toast(S.edit ? "Saved." : "Product added."); S.view = "dash"; S.edit = null; await load();
    }
  } catch (err) { toast(friendly(err)); }
  busy(btn, false);
});

start();
