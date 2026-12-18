// Dhoondo's two characters, both shopping bags:
// - Dhoondu the guide (blue, magnifying glass): mascot(). Lives in the corner, talks, opens the chat.
// - Sale alert (orange, holds a SALE sign): mascot({ sale: true }). Sits on the home banner, pops up for sales.
// - A brand's salesman (Dhoondu in the brand's colours, shirt collar, tie and a name badge): mascot({ brand }).
//   Partner brands pick the colour in the partner portal; other brands use the colour of their letters badge.
// All three are soft 3D toys (shaded SVG, see mascot()). mascot({ sign }) returns an SVG string. Animations live in style.css (.m-*).
"use strict";

const GUIDE_COLOURS = { body: "#2a73d1", light: "#6aa9f2", side: "#1a5099", dark: "#0d2f5e", feet: "#2468c0", mouth: "#5a1830" };
const SALE_COLOURS = { body: "#f4701f", light: "#ffae6b", side: "#c4510c", dark: "#6e2603", feet: "#e2600f", mouth: "#5a1830" };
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
  // Keep the body mid-light so the face and shading always read, whatever colour the brand picks.
  const [h, s, l] = own ? [own[0], Math.max(own[1], own[2] < 12 || own[2] > 92 ? 0 : 35), Math.min(Math.max(own[2], 30), 62)] : [brandHue(b), 56, 50];
  const c = (dl, ds = 0) => `hsl(${h} ${Math.max(0, Math.min(100, s + ds))}% ${Math.max(6, Math.min(92, l + dl))}%)`;
  return { body: c(0), light: c(18, 6), side: c(-14), dark: c(-32), feet: c(-5), mouth: "#5a1830", tie: "#ffcf33" };
}
// Each drawing gets its own gradient names, so brand colours never mix between characters on one page.
let mascotSeq = 0;
// Dhoondu is drawn as a soft 3D toy: a shopping bag with depth (a side panel and an open top you can see into),
// light from the top left, glossy eyes, round tube arms and feet, and a soft floor shadow. Same poses as before.
function mascotSvg(opts = {}) {
  if (opts.sale && !opts.sign) opts = { ...opts, sign: opts.signText || "ON NOW" };
  const c = opts.brand ? brandColours(opts.brand) : opts.sale ? SALE_COLOURS : GUIDE_COLOURS;
  const u = "dm" + (++mascotSeq), url = n => `url(#${u}${n})`;
  const font = `font-family="Plus Jakarta Sans, system-ui, sans-serif" font-weight="800"`;
  // A round tube (arm, handle, stick): dark underside, the colour, then a thin highlight on top.
  const tube = (d, base, shade, hi, w) => `<path d="${d}" fill="none" stroke="${shade}" stroke-width="${w}" stroke-linecap="round"/>
        <path d="${d}" fill="none" stroke="${base}" stroke-width="${w - 3}" stroke-linecap="round" transform="translate(-.6 -.8)"/>
        <path d="${d}" fill="none" stroke="${hi}" stroke-width="${Math.max(1.5, w / 4)}" stroke-linecap="round" opacity=".7" transform="translate(-1.8 -2)"/>`;
  const ball = (x, y, r, g) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${url(g)}"/>`;
  const defs = `<defs>
      <linearGradient id="${u}b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c.light}"/><stop offset=".42" stop-color="${c.body}"/><stop offset="1" stop-color="${c.side}"/></linearGradient>
      <linearGradient id="${u}s" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c.side}"/><stop offset="1" stop-color="${c.dark}"/></linearGradient>
      <linearGradient id="${u}i" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c.dark}"/><stop offset="1" stop-color="${c.side}"/></linearGradient>
      <linearGradient id="${u}ao" x1="0" y1="0" x2="0" y2="1"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".28"/></linearGradient>
      <radialGradient id="${u}sh" cx=".3" cy=".22" r=".45"><stop offset="0" stop-color="#fff" stop-opacity=".6"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
      <radialGradient id="${u}e" cx=".38" cy=".3" r=".75"><stop offset="0" stop-color="#fff"/><stop offset=".6" stop-color="#eef2f8"/><stop offset="1" stop-color="#b7c2d4"/></radialGradient>
      <radialGradient id="${u}p" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#5b3b4c"/><stop offset=".55" stop-color="#24131b"/><stop offset="1" stop-color="#0c0508"/></radialGradient>
      <radialGradient id="${u}f" cx=".35" cy=".3" r=".75"><stop offset="0" stop-color="${c.light}"/><stop offset=".5" stop-color="${c.feet}"/><stop offset="1" stop-color="${c.dark}"/></radialGradient>
      <radialGradient id="${u}h" cx=".35" cy=".3" r=".75"><stop offset="0" stop-color="#fff"/><stop offset=".6" stop-color="#edf0f5"/><stop offset="1" stop-color="#a9b3c4"/></radialGradient>
      <radialGradient id="${u}ck" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ff7fb6" stop-opacity=".85"/><stop offset="1" stop-color="#ff7fb6" stop-opacity="0"/></radialGradient>
      <radialGradient id="${u}fl" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#000" stop-opacity=".34"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
      <radialGradient id="${u}m" cx=".5" cy=".25" r=".8"><stop offset="0" stop-color="#8a2a4a"/><stop offset="1" stop-color="${c.mouth}"/></radialGradient>
      <radialGradient id="${u}l" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".45" stop-color="#d4f1ff" stop-opacity=".8"/><stop offset="1" stop-color="#6cc0ee" stop-opacity=".9"/></radialGradient>
      <linearGradient id="${u}mt" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f4f6fa"/><stop offset=".5" stop-color="#9aa4b4"/><stop offset="1" stop-color="#3f4756"/></linearGradient>
      <linearGradient id="${u}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff38a"/><stop offset="1" stop-color="#ffc81a"/></linearGradient>
      <linearGradient id="${u}t" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe680"/><stop offset=".5" stop-color="${c.tie || "#ffcf33"}"/><stop offset="1" stop-color="#c58f00"/></linearGradient>
    </defs>`;
  const sign = opts.sign ? `<g class="m-sign">
      ${tube("M150 46 L156 72", "#b9824a", "#7a4f25", "#e7b98a", 7)}
      <rect x="67" y="0" width="128" height="52" rx="12" fill="#c99500"/>
      <rect x="62" y="-6" width="128" height="52" rx="12" fill="${url("g")}"/>
      <rect x="66" y="-3" width="120" height="14" rx="7" fill="#fff" opacity=".45"/>
      <text x="126" y="21" text-anchor="middle" ${font} font-size="22" fill="#7a5600" opacity=".35" transform="translate(1.5 1.5)">SALE</text>
      <text x="126" y="21" text-anchor="middle" ${font} font-size="22" fill="#2b1a22">SALE</text>
      <text x="126" y="39" text-anchor="middle" ${font} font-size="14" fill="${c.side}">${opts.sign}</text></g>` : "";
  const label = opts.brand ? `${esc(opts.brand.name)}'s salesman, a 3D Dhoondu dressed in the brand's colours with a bow tie and name badge`
    : opts.sale ? "Dhoondo's sale alert character, a 3D shopping bag holding a SALE sign" : "Dhoondu, Dhoondo's guide, a 3D shopping bag with a magnifying glass";
  const initials = opts.brand ? esc(opts.brand.name.replace(/[^A-Za-z0-9]/g, "").slice(0, 3).toUpperCase()) : "";
  // Salesman outfit: white collar, a shiny gold bow tie and a name badge with the brand's letters.
  const suit = opts.brand ? `<g class="m-suit">
        <path d="M74 74 l30 18 l30 -18 z" fill="${url("h")}"/><path d="M104 92 l-30 -18 h6 z" fill="#fff" opacity=".8"/>
        <g class="m-bow"><path d="M104 93 l-17 -10 q-3 10 0 20 z" fill="${url("t")}"/><path d="M104 93 l17 -10 q3 10 0 20 z" fill="${url("t")}"/>
          <ellipse cx="96" cy="88" rx="5" ry="2.5" fill="#fff" opacity=".55"/>${ball(104, 93, 5.5, "t")}</g>
        <g class="m-badge"><rect x="122" y="171" width="36" height="22" rx="5" fill="#000" opacity=".18"/>
          <rect x="120" y="168" width="36" height="22" rx="5" fill="${url("h")}"/>
          <rect x="120" y="168" width="36" height="6" rx="3" fill="${url("t")}"/>
          <text x="138" y="187" text-anchor="middle" ${font} font-size="${initials.length > 2 ? 10 : 12}" fill="#2b1a22">${initials}</text></g>
      </g>` : "";
  // The salesman holds out a little shopping bag (a present for you!) instead of the magnifying glass.
  const offer = opts.brand ? `<g class="m-offer">
        ${tube("M160 120 q20 6 28 -4", c.body, c.side, c.light, 10)}
        ${tube("M192 96 v-6 a8 8 0 0 1 16 0 v6", "#c58f00", "#8a6300", "#ffe680", 5)}
        <path d="M216 96 l5 -4 l-3 30 l-5 4 z" fill="#b98400"/>
        <path d="M184 96 h32 l-3 30 h-26 z" fill="${url("t")}"/>
        <path d="M188 99 h6 l-1 20 h-3 z" fill="#fff" opacity=".45"/>
        <path d="M194 108 l6 6 l8 -10" fill="none" stroke="${c.side}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>
        ${ball(186, 114, 9, "h")}
      </g>` : "";
  const glass = opts.sale || opts.brand ? "" : `<g class="m-glass">
        ${tube("M160 120 q20 6 26 -8", c.body, c.side, c.light, 10)}
        ${tube("M186 112 l14 -22", "#4b5563", "#1f2937", "#9aa4b4", 10)}
        <circle cx="204" cy="78" r="17" fill="${url("mt")}"/>
        <circle cx="204" cy="78" r="12.5" fill="${url("l")}"/>
        <path d="M196 71 q4 -6 11 -5" stroke="#fff" stroke-width="3" stroke-linecap="round" fill="none"/>
        ${ball(184, 114, 9, "h")}
      </g>`;
  const holdSign = opts.sale ? `${tube("M160 120 q14 -10 -6 -52", c.body, c.side, c.light, 10)}${ball(155, 70, 9, "h")}` : "";
  return `<svg class="mascot m3d${opts.sad ? " sad" : ""}${opts.sale ? " m-sale" : ""}${opts.brand ? " m-brand" : ""}" viewBox="0 -10 228 240" role="img" aria-label="${label}">
    ${defs}
    <ellipse class="m-shadow" cx="108" cy="220" rx="66" ry="11" fill="${url("fl")}"/>
    <g class="m-all">
      <g class="m-feet">${`<ellipse cx="80" cy="207" rx="17" ry="10" fill="${url("f")}"/><ellipse cx="130" cy="207" rx="17" ry="10" fill="${url("f")}"/>`}
        <ellipse cx="75" cy="202" rx="6" ry="2.5" fill="#fff" opacity=".45"/><ellipse cx="125" cy="202" rx="6" ry="2.5" fill="#fff" opacity=".45"/></g>
      <path d="M44 74 L62 62 H182 L164 74 Z" fill="${url("i")}"/>
      ${tube("M80 70 v-12 a26 26 0 0 1 52 0 v12", c.body, c.side, c.light, 11)}
      <path d="M164 74 L182 62 L174 182 a10 10 0 0 1 -6 8 L156 199 Z" fill="${url("s")}"/>
      <path d="M44 74 h120 l-8 120 a12 12 0 0 1 -12 11 h-80 a12 12 0 0 1 -12 -11 z" fill="${url("b")}"/>
      <path d="M44 74 h120 l-8 120 a12 12 0 0 1 -12 11 h-80 a12 12 0 0 1 -12 -11 z" fill="${url("ao")}"/>
      <path d="M44 74 h120 l-8 120 a12 12 0 0 1 -12 11 h-80 a12 12 0 0 1 -12 -11 z" fill="${url("sh")}"/>
      <path d="M45 74 H163" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".55"/>
      <path d="M164 74 L182 62" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".3"/>
      <path d="M56 86 q2 28 4 46" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".35" fill="none"/>
      <g class="m-face">
        <ellipse cx="104" cy="126" rx="44" ry="28" fill="#000" opacity=".06"/>
        <g class="m-eyes">
          <ellipse cx="86" cy="125" rx="14" ry="17" fill="#000" opacity=".14"/><ellipse cx="126" cy="125" rx="14" ry="17" fill="#000" opacity=".14"/>
          <ellipse cx="84" cy="122" rx="14" ry="17" fill="${url("e")}"/>
          <ellipse cx="124" cy="122" rx="14" ry="17" fill="${url("e")}"/>
          <g class="m-pupils"><circle cx="87" cy="125" r="7.5" fill="${url("p")}"/><circle cx="127" cy="125" r="7.5" fill="${url("p")}"/>
            <g fill="#fff"><circle cx="89.5" cy="121.5" r="2.8"/><circle cx="129.5" cy="121.5" r="2.8"/><circle cx="84.5" cy="128.5" r="1.2" opacity=".8"/><circle cx="124.5" cy="128.5" r="1.2" opacity=".8"/></g></g>
        </g>
        <ellipse cx="67" cy="147" rx="12" ry="7.5" fill="${url("ck")}"/><ellipse cx="141" cy="147" rx="12" ry="7.5" fill="${url("ck")}"/>
        <g class="m-mouth"><path d="M89 149 q15 20 30 0 z" fill="${url("m")}" stroke="${c.dark}" stroke-width="2.5" stroke-linejoin="round"/>
          <path d="M97 158 q7 -5 14 0 q-7 5 -14 0 z" fill="#ff7a9c"/><path d="M92 150.5 h24" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".5"/></g>
      </g>
      ${suit}
      <g class="m-wave">${tube("M46 112 q-24 -8 -30 -32", c.body, c.side, c.light, 10)}${ball(15, 76, 11, "h")}</g>
      ${glass}${offer}${holdSign}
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

// Dhoondu as a real 3D model: a host that js/dhoondu3d.js fills with a moving 3D drawing (three.js).
// The flat SVG sits inside as the fallback until the 3D one is ready, or if the device has no WebGL.
function mascot(opts = {}) {
  const svg = mascotSvg(opts);
  const label = (/aria-label="([^"]*)"/.exec(svg) || [])[1] || "Dhoondu";
  const c = opts.brand ? brandColours(opts.brand) : opts.sale ? SALE_COLOURS : GUIDE_COLOURS;
  const sign = opts.sale ? (opts.sign || opts.signText || "ON NOW") : "";
  const d3 = { kind: opts.brand ? "brand" : opts.sale ? "sale" : "guide", body: c.body, tie: c.tie || "", sign, sad: !!opts.sad,
    initials: opts.brand ? opts.brand.name.replace(/[^A-Za-z0-9]/g, "").slice(0, 3).toUpperCase() : "" };
  return `<span class="mascot-3d${opts.sad ? " sad" : ""}${opts.sale ? " m-sale" : ""}${opts.brand ? " m-brand" : ""}" role="img" aria-label="${label.replace(/3D /, "")}" data-d3="${encodeURIComponent(JSON.stringify(d3))}">${svg.replace('role="img"', 'aria-hidden="true"').replace(/ aria-label="[^"]*"/, "")}</span>`;
}

// The opening screen's Dhoondu is written into index.html (so it shows before scripts load); swap it for the 3D one.
(() => {
  const old = document.querySelector("#splash svg.sp-logo");
  if (old) old.outerHTML = `<div class="sp-logo">${mascot()}</div>`;
})();
