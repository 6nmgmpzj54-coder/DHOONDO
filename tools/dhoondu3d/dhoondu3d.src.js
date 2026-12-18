// Dhoondu as a real 3D model (three.js). One hidden WebGL renderer draws every Dhoondu on the page
// into its own little canvas, so there is never more than one WebGL context.
// mascot() in mascot.js writes <span class="mascot-3d" data-d3="{...}"> hosts with the old SVG inside as a fallback;
// this file finds them, builds the right model (guide, sale alert or a brand's salesman) and animates it.
import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, MeshPhysicalMaterial, MeshStandardMaterial, MeshBasicMaterial,
  SphereGeometry, TorusGeometry, CylinderGeometry, ConeGeometry, TubeGeometry, PlaneGeometry, ExtrudeGeometry, Shape,
  CatmullRomCurve3, Vector3, Color, HemisphereLight, DirectionalLight, CanvasTexture, PMREMGenerator,
  ACESFilmicToneMapping, SRGBColorSpace, DoubleSide,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

const BOX = { w: 1.2, h: 1.25, d: 0.72, y: 0.8 }; // the bag's size and the height of its middle
const MAX_W = 460, MAX_H = 486;                     // biggest drawing in device pixels
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

let renderer, camera, scene, ok = true;
function setup() {
  if (renderer || !ok) return !!renderer;
  try {
    renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
  } catch (e) { ok = false; return false; }
  renderer.setPixelRatio(1);
  renderer.setSize(MAX_W, MAX_H, false);
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.92;
  renderer.outputColorSpace = SRGBColorSpace;
  scene = new Scene();
  const pm = new PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.4;
  scene.add(new HemisphereLight(0xffffff, 0x667799, 0.75));
  const key = new DirectionalLight(0xffffff, 2.4); key.position.set(-2.5, 4, 5); scene.add(key);
  const rim = new DirectionalLight(0xcfe3ff, 1.4); rim.position.set(3, 2, -4); scene.add(rim);
  camera = new PerspectiveCamera(26, MAX_W / MAX_H, 0.1, 50);
  return true;
}

// Turn any CSS colour (hex or hsl) into a three.js colour.
const cx = document.createElement("canvas").getContext("2d");
function col(css) { cx.fillStyle = "#000"; cx.fillStyle = css; return new Color(cx.fillStyle); }
const shade = (c, l) => { const o = c.clone(); const hsl = {}; o.getHSL(hsl); o.setHSL(hsl.h, hsl.s, Math.max(0, Math.min(1, hsl.l + l))); return o; };

const toy = (color, extra = {}) => new MeshPhysicalMaterial({ color, roughness: 0.38, clearcoat: 0.7, clearcoatRoughness: 0.25, ...extra });
const WHITE = () => toy(0xffffff, { roughness: 0.25 });
const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new Mesh(g, m); o.position.set(x, y, z); return o; };
function tube(points, r, mat) {
  return new Mesh(new TubeGeometry(new CatmullRomCurve3(points.map(p => new Vector3(...p))), 24, r, 12, false), mat);
}
// A little card with words on it (the SALE sign, the name badge), drawn on a 2D canvas.
function labelTexture(lines, w, h, bg) {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  const g = c.getContext("2d");
  if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); }
  g.textAlign = "center"; g.textBaseline = "middle";
  for (const l of lines) {
    g.fillStyle = l.color; g.font = `800 ${l.size}px "Plus Jakarta Sans", system-ui, sans-serif`;
    let s = l.size; while (g.measureText(l.text).width > w * 0.9 && s > 8) { s -= 2; g.font = `800 ${s}px "Plus Jakarta Sans", system-ui, sans-serif`; }
    g.fillText(l.text, w / 2, l.y);
  }
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 4; return t;
}

