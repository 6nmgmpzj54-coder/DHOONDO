// Meta (Facebook and Instagram) Pixel: measures visits and shopping actions that come from your ads,
// and lets you build audiences such as "people who added something to their cart".
// It stays OFF until you add your Pixel ID below. While it's off, nothing is sent to Meta.
//
// To turn it on:
// 1. Open Meta Events Manager (business.facebook.com/events_manager), connect a new web data source
//    (Meta Pixel) for this website, and copy its ID: a long number such as 123456789012345.
// 2. Paste the ID between the quotes in META_PIXEL_ID below and publish.
// 3. In Events Manager > Settings, keep "Automatic advanced matching" off, so the privacy answer on the
//    About page stays true (Dhoondo never sends names, phone numbers, addresses or card details).
//
// DEMO_ORDERS: while checkout is a demo, orders are sent as the custom event "DemoOrder" instead of
// "Purchase", so Meta doesn't learn from fake sales. Set it to false once real payments go live.
//
// Events sent by js/app.js: PageView (every page), Search, ViewContent (product page), AddToWishlist,
// AddToCart, InitiateCheckout, DemoOrder or Purchase, CompleteRegistration (new named profile) and
// FollowBrand (custom). Each carries product numbers, example prices in PKR and quantities only.
"use strict";

const META_PIXEL_ID = "";   // for example "123456789012345"
const DEMO_ORDERS = true;

const Meta = (() => {
  const on = /^\d{6,20}$/.test(META_PIXEL_ID.trim());
  if (on) {
    // Meta's standard Pixel base code: it creates fbq() and loads fbevents.js.
    !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?
    n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;
    n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;
    t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window, document,'script',
    'https://connect.facebook.net/en_US/fbevents.js');
    // Dhoondo's pages are #home, #search, #product-12 and so on. Dhoondo sends one PageView per page
    // itself (below), so the Pixel's own page-change tracking is switched off to avoid double counts.
    fbq.disablePushState = true;
    // Only the events listed above: no automatic guessing from button clicks.
    fbq("set", "autoConfig", false, META_PIXEL_ID.trim());
    fbq("init", META_PIXEL_ID.trim());
    fbq("track", "PageView");
    addEventListener("hashchange", () => fbq("track", "PageView"));
  }
  const send = (method, name, data) => {
    if (!on) return;
    try { fbq(method, name, data || {}); } catch (e) { /* tracking must never break the app */ }
  };
  return {
    on,
    track: (name, data) => send("track", name, data),
    custom: (name, data) => send("trackCustom", name, data),
    order: data => DEMO_ORDERS ? send("trackCustom", "DemoOrder", data) : send("track", "Purchase", data),
  };
})();
