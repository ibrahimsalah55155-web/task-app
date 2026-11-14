// Shared helpers: easing, seeded randomness, procedural textures, projected DOM labels.
import * as THREE from 'three';

export const W = 1080, H = 1920;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, k) => a + (b - a) * k;
export const smooth = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
export const ease = k => (k = clamp(k), k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
export const outBack = k => { k = clamp(k); const c = 1.6; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); };
export const outExpo = k => (k = clamp(k), k === 1 ? 1 : 1 - Math.pow(2, -10 * k));
// fade in at a, out at b (in seconds of local time)
export const win = (t, a, b, fi = .3, fo = .3) => smooth(a, a + fi, t) * (1 - smooth(b - fo, b, t));

export function rng(seed) { // mulberry32
  return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

export const C = { teal: 0x3ee6d2, amber: 0xffb54a, red: 0xff4d5e, green: 0x6ef08c, ink: 0xeaf2f8, bg: 0x04070c };

function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function tex(c) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }

// ---------- the mystery photo: a dusk street scene ----------
// variant: 'original' | 'repost' (watermark, shifted colours) | 'crushed' (heavy re-compression look)
export function photoCanvas(variant = 'original', seed = 11) {
  const [c, g] = canvas(1024, 768); const r = rng(seed);
  const sky = g.createLinearGradient(0, 0, 0, 470);
  sky.addColorStop(0, '#16233b'); sky.addColorStop(.55, '#5a4a63'); sky.addColorStop(1, '#f0a061');
  g.fillStyle = sky; g.fillRect(0, 0, 1024, 768);
  // low sun on the left
  const sun = g.createRadialGradient(150, 440, 4, 150, 440, 260);
  sun.addColorStop(0, 'rgba(255,236,190,1)'); sun.addColorStop(.08, 'rgba(255,200,120,.9)'); sun.addColorStop(1, 'rgba(255,140,60,0)');
  g.fillStyle = sun; g.fillRect(0, 150, 520, 420);
  // far hills (terrain)
  g.fillStyle = '#3a3f55'; g.beginPath(); g.moveTo(0, 470);
  for (let x = 0; x <= 1024; x += 16) g.lineTo(x, 430 - 38 * Math.sin(x / 140) - 22 * Math.sin(x / 47 + 1) - (x > 600 ? (x - 600) * .08 : 0));
  g.lineTo(1024, 470); g.fill();
  // buildings
  const bx = [[250, 300, 120], [370, 230, 90], [600, 330, 110], [710, 260, 150], [860, 360, 164]];
  for (const [x, top, w] of bx) {
    g.fillStyle = `hsl(220, 14%, ${14 + r() * 8}%)`; g.fillRect(x, top, w, 520 - top);
    g.fillStyle = '#1a1f2b'; g.fillRect(x - 4, top - 8, w + 8, 10);
    for (let y = top + 18; y < 500; y += 30) for (let wx = x + 12; wx < x + w - 14; wx += 26)
      if (r() > .45) { g.fillStyle = `rgba(255,${190 + r() * 40 | 0},120,${.5 + r() * .5})`; g.fillRect(wx, y, 12, 16); }
  }
  // dome/tower landmark
  g.fillStyle = '#20263a'; g.fillRect(480, 260, 40, 260); g.beginPath(); g.arc(500, 262, 34, Math.PI, 0); g.fill();
  g.fillRect(497, 200, 6, 30);
  // road & sidewalk
  g.fillStyle = '#2b2f38'; g.beginPath(); g.moveTo(0, 768); g.lineTo(440, 520); g.lineTo(580, 520); g.lineTo(1024, 768); g.fill();
  g.fillStyle = '#4a4d55'; g.fillRect(0, 512, 1024, 10);
  g.strokeStyle = '#e8d9a0'; g.lineWidth = 6; g.setLineDash([40, 40]);
  g.beginPath(); g.moveTo(510, 525); g.lineTo(512, 768); g.stroke(); g.setLineDash([]);
  // long shadows (sun on the left -> shadows fall to the right)
  g.fillStyle = 'rgba(5,8,15,.55)';
  g.beginPath(); g.moveTo(772, 640); g.lineTo(780, 640); g.lineTo(1024, 700); g.lineTo(1024, 712); g.fill();
  for (const [x, , w] of bx) { g.beginPath(); g.moveTo(x, 520); g.lineTo(x + w, 520); g.lineTo(x + w + 140, 560); g.lineTo(x + 140, 560); g.fill(); }
  // street sign on a pole
  g.fillStyle = '#9aa0a8'; g.fillRect(772, 380, 8, 262);
  g.fillStyle = '#1f7a4a'; g.fillRect(700, 372, 160, 44); g.strokeStyle = '#e9f5ee'; g.lineWidth = 3; g.strokeRect(704, 376, 152, 36);
  g.fillStyle = '#f2fff6'; g.font = '700 26px Plex, sans-serif'; g.textAlign = 'center'; g.fillText('ELM ST  400', 780, 403);
  // lamp post
  g.fillStyle = '#0d1018'; g.fillRect(170, 330, 7, 330); g.fillRect(170, 330, 40, 6);
  g.fillStyle = 'rgba(255,220,150,.9)'; g.beginPath(); g.arc(208, 342, 8, 0, 7); g.fill();
  // grain
  const id = g.getImageData(0, 0, 1024, 768), d = id.data;
  for (let i = 0; i < d.length; i += 4) { const n = (r() - .5) * 18; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
  g.putImageData(id, 0, 0);
  if (variant !== 'original') {
    g.fillStyle = variant === 'repost' ? 'rgba(80,140,255,.10)' : 'rgba(255,240,200,.14)'; g.fillRect(0, 0, 1024, 768);
    g.globalAlpha = .55; g.fillStyle = '#fff'; g.font = '600 34px Plex, sans-serif'; g.textAlign = 'right';
    g.fillText(['@daily_pics', 'REPOST', 'viral.feed', 'shared 2x', '#throwback'][seed % 5], 990, 740); g.globalAlpha = 1;
    if (variant === 'crushed') { // blocky compression look
      for (let y = 0; y < 768; y += 16) for (let x = 0; x < 1024; x += 16) {
        const p = g.getImageData(x + 8, y + 8, 1, 1).data; g.fillStyle = `rgba(${p[0]},${p[1]},${p[2]},.55)`; g.fillRect(x, y, 16, 16);
      }
    }
  }
  return c;
}
export const photoTexture = (v, s) => tex(photoCanvas(v, s));

// A framed photo card (white border, slight thickness).
export function photoCard(texture, w = 3.2) {
  const h = w * .75, grp = new THREE.Group();
  const frame = new THREE.Mesh(new THREE.BoxGeometry(w + .16, h + .16, .04), new THREE.MeshStandardMaterial({ color: 0xe9ecef, roughness: .6 }));
  const img = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: texture, toneMapped: false }));
  img.position.z = .022; grp.add(frame, img); grp.userData = { img, frame, w, h }; return grp;
}