function build(o) {
  const body = col(o.body), side = shade(body, -0.12), light = shade(body, 0.12);
  const root = new Group(), all = new Group(); root.add(all);
  const bodyMat = toy(body), limbMat = toy(light.clone().lerp(body, 0.5));

  // The bag: a soft rounded box, a bit wider at the top, with a dark opening you can see into.
  const g = new RoundedBoxGeometry(BOX.w, BOX.h, BOX.d, 5, 0.13);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const t = (p.getY(i) + BOX.h / 2) / BOX.h; p.setX(i, p.getX(i) * (0.9 + 0.14 * t)); }
  g.computeVertexNormals();
  all.add(mesh(g, bodyMat, 0, BOX.y, 0));
  const top = BOX.y + BOX.h / 2;
  const hole = new RoundedBoxGeometry(BOX.w * 1.04 - 0.2, 0.04, BOX.d - 0.18, 2, 0.02);
  all.add(mesh(hole, toy(shade(body, -0.3), { roughness: 0.9, clearcoat: 0 }), 0, top - 0.005, 0));
  // Handle: half a ring arching over the top.
  const handle = mesh(new TorusGeometry(0.3, 0.055, 16, 40, Math.PI), toy(light), 0, top - 0.02, 0);
  all.add(handle);
  // Feet.
  const footG = new SphereGeometry(0.17, 24, 16);
  for (const x of [-0.3, 0.3]) { const f = mesh(footG, toy(side), x, 0.1, 0.06); f.scale.set(1.25, 0.62, 1.35); all.add(f); }

  // Face, on the front of the bag.
  const zf = BOX.d / 2;
  const face = new Group(); face.position.set(0, 0, zf); all.add(face);
  const eyes = new Group(); eyes.position.set(0, 0.92, 0); face.add(eyes);
  const eyeG = new SphereGeometry(0.17, 32, 24), pupG = new SphereGeometry(0.085, 24, 16), glintG = new SphereGeometry(0.028, 12, 8);
  const pupMat = toy(0x1d1016, { roughness: 0.15, clearcoat: 1 }), glintMat = new MeshBasicMaterial({ color: 0xffffff });
  const pupils = [];
  for (const x of [-0.21, 0.21]) {
    const e = mesh(eyeG, WHITE(), x, 0, 0.02); e.scale.set(0.95, 1.15, 0.5); eyes.add(e);
    const pu = mesh(pupG, pupMat, x + 0.03, -0.03, 0.1); pu.scale.set(1, 1.1, 0.6); eyes.add(pu); pupils.push(pu);
    const gl = mesh(glintG, glintMat, x + 0.06, 0.03, 0.15); eyes.add(gl); pupils.push(gl);
  }
  const cheekMat = toy(0xff86b8, { transparent: true, opacity: 0.75, roughness: 0.6, clearcoat: 0 });
  for (const x of [-0.39, 0.39]) { const ch = mesh(new SphereGeometry(0.08, 16, 12), cheekMat, x, 0.7, 0.0); ch.scale.set(1.5, 0.85, 0.3); face.add(ch); }
  // Smile: an open mouth with a little tongue.
  const mouth = new Group(); mouth.position.set(0, 0.68, 0.0); face.add(mouth);
  const ms = new Shape(); ms.moveTo(-0.14, 0); ms.quadraticCurveTo(0, -0.24, 0.14, 0); ms.quadraticCurveTo(0, 0.02, -0.14, 0);
  const mg = new ExtrudeGeometry(ms, { depth: 0.02, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.012, bevelSegments: 3, curveSegments: 16 });
  mouth.add(mesh(mg, toy(0x5a1830, { roughness: 0.5 }), 0, 0, 0.0));
  const tongue = mesh(new SphereGeometry(0.06, 16, 12), toy(0xff7a9c, { roughness: 0.5 }), 0, -0.075, 0.025); tongue.scale.set(1.2, 0.55, 0.35); mouth.add(tongue);
  if (o.sad) { mouth.rotation.z = Math.PI; mouth.position.y = 0.6; }

  const handG = new SphereGeometry(0.11, 24, 16);
  // Left arm waves hello (from the shoulder).
  const wave = new Group(); wave.position.set(-0.6, 0.86, 0.06); all.add(wave);
  if (o.sad) { wave.add(tube([[0, 0, 0], [-0.15, -0.12, 0.05], [-0.22, -0.32, 0.1]], 0.055, limbMat)); wave.add(mesh(handG, WHITE(), -0.22, -0.34, 0.1)); }
  else { wave.add(tube([[0, 0, 0], [-0.2, 0.08, 0.04], [-0.28, 0.4, 0.1]], 0.055, limbMat)); wave.add(mesh(handG, WHITE(), -0.28, 0.44, 0.1)); }

  // Right arm: magnifying glass (guide), SALE sign (sale alert) or a little gift bag (brand salesman).
  const right = new Group(); right.position.set(0.62, 0.86, 0.06); all.add(right);
  let sign = null;
  if (o.kind === "sale") {
    right.add(tube([[0, 0, 0], [0.18, 0.12, 0.06], [0.24, 0.42, 0.12]], 0.055, limbMat));
    right.add(mesh(handG, WHITE(), 0.24, 0.45, 0.14));
    sign = new Group(); sign.position.set(0.24, 0.45, 0.14); all.add(sign); sign.position.add(right.position);
    const stick = mesh(new CylinderGeometry(0.035, 0.035, 0.6, 12), toy(0xb9824a, { clearcoat: 0.2 }), 0, 0.22, -0.02); sign.add(stick);
    const board = mesh(new RoundedBoxGeometry(1.15, 0.5, 0.1, 4, 0.05), toy(0xffd21f, { roughness: 0.3 }), -0.38, 0.72, 0); sign.add(board);
    const tex = labelTexture([{ text: "SALE", size: 120, y: 92, color: "#2b1a22" }, { text: o.sign || "ON NOW", size: 66, y: 196, color: "#c4510c" }], 512, 240);
    const face2 = mesh(new PlaneGeometry(1.08, 0.48), new MeshBasicMaterial({ map: tex, transparent: true }), -0.38, 0.72, 0.056); sign.add(face2);
  } else if (o.kind === "brand") {
    right.add(tube([[0, 0, 0], [0.2, -0.04, 0.08], [0.32, 0.06, 0.18]], 0.055, limbMat));
    right.add(mesh(handG, WHITE(), 0.33, 0.07, 0.2));
    const gift = new Group(); gift.position.set(0.47, -0.08, 0.22); right.add(gift);
    const gold = toy(0xffc81a, { roughness: 0.25, metalness: 0.15 });
    gift.add(mesh(new RoundedBoxGeometry(0.3, 0.3, 0.16, 3, 0.03), gold, 0, 0, 0));
    gift.add(mesh(new TorusGeometry(0.08, 0.018, 8, 24, Math.PI), gold, 0, 0.14, 0));
    // Bow tie, white collar and name badge.
    const bow = new Group(); bow.position.set(0, top - 0.16, zf + 0.04); all.add(bow);
    const tie = toy(o.tie ? col(o.tie) : 0xffcf33, { roughness: 0.3 });
    for (const s of [-1, 1]) { const c = mesh(new ConeGeometry(0.09, 0.2, 24), tie, s * 0.1, 0, 0); c.rotation.z = s * Math.PI / 2; c.scale.z = 0.5; bow.add(c); }
    bow.add(mesh(new SphereGeometry(0.05, 16, 12), tie, 0, 0, 0.02));
    const collar = new Shape(); collar.moveTo(-0.34, 0); collar.lineTo(0.34, 0); collar.lineTo(0, -0.2); collar.lineTo(-0.34, 0);
    const cl = mesh(new ExtrudeGeometry(collar, { depth: 0.02, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 2 }), WHITE(), 0, top - 0.06, zf - 0.005);
    all.add(cl);
    const badge = new Group(); badge.position.set(0.3, 0.38, zf + 0.01); all.add(badge);
    badge.add(mesh(new RoundedBoxGeometry(0.34, 0.2, 0.04, 2, 0.02), WHITE(), 0, 0, 0));
    const bt = labelTexture([{ text: o.initials || "", size: 90, y: 74, color: "#2b1a22" }], 256, 128, null);
    badge.add(mesh(new PlaneGeometry(0.32, 0.16), new MeshBasicMaterial({ map: bt, transparent: true }), 0, -0.01, 0.022));
    badge.add(mesh(new PlaneGeometry(0.32, 0.04), new MeshBasicMaterial({ color: tie.color }), 0, 0.07, 0.022));
  } else {
    right.add(tube([[0, 0, 0], [0.2, -0.02, 0.08], [0.3, 0.16, 0.16]], 0.055, limbMat));
    right.add(mesh(handG, WHITE(), 0.3, 0.18, 0.18));
    const glass = new Group(); glass.position.set(0.3, 0.18, 0.2); right.add(glass);
    const metal = new MeshStandardMaterial({ color: 0xc7ced9, metalness: 0.9, roughness: 0.25 });
    const stick = mesh(new CylinderGeometry(0.035, 0.04, 0.32, 12), toy(0x374151), 0.08, 0.14, 0); stick.rotation.z = -0.5; glass.add(stick);
    const ring = mesh(new TorusGeometry(0.17, 0.035, 16, 40), metal, 0.24, 0.42, 0); glass.add(ring);
    const lens = mesh(new CylinderGeometry(0.16, 0.16, 0.02, 32), new MeshPhysicalMaterial({ color: 0xbfe9ff, transparent: true, opacity: 0.45, roughness: 0.05, clearcoat: 1 }), 0.24, 0.42, 0);
    lens.rotation.x = Math.PI / 2; glass.add(lens);
    glass.add(mesh(new SphereGeometry(0.03, 10, 8), glintMat, 0.18, 0.5, 0.03));
    if (o.sad) { right.rotation.z = -0.5; }
  }

  // Soft round shadow on the floor.
  const sc = document.createElement("canvas"); sc.width = sc.height = 128;
  const sg = sc.getContext("2d"), rg = sg.createRadialGradient(64, 64, 0, 64, 64, 64);
  rg.addColorStop(0, "rgba(0,0,0,.38)"); rg.addColorStop(1, "rgba(0,0,0,0)"); sg.fillStyle = rg; sg.fillRect(0, 0, 128, 128);
  const shadow = mesh(new PlaneGeometry(1.9, 0.9), new MeshBasicMaterial({ map: new CanvasTexture(sc), transparent: true, depthWrite: false, side: DoubleSide }), 0, 0.0, 0);
  shadow.rotation.x = -Math.PI / 2; root.add(shadow);

  return { root, all, eyes, mouth, wave, right, sign, shadow, pupils, o, seed: Math.random() * 10 };
}

