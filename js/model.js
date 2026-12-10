// Cartoon models: cute illustrated characters who "wear" a product, or a whole look,
// in that product's own colours. Drawn as SVG on the same 3D podium as the product pictures.
"use strict";

const SKINS = ["#f1c7a5", "#d9a47e", "#b97f5a"];
const HAIRS = ["#2b1d16", "#3b2618", "#1d1714"];
const TOPS = ["kurta", "suit", "frock", "sweater", "tee", "hoodie", "jacket"];
const WESTERN = ["sweater", "tee", "hoodie", "jacket"];

// Which kind of model suits a product: "f", "m" or null (no model, e.g. bedsheets).
function modelGender(p) {
  const type = artType(p.name, p.category);
  if (p.category === "Home" || type === "textile") return null;
  const words = (p.name + " " + (p.tags || "")).toLowerCase();
  if (p.category === "Kids") return type === "frock" || /\bgirls?\b/.test(words) ? "g" : "b";
  if (p.category === "Men" || /\b(men|mens|gents|male|him)\b/.test(words)) return "m";
  return "f";
}

// Turn a list of products into what the model wears.
function outfitFrom(products) {
  const o = {};
  for (const p of products) {
    const t = artType(p.name, p.category), pal = PALETTES[p.id % PALETTES.length];
    const slot = TOPS.includes(t) ? "top" : t === "trousers" ? "bottom" : ["sandal", "sneaker"].includes(t) ? "shoes" : t;
    if (!o[slot]) o[slot] = { type: t, a: pal[1], b: pal[2], name: p.name };
  }
  return o;
}

const metal = name => /silver|oxidi[sz]ed|steel|chandi/i.test(name || "") ? "#c9ccd3" : "#d4a24c";

