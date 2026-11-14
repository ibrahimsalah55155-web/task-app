// The seven scenes. Each exposes update(t, camera) where t is seconds since the scene began.
// Everything is a pure function of t, so any frame can be rendered in any order.
import * as THREE from 'three';
import { TextGeometry } from 'three/addons/geometries/TextGeometry.js';
import {
  C, clamp, lerp, smooth, ease, outBack, outExpo, win, rng, Labels, photoTexture, photoCard, mapTexture, satTexture,
  windowTexture, signTexture, textTexture, dust, reticle, growLine, dotTexture,
} from './core.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
function baseScene(fog = 0x05080e, density = .045) {
  const s = new THREE.Scene(); s.background = new THREE.Color(fog); s.fog = new THREE.FogExp2(fog, density); return s;
}
function letters(font, word, size, mat) {
  const g = new THREE.Group(); let x = 0; const parts = [];
  for (const ch of word) {
    const geo = new TextGeometry(ch, { font, size, height: size * .28, curveSegments: 6, bevelEnabled: true, bevelThickness: size * .03, bevelSize: size * .025, bevelSegments: 3 });
    geo.computeBoundingBox(); const bb = geo.boundingBox; const w = bb.max.x - bb.min.x;
    geo.translate(-bb.min.x - w / 2, -size / 2, -size * .14);
    const m = new THREE.Mesh(geo, mat); m.userData.home = x + w / 2; x += w + size * .12; parts.push(m); g.add(m);
  }
  for (const m of parts) { m.userData.home -= x / 2 - size * .06; m.position.x = m.userData.home; }
  g.userData.parts = parts; return g;
}

// ================= 1 · THE IMAGE (0–8) =================
export function scene1(ctx) {
  const s = baseScene(), L = new Labels();
  s.add(new THREE.AmbientLight(0x8899bb, .6)); const key = new THREE.DirectionalLight(0xffe0c0, 1.6); key.position.set(-3, 4, 6); s.add(key);
  const rim = new THREE.PointLight(C.teal, 30, 12); rim.position.set(3, -1, -2); s.add(rim);
  const card = photoCard(photoTexture('original', 11), 3.2); s.add(card);
  const dimmer = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 2.4), new THREE.MeshBasicMaterial({ color: 0x02040a, transparent: true })); dimmer.position.z = .03; card.add(dimmer);
  const scan = new THREE.Mesh(new THREE.PlaneGeometry(3.4, .05), new THREE.MeshBasicMaterial({ color: C.teal, transparent: true, blending: THREE.AdditiveBlending, toneMapped: false }));
  scan.position.z = .05; card.add(scan);
  const q = new THREE.Mesh(new TextGeometry('?', { font: ctx.font, size: 3.2, height: .5, bevelEnabled: true, bevelSize: .05, bevelThickness: .06, curveSegments: 8 }).center(),
    new THREE.MeshStandardMaterial({ color: 0x0a0d14, emissive: C.amber, emissiveIntensity: 0, roughness: .4, metalness: .3, transparent: true }));
  q.position.set(0, .4, -3.2); s.add(q);
  const d = dust(); s.add(d);
  const tags = [
    [L.add('Location<small>— — — —  ?</small>', 'red'), V(-.95, 1.55, .1), 1.1],
    [L.add('Date<small>— — / — — / — —  ?</small>', 'red'), V(.9, -.3, .1), 3.0],
    [L.add('Source<small>unknown  ?</small>', 'red'), V(-.7, -.95, .1), 4.6],
  ];
  return { scene: s, labels: L, chapter: '01 / 07 · <b>The image</b>',
    headline: t => t < 5.6 ? 'An unknown <em>image</em>' : 'What’s the <em>story</em>?',
    update(t, cam) {
      d.userData.update(t);
      const k = outBack(clamp((t - .2) / 1.3));
      card.position.set(0, lerp(-6, .4, k), 0); card.rotation.set(lerp(-.6, -.05, k) + Math.sin(t * .7) * .03, Math.sin(t * .45) * .22, Math.sin(t * .3) * .03);
      dimmer.material.opacity = .35 * smooth(1, 5, t) * (1 - smooth(5.9, 6.6, t)) + .1;
      const sk = clamp((t - 5.9) / 1.4); scan.position.y = lerp(1.25, -1.25, sk); scan.material.opacity = win(t, 5.9, 7.4, .1, .2);
      q.material.emissiveIntensity = 2.2 * smooth(5.9, 7, t); q.material.opacity = smooth(5.8, 6.6, t);
      q.position.y = lerp(-.4, .6, ease(clamp((t - 5.8) / 2))); q.rotation.y = Math.sin(t * .8) * .3;
      cam.fov = 40; cam.position.set(Math.sin(t * .2) * .6, .55, lerp(11.5, 7.6, ease(t / 8))); cam.lookAt(0, .45, 0);
      cam.updateProjectionMatrix(); cam.updateMatrixWorld();
      for (const [it, p, at] of tags) {
        const wp = p.clone().applyMatrix4(card.matrixWorld);
        const blink = (Math.floor((t - at) * 3) % 2 === 0 || t - at > 1.4) ? 1 : .55;
        L.put(it, wp, cam, win(t, at, 7.9, .25, .3) * blink, 0, 0, lerp(.7, 1, outBack(clamp((t - at) / .35))));
      }
    } };
}

