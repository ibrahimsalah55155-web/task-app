// Renderer, post-processing, overlays (chapter, headline, captions, transitions) and the
// frame clock. The render script calls window.renderAt(seconds) once per output frame.
import * as THREE from 'three';
import { FontLoader } from 'three/addons/loaders/FontLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { W, H, clamp, smooth, rng } from './core.js';
import { scene1, scene2, scene3, scene4, scene5, scene6, scene7 } from './scenes.js';

const START = [0, 8, 16, 24, 34, 45, 54], END = 60;
const $ = id => document.getElementById(id);

await document.fonts.load('600 56px Plex'); await document.fonts.load('700 64px Plex'); await document.fonts.load('500 26px Plex');
const [captions, font] = await Promise.all([
  fetch('captions.json').then(r => r.json()),
  new FontLoader().loadAsync('node_modules/three/examples/fonts/helvetiker_bold.typeface.json'),
]);

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
$('stage').appendChild(renderer.domElement);
const env = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), .04).texture;

const ctx = { font, env };
const scenes = [scene1, scene2, scene3, scene4, scene5, scene6, scene7].map(f => f(ctx));
const camera = new THREE.PerspectiveCamera(40, W / H, .1, 200);

const composer = new EffectComposer(renderer);
const pass = new RenderPass(scenes[0].scene, camera);
const bloom = new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), .65, .5, .78);
composer.addPass(pass); composer.addPass(bloom); composer.addPass(new OutputPass());

// film grain: one noise tile, shifted every frame
{ const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); const id = g.createImageData(256, 256); const r = rng(1);
  for (let i = 0; i < id.data.length; i += 4) { const v = r() * 255; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255; }
  g.putImageData(id, 0, 0); $('grain').style.backgroundImage = `url(${c.toDataURL()})`; }

const HL = /\b(OSINT|Open Source Intelligence|original source|shadows|satellite imagery|isn't proof|verifying|believe)\b/g;
let lastScene = -1;
window.renderAt = t => {
  let i = START.length - 1; while (START[i] > t) i--;
  const sc = scenes[i], local = t - START[i];
  if (i !== lastScene) { scenes.forEach((s, k) => k !== i && s.labels.hide()); lastScene = i; renderer.shadowMap.enabled = !!sc.shadows; }
  sc.update(local, camera);
  pass.scene = sc.scene;
  composer.render();

  // overlays
  $('chapter').innerHTML = sc.chapter;
  $('chapter').style.opacity = smooth(.15, .6, local);
  const hl = sc.headline(local); if ($('headline').dataset.v !== hl) { $('headline').innerHTML = hl; $('headline').dataset.v = hl; }
  let t0 = local; while (t0 > 0 && sc.headline(t0 - 1 / 60) === hl) t0 -= 1 / 60;   // when this headline appeared
  const since = local - t0 + (t0 <= 0 ? 1 : 0);
  $('headline').style.opacity = smooth(0, .35, since) * smooth(.25, .6, local);
  $('headline').style.transform = `translateY(${(1 - smooth(0, .35, since)) * 18}px)`;

  const cap = captions.find(c => t >= c.start - .02 && t < c.hold);
  const capEl = $('cap');
  if (cap) {
    const html = `<span>${cap.text.replace(HL, '<em>$1</em>')}</span>`; if (capEl.dataset.v !== html) { capEl.innerHTML = html; capEl.dataset.v = html; }
    const a = smooth(cap.start - .02, cap.start + .12, t) * (1 - smooth(cap.hold - .12, cap.hold, t));
    capEl.style.opacity = a; capEl.style.transform = `translateY(${(1 - a) * 14}px)`;
  } else capEl.style.opacity = 0;

  // cuts: quick dip to black with a light streak, like a shutter closing and opening
  let dip = 1 - smooth(0, .3, t), streak = 0;
  for (const c of START.slice(1)) { const d = Math.abs(t - c); dip = Math.max(dip, (1 - smooth(0, .26, d)) * .92); streak = Math.max(streak, 1 - smooth(0, .14, d)); }
  dip = Math.max(dip, smooth(END - .45, END - .03, t));
  if (sc.glitch && sc.glitch(local)) { $('stage').style.filter = `hue-rotate(${(t * 997 % 40) - 20}deg) saturate(1.6)`; $('stage').style.transform = `translateX(${Math.sin(t * 311) * 10}px)`; }
  else { $('stage').style.filter = ''; $('stage').style.transform = ''; }
  $('fade').style.opacity = dip; $('streak').style.opacity = streak * .9;
  const f = Math.round(t * 30); $('grain').style.backgroundPosition = `${(f * 73) % 256}px ${(f * 151) % 256}px`;
};
window.ready = true;
