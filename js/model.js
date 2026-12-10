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

const MODEL_DEFS = `<defs>
  <linearGradient id="m-shade" x1="0" x2="1"><stop offset="0" stop-color="#000" stop-opacity=".22"/><stop offset=".32" stop-color="#fff" stop-opacity=".14"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".26"/></linearGradient>
  <linearGradient id="m-fall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".12"/><stop offset=".7" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".16"/></linearGradient>
  <radialGradient id="m-face" cx=".38" cy=".32" r=".8"><stop offset="0" stop-color="#fff" stop-opacity=".32"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#7a3d22" stop-opacity=".16"/></radialGradient>
  <linearGradient id="m-hair" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".16"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/></linearGradient>
  <radialGradient id="m-eye" cx=".5" cy=".65" r=".6"><stop offset="0" stop-color="#8a5a3a"/><stop offset=".7" stop-color="#3a2216"/><stop offset="1" stop-color="#1e120c"/></radialGradient>
  <filter id="m-drop" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="1.2" stdDeviation="1.2" flood-color="#3a2a20" flood-opacity=".22"/></filter>
</defs>`;

// Draw a shape in a colour with soft round shading on top.
const shaded = (d, fill, extra = "") => `<path d="${d}" fill="${fill}" stroke="rgba(0,0,0,.13)" stroke-width=".7" stroke-linejoin="round" ${extra}/><path d="${d}" fill="url(#m-shade)"/><path d="${d}" fill="url(#m-fall)"/>`;