// ================= 2 · WHAT IS OSINT (8–16) =================
export function scene2(ctx) {
  const s = baseScene(0x04070d, .03), L = new Labels(); s.environment = ctx.env;
  s.add(new THREE.AmbientLight(0x6688aa, .4)); const key = new THREE.DirectionalLight(0xffffff, 2); key.position.set(2, 3, 6); s.add(key);
  const mat = new THREE.MeshStandardMaterial({ color: 0xa8b4c0, metalness: .9, roughness: .3, emissive: C.teal, emissiveIntensity: 0, envMapIntensity: .45 });
  const word = letters(ctx.font, 'OSINT', .55, mat); word.position.set(0, -.15, 1.2); s.add(word);
  const globe = new THREE.Group(); globe.position.set(0, .7, -2.5); s.add(globe);
  const R = 2.3;
  const wire = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(R, 3)), new THREE.LineBasicMaterial({ color: C.teal, transparent: true, opacity: 0 }));
  globe.add(wire);
  const r = rng(21), nodes = [];
  for (let i = 0; i < 70; i++) { const y = 1 - 2 * (i + .5) / 70, rad = Math.sqrt(1 - y * y), th = i * 2.39996; nodes.push(V(Math.cos(th) * rad * R, y * R, Math.sin(th) * rad * R)); }
  const npts = new THREE.Points(new THREE.BufferGeometry().setFromPoints(nodes), new THREE.PointsMaterial({ size: .16, map: dotTexture(), color: C.amber, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  globe.add(npts);
  const arcs = [];
  for (let i = 0; i < 22; i++) {
    const a = nodes[(r() * 70) | 0], b = nodes[(r() * 70) | 0]; if (a.distanceTo(b) < 1) continue;
    const mid = a.clone().add(b).multiplyScalar(.5); mid.setLength(R * 1.45);
    const pts = new THREE.QuadraticBezierCurve3(a, mid, b).getPoints(40);
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: C.teal, transparent: true, opacity: .85, blending: THREE.AdditiveBlending }));
    line.userData.at = 4 + r() * 3.2; arcs.push(line); globe.add(line);
  }
  const srcNames = ['News', 'Maps', 'Social posts', 'Public records', 'Imagery', 'Reports'];
  const cards = srcNames.map((n, i) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1.5, .42), new THREE.MeshBasicMaterial({ map: textTexture(n.toUpperCase(), { size: 58, w: 600, h: 168, color: '#eaf2f8' }), transparent: true, depthWrite: false, toneMapped: false }));
    const bg = new THREE.Mesh(new THREE.PlaneGeometry(1.6, .5), new THREE.MeshBasicMaterial({ color: 0x0a2a30, transparent: true, depthWrite: false })); bg.position.z = -.01; m.add(bg);
    m.userData.phase = i / srcNames.length * Math.PI * 2; s.add(m); return m;
  });
  const d = dust(400, 14, 8); s.add(d);
  return { scene: s, labels: L, chapter: '02 / 07 · <b>What is OSINT</b>',
    headline: t => t < 1.7 ? '' : t < 5.4 ? 'Open Source <em>Intelligence</em>' : 'Public · Legal · <em>Accessible</em>',
    update(t, cam) {
      d.userData.update(t + 8);
      word.userData.parts.forEach((m, i) => {
        const k = outExpo(clamp((t - (.4 + i * .28 - .5)) / .5));
        m.position.set(m.userData.home + (1 - k) * (i - 2) * 2.2, (1 - k) * (i % 2 ? 3 : -3), (1 - k) * -14);
        m.rotation.set((1 - k) * 4, (1 - k) * (i % 2 ? -3 : 3), 0);
      });
      mat.emissiveIntensity = .3 * Math.exp(-Math.max(0, t - 1.6) * 2) * smooth(1.4, 1.6, t) + .08 * smooth(2, 3, t);
      word.position.y = lerp(-.15, .05, ease(clamp((t - 2.6) / 1.5)));
      word.rotation.y = Math.sin(t * .6) * .12;
      wire.material.opacity = .28 * smooth(1.6, 3, t); npts.material.opacity = smooth(2, 3.4, t);
      const spin = t < 4 ? t * .05 : .2 + (t - 4) * .05 + Math.pow(Math.max(0, t - 4), 2) * .05;
      globe.rotation.set(.35, spin, 0);
      for (const a of arcs) { const k = clamp((t - a.userData.at) / .7); a.geometry.setDrawRange(0, Math.floor(k * 41)); }
      cards.forEach((m, i) => {
        const ang = m.userData.phase + t * .45, o = smooth(3.9 + i * .18, 4.4 + i * .18, t);
        m.position.set(Math.cos(ang) * 3.1, .7 + Math.sin(ang * 1) * .9 + (i % 2 ? .4 : -.4), -2.5 + Math.sin(ang) * 2.4);
        m.lookAt(cam.position); m.material.opacity = o * (.55 + .45 * (Math.sin(ang) * .5 + .5)); m.children[0].material.opacity = m.material.opacity * .8;
      });
      cam.fov = 40; cam.position.set(Math.sin(t * .25) * .3, .7, lerp(10.5, 9.4, ease(t / 8))); cam.lookAt(0, .45, 0); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    } };
}

