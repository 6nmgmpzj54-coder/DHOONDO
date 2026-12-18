// Dhoondo's two characters, both shopping bags:
// - Dhoondu the guide (blue, magnifying glass): mascot(). Lives in the corner, talks, opens the chat.
// - Sale alert (orange, holds a SALE sign): mascot({ sale: true }). Sits on the home banner, pops up for sales.
// - A brand's salesman (Dhoondu in the brand's colours, shirt collar, tie and a name badge): mascot({ brand }).
//   Partner brands pick the colour in the partner portal; other brands use the colour of their letters badge.
// mascot({ sign }) returns an SVG string. Animations live in style.css (.m-*).
"use strict";

const GUIDE_COLOURS = { body: "#256ac4", light: "#2c76d7", feet: "#266bc6", mouth: "#17427a" };
const SALE_COLOURS = { body: "#f26b1d", light: "#ff8a3d", feet: "#e2600f", mouth: "#8a2d0a" };
// The brand's colour as a hue (same as its letters badge) or the partner's own colour.
function brandHue(b) { return [...b.id].reduce((h, c) => h + c.charCodeAt(0), 0) % 360; }
function hexToHsl(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex || ""); if (!m) return null;
  const n = parseInt(m[1], 16), r = (n >> 16) / 255, g = (n >> 8 & 255) / 255, bl = (n & 255) / 255;
  const max = Math.max(r, g, bl), min = Math.min(r, g, bl), l = (max + min) / 2, d = max - min;
  let h = 0, s = 0;
  if (d) { s = d / (1 - Math.abs(2 * l - 1)); h = max === r ? ((g - bl) / d) % 6 : max === g ? (bl - r) / d + 2 : (r - g) / d + 4; h = (h * 60 + 360) % 360; }
  return [Math.round(h), Math.round(s * 100), Math.round(l * 100)];
}
function brandColours(b) {
  const own = b.partner && b.bot && hexToHsl(b.bot.colour);
  // Keep the body mid-light so the face and outline always read, whatever colour the brand picks.
  const [h, s, l] = own ? [own[0], Math.max(own[1], own[2] < 12 || own[2] > 92 ? 0 : 35), Math.min(Math.max(own[2], 30), 62)] : [brandHue(b), 56, 50];
  const c = (dl, ds = 0) => `hsl(${h} ${Math.max(0, Math.min(100, s + ds))}% ${Math.max(8, Math.min(90, l + dl))}%)`;
  return { body: c(0), light: c(9, 4), feet: c(-5), mouth: c(-30), tie: "#ffcf33" };
}
function mascot(opts = {}) {
  if (opts.sale && !opts.sign) opts = { ...opts, sign: opts.signText || "ON NOW" };
  const c = opts.brand ? brandColours(opts.brand) : opts.sale ? SALE_COLOURS : GUIDE_COLOURS;
  const sign = opts.sign ? `<g class="m-sign">
      <rect x="62" y="-6" width="128" height="52" rx="10" fill="#ffe24a" stroke="#2b1a22" stroke-width="4"/>
      <text x="126" y="20" text-anchor="middle" font-family="Plus Jakarta Sans, system-ui, sans-serif" font-weight="800" font-size="22" fill="#2b1a22">SALE</text>
      <text x="126" y="39" text-anchor="middle" font-family="Plus Jakarta Sans, system-ui, sans-serif" font-weight="800" font-size="14" fill="${c.body}">${opts.sign}</text>
      <path d="M150 46 L156 70" stroke="#2b1a22" stroke-width="5" stroke-linecap="round"/></g>` : "";
  const label = opts.brand ? `${esc(opts.brand.name)}'s salesman, Dhoondu dressed in the brand's colours with a tie and name badge`
    : opts.sale ? "Dhoondo's sale alert character, a shopping bag holding a SALE sign" : "Dhoondu, Dhoondo's guide, a shopping bag with a magnifying glass";
  const initials = opts.brand ? esc(opts.brand.name.replace(/[^A-Za-z0-9]/g, "").slice(0, 3).toUpperCase()) : "";
  // Salesman outfit: white collar, a gold bow tie and a name badge with the brand's letters.
  const suit = opts.brand ? `<g class="m-suit">
        <path d="M76 74 l28 16 l28 -16 z" fill="#fff" stroke="#2b1a22" stroke-width="4" stroke-linejoin="round"/>
        <g class="m-bow"><path d="M104 92 l-16 -9 v18 z M104 92 l16 -9 v18 z" fill="${c.tie}" stroke="#2b1a22" stroke-width="3.5" stroke-linejoin="round"/>
          <circle cx="104" cy="92" r="5" fill="${c.tie}" stroke="#2b1a22" stroke-width="3.5"/></g>
        <g class="m-badge"><rect x="120" y="168" width="36" height="22" rx="4" fill="#fff" stroke="#2b1a22" stroke-width="3"/>
          <rect x="120" y="168" width="36" height="6" rx="2" fill="${c.tie}"/>
          <text x="138" y="187" text-anchor="middle" font-family="Plus Jakarta Sans, system-ui, sans-serif" font-weight="800" font-size="${initials.length > 2 ? 10 : 12}" fill="#2b1a22">${initials}</text></g>
      </g>` : "";
  // The salesman holds out a little shopping bag (a present for you!) instead of the magnifying glass.
  const offer = opts.brand ? `<g class="m-offer">
        <path d="M160 120 q20 6 28 -4" fill="none" stroke="#2b1a22" stroke-width="7" stroke-linecap="round"/>
        <path d="M192 96 v-6 a8 8 0 0 1 16 0 v6" fill="none" stroke="#2b1a22" stroke-width="4"/>
        <path d="M184 96 h32 l-3 30 h-26 z" fill="${c.tie}" stroke="#2b1a22" stroke-width="4" stroke-linejoin="round"/>
        <path d="M194 108 l6 6 l8 -10" fill="none" stroke="${c.body}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
      </g>` : "";
  const glass = opts.sale || opts.brand ? "" : `<g class="m-glass">
        <path d="M160 120 q20 6 26 -8" fill="none" stroke="#2b1a22" stroke-width="7" stroke-linecap="round"/>
        <path d="M186 112 l14 -22" stroke="#2b1a22" stroke-width="9" stroke-linecap="round"/>
        <circle cx="204" cy="78" r="15" fill="#d8f3ff" fill-opacity=".85" stroke="#2b1a22" stroke-width="5"/>
        <path d="M197 72 q4 -5 10 -4" stroke="#fff" stroke-width="3" stroke-linecap="round" fill="none"/>
      </g>`;
  const holdSign = opts.sale ? `<path d="M160 120 q14 -10 -6 -52" fill="none" stroke="#2b1a22" stroke-width="7" stroke-linecap="round"/>` : "";
  return `<svg class="mascot${opts.sad ? " sad" : ""}${opts.sale ? " m-sale" : ""}${opts.brand ? " m-brand" : ""}" viewBox="0 -10 220 240" role="img" aria-label="${label}">
    <ellipse class="m-shadow" cx="104" cy="222" rx="54" ry="8" fill="#000" opacity=".15"/>
    <g class="m-all">
      <g class="m-feet" fill="${c.feet}" stroke="#2b1a22" stroke-width="4"><ellipse cx="80" cy="208" rx="16" ry="9"/><ellipse cx="128" cy="208" rx="16" ry="9"/></g>
      <path d="M78 74 v-14 a26 26 0 0 1 52 0 v14" fill="none" stroke="#2b1a22" stroke-width="13" stroke-linecap="round"/>
      <path d="M78 74 v-14 a26 26 0 0 1 52 0 v14" fill="none" stroke="${c.light}" stroke-width="7" stroke-linecap="round"/>
      <path d="M44 74 h120 l-8 120 a12 12 0 0 1 -12 11 h-80 a12 12 0 0 1 -12 -11 z" fill="${c.body}" stroke="#2b1a22" stroke-width="5" stroke-linejoin="round"/>
      <path d="M140 80 h18 l-7 108 a10 10 0 0 1 -9 9 h-8 z" fill="${c.light}" opacity=".55"/>
      <path d="M56 84 q2 30 4 50" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".35" fill="none"/>
      <g class="m-face">
        <g class="m-eyes">
          <ellipse cx="84" cy="122" rx="13" ry="16" fill="#fff" stroke="#2b1a22" stroke-width="4"/>
          <ellipse cx="124" cy="122" rx="13" ry="16" fill="#fff" stroke="#2b1a22" stroke-width="4"/>
          <g class="m-pupils" fill="#2b1a22"><circle cx="87" cy="125" r="6.5"/><circle cx="127" cy="125" r="6.5"/></g>
          <g fill="#fff"><circle cx="89" cy="122" r="2.2"/><circle cx="129" cy="122" r="2.2"/></g>
        </g>
        <g fill="#ff9cc8" opacity=".9"><ellipse cx="68" cy="146" rx="9" ry="5.5"/><ellipse cx="140" cy="146" rx="9" ry="5.5"/></g>
        <path class="m-mouth" d="M92 150 q12 14 24 0" fill="${c.mouth}" stroke="#2b1a22" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
      </g>
      <g class="m-wave"><path d="M46 112 q-24 -8 -30 -32" fill="none" stroke="#2b1a22" stroke-width="7" stroke-linecap="round"/><circle cx="15" cy="76" r="10" fill="#fff" stroke="#2b1a22" stroke-width="4"/></g>
      ${suit}${glass}${offer}${holdSign}
      ${sign}
    </g>
  </svg>`;
}