// Pose the model for time t (seconds).
function pose(m, t, talking) {
  const s = m.o.sad, tt = t + m.seed;
  const bob = reduce ? 0 : Math.abs(Math.sin(tt * (talking ? 5 : 2.4))) * (s ? 0.03 : 0.07);
  m.all.position.y = bob;
  m.shadow.scale.setScalar(1 - bob * 1.6);
  m.root.rotation.y = reduce ? -0.25 : -0.2 + Math.sin(tt * 0.6) * 0.5;
  m.all.rotation.z = reduce ? 0 : Math.sin(tt * 1.2) * 0.03;
  if (!s) m.wave.rotation.z = reduce ? 0 : Math.sin(tt * 5) * 0.35;
  if (m.sign) m.sign.rotation.z = reduce ? 0 : Math.sin(tt * 3) * 0.06;
  else if (!s) m.right.rotation.z = reduce ? 0 : Math.sin(tt * 2.2) * 0.12;
  const blink = (tt % 4.2) > 4.05;
  m.eyes.scale.y = blink ? 0.1 : 1;
  m.mouth.scale.y = talking ? 0.5 + Math.abs(Math.sin(t * 14)) * 0.9 : 1;
  const look = reduce ? 0 : Math.sin(tt * 0.9) * 0.025;
  for (const p of m.pupils) p.position.x += (look - (p.userData.l || 0)), p.userData.l = look;
}