// ================= 3 · TRACE THE SOURCE (16–24) =================
export function scene3() {
  const s = baseScene(0x050810, .05), L = new Labels();
  s.add(new THREE.AmbientLight(0x8899bb, .8)); const key = new THREE.DirectionalLight(0xffffff, 1); key.position.set(1, 2, 5); s.add(key);
  const STOP = 5.6, Z0 = 10, ZEND = -40;
  const camZ = t => lerp(Z0, ZEND + 8.6, 1 - Math.pow(1 - clamp(t / STOP), 2.2));
  const dates = ['Jun 2024', 'Feb 2024', 'Nov 2023', 'Aug 2023', 'Mar 2023', 'Dec 2022', 'Jul 2021', 'Jan 2020', 'Oct 2019', 'Apr 2019'];
  const copies = dates.map((dt, i) => {
    const c = photoCard(photoTexture(i % 3 === 2 ? 'crushed' : 'repost', 30 + i), 3.0);
    c.position.set((i % 2 ? 1 : -1) * .55, .45 + (i % 3 - 1) * .25, camZ(.4 + i * .52) - .6); c.rotation.set(0, (i % 2 ? -1 : 1) * .25, (i % 2 ? 1 : -1) * .06);
    c.userData.img.material.transparent = c.userData.frame.material.transparent = true;
    c.userData.label = L.add(`Repost<small>${dt}</small>`); s.add(c); return c;
  });
  const orig = photoCard(photoTexture('original', 11), 3.2); orig.position.set(0, .45, ZEND); s.add(orig);
  orig.userData.frame.material.emissive = new THREE.Color(C.amber);
  const glow = new THREE.PointLight(C.amber, 0, 8); glow.position.set(0, .45, ZEND + 1.5); s.add(glow);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTexture(), color: C.amber, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  halo.position.set(0, .45, ZEND - .3); halo.scale.set(6, 5, 1); s.add(halo);
  // timeline rail along the tunnel floor
  const rail = new THREE.Line(new THREE.BufferGeometry().setFromPoints([V(0, -1.6, Z0), V(0, -1.6, ZEND)]), new THREE.LineBasicMaterial({ color: C.teal, transparent: true, opacity: .5 }));
  s.add(rail);
  const tickGeo = new THREE.BoxGeometry(.5, .02, .02);
  copies.forEach(c => { const m = new THREE.Mesh(tickGeo, new THREE.MeshBasicMaterial({ color: C.teal })); m.position.set(0, -1.6, c.position.z); s.add(m); });
  const d = dust(600, 16, 4); s.add(d);
  const found = L.add('First appearance<small>Mar 14, 2019 · 08:42 UTC</small>', 'amber');
  const where = L.add('Original upload<small>local news forum</small>', 'amber');
  const q1 = L.add('When?', 'plain'), q2 = L.add('Where?', 'plain');
  return { scene: s, labels: L, chapter: '03 / 07 · <b>Trace the source</b>',
    headline: t => t < 3.4 ? 'Trace it <em>back</em>' : 'Find the <em>original</em>',
    update(t, cam) {
      d.userData.update(t + 16); d.position.z = camZ(t) - 4;
      const z = camZ(t);
      cam.fov = 42; cam.position.set(Math.sin(t * .9) * .25, .5 + Math.sin(t * 1.3) * .08, z); cam.lookAt(0, .42, z - 10); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
      copies.forEach((c, i) => {
        const dz = z - c.position.z; // >0: card ahead of camera
        const o = clamp((dz - .4) / 1.6) * clamp((22 - dz) / 8);
        c.userData.img.material.opacity = c.userData.frame.material.opacity = o; c.visible = o > .01;
        L.put(c.userData.label, c.position.clone().add(V(0, 1.45, 0)), cam, o * clamp((dz - 3) / 2) * clamp((14 - dz) / 4), 0, 0, .9);
      });
      const arrive = smooth(STOP - .4, STOP + .1, t);
      orig.userData.frame.material.emissiveIntensity = .5 * arrive; glow.intensity = 6 * arrive; halo.material.opacity = .15 + .2 * arrive;
      orig.rotation.y = Math.sin(t * .6) * .08;
      L.put(found, V(0, -.95, ZEND), cam, win(t, STOP, 7.95, .25, .3), 0, -10);
      L.put(where, V(0, 1.75, ZEND), cam, win(t, STOP + .2, 7.95, .25, .3), 0, -60);
      L.put(q1, V(-1.3, 1.9, ZEND), cam, win(t, 3.6, STOP, .2, .25), 0, 0, 1.6);
      L.put(q2, V(1.3, -1.35, ZEND), cam, win(t, 4.6, STOP, .2, .25), 0, 0, 1.6);
    } };
}

