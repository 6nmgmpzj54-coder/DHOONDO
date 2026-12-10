// User profiles, saved on this device (localStorage).
// Each profile keeps its own cart, wishlist, followed brands, saved cards and orders.
// For real accounts that work across devices, replace these functions with calls to a server.
"use strict";

const Store = (() => {
  const KEY = "dhoondo-v2";
  const COLORS = ["#2e8b57", "#2563eb", "#059669", "#7c3aed", "#ea580c", "#0891b2"];
  let db = { profiles: {}, current: null };
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.profiles) db = s; } catch (e) { /* storage blocked: keep in memory */ }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { /* ignore */ } };
  const uid = () => Math.random().toString(36).slice(2, 9);

  function blank(data) {
    const n = Object.keys(db.profiles).length;
    return {
      id: uid(), name: data.name || "Guest", email: data.email || "", phone: data.phone || "", city: data.city || "", address: data.address || "",
      guest: !!data.guest, color: COLORS[n % COLORS.length], created: Date.now(),
      following: data.following || [], wishlist: [], cart: [], orders: [], cards: [], read: [], views: {}, browserAlerts: false,
    };
  }
  return {
    all: () => Object.values(db.profiles),
    me: () => db.profiles[db.current] || null,
    create(data) { const p = blank(data); db.profiles[p.id] = p; db.current = p.id; save(); return p; },
    switchTo(id) { if (db.profiles[id]) { db.current = id; save(); } },
    remove(id) { delete db.profiles[id]; if (db.current === id) db.current = Object.keys(db.profiles)[0] || null; save(); },
    update(fn) { const p = this.me(); if (!p) return; fn(p); save(); },
  };
})();