function modelSvg(gender, outfit, seed, label) {
  const kid = gender === "g" || gender === "b", g = gender === "g" ? "f" : gender === "b" ? "m" : gender;
  const skin = SKINS[seed % SKINS.length], hair = HAIRS[seed % HAIRS.length];
  const skinDark = "rgba(120,60,30,.35)";
  const top = outfit.top || (g === "f" ? { type: "suit", a: "#eadfd2", b: "#b8875a" } : { type: "kurta", a: "#f5f2ec", b: "#bca78a" });
  const western = WESTERN.includes(top.type), frock = top.type === "frock";
  const bottom = outfit.bottom || { a: western ? "#3d5a80" : g === "f" ? top.b : "#f5f2ec", b: "#fff" };
  const shoes = outfit.shoes || { type: "sandal", a: g === "f" ? "#b8875a" : "#5b4636", b: "#e8dccb" };
  const hem = frock ? 150 : western ? 120 : 140;
  const shortSleeve = top.type === "tee" || frock;
  const o = [];

  // Long back hair for women and girls, with a soft wave.
  if (g === "f") {
    const end = kid ? 88 : 108;
    o.push(`<path d="M77 40 C70 62 69 ${end - 18} 76 ${end} Q88 ${end + 6} 100 ${end + 2} Q112 ${end + 6} 124 ${end} C131 ${end - 18} 130 62 123 40 Z" fill="${hair}"/><path d="M77 40 C70 62 69 ${end - 18} 76 ${end} Q88 ${end + 6} 100 ${end + 2} Q112 ${end + 6} 124 ${end} C131 ${end - 18} 130 62 123 40 Z" fill="url(#m-shade)"/>`);
  }
  // Legs.
  if (frock) o.push(shaded("M90 144 L98 144 L97.5 167 L90.5 167 Z", skin) + shaded("M102 144 L110 144 L109.5 167 L102.5 167 Z", skin));
  else if (western) o.push(shaded(`M85 ${hem - 4} L99.5 ${hem - 4} L98.5 168 L88 168 Z`, bottom.a) + shaded(`M100.5 ${hem - 4} L115 ${hem - 4} L112 168 L101.5 168 Z`, bottom.a) + `<path d="M100 ${hem - 2} V150" stroke="rgba(0,0,0,.15)" stroke-width=".8"/>`);
  else o.push(shaded(`M85 ${hem - 6} L99.5 ${hem - 6} Q99 158 97.5 163 L89 163 Q86 156 85 ${hem - 6} Z`, bottom.a) + shaded(`M100.5 ${hem - 6} L115 ${hem - 6} Q114 156 111 163 L102.5 163 Q101 158 100.5 ${hem - 6} Z`, bottom.a)
    + `<rect x="88.5" y="162" width="9.5" height="5.5" rx="1.5" fill="${g === "f" ? top.a : bottom.a}" stroke="rgba(0,0,0,.15)" stroke-width=".6"/><rect x="102" y="162" width="9.5" height="5.5" rx="1.5" fill="${g === "f" ? top.a : bottom.a}" stroke="rgba(0,0,0,.15)" stroke-width=".6"/><path d="M89 150 q4 2 8 0 M103 150 q4 2 8 0" stroke="rgba(0,0,0,.12)" stroke-width=".8" fill="none"/>`);
  if (outfit.anklet) { const c = metal(outfit.anklet.name); o.push(`<g fill="${c}">${[90, 93, 96, 104, 107, 110].map((x, k) => `<circle cx="${x}" cy="${167 + (k % 2) * .8}" r="1.1"/>`).join("")}</g>`); }
  // Shoes: khussa with a curled toe, or sneakers.
  if (shoes.type === "sneaker") o.push(shaded("M82 172 Q82 166 89 166 L97 166 Q99 168 99 172 Z", "#f7f7f4") + shaded("M118 172 Q118 166 111 166 L103 166 Q101 168 101 172 Z", "#f7f7f4") + `<path d="M85 170 H97 M103 170 H115" stroke="${shoes.a}" stroke-width="1.6"/><path d="M81.5 172.5 H99.5 M100.5 172.5 H118.5" stroke="#d9d5cc" stroke-width="1.4"/>`);
  else o.push(shaded("M81 170 Q84 166 90 166 Q97 166 98.5 169 Q98.5 173 90 173 Q84 173 81 170 Q79 168 80 166 Z", shoes.a) + shaded("M119 170 Q116 166 110 166 Q103 166 101.5 169 Q101.5 173 110 173 Q116 173 119 170 Q121 168 120 166 Z", shoes.a) + `<path d="M86 169 q4 -2 8 0 M106 169 q4 -2 8 0" stroke="${shoes.b}" stroke-width="1.1" fill="none"/>`);
  // Neck with a soft shadow under the chin.
  o.push(shaded("M94.5 60 L94.5 73 Q100 77 105.5 73 L105.5 60 Z", skin) + `<path d="M94.5 64 Q100 69 105.5 64 L105.5 61 L94.5 61 Z" fill="${skinDark}" opacity=".5"/>`);
  // Arms: sleeves, bare forearms for short sleeves, and hands.
  const arm = side => {
    const m = side < 0 ? (x => x) : (x => 200 - x);
    const sleeveEnd = shortSleeve ? 92 : 115;
    const sl = `M${m(82)} 72 Q${m(72)} 75 ${m(70)} 90 L${m(67.5)} ${sleeveEnd} Q${m(71.5)} ${sleeveEnd + 2.5} ${m(76)} ${sleeveEnd} L${m(79)} 92 Z`;
    let r = "";
    if (shortSleeve) r += shaded(`M${m(69.6)} 90 L${m(67.8)} 116 Q${m(71.5)} 118.5 ${m(75.5)} 116 L${m(77.6)} 90 Z`, skin);
    r += shaded(sl, top.a);
    if (!shortSleeve && !western) r += `<path d="M${m(67.6)} ${sleeveEnd - 2.5} L${m(76.2)} ${sleeveEnd - 2.5}" stroke="${top.b}" stroke-width="1.6"/>`;
    if (western && top.type !== "tee") r += `<path d="M${m(67.5)} ${sleeveEnd - 2} L${m(76)} ${sleeveEnd - 2}" stroke="rgba(0,0,0,.2)" stroke-width="2.4"/>`;
    r += shaded(`M${m(66.5)} 117 Q${m(66)} 125 ${m(71)} 126 Q${m(76)} 125 ${m(75.5)} 117 Z`, skin);
    return r;
  };
  o.push(arm(-1), arm(1));
  // Body garment.
  let body;
  if (frock) body = "M85 70 Q100 77 115 70 Q121 71 122 78 L120 98 Q136 124 139 150 Q100 158 61 150 Q64 124 80 98 L78 78 Q79 71 85 70 Z";
  else if (western) body = `M83 70 Q100 76 117 70 Q124 71 125 80 L124 ${hem} Q100 ${hem + 3} 76 ${hem} L75 80 Q76 71 83 70 Z`;
  else if (g === "f") body = `M84 70 Q100 77 116 70 Q123 71 124 80 L128.5 ${hem} Q100 ${hem + 5} 71.5 ${hem} L76 80 Q77 71 84 70 Z`;
  else body = `M83 70 Q100 76 117 70 Q125 71 126 80 L127 ${hem} Q100 ${hem + 3} 73 ${hem} L74 80 Q75 71 83 70 Z`;
  o.push(shaded(body, top.a));
  // Garment details.
  const d = top.b;
  if (frock) o.push(`<path d="M80 98 Q100 104 120 98" stroke="${d}" stroke-width="2.2" fill="none"/><path d="M64 145 Q100 153 136 145" stroke="${d}" stroke-width="3" fill="none"/><g fill="${d}" opacity=".8">${[[78, 122], [92, 128], [108, 128], [122, 122], [100, 114]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.8"/>`).join("")}</g><path d="M94 72 Q100 76 106 72" stroke="${d}" stroke-width="1.6" fill="none"/>`);
  else if (top.type === "suit" || (g === "f" && top.type === "kurta")) o.push(`<path d="M91 71 L100 87 L109 71" stroke="${d}" stroke-width="1.8" fill="none"/><path d="M100 87 V104" stroke="${d}" stroke-width="1" stroke-dasharray="1.5 2"/><g fill="${d}" opacity=".9">${[[85, 102], [115, 102], [92, 116], [108, 116], [84, 128], [116, 128], [100, 124]].map(([x, y]) => `<path d="M${x} ${y - 2.4} L${x + 1.6} ${y} L${x} ${y + 2.4} L${x - 1.6} ${y} Z"/>`).join("")}</g><path d="M73 ${hem - 5} Q100 ${hem} 127 ${hem - 5}" stroke="${d}" stroke-width="2.6" fill="none"/><path d="M73.5 ${hem - 9} Q100 ${hem - 4} 126.5 ${hem - 9}" stroke="${d}" stroke-width=".8" fill="none" stroke-dasharray="1.5 1.5"/><path d="M76 ${hem - 12} L74 ${hem} M124 ${hem - 12} L126 ${hem}" stroke="rgba(0,0,0,.15)" stroke-width=".8"/>`);
  else if (top.type === "kurta") o.push(`<rect x="94.5" y="68.5" width="11" height="4" rx="1.5" fill="${top.a}" stroke="${d}" stroke-width="1"/><path d="M100 72.5 V100" stroke="${d}" stroke-width="1.4"/><g fill="${d}">${[78, 86, 94].map(y => `<circle cx="100" cy="${y}" r="1.3"/>`).join("")}</g><path d="M75 ${hem - 14} L74 ${hem} M125 ${hem - 14} L126 ${hem}" stroke="rgba(0,0,0,.16)" stroke-width=".8"/>`);
  else if (top.type === "tee") o.push(`<path d="M93 70.5 Q100 77 107 70.5" stroke="${d}" stroke-width="1.8" fill="none"/><rect x="89" y="88" width="22" height="14" rx="3.5" fill="${d}" opacity=".85"/><path d="M93 95 h14 M95 98.5 h10" stroke="${top.a}" stroke-width="1.2" opacity=".8"/>`);
  else if (top.type === "hoodie") o.push(`<path d="M84 71 Q100 90 116 71 Q112 82 100 84 Q88 82 84 71 Z" fill="rgba(0,0,0,.12)"/><path d="M96 82 v13 M104 82 v13" stroke="${d}" stroke-width="1.3" stroke-linecap="round"/><path d="M86 104 h28 l-3 11 h-22 z" fill="rgba(0,0,0,.08)" stroke="rgba(0,0,0,.18)" stroke-width=".8"/><path d="M76 ${hem - 4} H124" stroke="rgba(0,0,0,.18)" stroke-width="3"/>`);
  else if (top.type === "sweater") o.push(`<path d="M91 70 Q100 64 109 70 L109 75 Q100 70 91 75 Z" fill="${top.a}" stroke="rgba(0,0,0,.18)" stroke-width=".7"/><path d="M76 ${hem - 4} H124" stroke="rgba(0,0,0,.16)" stroke-width="4"/><path d="M82 92 l3 4 l3 -4 l3 4 l3 -4 l3 4 l3 -4 l3 4 l3 -4 l3 4 l3 -4 l3 4 l3 -4" stroke="${d}" stroke-width="1.5" fill="none"/><path d="M90 100 v14 M100 100 v14 M110 100 v14" stroke="rgba(0,0,0,.08)" stroke-width="2"/>`);
  else if (top.type === "jacket") o.push(`<path d="M100 72 V${hem}" stroke="rgba(0,0,0,.28)" stroke-width="1.2"/><path d="M87 70 L100 92 L113 70 Q100 76 87 70 Z" fill="${d}"/><path d="M76 86 H124 M76 100 H124 M75.5 114 H124.5" stroke="rgba(0,0,0,.12)" stroke-width="1"/><path d="M76 ${hem - 3} H124" stroke="rgba(0,0,0,.2)" stroke-width="3"/>`);
  // Waistcoat over the top.
  if (outfit.waistcoat) { const w = outfit.waistcoat; o.push(shaded("M83 71 L95 71 L100 93 L100 128 L78 128 Q76 100 77 82 Q78 73 83 71 Z", w.a) + shaded("M117 71 L105 71 L100 93 L100 128 L122 128 Q124 100 123 82 Q122 73 117 71 Z", w.a) + `<g fill="${w.b}">${[100, 108, 116, 124].map(y => `<circle cx="102.5" cy="${y}" r="1.3"/>`).join("")}</g><path d="M80 110 h8" stroke="rgba(0,0,0,.25)" stroke-width="1"/>`); }
  // Dupatta or shawl draped over the shoulders.
  const shawl = outfit.shawl || (g === "f" && !western && !frock && !kid ? { a: top.b, b: top.a } : null);
  if (shawl) o.push(`<g opacity=".95">${shaded("M77 73 Q100 102 124 73 L127 83 Q100 113 74 83 Z", shawl.a)}${shaded("M123 76 Q135 108 129 152 L120 152 Q125 112 117 84 Z", shawl.a)}</g><path d="M120.5 147 H129.4" stroke="${shawl.b}" stroke-width="1.8"/><path d="M121 150 H129" stroke="${shawl.b}" stroke-width=".8" stroke-dasharray="1 1"/>`);
  // Jewellery on the body.
  if (outfit.necklace) { const c = metal(outfit.necklace.name); o.push(`<path d="M90.5 66 Q100 83 109.5 66" stroke="${c}" stroke-width="2.2" fill="none"/><path d="M92 69 Q100 79 108 69" stroke="${c}" stroke-width=".9" fill="none" stroke-dasharray="1 1.4"/><circle cx="100" cy="77" r="3.3" fill="${c}"/><circle cx="100" cy="77" r="1.8" fill="${outfit.necklace.a}"/><circle cx="99.2" cy="76.2" r=".6" fill="#fff"/>`); }
  if (outfit.bangles) { const c = metal(outfit.bangles.name); o.push(`<g fill="none" stroke="${c}" stroke-width="1.6">${[113, 115.6].map(y => `<ellipse cx="71" cy="${y}" rx="5.4" ry="1.8"/><ellipse cx="129" cy="${y}" rx="5.4" ry="1.8"/>`).join("")}</g>`); }
  if (outfit.watch) o.push(`<rect x="65.5" y="112" width="11" height="4.6" rx="2" fill="#3a3a3c"/><circle cx="71" cy="114.3" r="3.3" fill="${metal(outfit.watch.name)}" stroke="#3a3a3c" stroke-width="1"/><circle cx="71" cy="114.3" r="2" fill="#f7f5ef"/>`);
  if (outfit.rings) o.push(`<circle cx="131" cy="124" r="1.7" fill="none" stroke="${metal(outfit.rings.name)}" stroke-width="1.3"/><circle cx="131" cy="122.4" r=".9" fill="${outfit.rings.a}"/>`);
  // Things held in the hand.
  if (outfit.bag) { const b = outfit.bag; o.push(`<path d="M130 123 Q131 111 140 111 Q149 111 150 123" stroke="${b.b}" stroke-width="1.8" fill="none"/>` + shaded("M127 122 L153 122 L151 141 Q140 143 129 141 Z", b.a) + `<path d="M127.5 128 H152.5" stroke="rgba(0,0,0,.15)" stroke-width=".8"/><rect x="137" y="126" width="6" height="4" rx="1" fill="${b.b}"/>`); }
  else if (outfit.bottle) { const b = outfit.bottle; o.push(`<rect x="137" y="101" width="6" height="5" rx="1" fill="${metal("")}"/>` + shaded("M134 106 L146 106 Q148 106 148 108 L148 123 Q148 125 146 125 L134 125 Q132 125 132 123 L132 108 Q132 106 134 106 Z", b.a, `opacity=".92"`) + `<rect x="135" y="112" width="10" height="6" rx="1" fill="#fff" opacity=".7"/><path d="M151 100 l3 -3 M153 106 h4 M151 112 l3 3" stroke="${b.b}" stroke-width="1.4" stroke-linecap="round"/>`); }
  // Head.
  o.push(`<g class="m-head">`);
  o.push(shaded("M76 44 Q75.5 40 78.5 40.5 Q81 44 79 50 Q76 50 76 44 Z", skin) + shaded("M124 44 Q124.5 40 121.5 40.5 Q119 44 121 50 Q124 50 124 44 Z", skin));
  o.push(`<ellipse cx="100" cy="43" rx="22.5" ry="23" fill="${skin}" stroke="rgba(0,0,0,.12)" stroke-width=".7"/><ellipse cx="100" cy="43" rx="22.5" ry="23" fill="url(#m-face)"/>`);
  if (g === "f") o.push(`<path d="M77 47 C73 22 90 13 102 14 C119 15 128 28 124 47 C121 35 114 27 104 26 C98 31 88 35 79.5 47 Z" fill="${hair}"/><path d="M77 47 C73 22 90 13 102 14 C119 15 128 28 124 47 C121 35 114 27 104 26 C98 31 88 35 79.5 47 Z" fill="url(#m-hair)"/><path d="M86 22 Q96 15.5 110 18" stroke="#fff" stroke-opacity=".3" stroke-width="2" fill="none" stroke-linecap="round"/>`);
  else o.push(`<path d="M77 41 C74 20 89 12 101 13 C117 13 127 23 124 41 C121 32 117 27 109 25.5 C104 29.5 94 30 87 26.5 C82 30 78.5 35 77 41 Z" fill="${hair}"/><path d="M77 41 C74 20 89 12 101 13 C117 13 127 23 124 41 C121 32 117 27 109 25.5 C104 29.5 94 30 87 26.5 C82 30 78.5 35 77 41 Z" fill="url(#m-hair)"/><path d="M88 19 Q98 14 110 16.5" stroke="#fff" stroke-opacity=".28" stroke-width="2" fill="none" stroke-linecap="round"/>`);
  if (gender === "m" && seed % 2 === 0) o.push(`<path d="M80 47 Q81 63 100 66.5 Q119 63 120 47 Q118 58 108 60 Q100 57 92 60 Q82 58 80 47 Z" fill="${hair}" opacity=".88"/>`);
  if (outfit.clips) o.push(`<rect x="81" y="25" width="11" height="4.2" rx="2" fill="${outfit.clips.a}" stroke="rgba(0,0,0,.2)" stroke-width=".6" transform="rotate(-28 86.5 27)"/>`);
  if (outfit.tikka) { const c = metal(outfit.tikka.name); o.push(`<path d="M101 14.5 Q100.5 21 100 27" stroke="${c}" stroke-width="1.3" fill="none" stroke-dasharray="1.2 .8"/><circle cx="100" cy="30" r="3.1" fill="${c}"/><circle cx="100" cy="30" r="1.6" fill="${outfit.tikka.a}"/><path d="M98 33 L100 36 L102 33" fill="${c}"/>`); }
  // Brows, eyes, nose, blush and smile.
  const bw = g === "f" ? 1.3 : 2;
  o.push(`<path d="M85.5 36.5 Q90.5 34 95 36" stroke="${hair}" stroke-width="${bw}" fill="none" stroke-linecap="round"/><path d="M114.5 36.5 Q109.5 34 105 36" stroke="${hair}" stroke-width="${bw}" fill="none" stroke-linecap="round"/>`);
  o.push(`<g class="m-eyes"><ellipse cx="91" cy="45" rx="3.9" ry="4.8" fill="url(#m-eye)"/><ellipse cx="109" cy="45" rx="3.9" ry="4.8" fill="url(#m-eye)"/><circle cx="92.4" cy="43.2" r="1.5" fill="#fff"/><circle cx="110.4" cy="43.2" r="1.5" fill="#fff"/><circle cx="89.9" cy="47.3" r=".7" fill="#fff" opacity=".85"/><circle cx="107.9" cy="47.3" r=".7" fill="#fff" opacity=".85"/>`
    + (g === "f" ? `<path d="M86.6 42.6 Q91 38.8 95.2 42" stroke="#21130c" stroke-width="1.3" fill="none" stroke-linecap="round"/><path d="M113.4 42.6 Q109 38.8 104.8 42" stroke="#21130c" stroke-width="1.3" fill="none" stroke-linecap="round"/><path d="M86.9 42.8 l-2.2 -1.4 M87.6 41.6 l-1.6 -1.8 M113.1 42.8 l2.2 -1.4 M112.4 41.6 l1.6 -1.8" stroke="#21130c" stroke-width=".9" stroke-linecap="round"/>` : "") + `</g>`);
  o.push(`<path d="M99 50.5 Q100.4 52.4 101.8 50.8" stroke="${skinDark}" stroke-width="1.1" fill="none" stroke-linecap="round"/>`);
  o.push(`<ellipse cx="85" cy="52" rx="4.2" ry="2.4" fill="#ff7f96" opacity=".35"/><ellipse cx="115" cy="52" rx="4.2" ry="2.4" fill="#ff7f96" opacity=".35"/>`);
  o.push(g === "f" ? `<path d="M95.6 55 Q100 60 104.4 55 Q100 56.6 95.6 55 Z" fill="#d4606f"/><path d="M98 57.2 Q100 58 102 57.2" stroke="#fff" stroke-opacity=".5" stroke-width=".6" fill="none"/>` : `<path d="M95.5 55 Q100 59.5 104.5 55" stroke="#8a4040" stroke-width="1.6" fill="none" stroke-linecap="round"/>`);
  if (outfit.earrings) { const c = metal(outfit.earrings.name); o.push(`<g fill="${c}" stroke="rgba(0,0,0,.2)" stroke-width=".4"><circle cx="78" cy="51" r="1.4"/><path d="M75.2 53 Q78 51.4 80.8 53 L80 56.5 Q78 57.4 76 56.5 Z"/><circle cx="122" cy="51" r="1.4"/><path d="M119.2 53 Q122 51.4 124.8 53 L124 56.5 Q122 57.4 120 56.5 Z"/></g><g fill="#fff">${[76.5, 78, 79.5, 120.5, 122, 123.5].map(x => `<circle cx="${x}" cy="58" r=".7"/>`).join("")}</g>`); }
  o.push(`</g>`);

  const fig = kid ? `<g transform="translate(100 174) scale(.84) translate(-100 -174)">${o.join("")}</g>` : o.join("");
  return `<svg class="art model" viewBox="12 8 176 176" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Cartoon model wearing ${(label || "").replace(/"/g, "")}">${MODEL_DEFS}<rect width="200" height="200" fill="#f2efea"/><rect width="200" height="200" fill="url(#dh-wall)"/><circle cx="100" cy="92" r="110" fill="url(#dh-spot)"/>${podium(["", "", "#c9a96e"])}<ellipse class="floor" cx="100" cy="175" rx="30" ry="4.5" fill="#000" opacity=".28" filter="url(#dh-blur)"/><g class="m-body" style="animation-delay:${-(seed % 5) * 0.6}s">${fig}</g><rect width="200" height="200" fill="url(#dh-vignette)"/></svg>`;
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