// ---------- map + satellite (same seeded layout so they line up) ----------
function cityLayout(seed = 5) {
  const r = rng(seed), blocks = [];
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) blocks.push({ x: x * 64 + 6, y: y * 64 + 6, w: 52 + (r() * 6 | 0), h: 52, k: r() });
  return blocks;
}
const river = g => { g.beginPath(); g.moveTo(-20, 700); g.bezierCurveTo(300, 560, 520, 900, 1050, 760); };
export function mapTexture() {
  const [c, g] = canvas(1024, 1024); g.fillStyle = '#0b1420'; g.fillRect(0, 0, 1024, 1024);
  for (const b of cityLayout()) { g.fillStyle = b.k > .9 ? '#123a2a' : '#152233'; g.fillRect(b.x, b.y, b.w, b.h); }
  g.strokeStyle = '#1d5d8a'; g.lineWidth = 46; river(g); g.stroke();
  g.strokeStyle = 'rgba(255,181,74,.55)'; g.lineWidth = 5;
  for (const v of [262, 518, 774]) { g.beginPath(); g.moveTo(v, 0); g.lineTo(v, 1024); g.stroke(); g.beginPath(); g.moveTo(0, v); g.lineTo(1024, v); g.stroke(); }
  g.strokeStyle = 'rgba(62,230,210,.18)'; g.lineWidth = 1;
  for (let v = 0; v <= 1024; v += 128) { g.beginPath(); g.moveTo(v, 0); g.lineTo(v, 1024); g.stroke(); g.beginPath(); g.moveTo(0, v); g.lineTo(1024, v); g.stroke(); }
  return tex(c);
}
export function satTexture() {
  const [c, g] = canvas(1024, 1024); const r = rng(9); g.fillStyle = '#2a2f2a'; g.fillRect(0, 0, 1024, 1024);
  for (const b of cityLayout()) {
    if (b.k > .9) { g.fillStyle = '#2f4a2c'; g.fillRect(b.x, b.y, b.w, b.h);
      for (let i = 0; i < 14; i++) { g.fillStyle = `rgba(40,${80 + r() * 50 | 0},40,.9)`; g.beginPath(); g.arc(b.x + r() * b.w, b.y + r() * b.h, 3 + r() * 5, 0, 7); g.fill(); } continue; }
    for (let i = 0; i < 4; i++) { const v = 70 + r() * 70 | 0; g.fillStyle = `rgb(${v},${v - 4},${v - 10})`;
      g.fillRect(b.x + (i % 2) * b.w / 2 + 2, b.y + (i >> 1) * b.h / 2 + 2, b.w / 2 - 4, b.h / 2 - 4); }
  }
  g.strokeStyle = '#1e3a40'; g.lineWidth = 46; river(g); g.stroke();
  const id = g.getImageData(0, 0, 1024, 1024), d = id.data;
  for (let i = 0; i < d.length; i += 4) { const n = (r() - .5) * 26; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
  g.putImageData(id, 0, 0); return tex(c);
}

export function windowTexture(seed) {
  const [c, g] = canvas(128, 256); const r = rng(seed); g.fillStyle = '#000'; g.fillRect(0, 0, 128, 256);
  for (let y = 8; y < 250; y += 20) for (let x = 8; x < 120; x += 20) if (r() > .5) { g.fillStyle = `rgb(255,${180 + r() * 50 | 0},110)`; g.fillRect(x, y, 10, 12); }
  const t = tex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

export function signTexture(text = 'ELM ST  400') {
  const [c, g] = canvas(512, 140); g.fillStyle = '#1f7a4a'; g.fillRect(0, 0, 512, 140);
  g.strokeStyle = '#e9f5ee'; g.lineWidth = 8; g.strokeRect(10, 10, 492, 120);
  g.fillStyle = '#f2fff6'; g.font = '700 70px Plex, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 256, 74);
  return tex(c);
}

export function textTexture(text, { size = 64, color = '#eaf2f8', w = 1024, h = 160, weight = 700 } = {}) {
  const [c, g] = canvas(w, h); g.font = `${weight} ${size}px Plex, sans-serif`; g.fillStyle = color;
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h / 2); return tex(c);
}

// soft round sprite for particles/glows
export const dotTexture = (() => { let t; return () => {
  if (t) return t; const [c, g] = canvas(64, 64); const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.3, 'rgba(255,255,255,.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return (t = new THREE.CanvasTexture(c)); }; })();

// Drifting dust, a constant of the reel's look.
export function dust(n = 500, spread = 14, seed = 3, color = 0x9fdcff) {
  const r = rng(seed), p = new Float32Array(n * 3), base = [];
  for (let i = 0; i < n; i++) base.push([(r() - .5) * spread, (r() - .5) * spread * 1.6, (r() - .5) * spread, r()]);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size: .05, map: dotTexture(), transparent: true, opacity: .55, depthWrite: false, color, blending: THREE.AdditiveBlending }));
  pts.userData.update = t => {
    for (let i = 0; i < n; i++) { const [x, y, z, k] = base[i];
      p[i * 3] = x + Math.sin(t * .3 + k * 20) * .3; p[i * 3 + 1] = ((y + t * (.08 + k * .1) + spread * .8) % (spread * 1.6)) - spread * .8; p[i * 3 + 2] = z + Math.cos(t * .25 + k * 10) * .3; }
    geo.attributes.position.needsUpdate = true;
  };
  return pts;
}

// Reticle: corner brackets + ring, drawn as lines in 3D, always faces camera (call face(camera)).
export function reticle(color = C.teal, s = .5) {
  const g = new THREE.Group(), m = new THREE.LineBasicMaterial({ color, transparent: true, depthTest: false });
  const L = s * .35, pts = [];
  for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) pts.push(
    new THREE.Vector3(sx * s, sy * s, 0), new THREE.Vector3(sx * s - sx * L, sy * s, 0),
    new THREE.Vector3(sx * s, sy * s, 0), new THREE.Vector3(sx * s, sy * s - sy * L, 0));
  g.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), m));
  const ring = new THREE.Mesh(new THREE.RingGeometry(s * .62, s * .66, 48), new THREE.MeshBasicMaterial({ color, transparent: true, depthTest: false, side: THREE.DoubleSide }));
  g.add(ring); g.renderOrder = 10; g.userData = { m, ring };
  g.userData.set = (o, spin) => { m.opacity = o; ring.material.opacity = o * .7; ring.rotation.z = spin; };
  return g;
}