// ================= 4 · READ THE DETAILS (24–34) =================
export function scene4(ctx) {
  const s = baseScene(0x140f1c, .035), L = new Labels();
  s.background = new THREE.Color(0x1a1424);
  s.add(new THREE.HemisphereLight(0x6a7fb0, 0x1a1210, .7));
  const sun = new THREE.DirectionalLight(0xffb46a, 3.2); sun.position.set(-14, 3.2, 3); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, near: 1, far: 40 }); sun.shadow.bias = -.0008; s.add(sun);
  const sunDisc = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTexture(), color: 0xffd9a0, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  sunDisc.position.set(-26, 4.5, 4); sunDisc.scale.set(9, 9, 1); s.add(sunDisc);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshStandardMaterial({ color: 0x2a2730, roughness: .95 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; s.add(ground);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 60), new THREE.MeshStandardMaterial({ color: 0x1c1d22, roughness: .9 }));
  road.rotation.x = -Math.PI / 2; road.position.y = .01; road.receiveShadow = true; s.add(road);
  for (let z = -28; z < 28; z += 2) { const m = new THREE.Mesh(new THREE.PlaneGeometry(.12, 1), new THREE.MeshBasicMaterial({ color: 0xd8c98e })); m.rotation.x = -Math.PI / 2; m.position.set(0, .02, z); s.add(m); }
  const r = rng(44), bmat = [];
  const buildings = [];
  for (const side of [-1, 1]) for (let z = -16; z < 6; z += 3.2) {
    const h = 2.5 + r() * 4.5, w = 2.2 + r() * .8, dpt = 2.4;
    const wt = windowTexture(z * 7 + side); wt.repeat.set(Math.round(w), Math.round(h));
    const m = new THREE.MeshStandardMaterial({ color: 0x3a3f52, roughness: .8, emissive: 0xffffff, emissiveMap: wt, emissiveIntensity: .9 }); bmat.push(m);
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, dpt), m); b.position.set(side * (3.2 + w / 2), h / 2, z); b.castShadow = b.receiveShadow = true; s.add(b); buildings.push(b);
  }
  // domed landmark tower
  const tower = new THREE.Group(); tower.position.set(-4.5, 0, -9); s.add(tower);
  const tmat = new THREE.MeshStandardMaterial({ color: 0x353a50, roughness: .7 });
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(.7, .8, 7.5, 24), tmat); shaft.position.y = 3.75;
  const dome = new THREE.Mesh(new THREE.SphereGeometry(.95, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), tmat); dome.position.y = 7.5;
  const spire = new THREE.Mesh(new THREE.CylinderGeometry(.04, .06, 1.2), tmat); spire.position.y = 8.9;
  for (const m of [shaft, dome, spire]) { m.castShadow = true; tower.add(m); }
  // street sign
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, 3.2), new THREE.MeshStandardMaterial({ color: 0x9aa0a8, metalness: .6, roughness: .4 }));
  pole.position.set(1.9, 1.6, 3.2); pole.castShadow = true; s.add(pole);
  const sign = new THREE.Mesh(new THREE.BoxGeometry(1.5, .42, .04), [0, 0, 0, 0, 1, 1].map(k => k ? new THREE.MeshStandardMaterial({ map: signTexture(), roughness: .5 }) : new THREE.MeshStandardMaterial({ color: 0x1f7a4a })));
  sign.position.set(1.9, 3.05, 3.2); sign.rotation.y = -.35; sign.castShadow = true; s.add(sign);
  // terrain: ridge in the distance
  const tg = new THREE.PlaneGeometry(90, 20, 120, 24); const tp = tg.attributes.position;
  for (let i = 0; i < tp.count; i++) { const x = tp.getX(i), y = tp.getY(i); tp.setZ(i, Math.max(0, (y + 10) / 20) * (4 + 3 * Math.sin(x / 7) + 1.6 * Math.sin(x / 2.3 + 1))); }
  tg.computeVertexNormals();
  const terrain = new THREE.Mesh(tg, new THREE.MeshStandardMaterial({ color: 0x3b3a52, roughness: 1, flatShading: true }));
  terrain.rotation.x = -Math.PI / 2; terrain.position.set(0, -.2, -30); s.add(terrain);
  const card = photoCard(photoTexture('original', 11), 3.2); card.userData.img.material.transparent = card.userData.frame.material.transparent = true; s.add(card);
  const targets = [
    { at: 2.3, p: V(1.9, 3.05, 3.2), html: 'Street sign<small>ELM ST · 400 block</small>', dy: -120 },
    { at: 3.4, p: V(-4.5, 7.6, -9), html: 'Architecture<small>domed tower · landmark</small>', dy: -110 },
    { at: 4.5, p: V(-2.5, 7.6, -30), html: 'Terrain<small>ridge line · to the west</small>', dy: -100 },
    { at: 5.6, p: V(1.0, .05, -8.5), html: 'Shadows<small>sun low · late afternoon</small>', dy: 65 },
  ].map(o => { const ret = reticle(C.teal, .55); s.add(ret); return { ...o, ret, lbl: L.add(o.html) }; });
  const links = [0, 1, 2, 3].map(() => { const l = growLine(C.amber, .9); s.add(l); return l; });
  const shadowRay = growLine(C.amber, 1); s.add(shadowRay);
  const d = dust(300, 18, 12, 0xffd0a0); s.add(d);
  return { scene: s, labels: L, chapter: '04 / 07 · <b>Read the details</b>', shadows: true,
    headline: t => t < 6.4 ? 'Inspect the <em>details</em>' : 'Clues become <em>connections</em>',
    update(t, cam) {
      d.userData.update(t + 24);
      const a = lerp(-.08, .3, ease(t / 10)), rad = lerp(12, 13, ease(t / 10));
      cam.fov = 46; cam.position.set(Math.sin(a) * rad + 1, lerp(2.4, 3.4, ease(t / 10)), Math.cos(a) * rad + 1); cam.lookAt(-.4, 3.2, -6);
      cam.updateProjectionMatrix(); cam.updateMatrixWorld();
      // the photo dissolves into the 3D street it shows
      const ck = smooth(.1, 1.4, t);
      card.position.copy(cam.position).add(cam.getWorldDirection(new THREE.Vector3()).multiplyScalar(lerp(4.3, 1.2, ck)));
      card.quaternion.copy(cam.quaternion); card.userData.img.material.opacity = card.userData.frame.material.opacity = 1 - ck; card.visible = ck < .999;
      for (const m of bmat) m.emissiveIntensity = .9;
      targets.forEach((o, i) => {
        const o1 = win(t, o.at, 9.95, .2, .3), lock = outBack(clamp((t - o.at) / .45));
        o.ret.position.copy(o.p); o.ret.quaternion.copy(cam.quaternion);
        const sc = lerp(2.4, 1, lock) * (o.p.distanceTo(cam.position) / 9); o.ret.scale.setScalar(sc);
        o.ret.userData.set(o1, t * 1.5 + i); o.ret.userData.m.color.set(t > 6.6 ? C.amber : C.teal); o.ret.userData.ring.material.color.set(t > 6.6 ? C.amber : C.teal);
        L.put(o.lbl, o.p, cam, o1 * smooth(o.at + .15, o.at + .4, t), 0, o.dy, .92);
      });
      shadowRay.userData.set(V(-3.2, .04, -8.2), V(1.4, .04, -8.7), ease(clamp((t - 5.6) / .7)), win(t, 5.6, 9.95, .1, .3));
      const order = [0, 1, 2, 3, 0];
      links.forEach((l, i) => l.userData.set(targets[order[i]].p, targets[order[i + 1]].p, ease(clamp((t - 6.6 - i * .35) / .6)), win(t, 6.6 + i * .35, 9.95, .05, .3) * .85));
    } };
}

