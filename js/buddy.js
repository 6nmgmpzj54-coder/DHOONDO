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
    box.innerHTML = `<header><span class="dc-face"></span><div><b class="dc-name"></b><span class="dc-sub"></span></div><button type="button" class="dc-spk" data-bact="voice" aria-pressed="true"></button><button type="button" class="dc-x" data-bact="close" aria-label="Close chat">×</button></header>
      <div class="dc-log" aria-live="polite"></div>
      <div class="dc-chips" role="group" aria-label="Quick replies"></div>
      <form class="dc-form"><input type="text" placeholder="Ask Dhoondu… e.g. “something for a wedding”" aria-label="Ask Dhoondu" autocomplete="off" maxlength="120"><button type="button" class="dc-mic" data-bact="mic" aria-label="Talk to me: tap and speak" title="Tap and speak" hidden>🎤</button><button class="btn primary small" type="submit">Send</button></form>`;
    document.body.appendChild(box);
    log = box.querySelector(".dc-log");
    if (Rec) box.querySelector(".dc-mic").hidden = false;
    speakerIcon();
    box.addEventListener("click", e => {
      const pl = e.target.closest(".dc-play"); if (pl) { e.preventDefault(); if (Voice.muted) { Voice.setMuted(false); speakerIcon(); } talk(pl.dataset.say, "", true); return; }
      const b = e.target.closest("[data-bact]"); if (b) { e.preventDefault(); act(b.dataset.bact, b.dataset.v); return; }
      if (e.target.closest("a[href^='#product-']") && matchMedia("(max-width: 700px)").matches) close();
      // The cart and heart buttons on the salesman's cards are handled by the app; here he reacts to them.
      const a = e.target.closest("[data-act]"); if (!a) return;
      clearTimeout(quietTimer);
      const pid = +a.dataset.pid;
      if (a.dataset.act === "add") setTimeout(() => { const me = Store.me(); if (me && me.cart.some(c => (c.pid ?? c.id) === pid)) bought(pid); }, 700);
      if (a.dataset.act === "wish") setTimeout(() => { const me = Store.me(), on = !!(me && me.wishlist.includes(pid)); a.classList.toggle("on", on); a.textContent = on ? "♥" : "♡";
        if (on && state.brand && !state.saidWish) { state.saidWish = true; says(`Saved! The ${items[pid].name} is waiting in your wishlist whenever you're ready.`); } }, 300);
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
  const BRAND_CHIPS = [["quiz", "Help me choose"], ["best", "Best for me"], ["sale", "On sale"], ["cheaper", "Cheaper"], ["colours", "Other colours"], ["about", "About the brand"]];
  const CHIPS = [["more", "More like this"], ["cheaper", "Cheaper"], ["sale", "On sale"], ["colours", "Other colours"], ["surprise", "Surprise me"], ["sales", "Today's sales"]];
  function chips(list = CHIPS) { box.querySelector(".dc-chips").innerHTML = list.map(([v, l]) => `<button type="button" class="pill" data-bact="${v}">${l}</button>`).join(""); }
  function you(text) { log.insertAdjacentHTML("beforeend", `<div class="dc-msg me">${esc(text)}</div>`); scroll(); }
  function says(text, list, clip) {
    const sell = !!state.brand;
    const cards = list && list.length ? `<div class="dc-cards">${list.map(({ p, why }) => { const s = saleFor(p); const card = `<a class="dc-card" href="#product-${p.id}"><span class="dc-pic">${pic(p)}</span><span class="dc-why">${esc(sell ? pitch(p, why) : why)}</span><b>${esc(p.name)}</b><span class="muted">${esc(brandById[p.brand].name)}</span><span class="price">${fmtP(priceOf(p))}${s ? ` <s>${fmtP(p.was || p.price)}</s>` : ""}</span></a>`;
      if (!sell) return card;
      const me = Store.me(), wished = me && me.wishlist.includes(p.id);
      return `<div class="dc-cardw">${card}<div class="dc-acts"><button type="button" class="dc-heart${wished ? " on" : ""}" data-act="wish" data-pid="${p.id}" aria-label="Save ${esc(p.name)}">${wished ? "♥" : "♡"}</button><button type="button" class="btn small primary" data-act="add" data-pid="${p.id}">${SIZES[p.category] ? "Choose size" : "Add to cart"}</button></div></div>`; }).join("")}</div>` : "";
    log.insertAdjacentHTML("beforeend", `<div class="dc-msg bot"><span class="dc-mini">${avatar()}</span><div><p>${esc(text)}<button type="button" class="dc-play" data-say="${esc(text)}" aria-label="Listen to this" title="Listen">🔊</button></p>${cards}</div></div>`);
    if (list) list.forEach(x => state.shown.add(x.p.id));
    scroll(); talk(text, clip);
  }

  /* ---------- the salesman's pitch: honest selling, only from real prices, real sales and the shopper's own taste ---------- */
  const pct = p => p.was && p.was > p.price ? Math.round((1 - p.price / p.was) * 100) : 0;
  // One short selling point for a product card.
  function pitch(p, why) {
    const s = saleFor(p);
    if (s && s.real && p.was > p.price) return `Save ${fmtP(p.was - p.price)} (${pct(p)}% off)`;
    if (s && !s.real) return `${s.percent}% off in the sale`;
    const k = kindOf(p), same = brandPool().filter(x => kindOf(x) === k);
    if (same.length > 2 && same.every(x => priceOf(x) >= priceOf(p))) return `Best price for a ${k} here`;
    return why;
  }
  // What goes with what, to put a full look together.
  const GOES_WITH = { Women: ["Jewellery", "Footwear", "Bags", "Fragrance", "Accessories"], Men: ["Footwear", "Fragrance", "Accessories"],
    Kids: ["Footwear", "Kids"], Jewellery: ["Women", "Bags", "Footwear"], Footwear: ["Bags", "Women", "Men"], Bags: ["Footwear", "Jewellery", "Women"],
    Fragrance: ["Jewellery", "Women", "Men"], Accessories: ["Women", "Footwear", "Bags"], Home: ["Home"] };
  function lookFor(p) {
    const t = taste(), mid = typical(t), out = [];
    for (const cat of GOES_WITH[p.category] || []) {
      const fromBrand = brandPool().filter(x => x.id !== p.id && x.category === cat && !out.some(o => o.p.id === x.id));
      const pool = fromBrand.length ? fromBrand : items.filter(x => x.id !== p.id && x.category === cat && isShown(x));
      const best = pool.map(x => ({ x, ...fit(x, t, mid), match: x.colours.some(c => p.colours.includes(c)) ? 1.3 : 1 })).sort((a, b) => b.s * b.match - a.s * a.match)[0];
      if (best) out.push({ p: best.x, why: best.match > 1 ? `Matches the ${p.colours.find(c => best.x.colours.includes(c))}` : fromBrand.length ? `Goes with your ${kindOf(p)}` : `From ${brandById[best.x.brand].name}` });
      if (out.length >= 3) break;
    }
    return out;
  }
  // Brand catalogue names can be codes like "EARRINGS (E2686/110)": then say the kind of thing instead.
  const nice = p => /\(|\d{3,}|\//.test(p.name) || p.name === p.name.toUpperCase() ? kindOf(p) : p.name;
  const pick1 = a => a[Math.floor(Math.random() * a.length)];
  // After showing picks, the salesman recommends his top one and says why, then offers the next step.
  function sellTop(list) {
    if (!state.brand || !list || !list.length) return;
    const { p, why } = list[0], s = saleFor(p), look = lookFor(p);
    state.top = p;
    const bits = [pick1([`My top pick for you is the ${nice(p)}.`, `If I had to choose one, it's the ${nice(p)}.`, `Have a look at the ${nice(p)}, it's a lovely one.`])];
    if (s && s.real && p.was > p.price) bits.push(`It's ${pct(p)}% off right now: ${fmtP(p.price)} instead of ${fmtP(p.was)}, so you save ${fmtP(p.was - p.price)}.`);
    else bits.push(`It's ${fmtP(priceOf(p))}.`);
    if (/^Because /.test(why)) bits.push(`I chose it ${why.charAt(0).toLowerCase() + why.slice(1)}.`);
    else if (/^You like /.test(why)) bits.push(`I chose it because you like ${why.slice(9)}.`);
    else if (/^From .*brand you follow$/.test(why)) bits.push(`It's ${why.charAt(0).toLowerCase() + why.slice(1)}.`);
    else if (/colour you like$/.test(why)) bits.push(`${why}.`);
    if (p.colours.length > 1) bits.push(`It comes in ${p.colours.slice(0, 3).join(", ")}.`);
    if (look.length) bits.push(`It looks even better with the ${nice(look[0].p)}. Shall I put the full look together?`);
    setTimeout(() => {
      says(bits.join(" "));
      chips([...(look.length ? [["look", "Complete the look"]] : []), ["add-top", "Add it to my cart"], ...BRAND_CHIPS]);
      waitForThem();
    }, 900);
  }
  // A gentle nudge if the shopper goes quiet. Once per chat, no pressure and no made-up urgency.
  let quietTimer;
  function waitForThem() {
    clearTimeout(quietTimer); if (state.nudged) return;
    quietTimer = setTimeout(() => { if (!box.hidden && state.brand && !state.nudged) { state.nudged = true; says(pick1([
      "Take your time! Tap ♡ on anything you like and it will wait for you in your wishlist. Or tell me your budget and I'll find the best match.",
      "Not quite right? Tell me the occasion, like “wedding” or “office”, and I'll find something perfect.",
    ])); } }, 30000);
  }
  /* ---------- "Help me choose": the salesman asks a few questions, like a shop assistant would ---------- */
  const WHO = [["Women", "For me (women's)"], ["Men", "Men's"], ["Kids", "Kids"], ["Jewellery", "Jewellery"], ["Footwear", "Shoes"], ["Bags", "Bags"], ["Fragrance", "Fragrance"], ["Accessories", "Accessories"], ["Home", "Home"]];
  const OCCASIONS = [["wedding", "Wedding 💍", "wedding|bridal|formal|embroidered|festive|chiffon|velvet|silk"], ["eid", "Eid / festive 🌙", "festive|eid|embroidered|formal|chiffon"],
    ["office", "Office 💼", "office|work|formal|cotton|plain|basic"], ["everyday", "Everyday ☀️", "casual|everyday|lawn|cotton|basic|printed"], ["party", "Party ✨", "party|evening|glam|sequin|velvet|silk"], ["any", "Anything", ""]];
  const BUDGETS = [["3000", "Under Rs 3,000"], ["7000", "Under Rs 7,000"], ["15000", "Under Rs 15,000"], ["0", "Any budget"]];
  function quiz() {
    state.quiz = {}; state.nudged = true; clearTimeout(quietTimer);
    const cats = new Set(brandPool().map(p => p.category)), who = WHO.filter(([c]) => cats.has(c));
    if (who.length < 2) { state.quiz.cat = who.length ? who[0][0] : ""; return askOccasion(); }
    typing(() => { says(pick1(["Happy to help! Who are we shopping for today?", "Let's find your perfect piece! What are you looking for?"])); chips(who.map(([c, l]) => ["q:cat:" + c, l])); });
  }
  function askOccasion() {
    typing(() => { says(pick1(["Lovely! What's the occasion?", "Great! Where will you wear it?"])); chips(OCCASIONS.map(([k, l]) => ["q:occ:" + k, l])); });
  }
  function askBudget() {
    typing(() => { says("And roughly how much would you like to spend?"); chips(BUDGETS.map(([k, l]) => ["q:max:" + k, l])); });
  }
  function quizAnswer(a) {
    const [k, val] = [a.slice(0, a.indexOf(":")), a.slice(a.indexOf(":") + 1)];
    state.quiz = state.quiz || {};
    if (k === "cat") { state.quiz.cat = val; return askOccasion(); }
    if (k === "occ") { state.quiz.occ = val; return askBudget(); }
    if (k === "max") { state.quiz.max = +val; return quizResult(); }
  }
  function quizResult() {
    const q = state.quiz, occ = OCCASIONS.find(o => o[0] === q.occ), max = q.max || 1e9;
    let pool = brandPool().filter(p => !q.cat || p.category === q.cat);
    const inBudget = pool.filter(p => priceOf(p) <= max);
    const words = occ && occ[2] ? new RegExp("\\b(" + occ[2] + ")", "i") : null;
    const forOcc = words ? inBudget.filter(p => words.test(p.name + " " + p.tags)) : inBudget;
    const list = forOcc.length >= 2 ? forOcc : inBudget;
    state.shown.clear();
    if (!list.length) {
      const low = [...pool].sort((a, b) => priceOf(a) - priceOf(b)).slice(0, 6);
      state.last = { pool: low };
      return typing(() => show({ pool: low }, () => `I don't have that within ${fmtP(max)} at ${state.brand.b.name} in Dhoondo, so here are the lowest prices instead:`));
    }
    state.last = { pool: list };
    const occName = occ && occ[0] !== "any" ? occ[1].replace(/ [^\w]+$/, "").toLowerCase() : "";
    const forIt = occName && words && list === forOcc, a = /^[aeiou]/.test(occName) ? "an" : "a";
    const lead = forIt ? `${pick1(["Here's what I'd suggest", "Perfect, I've got just the thing", "These are my picks"])} for ${a} ${occName}`
      : occName ? `I don't see anything made just for ${a} ${occName} here, but these are my picks` : pick1(["Here's what I'd suggest", "These are my picks"]);
    typing(() => show({ pool: list }, () => `${lead}${q.max ? `, all under ${fmtP(max)}` : ""}:`));
  }
  // "…" while he thinks, so the chat feels like talking to someone.
  function typing(then) {
    const dots = document.createElement("div");
    dots.className = "dc-msg bot dc-typing"; dots.innerHTML = `<span class="dc-mini">${avatar()}</span><div><p><i></i><i></i><i></i></p></div>`;
    log.appendChild(dots); scroll();
    setTimeout(() => { dots.remove(); then(); }, 650);
  }

  // After they add something from this brand to the cart, the salesman cheers and offers the full look.
  function bought(pid) {
    const p = items[pid]; if (!p || !state.brand || p.brand !== state.brand.b.id) return;
    state.top = p; state.nudged = true; clearTimeout(quietTimer);
    hop(box.querySelector(".dc-face"));
    const look = lookFor(p);
    says(`${pick1(["Great choice!", "You have great taste!", "Lovely pick!"])} The ${p.name} is in your cart.${look.length ? ` Want to see what goes with it, like the ${nice(look[0].p)}?` : ""}`);
    chips([...(look.length ? [["look", "Complete the look"]] : []), ...BRAND_CHIPS]);
  }

  // Dhoondu's voice: lines with a recording use it, others are read by the device voice (like the rest of the app).
  function talk(text, clip, force) {
    if (typeof Voice === "undefined") return;
    Voice.sfx("pop");
    if (!voiceOn && !force) return;
    // A brand's salesman has his own voice: a little lower and slower than Dhoondu the guide, like a friendly shop assistant.
    Voice.say(text, state.brand ? { bubble: false, pitch: 0.82, rate: 0.98 } : { clip: clip || "", bubble: false });
  }

  /* ---------- audio: speaker on/off, listen again, and talking to him with the microphone ---------- */
  const VKEY = "dhoondo-chat-voice";
  let voiceOn = true;
  try { voiceOn = localStorage.getItem(VKEY) !== "off"; } catch (e) { /* storage blocked */ }
  function speakerIcon() {
    const b = box && box.querySelector(".dc-spk"); if (!b) return;
    const on = voiceOn && !(typeof Voice !== "undefined" && Voice.muted);
    b.textContent = on ? "🔊" : "🔇"; b.setAttribute("aria-pressed", String(on));
    b.setAttribute("aria-label", on ? "Voice on: tap to read quietly" : "Voice off: tap to hear him talk"); b.title = b.getAttribute("aria-label");
  }
  function toggleVoice() {
    const on = voiceOn && !Voice.muted;
    if (on) { voiceOn = false; Voice.stop(); }
    else { voiceOn = true; if (Voice.muted) Voice.setMuted(false); }
    try { localStorage.setItem(VKEY, voiceOn ? "on" : "off"); } catch (e) { /* storage blocked */ }
    speakerIcon();
    if (voiceOn) talk(state.brand ? "I'll talk you through it!" : "Yay! I can talk again!", state.brand ? "" : "talk-again");
  }
  const Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
  let rec = null;
  function listen() {
    const mic = box.querySelector(".dc-mic"), input = box.querySelector("input");
    if (rec) { rec.stop(); return; }
    if (typeof Voice !== "undefined") Voice.stop();
    rec = new Rec(); rec.lang = "en-IN"; rec.interimResults = true; rec.maxAlternatives = 1;
    let heard = "";
    mic.classList.add("on"); mic.textContent = "⏹"; input.placeholder = "Listening… say what you're looking for";
    rec.onresult = e => { heard = [...e.results].map(r => r[0].transcript).join(" "); input.value = heard; };
    rec.onerror = e => { if (e.error === "not-allowed" || e.error === "service-not-allowed") says("I can't hear you yet. Please allow the microphone for this site in your browser, then tap 🎤 again."); else if (e.error === "no-speech") says("I didn't catch that. Tap 🎤 and try again!"); };
    rec.onend = () => { rec = null; mic.classList.remove("on"); mic.textContent = "🎤"; head(); const q = heard.trim(); if (q) { input.value = ""; ask(q); } };
    try { rec.start(); } catch (e) { rec = null; mic.classList.remove("on"); mic.textContent = "🎤"; }
  }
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
    if (state.brand) sellTop(r.list);
  }

  function open(first) {
    build();
    if (!box.hidden && !first) { box.querySelector("input").focus(); return; }
    box.hidden = false; box.classList.remove("show"); void box.offsetWidth; box.classList.add("show");
    document.body.classList.add("dc-open");
    const me = Store.me(), t = taste(), name = me && !me.guest ? me.name.split(" ")[0] : "";
    log.innerHTML = ""; state.shown.clear(); state.top = null; state.nudged = false; state.saidWish = false; clearTimeout(quietTimer);
    state.brand = first && first.brand ? botOf(first.brand) : null;
    head(); speakerIcon();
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
    if (v === "voice") return toggleVoice();
    if (v === "mic") return listen();
    if (v === "replay") return;
    const label = (CHIPS.find(c => c[0] === v) || [])[1]; if (label && !typed && !state.brand) you(label);
    const t = taste(), mid = typical(t);
    if (state.brand && !typed) { const b = box.querySelector(`.dc-chips [data-bact="${v}"]`); if (b) you(b.textContent); }
    clearTimeout(quietTimer);
    // In a brand's chat every chip starts again from that brand's products, so "Cheaper" after "On sale" still finds things.
    if (state.brand && !["about", "more", "look", "add-top", "quiz"].includes(v) && !v.startsWith("q:")) state.last = { pool: brandPool() };
    if (state.brand && v === "sale" && !brandPool().some(p => saleFor(p))) return says(`Nothing from ${state.brand.b.name} is on sale in Dhoondo right now. Follow ${state.brand.b.name} and I'll tell you when a sale starts!`);
    if (state.brand && v === "cheaper" && !brandPool().some(p => priceOf(p) <= Math.round((mid || 5000) * 0.7))) {
      const low = [...brandPool()].sort((a, b) => priceOf(a) - priceOf(b)).slice(0, 6);
      return show({ pool: low }, () => `These are ${state.brand.b.name}'s lowest prices in Dhoondo:`);
    }
    if (v === "about") return about();
    if (v === "quiz") return quiz();
    if (v.startsWith("q:")) return quizAnswer(v.slice(2));
    if (v === "look") {
      const p = state.top; if (!p) return act("best", true);
      const look = lookFor(p); if (!look.length) return says(`The ${p.name} looks great on its own!`);
      const total = [p, ...look.map(x => x.p)].reduce((n, x) => n + priceOf(x), 0);
      says(`Here's a full look with the ${p.name}. Everything together is ${fmtP(total)}:`, look);
      return chips([["add-top", `Add the ${kindOf(p)} to my cart`], ...BRAND_CHIPS]);
    }
    if (v === "add-top") { if (state.top && typeof addToCart === "function") { addToCart(state.top.id); setTimeout(() => { const me = Store.me(); if (me && me.cart.some(c => (c.pid ?? c.id) === state.top.id)) bought(state.top.id); }, 700); } return; }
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
    you(q); clearTimeout(quietTimer);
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

  /* ---------- the salesman on the brand page: reacts when you come near, and has something new to say ---------- */
  function hop(el) { if (!el) return; el.classList.remove("hop"); void el.offsetWidth; el.classList.add("hop"); }
  let standTimer = null, standSaid = {};
  function standLines(b) {
    const list = items.filter(p => p.brand === b.id), sale = list.filter(p => p.was > p.price), lines = [];
    if (sale.length) { const best = sale.reduce((a, p) => (p.was - p.price) / p.was > (a.was - a.price) / a.was ? p : a); lines.push(`Biggest saving today: ${nice(best)} at ${fmtP(best.price)}, ${pct(best)}% off!`); }
    if (list.length) { const low = list.reduce((a, p) => priceOf(p) < priceOf(a) ? p : a); lines.push(`Looking for something under ${fmtP(Math.ceil(priceOf(low) / 500) * 500 + 1000)}? I know just the thing.`); }
    lines.push("Not sure what to pick? Tap me and I'll ask you three quick questions.", "Tell me the occasion and I'll put a whole look together for you!");
    return lines;
  }
  function standTick() {
    const st = document.querySelector(".salesman"); if (!st) { clearInterval(standTimer); standTimer = null; return; }
    const b = brandById[st.dataset.brand]; if (!b || (b.partner && b.bot && b.bot.greeting)) return;
    const lines = standLines(b), el = st.querySelector(".sm-bubble > span"); if (!el) return;
    st._i = ((st._i ?? -1) + 1) % lines.length;
    el.classList.remove("sm-new"); void el.offsetWidth; el.textContent = lines[st._i]; el.classList.add("sm-new");
    hop(st.querySelector(".sm-art"));
  }
  function watchStand() {
    const st = document.querySelector(".salesman"); if (!st || st._watched) return;
    st._watched = true;
    st.addEventListener("mouseenter", () => { hop(st.querySelector(".sm-art")); if (typeof Voice !== "undefined") Voice.sfx("pop"); });
    if (!standTimer) standTimer = setInterval(standTick, 7000);
    // Say hello out loud once per brand per visit, if sound is on and the shopper has already tapped the page.
    const b = brandById[st.dataset.brand];
    if (b && voiceOn && !standSaid[b.id] && typeof Voice !== "undefined" && !Voice.muted && navigator.userActivation && navigator.userActivation.hasBeenActive) {
      standSaid[b.id] = true;
      st.classList.add("talks");
      setTimeout(() => Voice.say(st.querySelector(".sm-bubble > span").textContent, { bubble: false, pitch: 0.82, rate: 0.98, onend: () => st.classList.remove("talks") }), 600);
    }
  }
  new MutationObserver(() => watchStand()).observe(document.getElementById("view") || document.body, { childList: true, subtree: true });

  return { open, close, picks, taste, noticed };
})();
