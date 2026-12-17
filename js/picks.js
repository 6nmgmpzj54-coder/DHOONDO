// The owner's featured and hidden products for everyone, from the online database (table site_picks).
// Loaded after app.js. Without a database the owner's picks are a preview on the owner's own device only.
"use strict";

(() => {
  const CFG = window.DHOONDO_CONFIG || {};
  if (!CFG.supabaseUrl || !CFG.supabaseKey || typeof setPicks !== "function") return;
  fetch(CFG.supabaseUrl.replace(/\/$/, "") + "/rest/v1/site_picks?select=product_key,featured,hidden&order=updated_at.desc", { headers: { apikey: CFG.supabaseKey } })
    .then(r => { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
    .then(rows => {
      const fresh = { featured: rows.filter(r => r.featured).map(r => r.product_key), hidden: rows.filter(r => r.hidden).map(r => r.product_key) };
      try { localStorage.setItem(PICKS_KEY, JSON.stringify(fresh)); } catch (e) { /* blocked */ }
      setPicks(fresh); render();
    }).catch(() => { /* offline: keep the saved list */ });
})();