// ================= 5 · CROSS-CHECK (34–45) =================
export function scene5() {
  const s = baseScene(0x04070c, .02), L = new Labels();
  s.add(new THREE.AmbientLight(0xffffff, 1.2)); const key = new THREE.DirectionalLight(0xffffff, 1.2); key.position.set(2, 8, 4); s.add(key);
  const map = new THREE.Mesh(new THREE.PlaneGeometry(12, 12), new THREE.MeshBasicMaterial({ map: mapTexture(), toneMapped: false }));
  map.rotation.x = -Math.PI / 2; s.add(map);
  const sat = new THREE.Mesh(new THREE.PlaneGeometry(12, 12), new THREE.MeshBasicMaterial({ map: satTexture(), transparent: true, opacity: 0, toneMapped: false }));
  sat.rotation.x = -Math.PI / 2; sat.position.y = .01; s.add(sat);
  const bar = new THREE.Mesh(new THREE.PlaneGeometry(12, .12), new THREE.MeshBasicMaterial({ color: C.teal, transparent: true, blending: THREE.AdditiveBlending, toneMapped: false }));
  bar.rotation.x = -Math.PI / 2; bar.position.y = .03; s.add(bar);
  const hop = new THREE.Mesh(new THREE.RingGeometry(.42, .5, 4, 1), new THREE.MeshBasicMaterial({ color: C.teal, transparent: true, side: THREE.DoubleSide }));
  hop.rotation.set(-Math.PI / 2, 0, Math.PI / 4); hop.position.y = .04; s.add(hop);
  const card = photoCard(photoTexture('original', 11), 2.4); s.add(card);
  const pin = color => { const g = new THREE.Group(); const m = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: .8 });
    const head = new THREE.Mesh(new THREE.SphereGeometry(.22, 20, 12), m); head.position.y = .9;
    const cone = new THREE.Mesh(new THREE.ConeGeometry(.16, .7, 16), m); cone.rotation.x = Math.PI; cone.position.y = .45;
    const ring = new THREE.Mesh(new THREE.RingGeometry(.3, .36, 40), new THREE.MeshBasicMaterial({ color, transparent: true, side: THREE.DoubleSide })); ring.rotation.x = -Math.PI / 2; ring.position.y = .05;
    g.add(head, cone, ring); g.userData.ring = ring; s.add(g); return g; };
  const pins = [
    { at: 6.5, p: V(-1.6, 0, .9), c: C.green, html: 'Match<small>sign + road layout</small>', cls: 'green', dx: -40 },
    { at: 7.1, p: V(1.9, 0, 1.6), c: C.green, html: 'Match<small>river + ridge line</small>', cls: 'green', dx: 40 },
    { at: 8.2, p: V(-.4, 0, -3.4), c: C.red, html: 'Mismatch<small>tower is missing</small>', cls: 'red', dx: 0 },
  ].map(o => ({ ...o, g: pin(o.c), lbl: L.add(o.html, o.cls), beam: (() => { const l = growLine(o.c, .8); s.add(l); return l; })() }));
  const srcs = ['News report', 'Street-level photo', 'Local archive'].map((n, i) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(.95, .25), new THREE.MeshBasicMaterial({ map: textTexture(n.toUpperCase(), { size: 64, w: 760, h: 200 }), transparent: true, depthWrite: false, toneMapped: false }));
    const bg = new THREE.Mesh(new THREE.PlaneGeometry(.98, .3), new THREE.MeshBasicMaterial({ color: 0x0d2730, transparent: true, depthWrite: false })); bg.position.z = -.01; m.add(bg); s.add(m); return m;
  });
  const lMap = L.add('Public map'), lSat = L.add('Satellite');
  const d = dust(300, 16, 17); s.add(d);
  const hops = rng(3); const hopPts = Array.from({ length: 14 }, () => V((hops() - .5) * 8, .04, (hops() - .5) * 8));
  return { scene: s, labels: L, chapter: '05 / 07 · <b>Cross-check</b>',
    headline: t => t < 6.2 ? '<em>Cross-check</em> every clue' : 'Match <em>or</em> mismatch?',
    update(t, cam) {
      d.userData.update(t + 34);
      const k = ease(clamp(t / 11));
      cam.fov = 44; cam.position.set(lerp(0, 1.2, k), lerp(15, 9, k), lerp(4, 11, k)); cam.lookAt(0, 0, lerp(.6, -.4, k)); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
      map.material.color.setScalar(lerp(.4, 1, smooth(0, 1, t)));
      const satK = smooth(3.0, 3.9, t); sat.material.opacity = satK * .92;
      bar.position.z = lerp(6, -6, clamp((t - 2.95) / 1)); bar.material.opacity = win(t, 2.95, 4.0, .1, .15);
      const hi = clamp(Math.floor((t - 1) / .3), 0, 13); hop.position.set(hopPts[hi].x, .04, hopPts[hi].z); hop.material.opacity = win(t, 1, 5.2, .1, .3);
      // photo floats above the map, facing the camera
      card.position.set(0, lerp(4.5, 3.2, k), lerp(1.5, 3.2, k)); card.quaternion.copy(cam.quaternion); card.rotateX(.18);
      pins.forEach(o => {
        const kk = outBack(clamp((t - o.at) / .45)); o.g.position.copy(o.p); o.g.scale.setScalar(Math.max(.001, kk));
        const pulse = (t - o.at) % 1.2 / 1.2; o.g.userData.ring.scale.setScalar(1 + pulse * 2); o.g.userData.ring.material.opacity = (1 - pulse) * smooth(o.at, o.at + .2, t);
        L.put(o.lbl, o.p.clone().add(V(0, 1.3, 0)), cam, win(t, o.at + .1, 10.95, .2, .3), o.dx, -50, .9);
        o.beam.userData.set(card.position, o.p.clone().add(V(0, .9, 0)), ease(clamp((t - o.at + .3) / .4)), win(t, o.at - .3, 10.95, .05, .3) * .7);
      });
      srcs.forEach((m, i) => {
        const o = win(t, 4.3 + i * .25, 6.3, .3, .4), rise = outExpo(clamp((t - 4.3 - i * .25) / .6));
        m.quaternion.copy(cam.quaternion);
        m.position.copy(card.position).add(V(0, 1, 0).applyQuaternion(cam.quaternion).multiplyScalar(lerp(.6, 1.45, rise)))
          .add(V(1, 0, 0).applyQuaternion(cam.quaternion).multiplyScalar((i - 1) * 1.02)); m.material.opacity = o; m.children[0].material.opacity = o * .85;
      });
      L.put(lMap, V(-1.6, 0, -2.6), cam, win(t, 1.3, 3.2, .3, .3));
      L.put(lSat, V(1.6, 0, -2.6), cam, win(t, 3.4, 4.4, .3, .25));
    } };
}

