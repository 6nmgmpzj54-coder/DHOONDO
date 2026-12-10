// Product illustrations. Each product gets an SVG drawing based on what it is
// (necklace, kurta, bag...) in its own colours. If a product has a real photo
// URL in data.js (the 6th field), app.js shows that photo instead.
"use strict";

// [studio background, main colour, accent]: neutral backdrops and muted, fabric-like colours.
const PALETTES = [
  ["#f2f1ee", "#1f2a44", "#c9a96e"], ["#efeeeb", "#6b1f2a", "#d8c3a5"], ["#f3f2f0", "#4f5d3a", "#e6dccb"],
  ["#eeedea", "#2f3e46", "#b08d57"], ["#f1efec", "#b98e72", "#3b3a36"], ["#f0efed", "#7a3b4a", "#c8b9a6"],
  ["#efefed", "#2d5b57", "#d9cbb5"], ["#f2f0ed", "#3a3a3c", "#a68a64"],
];

// Shared gradients and lighting filters, added to the page once. They give the drawings
// studio lighting: shiny metal, pearls, glossy gems, woven fabric and soft shadows.
const ART_DEFS = `<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>
  <linearGradient id="dh-gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff4b8"/><stop offset=".28" stop-color="#e5b53e"/><stop offset=".5" stop-color="#a5731a"/><stop offset=".72" stop-color="#f7da80"/><stop offset="1" stop-color="#94640f"/></linearGradient>
  <linearGradient id="dh-silver" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".3" stop-color="#c8ccd4"/><stop offset=".52" stop-color="#868b95"/><stop offset=".75" stop-color="#eef0f4"/><stop offset="1" stop-color="#767b85"/></linearGradient>
  <radialGradient id="dh-pearl" cx=".34" cy=".3" r=".8"><stop offset="0" stop-color="#ffffff"/><stop offset=".45" stop-color="#f6efe9"/><stop offset=".8" stop-color="#dcd0c8"/><stop offset="1" stop-color="#b9ada5"/></radialGradient>
  <linearGradient id="dh-studio" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".6"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset=".7" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".07"/></linearGradient>
  <radialGradient id="dh-spot" cx=".42" cy=".38" r=".62"><stop offset="0" stop-color="#fff" stop-opacity=".75"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
  <radialGradient id="dh-vignette" cx=".5" cy=".45" r=".78"><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".08"/></radialGradient>
  <linearGradient id="dh-glass" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity=".05"/><stop offset=".18" stop-color="#fff" stop-opacity=".55"/><stop offset=".3" stop-color="#fff" stop-opacity=".08"/><stop offset=".82" stop-color="#000" stop-opacity=".0"/><stop offset="1" stop-color="#000" stop-opacity=".22"/></linearGradient>
  <linearGradient id="dh-wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".62" stop-color="#fff" stop-opacity="0"/><stop offset=".62" stop-color="#000" stop-opacity=".05"/><stop offset="1" stop-color="#000" stop-opacity=".12"/></linearGradient>
  <linearGradient id="dh-podium" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#000" stop-opacity=".22"/><stop offset=".3" stop-color="#fff" stop-opacity=".35"/><stop offset=".55" stop-color="#fff" stop-opacity=".1"/><stop offset="1" stop-color="#000" stop-opacity=".28"/></linearGradient>
  <radialGradient id="dh-podtop" cx=".45" cy=".35" r=".75"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".7" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#e9e5df" stop-opacity=".6"/></radialGradient>
  <linearGradient id="dh-reflect" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset=".35" stop-color="#fff" stop-opacity="0"/></linearGradient>
  <mask id="dh-refmask" maskContentUnits="userSpaceOnUse"><rect x="0" y="168" width="200" height="40" fill="url(#dh-reflect)"/></mask>
  <radialGradient id="dh-rim" cx=".5" cy=".5" r=".5"><stop offset=".75" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff" stop-opacity=".5"/></radialGradient>
  <filter id="dh-blur" x="-50%" y="-200%" width="200%" height="500%"><feGaussianBlur stdDeviation="5"/></filter>
  <filter id="dh-shiny" x="-25%" y="-25%" width="150%" height="150%">
    <feGaussianBlur in="SourceAlpha" stdDeviation="2" result="b"/>
    <feSpecularLighting in="b" surfaceScale="5" specularConstant="1.2" specularExponent="24" lighting-color="#ffffff" result="s"><fePointLight x="50" y="20" z="110"/></feSpecularLighting>
    <feComposite in="s" in2="SourceAlpha" operator="in" result="s2"/>
    <feComposite in="SourceGraphic" in2="s2" operator="arithmetic" k1="0" k2="1" k3=".9" k4="0" result="lit"/>
    <feDropShadow in="lit" dx="0" dy="4" stdDeviation="4" flood-color="#000" flood-opacity=".18"/>
  </filter>
  <filter id="dh-fabric" x="-20%" y="-20%" width="140%" height="140%">
    <feTurbulence type="fractalNoise" baseFrequency="1.4" numOctaves="2" seed="7" result="n"/>
    <feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -.7 .38" result="weave"/>
    <feComposite in="weave" in2="SourceAlpha" operator="in" result="tex"/>
    <feGaussianBlur in="SourceAlpha" stdDeviation="6" result="b"/>
    <feDiffuseLighting in="b" surfaceScale="4" diffuseConstant="1.15" lighting-color="#ffffff" result="d"><feDistantLight azimuth="230" elevation="58"/></feDiffuseLighting>
    <feComposite in="SourceGraphic" in2="d" operator="arithmetic" k1="1.05" k2="0" k3="0" k4="0" result="shaded"/>
    <feComposite in="tex" in2="shaded" operator="over" result="t"/>
    <feComposite in="t" in2="SourceAlpha" operator="in" result="t2"/>
    <feDropShadow in="t2" dx="0" dy="4" stdDeviation="5" flood-color="#000" flood-opacity=".14"/>
  </filter>
</defs></svg>`;
if (typeof document !== "undefined") document.addEventListener("DOMContentLoaded", () => document.body.insertAdjacentHTML("afterbegin", ART_DEFS));

