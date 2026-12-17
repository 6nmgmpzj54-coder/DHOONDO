// Order requests: each time a shopper orders a brand's items through Dhoondo (on the brand's website or WhatsApp),
// app.js keeps the request in the shopper's profile and calls Orders.send. Once Dhoondo's database is set up
// (js/config.js), the request is also saved there, so partner brands and the owner area can see the orders
// Dhoondo sends. No name, phone or address is sent: only the brand, items, prices and how it was ordered.
// Works with either database: the Pakistan server (apiUrl, PocketBase) or Supabase (supabaseUrl + supabaseKey).
"use strict";

window.Orders = (() => {
  const CFG = window.DHOONDO_CONFIG || {};
  const live = !!(CFG.apiUrl || (CFG.supabaseUrl && CFG.supabaseKey));
  const post = row => {
    if (CFG.apiUrl) return fetch(CFG.apiUrl.replace(/\/$/, "") + "/api/collections/order_requests/records", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(row) });
    if (CFG.supabaseUrl && CFG.supabaseKey) return fetch(CFG.supabaseUrl.replace(/\/$/, "") + "/rest/v1/order_requests", {
      method: "POST", headers: { apikey: CFG.supabaseKey, "Content-Type": "application/json", Prefer: "return=minimal" }, body: JSON.stringify(row) });
    return Promise.resolve();
  };
  const itemRow = (p, it) => ({ name: p.name, size: (it && it.size) || "", qty: (it && it.qty) || 1, price: it ? it.price : priceOf(p), product_key: p.partner ? "p-" + p.pkey : "b-" + p.id });
  // A whole order request from the cart page.
  function send(o, b, prods) {
    if (!live) return;
    post({ ref: o.id, brand_key: b.id, brand_id: b.pid || null, channel: o.channel, items: o.items.map((it, i) => itemRow(prods[i], it)), total: o.total })
      .catch(() => { /* offline: the request is still in the shopper's profile */ });
  }
  // A tap on "Buy on the brand's website" from a product page.
  function click(p, b) {
    if (!live) return;
    post({ ref: "DH-" + Date.now().toString(36).slice(-6).toUpperCase(), brand_key: b.id, brand_id: b.pid || null, channel: "website", items: [itemRow(p)], total: priceOf(p) }).catch(() => {});
  }
  return { live, send, click };
})();