// Line that draws itself from a to b (k: 0..1)
export function growLine(color = C.teal, opacity = .9) {
  const geo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
  const line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color, transparent: true, opacity, depthTest: false }));
  line.renderOrder = 9;
  line.userData.set = (a, b, k, o = opacity) => { const p = geo.attributes.position;
    p.setXYZ(0, a.x, a.y, a.z); p.setXYZ(1, lerp(a.x, b.x, k), lerp(a.y, b.y, k), lerp(a.z, b.z, k)); p.needsUpdate = true; line.material.opacity = o; };
  return line;
}

// ---------- DOM labels anchored to 3D points ----------
const layer = () => document.getElementById('labels');
const v3 = new THREE.Vector3();
export class Labels {
  constructor() { this.items = []; }
  add(html, cls = '') { const el = document.createElement('div'); el.className = 'lbl ' + cls; el.innerHTML = html; el.style.opacity = 0; layer().appendChild(el); const it = { el }; this.items.push(it); return it; }
  // place at world position p with opacity o and screen offset (px)
  put(it, p, camera, o, dx = 0, dy = 0, scale = 1) {
    v3.copy(p).project(camera); const x = (v3.x * .5 + .5) * W + dx, y = (-v3.y * .5 + .5) * H + dy;
    it.el.style.left = x + 'px'; it.el.style.top = y + 'px'; it.el.style.opacity = o;
    it.el.style.transform = `translate(-50%,-50%) scale(${scale})`;
  }
  hide() { for (const it of this.items) it.el.style.opacity = 0; }
}