function artType(name, category) {
  const n = name.toLowerCase();
  if (category === "Fragrance") return "bottle";
  const rules = [
    [/turtle neck\b/, "sweater"], [/necklace|choker|pendant|locket|collar/, "necklace"], [/jhumka|earring|stud|hoop/, "earrings"],
    [/bangle/, "bangles"], [/ring set|ring\b/, "rings"], [/anklet|payal/, "anklet"], [/tikka/, "tikka"], [/watch/, "watch"],
    [/clip/, "clips"], [/scarf|dupatta|shawl/, "shawl"], [/waistcoat/, "waistcoat"], [/jeans|trouser|chino/, "trousers"],
    [/tee\b|t-shirt/, "tee"], [/hoodie/, "hoodie"], [/sweater|top/, "sweater"], [/jacket|puffer/, "jacket"],
    [/bag|tote|clutch|potli/, "bag"], [/khussa|sandal|chappal|flats/, "sandal"], [/sneaker/, "sneaker"],
    [/perfume|mist/, "bottle"], [/bedsheet|duvet|towel|cushion/, "textile"], [/frock/, "frock"],
    [/suit|lawn|chiffon|formal|3-piece|2-piece/, "suit"], [/kurta|kurti|kameez|shirt|latha/, "kurta"],
  ];
  for (const [re, t] of rules) if (re.test(n)) return t;
  return { Jewellery: "necklace", Bags: "bag", Footwear: "sandal", Fragrance: "bottle", Home: "textile" }[category] || "kurta";
}

