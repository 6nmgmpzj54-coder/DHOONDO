module.exports = {
  isAdmin(e) {
    if (e.hasSuperuserAuth && e.hasSuperuserAuth()) return true;
    if (!e.auth || e.auth.collection().name !== "users") return false;
    try { e.app.findFirstRecordByFilter("admins", "user = {:u}", { u: e.auth.id }); return true; } catch (err) { return false; }
  },
  // Record when permission to import was given; no permission means no import.
  permissionStamp(rec, old) {
    const now = rec.getBool("feed_permission");
    if (now && (!old || !old.getBool("feed_permission"))) rec.set("feed_permission_at", new DateTime());
    if (!now) { rec.set("feed_enabled", false); rec.set("feed_permission_at", ""); }
  },
  checkPrices(rec) {
    const p = rec.getInt("price"), s = rec.getInt("sale_price");
    if (s && s >= p) rec.set("sale_price", 0);
  },
};