// ================= 6 · STAY SKEPTICAL (45–54) =================
export function scene6() {
  const s = baseScene(0x0b0508, .04), L = new Labels();
  s.add(new THREE.AmbientLight(0xffd0d0, .9)); const key = new THREE.DirectionalLight(0xff9a9a, 1); key.position.set(-2, 3, 5); s.add(key);
  const card = photoCard(photoTexture('original', 11), 3.2); card.position.set(0, .45, 0); s.add(card);
  const maskMat = new THREE.MeshBasicMaterial({ color: 0x050205 });
  const mL = new THREE.Mesh(new THREE.PlaneGeometry(1, 2.5), maskMat), mR = mL.clone(); mL.position.z = mR.position.z = .04; card.add(mL, mR);
  const crop = reticle(C.red, 1); crop.position.z = .06; card.add(crop);
  const r = rng(66); const stars = Array.from({ length: 8 }, (_, i) => { const a = i / 8 * Math.PI * 2 + r() * .4; return V(Math.cos(a) * (1.35 + r() * .25), .45 + Math.sin(a) * (2.2 + r() * .4), .6); });
  const dots = new THREE.Points(new THREE.BufferGeometry().setFromPoints(stars), new THREE.PointsMaterial({ size: .3, map: dotTexture(), color: C.amber, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  s.add(dots);
  const pairs = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 0], [0, 4], [2, 6]];
  const lines = pairs.map(() => { const l = growLine(C.amber, .8); s.add(l); return l; });
  const one = reticle(C.amber, .35); s.add(one);
  const proof = L.add('1 clue ≠ proof', 'amber');
  const cropL = L.add('Cropped<small>context removed</small>', 'red');
  const stamp = L.add('', 'red');
  const pattern = L.add('Pattern?<small>could be coincidence</small>', 'red');
  const d = dust(300, 14, 23, 0xffb0b0); s.add(d);
  return { scene: s, labels: L, chapter: '06 / 07 · <b>Stay skeptical</b>',
    headline: t => t < 3 ? 'One clue ≠ <em>proof</em>' : 'Question <em>everything</em>',
    update(t, cam) {
      d.userData.update(t + 45);
      const g1 = (t > 3.3 && t < 3.6) || (t > 4.6 && t < 4.95) || (t > 6.3 && t < 6.6) || (t > 7.2 && t < 7.55);
      const j = g1 ? Math.sin(t * 157) * .06 : 0;
      cam.fov = 40; cam.position.set(Math.sin(t * .3) * .5 + j, .55 + j * .5, lerp(9.2, 8.6, ease(t / 9))); cam.lookAt(0, .45, 0); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
      card.rotation.y = Math.sin(t * .4) * .1 + j;
      // one clue
      one.position.set(.95, 1.0, .1); one.quaternion.copy(cam.quaternion); one.scale.setScalar(lerp(2, 1, outBack(clamp((t - .3) / .4))));
      one.userData.set(win(t, .3, 3.2, .2, .3), t * 2);
      L.put(proof, V(.95, 1.55, .1), cam, win(t, 1.1, 3.2, .25, .3), 0, -40);
      // crop: masks slide in from both sides
      const ck = ease(clamp((t - 3.1) / .7)); const mw = .9 * ck;
      mL.scale.x = mR.scale.x = Math.max(.001, mw); mL.position.x = -1.6 + mw / 2; mR.position.x = 1.6 - mw / 2;
      crop.scale.set(lerp(1.7, .75, ck), 1.18, 1); crop.userData.set(win(t, 3.1, 8.9, .2, .3) * .9, 0); crop.userData.ring.visible = false;
      L.put(cropL, V(0, 2.0, 0), cam, win(t, 3.4, 4.5, .2, .2), 0, -30);
      // timestamp that keeps changing its story
      const st = t < 4.6 ? '2019-03-14 · 08:42' : t < 5.3 ? (Math.floor(t * 14) % 2 ? '2019-03-15 · 02:42' : '2019-03-14 · 08:42') : '2019-03-15 · 02:42 ?';
      stamp.el.innerHTML = `Timestamp<small>${st}</small>`;
      L.put(stamp, V(0, 2.0, 0), cam, win(t, 4.5, 7.2, .2, .2), 0, -30);
      // a convincing pattern... that breaks
      dots.material.opacity = win(t, 5.9, 8.95, .3, .3);
      const red = smooth(7.2, 7.4, t);
      lines.forEach((l, i) => {
        const [a, b] = pairs[i], brk = red * (i % 3 === 0 ? 1 : .4);
        const a2 = stars[a].clone().add(V(Math.sin(i * 7) * brk * .5, Math.cos(i * 5) * brk * .5, 0));
        l.userData.set(a2, stars[b], ease(clamp((t - 6.1 - i * .07) / .45)) * (1 - .45 * brk), win(t, 6.1 + i * .07, 8.95, .05, .3) * .85);
        l.material.color.set(red > .5 ? C.red : C.amber);
      });
      dots.material.color.set(red > .5 ? C.red : C.amber);
      L.put(pattern, V(0, 2.0, 0), cam, win(t, 7.25, 8.95, .2, .3), 0, -30);
    }, glitch: t => ((t > 3.3 && t < 3.6) || (t > 4.6 && t < 4.95) || (t > 6.3 && t < 6.6) || (t > 7.2 && t < 7.55)) };
}

// ================= 7 · VERIFY (54–60) =================
export function scene7(ctx) {
  const s = baseScene(0x03080c, .03), L = new Labels(); s.environment = ctx.env;
  s.add(new THREE.AmbientLight(0x88aacc, .5)); const key = new THREE.DirectionalLight(0xffffff, 2); key.position.set(-2, 3, 6); s.add(key);
  const mat = new THREE.MeshStandardMaterial({ color: 0xa8b4c0, metalness: .9, roughness: .3, emissive: C.teal, emissiveIntensity: .03, envMapIntensity: .45 });
  const word = letters(ctx.font, 'OSINT', .55, mat); s.add(word);
  const hack = new THREE.Mesh(new THREE.PlaneGeometry(3.4, .53), new THREE.MeshBasicMaterial({ map: textTexture('HACKING', { size: 110, w: 1024, h: 160, color: '#ff8a96', weight: 600 }), transparent: true, depthWrite: false, toneMapped: false }));
  s.add(hack);
  const strike = new THREE.Mesh(new THREE.PlaneGeometry(2.1, .07), new THREE.MeshBasicMaterial({ color: C.red, transparent: true, toneMapped: false })); s.add(strike);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.35, .06, 16, 96), new THREE.MeshStandardMaterial({ color: C.teal, emissive: C.teal, emissiveIntensity: 2, toneMapped: false }));
  s.add(ring);
  const q = new THREE.Mesh(new TextGeometry('?', { font: ctx.font, size: 1.5, height: .2, curveSegments: 8 }).center(), new THREE.MeshStandardMaterial({ color: C.amber, emissive: C.amber, emissiveIntensity: 1.5, transparent: true }));
  s.add(q);
  const path = new THREE.CatmullRomCurve3([V(-.62, -.02, 0), V(-.2, -.45, 0), V(.68, .55, 0)], false, 'catmullrom', .05);
  const checkGeo = new THREE.TubeGeometry(path, 60, .1, 12, false);
  const check = new THREE.Mesh(checkGeo, new THREE.MeshStandardMaterial({ color: C.green, emissive: C.green, emissiveIntensity: 1.8, toneMapped: false })); s.add(check);
  const d = dust(500, 14, 31); s.add(d);
  const total = checkGeo.index.count;
  return { scene: s, labels: L, chapter: '07 / 07 · <b>Verify</b>',
    headline: t => t < 2.0 ? 'OSINT ≠ <em>hacking</em>' : t < 3.8 ? 'Ask smarter <em>questions</em>' : 'Verify before you <em>believe</em>',
    update(t, cam) {
      d.userData.update(t + 54);
      const up = ease(clamp((t - 1.9) / 1.1));
      word.position.set(0, lerp(.9, 2.25, up), 0); word.scale.setScalar(lerp(1, .9, up));
      word.userData.parts.forEach((m, i) => { m.position.x = m.userData.home; m.position.y = Math.sin(t * 2 + i) * .03; m.rotation.y = Math.sin(t * 1.4 + i * .6) * .12; });
      hack.position.set(0, -.25, .2); hack.material.opacity = win(t, .25, 2.2, .3, .35);
      strike.position.set(0, -.25, .25); const sk = ease(clamp((t - .9) / .35)); strike.scale.x = Math.max(.001, sk); strike.position.x = -1.05 * (1 - sk); strike.material.opacity = win(t, .9, 2.2, .05, .35);
      const rk = outBack(clamp((t - 2.1) / .6)); ring.position.set(0, -.15, 0); ring.scale.setScalar(Math.max(.001, rk)); ring.rotation.set(Math.sin(t) * .15, t * .6 * (1 - smooth(3.8, 4.4, t)), 0);
      ring.material.color.set(t > 3.9 ? C.green : C.teal); ring.material.emissive.set(t > 3.9 ? C.green : C.teal);
      q.position.set(0, -.15, 0); q.material.opacity = win(t, 2.3, 4.0, .3, .25); q.rotation.y = t * 1.5; q.scale.setScalar(1 - smooth(3.7, 4.0, t) * .6);
      check.geometry.setDrawRange(0, Math.floor(ease(clamp((t - 3.95) / .55)) * total / 3) * 3); check.position.set(0, -.15, .05);
      cam.fov = 40; cam.position.set(Math.sin(t * .4) * .4, .55, lerp(8.2, 9.2, ease(t / 6))); cam.lookAt(0, .5, 0); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    } };
}