const turtle = (x, y, s, c) => `<g transform="translate(${x} ${y}) scale(${s})"><ellipse cx="0" cy="0" rx="14" ry="11" fill="${c}" stroke="#2b1a22" stroke-width="2"/><path d="M-7 -4 L0 -8 L7 -4 L7 4 L0 8 L-7 4 Z" fill="none" stroke="#2b1a22" stroke-width="1.5"/><circle cx="0" cy="-15" r="5" fill="${c}" stroke="#2b1a22" stroke-width="2"/><g fill="${c}" stroke="#2b1a22" stroke-width="1.5"><ellipse cx="-14" cy="-8" rx="5" ry="3"/><ellipse cx="14" cy="-8" rx="5" ry="3"/><ellipse cx="-13" cy="9" rx="5" ry="3"/><ellipse cx="13" cy="9" rx="5" ry="3"/></g></g>`;

const METAL_TYPES = ["necklace", "earrings", "bangles", "rings", "anklet", "tikka", "watch"];
function drawItem(type, name, [bg, a, b]) {
  if (METAL_TYPES.includes(type)) a = /silver|oxidised/i.test(name) ? "url(#dh-silver)" : "url(#dh-gold)";
  const o = `stroke="#2b1a22" stroke-width="3" stroke-linejoin="round"`;
  const isTurtle = /turtle/i.test(name) && type !== "sweater";
  const embroidery = (x, y, w) => Array.from({ length: Math.max(2, Math.floor(w / 14)) }, (_, i) => `<circle cx="${x + 7 + i * 14}" cy="${y}" r="1.7" fill="${b}" opacity=".8"/>`).join("");
  switch (type) {
    case "necklace": {
      const pend = isTurtle ? turtle(100, 132, 1.25, b) : /heart|locket/i.test(name) ? `<path d="M100 150 C70 128 78 108 92 112 C97 113 100 118 100 120 C100 118 103 113 108 112 C122 108 130 128 100 150 Z" fill="${b}" ${o}/>`
        : /butterfly/i.test(name) ? `<g fill="${b}" ${o}><path d="M100 128 C80 104 66 116 74 132 C66 146 84 152 100 136 Z"/><path d="M100 128 C120 104 134 116 126 132 C134 146 116 152 100 136 Z"/></g>`
        : `<path d="M100 112 L116 132 L100 156 L84 132 Z" fill="${b}" ${o}/><circle cx="100" cy="132" r="5" fill="#fff"/>`;
      const beads = /pearl|kundan|layered|collar/i.test(name) ? Array.from({ length: 13 }, (_, i) => { const t = i / 12, x = 46 + t * 108, y = 52 + Math.sin(t * Math.PI) * 52; return `<circle cx="${x}" cy="${y}" r="5.5" fill="${/pearl/i.test(name) ? "url(#dh-pearl)" : "url(#dh-gold)"}" stroke="#2b1a22" stroke-width="1"/>`; }).join("") : "";
      return `<path d="M46 50 Q100 140 154 50" fill="none" stroke="${a}" stroke-width="5" stroke-linecap="round"/>${beads}<g class="pend">${pend}</g>`;
    }
    case "earrings": {
      const one = x => /hoop/i.test(name) ? `<circle cx="${x}" cy="110" r="26" fill="none" stroke="${a}" stroke-width="7"/><circle cx="${x}" cy="110" r="29" fill="none" stroke="#2b1a22" stroke-width="2"/>`
        : /stud/i.test(name) && /turtle/i.test(name) ? turtle(x, 100, 1.1, b)
        : /pearl/i.test(name) ? `<circle cx="${x}" cy="72" r="6" fill="${b}" ${o}/><line x1="${x}" y1="78" x2="${x}" y2="104" stroke="#2b1a22" stroke-width="2"/><circle cx="${x}" cy="118" r="15" fill="url(#dh-pearl)" ${o}/>`
        : `<circle cx="${x}" cy="66" r="8" fill="${b}" ${o}/><path d="M${x - 24} 128 Q${x} 72 ${x + 24} 128 Z" fill="${a}" ${o}/>${[-18, -6, 6, 18].map(d => `<circle cx="${x + d}" cy="138" r="5" fill="${b}" stroke="#2b1a22" stroke-width="1.5"/>`).join("")}`;
      return [66, 134].map((x, i) => `<g class="sw" style="transform-origin:${x}px 62px;animation-delay:${i * -0.7}s">${one(x)}</g>`).join("");
    }
    case "bangles": return [0, 1, 2, 3].map(i => `<ellipse cx="${100}" cy="${78 + i * 16}" rx="56" ry="22" fill="none" stroke="${[a, b, "#fff", a][i]}" stroke-width="9"/>`).join("") + `<ellipse cx="100" cy="78" rx="61" ry="27" fill="none" stroke="#2b1a22" stroke-width="2"/><ellipse cx="100" cy="126" rx="61" ry="27" fill="none" stroke="#2b1a22" stroke-width="2"/>`;
    case "rings": return [70, 100, 130].map((x, i) => `<g class="pop" style="animation-delay:${i * 0.25}s"><circle cx="${x}" cy="118" r="22" fill="none" stroke="${i % 2 ? b : a}" stroke-width="8"/><path d="M${x - 9} 92 L${x} 80 L${x + 9} 92 L${x} 100 Z" fill="#fff" ${o}/></g>`).join("");
    case "anklet": return `<path d="M30 96 Q100 150 170 96" fill="none" stroke="${a}" stroke-width="5"/>` + [50, 75, 100, 125, 150].map((x, i) => `<circle cx="${x}" cy="${118 + (i === 2 ? 14 : i % 2 ? 9 : 2)}" r="7" fill="${b}" ${o}/>`).join("");
    case "tikka": return `<line x1="100" y1="30" x2="100" y2="92" stroke="${a}" stroke-width="4" stroke-dasharray="6 4"/><circle cx="100" cy="100" r="12" fill="${b}" ${o}/><path d="M100 114 C126 134 120 168 100 168 C80 168 74 134 100 114 Z" fill="${a}" ${o}/><circle cx="100" cy="146" r="7" fill="#fff"/>`;
    case "watch": return `<rect x="86" y="30" width="28" height="140" rx="10" fill="${a}" ${o}/><circle cx="100" cy="100" r="34" fill="#fff" ${o}/><g class="hand"><path d="M100 76 V100" stroke="#2b1a22" stroke-width="3" stroke-linecap="round"/></g><path d="M100 100 L114 108" stroke="#2b1a22" stroke-width="3" stroke-linecap="round"/><circle cx="100" cy="100" r="3.5" fill="#2b1a22"/>`;
    case "clips": return [60, 100, 140].map((x, i) => `<g class="pop" style="animation-delay:${i * 0.25}s"><path d="M${x - 16} 80 Q${x} 60 ${x + 16} 80 L${x + 10} 132 Q${x} 140 ${x - 10} 132 Z" fill="${[a, b, "#fff"][i]}" ${o}/></g>`).join("");
    case "shawl": return `<path d="M40 56 L160 56 L150 150 L50 150 Z" fill="${a}" ${o}/><path d="M50 150 L150 150" stroke="${b}" stroke-width="10"/>${embroidery(52, 76, 96)}${/turtle/i.test(name) ? turtle(78, 110, .8, b) + turtle(122, 112, .8, "#fff") : `<path d="M60 104 Q100 84 140 104" fill="none" stroke="${b}" stroke-width="4"/>`}${[60, 80, 100, 120, 140].map(x => `<line x1="${x}" y1="152" x2="${x}" y2="166" stroke="#2b1a22" stroke-width="2"/>`).join("")}`;
    case "kurta": case "suit": case "frock": {
      const long = type === "frock" ? `<path d="M76 92 L56 168 L144 168 L124 92 Z" fill="${a}" ${o}/>` : `<path d="M74 60 L126 60 L130 168 L70 168 Z" fill="${a}" ${o}/>`;
      const sleeves = `<path d="M74 60 L48 72 L40 120 L58 122 L66 88 Z" fill="${a}" ${o}/><path d="M126 60 L152 72 L160 120 L142 122 L134 88 Z" fill="${a}" ${o}/>`;
      const neck = `<path d="M88 60 Q100 82 112 60" fill="#fff" ${o}/><line x1="100" y1="74" x2="100" y2="104" stroke="${b}" stroke-width="4"/>`;
      const dupatta = type === "suit" ? `<path d="M118 60 Q170 90 150 176 L136 176 Q150 104 112 66 Z" fill="${b}" opacity=".85" ${o}/>` : "";
      return sleeves + (type === "frock" ? `<path d="M80 58 L120 58 L124 96 L76 96 Z" fill="${a}" ${o}/>` : "") + long + neck + embroidery(72, 156, 56) + dupatta;
    }
    case "waistcoat": return `<path d="M66 50 L94 50 L100 100 L106 50 L134 50 L140 168 L60 168 Z" fill="${a}" ${o}/>${[100, 120, 140].map(y => `<circle cx="100" cy="${y}" r="4" fill="${b}"/>`).join("")}${embroidery(64, 160, 72)}`;
    case "trousers": return `<path d="M64 40 L136 40 L144 172 L108 172 L100 84 L92 172 L56 172 Z" fill="${a}" ${o}/><line x1="64" y1="54" x2="136" y2="54" stroke="#2b1a22" stroke-width="2"/>${/jeans/i.test(name) ? `<path d="M74 58 Q80 70 92 64 M126 58 Q120 70 108 64" fill="none" stroke="${b}" stroke-width="3"/>` : ""}`;
    case "tee": return `<path d="M72 46 L52 54 L34 82 L54 94 L64 80 L64 164 L136 164 L136 80 L146 94 L166 82 L148 54 L128 46 Q100 64 72 46 Z" fill="${a}" ${o}/><circle cx="100" cy="112" r="20" fill="${b}" ${o}/><path d="M92 112 L100 102 L108 112 L100 122 Z" fill="#fff"/>`;
    case "hoodie": case "sweater": case "jacket": {
      const body = `<path d="M70 52 L44 66 L34 150 L56 154 L64 96 L64 168 L136 168 L136 96 L144 154 L166 150 L156 66 L130 52 Z" fill="${a}" ${o}/>`;
      const top = type === "hoodie" ? `<path d="M74 56 Q100 22 126 56 Q100 80 74 56 Z" fill="${a}" ${o}/><path d="M92 70 V96 M108 70 V96" stroke="#fff" stroke-width="3"/><rect x="78" y="126" width="44" height="24" rx="6" fill="none" stroke="#2b1a22" stroke-width="2"/>`
        : type === "jacket" ? `<line x1="100" y1="56" x2="100" y2="168" stroke="#2b1a22" stroke-width="3"/>${[84, 108, 132].map(y => `<path d="M64 ${y} H136" stroke="#2b1a22" stroke-width="1.5" opacity=".5"/>`).join("")}<path d="M80 52 Q100 66 120 52 L118 40 Q100 48 82 40 Z" fill="${b}" ${o}/>`
        : `<rect x="84" y="30" width="32" height="30" rx="8" fill="${a}" ${o}/>${[40, 48].map(y => `<line x1="86" y1="${y}" x2="114" y2="${y}" stroke="#2b1a22" stroke-width="1.5"/>`).join("")}${[76, 88, 100, 112, 124].map(x => `<line x1="${x}" y1="70" x2="${x}" y2="160" stroke="#2b1a22" stroke-width="1.2" opacity=".35"/>`).join("")}`;
      return body + top;
    }
    case "bag": {
      if (/clutch|potli/i.test(name)) return /potli/i.test(name)
        ? `<path d="M70 82 Q60 160 100 166 Q140 160 130 82 Z" fill="${a}" ${o}/><path d="M70 82 Q100 70 130 82 L136 66 Q100 76 64 66 Z" fill="${b}" ${o}/>${embroidery(74, 130, 52)}`
        : `<rect x="40" y="76" width="120" height="70" rx="12" fill="${a}" ${o}/><path d="M40 90 L100 120 L160 90" fill="none" stroke="#2b1a22" stroke-width="3"/><circle cx="100" cy="120" r="7" fill="${b}" ${o}/>${embroidery(46, 136, 108)}`;
      const strap = /cross/i.test(name) ? `<path d="M64 86 Q100 10 136 86" fill="none" stroke="${b}" stroke-width="6"/>` : `<path d="M74 86 V68 Q100 36 126 68 V86" fill="none" stroke="${b}" stroke-width="8"/>`;
      return strap + `<path d="M50 86 L150 86 L160 168 L40 168 Z" fill="${a}" ${o}/><rect x="88" y="100" width="24" height="12" rx="3" fill="${b}" ${o}/>`;
    }
    case "sandal": return /khussa|flats/i.test(name)
      ? `<path d="M30 130 Q36 96 90 100 Q120 102 150 84 Q172 88 170 120 Q160 146 120 146 L40 146 Q28 142 30 130 Z" fill="${a}" ${o}/>${embroidery(60, 118, 80)}<path d="M150 84 Q164 70 176 76" fill="none" stroke="${b}" stroke-width="4"/>`
      : `<path d="M30 140 L170 140 L170 152 L30 152 Z" fill="${b}" ${o}/>${/heel/i.test(name) ? `<rect x="140" y="152" width="18" height="22" fill="${b}" ${o}/>` : ""}<path d="M60 140 Q70 96 100 98 Q130 100 140 140" fill="none" stroke="${a}" stroke-width="10"/><path d="M84 140 L110 104" stroke="${a}" stroke-width="8"/>`;
    case "sneaker": return `<path d="M26 136 Q30 96 64 92 L92 108 Q130 112 170 124 Q178 136 170 148 L30 148 Q24 144 26 136 Z" fill="${a}" ${o}/><path d="M26 144 L172 144" stroke="#fff" stroke-width="8"/>${[70, 82, 94].map(x => `<line x1="${x}" y1="100" x2="${x + 8}" y2="116" stroke="#fff" stroke-width="3"/>`).join("")}`;
    case "bottle": return `<rect x="66" y="74" width="68" height="94" rx="14" fill="${a}" fill-opacity=".82" ${o}/><rect x="70" y="96" width="60" height="68" rx="10" fill="${a}" opacity=".55"/><rect x="66" y="74" width="68" height="94" rx="14" fill="url(#dh-glass)"/><g class="mist" fill="#fff" stroke="#2b1a22" stroke-width="1.2">${[[74, 44, 6], [62, 34, 8], [52, 22, 5], [78, 26, 4]].map(([x, y, r], i) => `<circle cx="${x}" cy="${y}" r="${r}" style="animation-delay:${i * 0.18}s"/>`).join("")}</g><rect x="86" y="46" width="28" height="28" rx="3" fill="url(#dh-gold)" ${o}/><rect x="80" y="100" width="40" height="40" rx="4" fill="#fff" opacity=".9"/><text x="100" y="125" text-anchor="middle" font-size="12" font-weight="700" fill="#2b1a22" font-family="sans-serif">${/attar/i.test(name) ? "ATTAR" : /oud/i.test(name) ? "OUD" : /mist/i.test(name) ? "MIST" : /toilette|cologne/i.test(name) ? "EDT" : /spray/i.test(name) ? "SPRAY" : "EDP"}</text>`;
    case "textile": return /towel/i.test(name)
      ? [0, 1, 2].map(i => `<rect x="${44 + i * 6}" y="${126 - i * 26}" width="${112 - i * 12}" height="26" rx="6" fill="${[a, b, "#fff"][i]}" ${o}/>`).join("")
      : /cushion/i.test(name) ? `<rect x="40" y="70" width="70" height="70" rx="12" fill="${a}" ${o}/><rect x="92" y="84" width="70" height="70" rx="12" fill="${b}" ${o}/>${embroidery(100, 118, 54)}`
      : `<path d="M30 130 L60 70 L170 70 L140 130 Z" fill="${a}" ${o}/><path d="M30 130 L140 130 L140 150 L30 150 Z" fill="${b}" ${o}/><rect x="70" y="80" width="40" height="18" rx="8" fill="#fff" ${o}/><rect x="116" y="80" width="40" height="18" rx="8" fill="#fff" ${o}/>`;
  }
  return "";
}