// Big "there's a sale!" moment: the sale alert character jumps in holding a SALE sign, with confetti.
let salePopTimer;
function celebrateSale(sale, brandName) {
  const box = document.getElementById("sale-pop");
  if (!box || !sale) return;
  const colors = ["#256ac4", "#ffe24a", "#38bdf8", "#4ade80", "#a78bfa", "#fb923c"];
  const confetti = Array.from({ length: 28 }, (_, i) =>
    `<i style="--x:${(Math.random() * 2 - 1) * 170}px;--y:${-120 - Math.random() * 160}px;--r:${Math.random() * 720 - 360}deg;--c:${colors[i % colors.length]};--t:${0.9 + Math.random() * 0.8}s"></i>`).join("");
  box.innerHTML = `<div class="sp-confetti" aria-hidden="true">${confetti}</div>
    <div class="sp-mascot">${mascot({ sale: true, sign: (sale.real ? "UP TO " : "") + sale.percent + "% OFF" })}</div>
    <div class="sp-bubble">
      <button type="button" class="sp-close" aria-label="Close">×</button>
      <b>${brandName} sale!</b>
      <span>${saleLine(sale)}</span>
      <a class="btn primary small" href="#brand-${sale.brand}">Shop the sale</a>
    </div>`;
  box.hidden = false; box.dataset.brand = sale.brand;
  box.classList.remove("show"); void box.offsetWidth; box.classList.add("show");
  const close = () => { box.classList.remove("show"); box.classList.add("bye"); setTimeout(() => { box.hidden = true; box.classList.remove("bye"); }, 350); };
  box.querySelector(".sp-close").addEventListener("click", close);
  box.querySelector("a").addEventListener("click", close);
  clearTimeout(salePopTimer); salePopTimer = setTimeout(close, 8000);
  if (typeof Voice !== "undefined") { Voice.sfx("tada"); Voice.say(sale.real ? `Sale alert! ${brandName} has ${sale.count} things on sale, up to ${sale.percent} percent off.` : `Yay! ${brandName} sale! ${sale.percent} percent off ${sale.category ? sale.category.toLowerCase() : "everything"}.`, { bubble: false, clip: sale.real ? "" : "sale-" + sale.brand }); }
}
// One line describing a sale, for the pop-up and notifications.
function saleLine(sale) {
  return sale.real ? `${sale.count} ${sale.count === 1 ? "item" : "items"} on sale on their website, up to ${sale.percent}% off.`
    : `${sale.title}: ${sale.percent}% off ${sale.category ? sale.category.toLowerCase() : "everything"}. Ends in ${sale.endsInDays} days.`;
}