const models = new Map();
function model(o) {
  const k = JSON.stringify(o);
  if (!models.has(k)) models.set(k, build(o));
  return models.get(k);
}

function draw(host, t) {
  const cv = host.querySelector("canvas.d3c");
  const r = host.getBoundingClientRect();
  if (!r.width) return false;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = Math.min(MAX_W, Math.round(r.width * dpr)), h = Math.min(MAX_H, Math.round(r.height * dpr));
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  const m = model(host._d3);
  pose(m, t, document.body.classList.contains("dh-talking") && host.closest("#buddy, #splash, .dc-av, #dh-chat header, .hero-buddy:not(.sale-buddy)"));
  scene.add(m.root);
  // Frame: show the sign when there is one, otherwise just the bag and its glass.
  const tall = !!m.sign;
  camera.aspect = w / h; camera.fov = tall ? 30 : 27;
  camera.position.set(0.12, tall ? 1.25 : 1.05, 6);
  camera.lookAt(0.12, tall ? 1.05 : 0.85, 0);
  camera.updateProjectionMatrix();
  renderer.setViewport(0, 0, w, h);
  renderer.setScissor(0, 0, w, h); renderer.setScissorTest(true);
  renderer.clear();
  renderer.render(scene, camera);
  scene.remove(m.root);
  const c2 = cv.getContext("2d");
  c2.clearRect(0, 0, w, h);
  c2.drawImage(renderer.domElement, 0, MAX_H - h, w, h, 0, 0, w, h);
  if (!host.classList.contains("d3-ready")) host.classList.add("d3-ready");
  return true;
}