function modelSvg(gender, outfit, seed, label) {
  const kid = gender === "g" || gender === "b", g = gender === "g" ? "f" : gender === "b" ? "m" : gender;
  const skin = SKINS[seed % SKINS.length], hair = HAIRS[seed % HAIRS.length];
  const top = outfit.top || (g === "f" ? { type: "suit", a: "#e9ddd0", b: "#c49a6c" } : { type: "kurta", a: "#f4f1ea", b: "#c9b89c" });
  const western = WESTERN.includes(top.type);
  const bottom = outfit.bottom || { a: western ? "#3d5a80" : g === "f" ? top.b : "#f4f1ea" };
  const shoes = outfit.shoes || { type: "sandal", a: g === "f" ? "#c49a6c" : "#5b4636", b: "#e8dccb" };
  const hem = top.type === "frock" ? 152 : western ? 118 : 140;
  const o = [];
  const line = `stroke="rgba(0,0,0,.14)" stroke-width=".8"`;

  // Back hair (long for women and girls).
  if (g === "f") o.push(`<path d="M75 40 Q70 ${kid ? 78 : 96} 82 ${kid ? 86 : 104} L118 ${kid ? 86 : 104} Q130 ${kid ? 78 : 96} 125 40 Z" fill="${hair}"/>`);
  // Legs and trousers.
  if (top.type === "frock") o.push(`<rect x="90" y="140" width="8" height="30" rx="4" fill="${skin}"/><rect x="102" y="140" width="8" height="30" rx="4" fill="${skin}"/>`);
  else o.push(`<path d="M86 ${hem - 4} L99 ${hem - 4} L98 170 L88 170 Z" fill="${bottom.a}" ${line}/><path d="M101 ${hem - 4} L114 ${hem - 4} L112 170 L102 170 Z" fill="${bottom.a}" ${line}/>`);
  if (outfit.anklet) { const c = metal(outfit.anklet.name); o.push(`<g fill="${c}"><circle cx="89" cy="168" r="1.3"/><circle cx="93" cy="169" r="1.3"/><circle cx="97" cy="168" r="1.3"/><circle cx="103" cy="168" r="1.3"/><circle cx="107" cy="169" r="1.3"/><circle cx="111" cy="168" r="1.3"/></g>`); }
  // Shoes.
  const sh = shoes.type === "sneaker" ? "#f7f7f5" : shoes.a;
  o.push(`<ellipse cx="92" cy="173" rx="9" ry="4.5" fill="${sh}" ${line}/><ellipse cx="108" cy="173" rx="9" ry="4.5" fill="${sh}" ${line}/>`);
  if (shoes.type === "sneaker") o.push(`<path d="M86 172 h8 M102 172 h8" stroke="${shoes.a}" stroke-width="2" stroke-linecap="round"/>`);
  else o.push(`<path d="M87 171 q5 -3 10 0 M103 171 q5 -3 10 0" stroke="${shoes.b}" stroke-width="1.4" fill="none"/>`);
  // Neck.
  o.push(`<rect x="95" y="60" width="10" height="14" rx="4" fill="${skin}"/>`);
  // Arms (sleeves) behind the body.
  o.push(`<path d="M80 78 Q68 98 69 120" stroke="${top.a}" stroke-width="11" stroke-linecap="round" fill="none"/><path d="M120 78 Q132 98 131 120" stroke="${top.a}" stroke-width="11" stroke-linecap="round" fill="none"/>`);
  o.push(`<circle cx="69" cy="124" r="5" fill="${skin}"/><circle cx="131" cy="124" r="5" fill="${skin}"/>`);
  // Body garment.
  if (top.type === "frock") o.push(`<path d="M84 70 Q100 77 116 70 L122 80 L138 152 Q100 160 62 152 L78 80 Z" fill="${top.a}" ${line}/><path d="M66 146 Q100 154 134 146" stroke="${top.b}" stroke-width="3" fill="none"/><path d="M80 98 Q100 104 120 98" stroke="${top.b}" stroke-width="2" fill="none"/>`);
  else if (western) o.push(`<path d="M82 70 Q100 76 118 70 L126 80 L124 ${hem} Q100 ${hem + 3} 76 ${hem} L74 80 Z" fill="${top.a}" ${line}/>`);
  else if (g === "f") o.push(`<path d="M84 70 Q100 76 116 70 L125 80 L130 ${hem} Q100 ${hem + 5} 70 ${hem} L75 80 Z" fill="${top.a}" ${line}/>`);
  else o.push(`<path d="M82 70 Q100 75 118 70 L126 80 L126 ${hem} Q100 ${hem + 2} 74 ${hem} L74 80 Z" fill="${top.a}" ${line}/>`);
  // Garment details.
  if (top.type === "suit" || (g === "f" && top.type === "kurta")) o.push(`<path d="M92 72 L100 86 L108 72" stroke="${top.b}" stroke-width="2" fill="none"/><g fill="${top.b}" opacity=".85"><circle cx="86" cy="104" r="2"/><circle cx="100" cy="112" r="2"/><circle cx="114" cy="104" r="2"/><circle cx="86" cy="124" r="2"/><circle cx="114" cy="124" r="2"/><circle cx="100" cy="130" r="2"/></g><path d="M72 ${hem - 4} Q100 ${hem + 1} 128 ${hem - 4}" stroke="${top.b}" stroke-width="2.5" fill="none"/>`);
  else if (top.type === "kurta") o.push(`<path d="M100 72 L100 100" stroke="${top.b}" stroke-width="2"/><g fill="${top.b}"><circle cx="100" cy="80" r="1.4"/><circle cx="100" cy="88" r="1.4"/><circle cx="100" cy="96" r="1.4"/></g><path d="M94 70 Q100 74 106 70" stroke="${top.b}" stroke-width="2.5" fill="none"/>`);
  else if (top.type === "tee") o.push(`<path d="M93 71 Q100 78 107 71" stroke="${top.b}" stroke-width="2" fill="none"/><rect x="90" y="90" width="20" height="12" rx="3" fill="${top.b}" opacity=".8"/>`);
  else if (top.type === "hoodie") o.push(`<path d="M86 72 Q100 86 114 72" stroke="${top.b}" stroke-width="3" fill="none"/><path d="M96 80 v12 M104 80 v12" stroke="${top.b}" stroke-width="1.5"/><path d="M86 104 h28 v10 h-28 z" fill="none" stroke="${top.b}" stroke-width="1.5"/>`);
  else if (top.type === "sweater") o.push(`<path d="M92 70 Q100 66 108 70 L108 74 Q100 70 92 74 Z" fill="${top.b}"/><path d="M76 ${hem - 6} H124" stroke="${top.b}" stroke-width="3"/><path d="M84 92 l4 4 l4 -4 l4 4 l4 -4 l4 4 l4 -4 l4 4 l4 -4" stroke="${top.b}" stroke-width="1.5" fill="none"/>`);
  else if (top.type === "jacket") o.push(`<path d="M100 72 V${hem}" stroke="rgba(0,0,0,.25)" stroke-width="1.5"/><path d="M88 70 L100 90 L112 70" fill="${top.b}"/><path d="M76 ${hem - 4} H124" stroke="rgba(0,0,0,.18)" stroke-width="3"/>`);
  // Waistcoat over the top.
  if (outfit.waistcoat) { const w = outfit.waistcoat; o.push(`<path d="M82 72 L96 72 L100 92 L100 128 L78 128 L77 82 Z" fill="${w.a}" ${line}/><path d="M118 72 L104 72 L100 92 L100 128 L122 128 L123 82 Z" fill="${w.a}" ${line}/><g fill="${w.b}"><circle cx="102" cy="100" r="1.5"/><circle cx="102" cy="110" r="1.5"/><circle cx="102" cy="120" r="1.5"/></g>`); }
  // Dupatta or shawl.
  const shawl = outfit.shawl || (g === "f" && !western && top.type !== "frock" && !kid ? { a: top.b, b: top.a } : null);
  if (shawl) o.push(`<path d="M77 74 Q100 100 124 74 L127 84 Q100 112 74 84 Z" fill="${shawl.a}" opacity=".92" ${line}/><path d="M124 76 Q134 110 128 150 L120 150 Q126 112 118 82 Z" fill="${shawl.a}" opacity=".92" ${line}/><path d="M121 146 h8" stroke="${shawl.b}" stroke-width="2"/>`);
  // Jewellery on the body.
  if (outfit.necklace) { const c = metal(outfit.necklace.name); o.push(`<path d="M91 66 Q100 82 109 66" stroke="${c}" stroke-width="2.4" fill="none"/><circle cx="100" cy="76" r="3.2" fill="${c}"/><circle cx="100" cy="76" r="1.6" fill="${outfit.necklace.a}"/>`); }
  if (outfit.bangles) { const c = metal(outfit.bangles.name); o.push(`<g fill="none" stroke="${c}" stroke-width="1.8"><ellipse cx="69" cy="116" rx="6" ry="2"/><ellipse cx="69" cy="119" rx="6" ry="2"/><ellipse cx="131" cy="116" rx="6" ry="2"/><ellipse cx="131" cy="119" rx="6" ry="2"/></g>`); }
  if (outfit.watch) o.push(`<rect x="63" y="114" width="12" height="5" rx="2" fill="#3a3a3c"/><circle cx="69" cy="116.5" r="3.4" fill="${metal(outfit.watch.name)}" stroke="#3a3a3c" stroke-width="1"/>`);
  if (outfit.rings) o.push(`<circle cx="133" cy="126" r="1.8" fill="none" stroke="${metal(outfit.rings.name)}" stroke-width="1.4"/>`);
  // Things held in the hands.
  if (outfit.bag) { const b = outfit.bag; o.push(`<path d="M131 122 Q131 112 140 112 Q149 112 149 122" stroke="${b.b}" stroke-width="2" fill="none"/><rect x="128" y="121" width="24" height="18" rx="4" fill="${b.a}" ${line}/><rect x="137" y="125" width="6" height="3" rx="1" fill="${b.b}"/>`); }
  else if (outfit.bottle) { const b = outfit.bottle; o.push(`<rect x="134" y="110" width="12" height="16" rx="3" fill="${b.a}" opacity=".9" ${line}/><rect x="137" y="105" width="6" height="5" rx="1" fill="${metal("")}"/><path d="M150 104 l3 -3 M152 110 h4 M150 116 l3 3" stroke="${b.b}" stroke-width="1.5" stroke-linecap="round"/>`); }
  // Head.
  o.push(`<g class="m-head"><circle cx="100" cy="42" r="25" fill="${skin}"/>`);
  if (g === "f") o.push(`<path d="M75 44 Q76 14 100 15 Q124 14 125 44 Q116 26 100 28 Q84 26 75 44 Z" fill="${hair}"/>`);
  else o.push(`<path d="M75 40 Q74 14 100 15 Q126 14 125 40 Q120 28 108 27 Q100 32 90 27 Q80 28 75 40 Z" fill="${hair}"/>`);
  if (gender === "m" && !kid && seed % 2 === 0) o.push(`<path d="M84 54 Q100 70 116 54 Q114 64 100 66 Q86 64 84 54 Z" fill="${hair}" opacity=".9"/>`);
  if (outfit.clips) o.push(`<rect x="82" y="24" width="10" height="4" rx="2" fill="${outfit.clips.a}" transform="rotate(-25 87 26)"/>`);
  if (outfit.tikka) { const c = metal(outfit.tikka.name); o.push(`<path d="M100 15 V27" stroke="${c}" stroke-width="1.4"/><circle cx="100" cy="30" r="3" fill="${c}"/><circle cx="100" cy="30" r="1.4" fill="${outfit.tikka.a}"/>`); }
  o.push(`<g class="m-eyes"><ellipse cx="91" cy="44" rx="3" ry="3.8" fill="#2b1a22"/><ellipse cx="109" cy="44" rx="3" ry="3.8" fill="#2b1a22"/><circle cx="92" cy="42.6" r="1.1" fill="#fff"/><circle cx="110" cy="42.6" r="1.1" fill="#fff"/></g>`);
  o.push(`<ellipse cx="85" cy="51" rx="4" ry="2.4" fill="#ff8fa3" opacity=".45"/><ellipse cx="115" cy="51" rx="4" ry="2.4" fill="#ff8fa3" opacity=".45"/><path d="M95 53 Q100 57.5 105 53" stroke="#7a3b3b" stroke-width="1.6" fill="none" stroke-linecap="round"/>`);
  if (outfit.earrings) { const c = metal(outfit.earrings.name); o.push(`<g fill="${c}"><circle cx="76" cy="52" r="1.6"/><path d="M73 55 h6 l-1 4 h-4 z"/><circle cx="124" cy="52" r="1.6"/><path d="M121 55 h6 l-1 4 h-4 z"/></g>`); }
  o.push(`</g>`);

  const fig = kid ? `<g transform="translate(100 176) scale(.84) translate(-100 -176)">${o.join("")}</g>` : o.join("");
  const bg = ["#f2efea", "#c9a96e"];
  return `<svg class="art model" viewBox="0 0 200 200" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Cartoon model wearing ${(label || "").replace(/"/g, "")}"><rect width="200" height="200" fill="${bg[0]}"/><rect width="200" height="200" fill="url(#dh-wall)"/><circle cx="100" cy="92" r="110" fill="url(#dh-spot)"/>${podium(["", "", bg[1]])}<ellipse class="floor" cx="100" cy="176" rx="34" ry="5" fill="#000" opacity=".25" filter="url(#dh-blur)"/><g class="m-body" style="animation-delay:${-(seed % 5) * 0.6}s"><g filter="url(#dh-fabric)">${fig}</g></g><rect width="200" height="200" fill="url(#dh-vignette)"/></svg>`;
}

// A model wearing one product, or "" if it isn't something people wear.
function modelArt(p) {
  const g = modelGender(p);
  return g ? modelSvg(g, outfitFrom([p]), p.id, p.name) : "";
}

// A model wearing a whole look.
function lookModelArt(look) {
  const ps = look.products.filter(p => modelGender(p));
  if (!ps.length) return "";
  const g = ps.some(p => modelGender(p) === "m") ? "m" : "f";
  return modelSvg(g, outfitFrom(ps), look.id.length, look.title);
}
