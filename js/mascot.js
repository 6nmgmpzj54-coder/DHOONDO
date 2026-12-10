// Dhoondo, the app's character: a shopping bag with a magnifying glass.
// mascot({ sign }) returns an SVG string. Animations live in style.css (.m-*).
"use strict";

function mascot(opts = {}) {
  const sign = opts.sign ? `<g class="m-sign">
      <rect x="62" y="-6" width="128" height="52" rx="10" fill="#ffe24a" stroke="#2b1a22" stroke-width="4"/>
      <text x="126" y="20" text-anchor="middle" font-family="Plus Jakarta Sans, system-ui, sans-serif" font-weight="800" font-size="22" fill="#2b1a22">SALE</text>
      <text x="126" y="39" text-anchor="middle" font-family="Plus Jakarta Sans, system-ui, sans-serif" font-weight="800" font-size="14" fill="#256ac4">${opts.sign}</text>
      <path d="M150 46 L156 70" stroke="#2b1a22" stroke-width="5" stroke-linecap="round"/></g>` : "";
  return `<svg class="mascot${opts.sad ? " sad" : ""}" viewBox="0 -10 220 240" role="img" aria-label="Dhoondu, Dhoondo's shopping bag character">
    <ellipse class="m-shadow" cx="104" cy="222" rx="54" ry="8" fill="#000" opacity=".15"/>
    <g class="m-all">
      <g class="m-feet" fill="#266bc6" stroke="#2b1a22" stroke-width="4"><ellipse cx="80" cy="208" rx="16" ry="9"/><ellipse cx="128" cy="208" rx="16" ry="9"/></g>
      <path d="M78 74 v-14 a26 26 0 0 1 52 0 v14" fill="none" stroke="#2b1a22" stroke-width="13" stroke-linecap="round"/>
      <path d="M78 74 v-14 a26 26 0 0 1 52 0 v14" fill="none" stroke="#2c76d7" stroke-width="7" stroke-linecap="round"/>
      <path d="M44 74 h120 l-8 120 a12 12 0 0 1 -12 11 h-80 a12 12 0 0 1 -12 -11 z" fill="#256ac4" stroke="#2b1a22" stroke-width="5" stroke-linejoin="round"/>
      <path d="M140 80 h18 l-7 108 a10 10 0 0 1 -9 9 h-8 z" fill="#2c76d7" opacity=".55"/>
      <path d="M56 84 q2 30 4 50" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".35" fill="none"/>
      <g class="m-face">
        <g class="m-eyes">
          <ellipse cx="84" cy="122" rx="13" ry="16" fill="#fff" stroke="#2b1a22" stroke-width="4"/>
          <ellipse cx="124" cy="122" rx="13" ry="16" fill="#fff" stroke="#2b1a22" stroke-width="4"/>
          <g class="m-pupils" fill="#2b1a22"><circle cx="87" cy="125" r="6.5"/><circle cx="127" cy="125" r="6.5"/></g>
          <g fill="#fff"><circle cx="89" cy="122" r="2.2"/><circle cx="129" cy="122" r="2.2"/></g>
        </g>
        <g fill="#ff9cc8" opacity=".9"><ellipse cx="68" cy="146" rx="9" ry="5.5"/><ellipse cx="140" cy="146" rx="9" ry="5.5"/></g>
        <path class="m-mouth" d="M92 150 q12 14 24 0" fill="#17427a" stroke="#2b1a22" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
      </g>
      <g class="m-wave"><path d="M46 112 q-24 -8 -30 -32" fill="none" stroke="#2b1a22" stroke-width="7" stroke-linecap="round"/><circle cx="15" cy="76" r="10" fill="#fff" stroke="#2b1a22" stroke-width="4"/></g>
      <g class="m-glass">
        <path d="M160 120 q20 6 26 -8" fill="none" stroke="#2b1a22" stroke-width="7" stroke-linecap="round"/>
        <path d="M186 112 l14 -22" stroke="#2b1a22" stroke-width="9" stroke-linecap="round"/>
        <circle cx="204" cy="78" r="15" fill="#d8f3ff" fill-opacity=".85" stroke="#2b1a22" stroke-width="5"/>
        <path d="M197 72 q4 -5 10 -4" stroke="#fff" stroke-width="3" stroke-linecap="round" fill="none"/>
      </g>
      ${sign}
    </g>
  </svg>`;
}

// Big "there's a sale!" moment: Dhoondo jumps in holding a SALE sign, with confetti.
let salePopTimer;
function celebrateSale(sale, brandName) {
  const box = document.getElementById("sale-pop");
  if (!box || !sale) return;
  const colors = ["#256ac4", "#ffe24a", "#38bdf8", "#4ade80", "#a78bfa", "#fb923c"];
  const confetti = Array.from({ length: 28 }, (_, i) =>
    `<i style="--x:${(Math.random() * 2 - 1) * 170}px;--y:${-120 - Math.random() * 160}px;--r:${Math.random() * 720 - 360}deg;--c:${colors[i % colors.length]};--t:${0.9 + Math.random() * 0.8}s"></i>`).join("");
  box.innerHTML = `<div class="sp-confetti" aria-hidden="true">${confetti}</div>
    <div class="sp-mascot">${mascot({ sign: sale.percent + "% OFF" })}</div>
    <div class="sp-bubble">
      <button type="button" class="sp-close" aria-label="Close">×</button>
      <b>${brandName} sale!</b>
      <span>${sale.title}: ${sale.percent}% off ${sale.category ? sale.category.toLowerCase() : "everything"}. Ends in ${sale.endsInDays} days.</span>
      <a class="btn primary small" href="#brand-${sale.brand}">Shop the sale</a>
    </div>`;
  box.hidden = false; box.dataset.brand = sale.brand;
  box.classList.remove("show"); void box.offsetWidth; box.classList.add("show");
  const close = () => { box.classList.remove("show"); box.classList.add("bye"); setTimeout(() => { box.hidden = true; box.classList.remove("bye"); }, 350); };
  box.querySelector(".sp-close").addEventListener("click", close);
  box.querySelector("a").addEventListener("click", close);
  clearTimeout(salePopTimer); salePopTimer = setTimeout(close, 8000);
  if (typeof Voice !== "undefined") { Voice.sfx("tada"); Voice.say(`Yay! ${brandName} sale! ${sale.percent} percent off ${sale.category ? sale.category.toLowerCase() : "everything"}.`, { bubble: false, clip: "sale-" + sale.brand }); }
}
