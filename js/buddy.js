// Dhoondu's chat: tap Dhoondu and it suggests products from what this shopper has liked before.
// Everything runs on this device, with no server and no cost: it learns from the profile's wishlist,
// cart, orders, the products they open, the brands they follow and the searches they type.
// While they shop, Dhoondu also notices what they like and offers more of it (a "nudge").
"use strict";

const Buddy = (() => {
  const W = { wish: 5, cart: 4, order: 6, view: 1.2, search: 2.5, follow: 2 };
  const cap = s => s ? s[0].toUpperCase() + s.slice(1) : s;
  const fmtP = n => typeof fmt === "function" ? fmt(n) : "Rs " + n;

  // The kind of product, like "sweater" or "jhumka", from the product types list (js/types.js).
  const kindCache = {};
  function kindOf(p) {
    if (kindCache[p.id] !== undefined) return kindCache[p.id];
    const name = p.name.toLowerCase(); let best = null, len = 0;
    for (const t of TYPES) for (const term of t.terms) if (term.length > len && re(term).test(name)) { best = t.name.toLowerCase(); len = term.length; }
    return kindCache[p.id] = best || artType(p.name, p.category);
  }

  // What this shopper likes, built fresh each time from their profile.
  function taste() {
    const me = Store.me(), t = { kind: {}, brand: {}, colour: {}, cat: {}, prices: [], signals: 0, seen: new Set(), owned: new Set(), why: {} };
    if (!me) return t;
    const add = (p, w, how) => {
      if (!p) return; t.signals += w;
      const k = kindOf(p);
      t.kind[k] = (t.kind[k] || 0) + w; t.brand[p.brand] = (t.brand[p.brand] || 0) + w; t.cat[p.category] = (t.cat[p.category] || 0) + w;
      p.colours.forEach(c => t.colour[c] = (t.colour[c] || 0) + w / p.colours.length);
      for (let i = 0; i < Math.round(w); i++) t.prices.push(p.price);
      // Remember the strongest reason for each kind and brand, to explain the picks.
      if (!t.why["k:" + k] || t.why["k:" + k].w < w) t.why["k:" + k] = { w, how, p };
      if (!t.why["b:" + p.brand] || t.why["b:" + p.brand].w < w) t.why["b:" + p.brand] = { w, how, p };
    };
    me.wishlist.forEach(id => { add(items[id], W.wish, "saved"); t.owned.add(id); });
    me.cart.forEach(c => { add(items[c.pid ?? c.id], W.cart, "added to your cart"); t.owned.add(c.pid ?? c.id); });
    (me.orders || []).forEach(o => (o.items || []).forEach(c => { add(items[c.pid ?? c.id], W.order, "bought"); t.owned.add(c.pid ?? c.id); }));
    Object.entries(me.views || {}).forEach(([id, n]) => { add(items[id], W.view * Math.min(4, n), "looked at"); t.seen.add(+id); });
    (me.searches || []).slice(-15).forEach((s, i, all) => {
      const fresh = 0.5 + (i + 1) / all.length / 2; // newer searches count more
      search(s, { category: "All", brand: "", maxPrice: 1e9, saleOnly: false, sort: "best" }).exact.slice(0, 6).forEach(p => add(p, W.search * fresh / 3, "searched for “" + s + "”"));
    });
    me.following.forEach(b => t.brand[b] = (t.brand[b] || 0) + W.follow);
    return t;
  }
  const typical = t => { if (!t.prices.length) return null; const s = [...t.prices].sort((a, b) => a - b); return s[Math.floor(s.length / 2)]; };

  // How well one product fits the shopper's taste, and the main reason why.
  function fit(p, t, mid) {
    const k = kindOf(p), parts = [
      [(t.kind[k] || 0) * 1.6, "k:" + k], [(t.brand[p.brand] || 0) * 0.9, "b:" + p.brand],
      [p.colours.reduce((s, c) => s + (t.colour[c] || 0), 0) * 0.8, "c"], [(t.cat[p.category] || 0) * 0.5, "cat"],
    ];
    let s = parts.reduce((a, x) => a + x[0], 0);
    if (mid) { const r = priceOf(p) / mid; s *= r > 2.2 ? 0.55 : r > 1.6 ? 0.8 : r < 0.35 ? 0.8 : 1.1; }
    if (saleFor(p)) s *= 1.12;
    if (t.seen.has(p.id)) s *= 0.75; // already opened: still fine, but show new things first
    s += trend(p) / 4000; // small nudge towards popular items, so ties look sensible
    return { s, top: parts.sort((a, b) => b[0] - a[0])[0][1] };
  }
  function reason(p, top, t) {
    if (top.startsWith("k:") && t.why[top]) { const w = t.why[top]; return w.p.id === p.id ? "Back in your favourites" : `Because you ${w.how} ${w.how.startsWith("searched") ? "" : "a " + kindOf(w.p)}`.trim(); }
    if (top.startsWith("b:")) { const me = Store.me(); return me && me.following.includes(p.brand) ? `From ${brandById[p.brand].name}, a brand you follow` : `You like ${brandById[p.brand].name}`; }
    if (top === "c") { const c = p.colours.slice().sort((a, b) => (t.colour[b] || 0) - (t.colour[a] || 0))[0]; return c ? `${cap(c)}, a colour you like` : "Your style"; }
    return /^(Men|Women|Kids)$/.test(p.category) ? `More ${p.category.toLowerCase()}'s picks for you` : `More ${p.category.toLowerCase()} for you`;
  }

  // The best picks right now. opts: pool (products to choose from), max (price), sale, notColours, exclude (ids), n.
  function picks(opts = {}) {
    const t = taste(), mid = typical(t), n = opts.n || 6;
    let pool = (opts.pool || items).filter(p => !t.owned.has(p.id) && !(opts.exclude && opts.exclude.has(p.id)));
    if (opts.max) pool = pool.filter(p => priceOf(p) <= opts.max);
    if (opts.sale) pool = pool.filter(p => saleFor(p));
    if (opts.notColours) pool = pool.filter(p => !p.colours.length || p.colours.every(c => !opts.notColours.includes(c)));
    if (opts.surprise) pool = pool.filter(p => !(t.cat[p.category] > 0)).concat(pool).slice(0, 400);
    const scored = pool.map(p => ({ p, ...fit(p, t, mid) }));
    if (opts.surprise) scored.forEach(x => x.s = Math.random() * 10 + x.s * 0.2);
    scored.sort((a, b) => b.s - a.s);
    // Mix brands: at most two from the same brand in one go.
    const out = [], per = {}, mixed = new Set(pool.map(p => p.brand)).size > 2;
    for (const x of scored) { if (mixed && (per[x.p.brand] || 0) >= 2) continue; per[x.p.brand] = (per[x.p.brand] || 0) + 1; out.push({ p: x.p, why: t.signals ? reason(x.p, x.top, t) : "Popular right now" }); if (out.length >= n) break; }
    return { list: out, t, mid };
  }

  /* ---------- chat panel ---------- */
  let box, log, state = { shown: new Set(), last: {} }, nudgeAt = 0, lastNudgePid = null;
  function build() {
    if (box) return;
    box = document.createElement("section");
    box.id = "dh-chat"; box.hidden = true; box.setAttribute("aria-label", "Chat with Dhoondu"); box.setAttribute("role", "dialog");
    box.innerHTML = `<header><span class="dc-face"></span><div><b class="dc-name"></b><span class="dc-sub"></span></div><button type="button" class="dc-x" data-bact="close" aria-label="Close chat">×</button></header>
      <div class="dc-log" aria-live="polite"></div>
      <div class="dc-chips" role="group" aria-label="Quick replies"></div>
      <form class="dc-form"><input type="text" placeholder="Ask Dhoondu… e.g. “something for a wedding”" aria-label="Ask Dhoondu" autocomplete="off" maxlength="120"><button class="btn primary small" type="submit">Send</button></form>`;
    document.body.appendChild(box);
    log = box.querySelector(".dc-log");
    box.addEventListener("click", e => {
      const b = e.target.closest("[data-bact]"); if (b) { e.preventDefault(); act(b.dataset.bact, b.dataset.v); return; }
      if (e.target.closest("a[href^='#product-']") && matchMedia("(max-width: 700px)").matches) close();
    });
    box.querySelector("form").addEventListener("submit", e => { e.preventDefault(); const i = e.target.querySelector("input"), q = i.value.trim(); if (!q) return; i.value = ""; ask(q); });
    document.addEventListener("keydown", e => { if (e.key === "Escape" && !box.hidden) close(); });
  }
  // Brand salesperson mode: a brand's own assistant (partner brands set it up in the partner portal),
  // or, for brands that haven't, Dhoondu showing that brand's products. Only partner brands get their own named bot,
  // so Dhoondo never pretends to speak for a brand that hasn't joined.
  const botOf = id => { const b = brandById[id]; if (!b) return null; const o = b.bot && b.bot.on !== false && b.partner ? b.bot : null;
    return { b, own: !!o, name: salesmanName(b), greeting: o && o.greeting, pitch: o && o.pitch }; };
  // In a brand's chat the brand's own salesman (Dhoondu in the brand's colours) talks; elsewhere it's blue Dhoondu.
  const avatar = () => state.brand ? mascot({ brand: state.brand.b }) : mascot();
  const BRAND_CHIPS = [["best", "Best for me"], ["sale", "On sale"], ["cheaper", "Cheaper"], ["colours", "Other colours"], ["about", "About the brand"]];
  const CHIPS = [["more", "More like this"], ["cheaper", "Cheaper"], ["sale", "On sale"], ["colours", "Other colours"], ["surprise", "Surprise me"], ["sales", "Today's sales"]];
  function chips(list = CHIPS) { box.querySelector(".dc-chips").innerHTML = list.map(([v, l]) => `<button type="button" class="pill" data-bact="${v}">${l}</button>`).join(""); }
  function you(text) { log.insertAdjacentHTML("beforeend", `<div class="dc-msg me">${esc(text)}</div>`); scroll(); }
  function says(text, list, clip) {
    const cards = list && list.length ? `<div class="dc-cards">${list.map(({ p, why }) => { const s = saleFor(p); return `<a class="dc-card" href="#product-${p.id}"><span class="dc-pic">${pic(p)}</span><span class="dc-why">${esc(why)}</span><b>${esc(p.name)}</b><span class="muted">${esc(brandById[p.brand].name)}</span><span class="price">${fmtP(priceOf(p))}${s ? ` <s>${fmtP(p.price)}</s>` : ""}</span></a>`; }).join("")}</div>` : "";
    log.insertAdjacentHTML("beforeend", `<div class="dc-msg bot"><span class="dc-mini">${avatar()}</span><div><p>${esc(text)}</p>${cards}</div></div>`);
    if (list) list.forEach(x => state.shown.add(x.p.id));
    scroll(); talk(text, clip);
  }
  // Dhoondu's voice: lines with a recording use it, others are read by the device voice (like the rest of the app).
  function talk(text, clip) { if (typeof Voice !== "undefined") { Voice.sfx("pop"); Voice.say(text, { clip: clip || "", bubble: false }); } }
  const scroll = () => requestAnimationFrame(() => log.scrollTop = log.scrollHeight);

  function show(opts, intro, clip) {
    state.last = opts;
    const r = picks({ ...opts, exclude: state.shown });
    if (!r.list.length) {
      if (opts.pool && !opts.pool.length) return says("Nothing here yet. Try another word!");
      state.shown.clear();
      const again = picks(opts);
      if (!again.list.length) { says("Hmm, I couldn't find anything for that. Try “Surprise me” or type what you want!", null, "notfound"); return; }
      says("That's everything for now! Here are your best picks again:", again.list); return;
    }
    says(intro(r), r.list, clip);
  }

  function open(first) {
    build();
    if (!box.hidden && !first) { box.querySelector("input").focus(); return; }
    box.hidden = false; box.classList.remove("show"); void box.offsetWidth; box.classList.add("show");
    document.body.classList.add("dc-open");
    const me = Store.me(), t = taste(), name = me && !me.guest ? me.name.split(" ")[0] : "";
    log.innerHTML = ""; state.shown.clear();
    state.brand = first && first.brand ? botOf(first.brand) : null;
    head();
    if (state.brand) return brandHello(name);
    chips();
    if (first && first.pid != null) { similar(items[first.pid], first.how); return; }
    if (!t.signals) { show({}, () => `Hi${name ? " " + name : ""}! I don't know your style yet, so here's what's popular. Heart things you like and I'll learn!`); return; }
    const k = Object.entries(t.kind).sort((a, b) => b[1] - a[1])[0], c = Object.entries(t.colour).sort((a, b) => b[1] - a[1])[0];
    show({}, r => `Hi${name ? " " + name : ""}! You seem to love ${c && c[1] > 2 ? c[0] + " " : ""}${k ? plural(k[0]) : "nice things"}${r.mid ? `, around ${fmtP(Math.round(r.mid / 100) * 100)}` : ""}. I picked these for you:`);
  }
  function head() {
    const k = state.brand;
    box.querySelector(".dc-face").innerHTML = avatar();
    box.classList.toggle("dc-brand", !!k);
    if (k) box.style.setProperty("--dc-head", brandColours(k.b).feet); else box.style.removeProperty("--dc-head");
    box.querySelector(".dc-name").textContent = k ? k.name : "Dhoondu";
    box.querySelector(".dc-sub").textContent = k ? (k.own ? `${k.b.name}'s salesman` : `Dhoondo's helper for ${k.b.name}`) : "Picks from what you like";
    box.querySelector("input").placeholder = k ? `Ask about ${k.b.name}… e.g. “black kurta”` : "Ask Dhoondu… e.g. “something for a wedding”";
  }
  const brandPool = () => items.filter(p => p.brand === state.brand.b.id);
  function brandHello(name) {
    const k = state.brand, b = k.b, pool = brandPool(), sale = allSales().find(x => x.brand === b.id);
    chips(pool.length ? BRAND_CHIPS : [["about", "About the brand"]]);
    const hi = k.greeting || `Hi${name ? " " + name : ""}! I'm ${k.name}, ${k.own ? "here to help you shop" : "your helper for"} ${b.name}.`;
    if (!pool.length) return says(`${hi} ${b.name} has no products in Dhoondo yet, but you can search their own website, ${b.domain}, from this page.`);
    show({ pool }, () => `${hi}${sale ? ` Good news, there's a sale: ${saleLine(sale)}` : ""} ${taste().signals ? "These suit your style:" : "Here are our favourites:"}`);
  }
  function about() {
    const k = state.brand, b = k.b, sale = allSales().find(x => x.brand === b.id), cats = [...new Set(brandPool().map(p => p.category))];
    says([k.pitch, cats.length ? `${b.name} in Dhoondo: ${cats.join(", ").toLowerCase()}.` : "", sale ? `Sale on now: ${saleLine(sale)}` : "", `Their website is ${b.domain}.`].filter(Boolean).join(" "));
  }
  function close() { if (!box || box.hidden) return; box.classList.remove("show"); document.body.classList.remove("dc-open"); setTimeout(() => box.hidden = true, 200); }
  const plural = w => /s$|ry$/.test(w) ? w : /(sh|ch|x)$/.test(w) ? w + "es" : w + "s";

  // Products like one the shopper just liked.
  function similar(p, how) {
    if (!p) return open();
    const k = kindOf(p), pool = items.filter(x => x.id !== p.id && (kindOf(x) === k || (x.category === p.category && x.colours.some(c => p.colours.includes(c)))));
    state.last = { pool };
    const r = picks({ pool, exclude: state.shown, n: 6 });
    says(r.list.length ? `You ${how || "liked"} the ${p.name}! Here are more like it from other brands:` : `Nice choice! I don't have more like the ${p.name} yet, but here are picks for you:`, r.list.length ? r.list : picks({ exclude: state.shown }).list);
  }

  function act(v, typed) {
    if (v === "close") return close();
    const label = (CHIPS.find(c => c[0] === v) || [])[1]; if (label && !typed) you(label);
    const t = taste(), mid = typical(t);
    if (state.brand && !label) { const l = (BRAND_CHIPS.find(c => c[0] === v) || [])[1]; if (l && !typed) you(l); }
    // In a brand's chat every chip starts again from that brand's products, so "Cheaper" after "On sale" still finds things.
    if (state.brand && v !== "about" && v !== "more") state.last = { pool: brandPool() };
    if (state.brand && v === "sale" && !brandPool().some(p => saleFor(p))) return says(`Nothing from ${state.brand.b.name} is on sale in Dhoondo right now. Follow ${state.brand.b.name} and I'll tell you when a sale starts!`);
    if (state.brand && v === "cheaper" && !brandPool().some(p => priceOf(p) <= Math.round((mid || 5000) * 0.7))) {
      const low = [...brandPool()].sort((a, b) => priceOf(a) - priceOf(b)).slice(0, 6);
      return show({ pool: low }, () => `These are ${state.brand.b.name}'s lowest prices in Dhoondo:`);
    }
    if (v === "about") return about();
    if (v === "best") return show({ pool: brandPool() }, () => "Here's what I'd pick for you:");
    if (v === "more") show(state.last, () => "Here are more you might like:");
    else if (v === "cheaper") { const top = Math.round((mid || 5000) * 0.7); show({ ...state.last, max: top }, () => `Easy on the wallet! These are all under ${fmtP(top)}:`); }
    else if (v === "sale") show({ ...state.last, sale: true }, () => "Ooh, sale time! Picks for you that are on sale right now:");
    else if (v === "colours") { const fav = Object.entries(t.colour).sort((a, b) => b[1] - a[1]).slice(0, 2).map(x => x[0]); show({ ...state.last, notColours: fav }, () => fav.length ? `Let's try something new, not ${fav.join(" or ")}:` : "Here are some fresh colours:"); }
    else if (v === "surprise") show({ surprise: true }, () => "Surprise! Something a bit different for you:");
    else if (v === "sales") { close(); if (typeof nextSale === "function") nextSale(); }
  }

  // Typed messages: "cheaper", "on sale", "more", "surprise me", or a description to search with their taste.
  function ask(q) {
    you(q);
    const s = q.toLowerCase();
    if (/^(hi|hello|hey|salam|aoa|assalam)/.test(s) && s.split(" ").length < 4) return says("Hi! Tell me what you're looking for, or tap a button below.");
    if (state.brand && /\b(about|who are you|delivery|deliver|exchange|return|refund|shipping|website|contact)\b/.test(s)) {
      if (/delivery|deliver|exchange|return|refund|shipping|contact/.test(s)) return says(`For delivery, exchanges and returns, ${state.brand.b.name}'s own website has the latest details: ${state.brand.b.domain}.`);
      return about();
    }
    if (/\b(thank|thanks|shukriya|great|nice|love it)\b/.test(s) && s.split(" ").length < 5) return says("Yay! Happy shopping! 💙");
    if (/\b(cheap|cheaper|sasta|less price|kam price|budget)\b/.test(s) && s.split(" ").length < 4) return act("cheaper", true);
    if (/\b(sale|discount|off)\b/.test(s) && s.split(" ").length < 4) return act("sale", true);
    if (/^(more|aur|show more|next)\b/.test(s)) return act("more", true);
    if (/\b(surprise|random|anything)\b/.test(s)) return act("surprise", true);
    const r = search(q, { category: "All", brand: state.brand ? state.brand.b.id : "", maxPrice: 1e9, saleOnly: false, sort: "best" }), pool = r.exact.length ? r.exact : r.related;
    rememberSearch(q);
    if (!pool.length && state.brand) return says(`I don't see “${q}” from ${state.brand.b.name} in Dhoondo yet. Try other words, or search ${state.brand.b.domain} from the brand page.`, null, "not-here");
    if (!pool.length) return says(`I don't have “${q}” here yet. Try other words, or search a brand's own website from the search page.`, null, "not-here");
    const t = taste();
    state.shown.clear();
    show({ pool }, () => `${r.exact.length ? `I found ${pool.length} for “${r.label || q}”` : `No exact match, but these are close to “${r.label || q}”`}.${t.signals ? " Your style first:" : ""}`, r.exact.length ? "" : "related");
  }

  /* ---------- learning while they shop ---------- */
  function rememberSearch(q) {
    q = q.trim().toLowerCase(); if (q.length < 3 || !Store.me()) return;
    Store.update(me => { me.searches = (me.searches || []).filter(x => x !== q); me.searches.push(q); if (me.searches.length > 30) me.searches.shift(); });
  }
  // After the shopper hearts something or adds it to the cart, Dhoondu offers more like it (at most once a minute).
  function noticed(pid, how) {
    const p = items[pid]; if (!p || (box && !box.hidden)) return;
    if (Date.now() - nudgeAt < 60000 || lastNudgePid === pid) return;
    const pool = items.filter(x => x.id !== pid && kindOf(x) === kindOf(p));
    if (!pool.length) return;
    nudgeAt = Date.now(); lastNudgePid = pid;
    const n = document.getElementById("dh-nudge") || Object.assign(document.createElement("button"), { id: "dh-nudge", type: "button" });
    if (!n.parentNode) document.body.appendChild(n);
    n.innerHTML = `<b>Dhoondu:</b> You ${how} that ${esc(kindOf(p))}! Want to see ${pool.length > 1 ? "more like it" : "one more like it"}? <span class="dc-go">Show me</span>`;
    n.onclick = () => { n.classList.remove("show"); open({ pid, how }); };
    n.classList.remove("show"); void n.offsetWidth; n.classList.add("show");
    clearTimeout(n._t); n._t = setTimeout(() => n.classList.remove("show"), 9000);
    if (typeof Voice !== "undefined") Voice.sfx("hello");
  }

  // Watch the app's own buttons (they're handled in app.js first, then here).
  document.addEventListener("click", e => {
    const t = e.target.closest("[data-act]"); if (!t || t.closest("#dh-chat")) return;
    const a = t.dataset.act, pid = t.dataset.pid !== undefined ? +t.dataset.pid : null;
    setTimeout(() => {
      const me = Store.me(); if (!me || pid == null) return;
      if (a === "wish" && me.wishlist.includes(pid)) noticed(pid, "saved");
      else if ((a === "add" || a === "add-pdp") && me.cart.some(c => (c.pid ?? c.id) === pid)) noticed(pid, "picked");
    }, 1200);
  });
  // Searches typed anywhere in the app teach Dhoondu too.
  if (typeof talkSearch === "function") { const orig = talkSearch; talkSearch = function () { rememberSearch(ui.q); return orig.apply(this, arguments); }; }

  return { open, close, picks, taste, noticed };
})();