const live = new Set(), seen = new WeakSet();
const io = "IntersectionObserver" in window ? new IntersectionObserver(es => {
  for (const e of es) e.isIntersecting ? live.add(e.target) : live.delete(e.target);
}) : null;

function mount(host) {
  if (seen.has(host)) return; seen.add(host);
  try { host._d3 = JSON.parse(decodeURIComponent(host.dataset.d3)); } catch (e) { return; }
  if (!setup()) return;
  const cv = document.createElement("canvas"); cv.className = "d3c"; cv.setAttribute("aria-hidden", "true");
  host.appendChild(cv);
  const small = host.getBoundingClientRect().width && host.getBoundingClientRect().width < 50;
  // Tiny ones (chat avatars, button icons) are drawn once; bigger ones move.
  if (small) { requestAnimationFrame(() => draw(host, 0.8)); host._still = true; }
  if (io) io.observe(host); else live.add(host);
}
function scan(root) {
  if (!ok) return;
  (root.querySelectorAll ? root.querySelectorAll(".mascot-3d") : []).forEach(mount);
}

let last = 0;
function loop(now) {
  requestAnimationFrame(loop);
  if (document.hidden || !renderer || now - last < 33) return; // about 30 frames a second
  last = now;
  const t = now / 1000;
  for (const h of live) {
    if (!h.isConnected) { live.delete(h); continue; }
    if (h._still) { if (!h._drawn || h.getBoundingClientRect().width * 2 > h.querySelector("canvas.d3c").width + 4) h._drawn = draw(h, 0.8); continue; }
    if (h.offsetParent === null && getComputedStyle(h).position !== "fixed") continue;
    draw(h, t);
  }
}

function start() {
  scan(document);
  new MutationObserver(ms => { for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1) { if (n.matches(".mascot-3d")) mount(n); scan(n); } })
    .observe(document.documentElement, { childList: true, subtree: true });
  requestAnimationFrame(loop);
}
window.Dhoondu3D = { scan };
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