// Each kind of item moves in its own way (see "product animations" in style.css):
// jewellery swings and sparkles, clothes sway on a hanger, shoes walk, bags swing, perfume sprays.
const JEWELLERY = ["necklace", "earrings", "bangles", "rings", "anklet", "tikka", "watch", "clips"];
const sparkle = (x, y, s, d) => `<path class="spark" style="animation-delay:${d}s;transform-origin:${x}px ${y}px" d="M${x} ${y - s} Q${x} ${y} ${x + s} ${y} Q${x} ${y} ${x} ${y + s} Q${x} ${y} ${x - s} ${y} Q${x} ${y} ${x} ${y - s} Z" fill="#fff" stroke="#f4b400" stroke-width="1.5"/>`;

// A round studio podium the product stands on, in a tint of its colours, for a 3D product-shot look.
const podium = pal => `<g class="podium"><path d="M28 178 v26 h144 v-26 z" fill="${pal[2]}"/><path d="M28 178 v26 h144 v-26 z" fill="#fff" opacity=".28"/><path d="M28 178 v26 h144 v-26 z" fill="url(#dh-podium)"/><ellipse cx="100" cy="178" rx="72" ry="13" fill="${pal[2]}"/><ellipse cx="100" cy="178" rx="72" ry="13" fill="#fff" opacity=".3"/><ellipse cx="100" cy="178" rx="72" ry="13" fill="url(#dh-podtop)"/><ellipse cx="100" cy="178" rx="72" ry="13" fill="url(#dh-rim)"/></g>`;
function productArt(p) {
  const pal = PALETTES[p.id % PALETTES.length];
  const type = artType(p.name, p.category);
  const delay = -((p.id * 0.37) % 3).toFixed(2);
  const sparks = "";
  // Thinner, softer outlines than a cartoon: a translucent dark edge, half as thick.
  const item = drawItem(type, p.name, pal).replace(/stroke="#2b1a22" stroke-width="([\d.]+)"/g, (_, w) => `stroke="rgba(0,0,0,.13)" stroke-width="${(w * 0.3).toFixed(1)}"`);
  const look = JEWELLERY.includes(type) || type === "bottle" ? "dh-shiny" : "dh-fabric";
  return `<svg class="art" viewBox="0 0 200 200" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${p.name.replace(/"/g, "")}"><rect width="200" height="200" fill="${pal[0]}"/><rect width="200" height="200" fill="url(#dh-wall)"/><circle cx="100" cy="92" r="110" fill="url(#dh-spot)"/>${podium(pal)}<g class="refl" mask="url(#dh-refmask)" opacity=".5"><g transform="translate(0 352) scale(1 -1)"><g class="it it-${type}" style="animation-delay:${delay}s">${item}</g></g></g><ellipse class="floor" cx="100" cy="176" rx="56" ry="6" fill="#000" opacity=".22" filter="url(#dh-blur)"/><g class="it it-${type}" style="animation-delay:${delay}s"><g filter="url(#${look})">${item}</g></g><rect width="200" height="200" fill="url(#dh-vignette)"/>${sparks}<rect class="shine" x="-90" y="-20" width="60" height="240" fill="#fff" opacity=".12" transform="skewX(-18)" style="animation-delay:${(p.id % 9) * 0.6}s"/></svg>`;
}
