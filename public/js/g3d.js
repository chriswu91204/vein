// VEIN 得標彩蛋 3D（Three.js r165，本站自己放的檔案；第一次開彩蛋遊戲才載入）
// 模型由 3D 工作台（vein_3d_workbench.html）搬過來；遊戲邏輯完全不在這裡，這裡只負責畫面
import * as THREE from './vendor/three.min.js';
const C = {
  bg: 0x101412, cream: 0xFFF4DE, ivory: 0xFFFBF0, gold: 0xFFC93C, forest: 0x1F8A5B,
  charcoal: 0x3B4250, ink: 0x1B1D1C, rose: 0xFF7A8A, blush: 0xFFB3C1, sage: 0x8EE07A,
  moss: 0x3FBF6A, dusk: 0x5BB8FF, clay: 0xFF9A5C, walnut: 0xB0703C, cocoa: 0x8A5A3A,
  ochre: 0xFFB347, wine: 0xE0485F, steel: 0xB8C4CC,
};
// ---- 卡通渲染：三段色階 + 自動提亮 + 黑色描邊（描邊在 makeStage 裡自動加）----
const GRAD = (() => { const t = new THREE.DataTexture(new Uint8Array([105, 105, 105, 255, 185, 185, 185, 255, 255, 255, 255, 255]), 3, 1); t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true; return t; })();
function pop(c) { const h = {}; c.getHSL(h); c.setHSL(h.h, Math.min(1, h.s * 1.3 + (h.s > 0.08 ? 0.06 : 0)), h.l < 0.06 ? h.l : Math.min(0.82, h.l * 1.1 + 0.02)); return c; }
function TM(p = {}) {
  const metal = (p.metalness || 0) > 0.5;
  const q = { gradientMap: GRAD };
  for (const k of ['map', 'transparent', 'opacity', 'side', 'emissive', 'emissiveIntensity', 'emissiveMap', 'alphaTest', 'depthWrite', 'alphaMap']) if (p[k] !== undefined) q[k] = p[k];
  const c = new THREE.Color(p.color === undefined ? 0xffffff : p.color); if (!p.map) pop(c); q.color = c;
  if (metal) { q.emissive = q.emissive || c.clone().multiplyScalar(0.18); q.emissiveIntensity = q.emissiveIntensity ?? 1; }
  return new THREE.MeshToonMaterial(q);
}
const MAT = {
  matte: (color, roughness = 0.55, metalness = 0.04) => TM({ color, roughness, metalness }),
  soft: (color) => TM({ color, roughness: 0.62, metalness: 0.0 }),
  gold: (roughness = 0.28) => TM({ color: C.gold, roughness, metalness: 0.9 }),
  brushed: (color = C.gold) => TM({ color, roughness: 0.34, metalness: 0.86 }),
  gloss: (color) => TM({ color, roughness: 0.18, metalness: 0.0, clearcoat: 1.0, clearcoatRoughness: 0.08 }),
  glass: (color = 0xffffff, opacity = 0.35) => TM({ color, roughness: 0.04, metalness: 0.1, clearcoat: 1.0, clearcoatRoughness: 0.06, transparent: true, opacity: Math.min(0.85, opacity + 0.1), envMapIntensity: 1.6 }), // 遊戲版不用 transmission（省一次整個場景的渲染）
  gem: (color) => TM({ color, roughness: 0.08, metalness: 0.0, clearcoat: 1.0, clearcoatRoughness: 0.08, emissive: color, emissiveIntensity: 0.18 }),
  bulb: (color = 0xF4E2B8) => TM({ color, roughness: 0.2, clearcoat: 1.0, clearcoatRoughness: 0.08, emissive: color, emissiveIntensity: 0.6 }),
};
function mesh(geo, mat, o = {}) {
  const m = new THREE.Mesh(geo, mat);
  if (o.p) m.position.set(...o.p);
  if (o.r) m.rotation.set(...o.r);
  if (o.s) (typeof o.s === 'number' ? m.scale.setScalar(o.s) : m.scale.set(...o.s));
  m.castShadow = o.cast !== false; m.receiveShadow = o.recv !== false;
  if (o.name) m.name = o.name;
  return m;
}
const sphere = (r, ws = 48, hs = 32) => new THREE.SphereGeometry(r, ws, hs);
const cyl = (rt, rb, h, rs = 48, hs = 1, open = false, ts = 0, tl = Math.PI * 2) => new THREE.CylinderGeometry(rt, rb, h, rs, hs, open, ts, tl);
const capsule = (r, l, cs = 12, rs = 32) => new THREE.CapsuleGeometry(r, l, cs, rs);
const torus = (r, t, rs = 24, ts = 64, arc = Math.PI * 2) => new THREE.TorusGeometry(r, t, rs, ts, arc);
// 圓角矩形外框 → 帶倒角的厚板（機台外殼、面板、禮物盒都用這個）
function roundRectShape(w, h, r) {
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s;
}
function roundedSlab(w, h, d, r = 0.08, bevel = 0.03) {
  const g = new THREE.ExtrudeGeometry(roundRectShape(w - bevel * 2, h - bevel * 2, Math.max(0.001, r - bevel)), { depth: Math.max(0.001, d - bevel * 2), bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 6, curveSegments: 16 });
  g.translate(0, 0, -(d - bevel * 2) / 2); g.computeVertexNormals(); return g;
}
function lathe(pts, seg = 64) { return new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg); }
function tube(points, r, seg = 64, rs = 12) { return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p))), seg, r, rs, false); }
// 黑豆眼：亮面眼珠＋兩個高光點
function bead(r = 0.07) {
  r *= 1.35; const g = new THREE.Group();
  g.add(mesh(sphere(r, 32, 24), MAT.gloss(0x141615)));
  const hl = TM({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.9, roughness: 0.3 });
  g.add(mesh(sphere(r * 0.36, 16, 12), hl, { p: [r * 0.32, r * 0.38, r * 0.74], cast: false }));
  g.add(mesh(sphere(r * 0.13, 12, 8), hl, { p: [-r * 0.28, -r * 0.3, r * 0.85], cast: false }));
  return g;
}
// 程式畫的貼圖（不用外部圖片）
function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
const anim = (g, fn) => { g.userData.update = fn; return g; };

/* =====================================================================
   1) 禮物盒（禮物雨）
   ===================================================================== */
function createGiftBoxModel() {
  const g = new THREE.Group(); g.name = 'GiftBox';
  const body = MAT.matte(C.wine, 0.5), ribbon = MAT.brushed(), tagM = MAT.matte(C.ivory, 0.6);
  const box = new THREE.Group(); g.add(box);
  box.add(mesh(roundedSlab(1.3, 1.0, 1.3, 0.12, 0.05), body, { p: [0, 0.55, 0], r: [-Math.PI / 2, 0, 0], s: [1, 1, 0.77] }));
  // 盒身直、橫緞帶（金屬拉絲）
  box.add(mesh(roundedSlab(0.24, 1.32, 0.03, 0.01, 0.01), ribbon, { p: [0, 0.5, 0.66] }));
  box.add(mesh(roundedSlab(0.24, 1.32, 0.03, 0.01, 0.01), ribbon, { p: [0, 0.5, -0.66] }));
  box.add(mesh(roundedSlab(0.24, 1.32, 0.03, 0.01, 0.01), ribbon, { p: [0.66, 0.5, 0], r: [0, Math.PI / 2, 0] }));
  box.add(mesh(roundedSlab(0.24, 1.32, 0.03, 0.01, 0.01), ribbon, { p: [-0.66, 0.5, 0], r: [0, Math.PI / 2, 0] }));
  // 盒蓋（會輕輕浮起）
  const lid = new THREE.Group(); lid.position.y = 1.08; box.add(lid);
  lid.add(mesh(roundedSlab(1.42, 1.42, 0.24, 0.14, 0.06), body, { r: [-Math.PI / 2, 0, 0] }));
  lid.add(mesh(new THREE.BoxGeometry(0.26, 0.26, 1.44), ribbon, { p: [0, 0, 0] }));
  lid.add(mesh(new THREE.BoxGeometry(1.44, 0.26, 0.26), ribbon));
  // 蝴蝶結：兩個壓扁的環＋垂下的緞帶尾＋中心結
  const bow = new THREE.Group(); bow.position.y = 0.16; lid.add(bow);
  for (const sx of [-1, 1]) {
    const loop = mesh(torus(0.22, 0.065, 24, 64), ribbon, { p: [sx * 0.22, 0.14, 0], r: [0, 0, sx * 0.55], s: [1, 0.72, 0.55] }); bow.add(loop);
    bow.add(mesh(tube([[sx * 0.05, 0.02, 0.05], [sx * 0.22, -0.05, 0.28], [sx * 0.3, -0.18, 0.5]], 0.035, 24, 10), ribbon));
  }
  bow.add(mesh(sphere(0.1), MAT.gold(0.22), { p: [0, 0.08, 0], s: [1, 0.85, 0.9] }));
  // 吊牌
  const tag = new THREE.Group(); tag.position.set(0.55, -0.05, 0.62); lid.add(tag);
  tag.add(mesh(tube([[0, 0, 0], [0.05, -0.12, 0.02], [0.08, -0.26, 0.04]], 0.008, 16, 6), MAT.matte(C.gold, 0.5, 0.4)));
  tag.add(mesh(roundedSlab(0.22, 0.32, 0.02, 0.04, 0.008), tagM, { p: [0.08, -0.42, 0.05], r: [0, 0.3, 0.15] }));
  tag.add(mesh(torus(0.022, 0.006, 8, 24), MAT.gold(), { p: [0.08, -0.29, 0.065], r: [0, 0.3, 0] }));
  // 環繞的金色光點
  const sparks = new THREE.Group(); g.add(sparks);
  const sm = MAT.bulb(0xE9D7A8);
  for (let i = 0; i < 14; i++) { const s = mesh(new THREE.OctahedronGeometry(0.03 + (i % 3) * 0.012, 0), sm, { cast: false }); s.userData = { a: i / 14 * Math.PI * 2, r: 1.05 + (i % 4) * 0.08, y: 0.4 + (i % 5) * 0.22, sp: 0.25 + (i % 3) * 0.08 }; sparks.add(s); }
  g.userData.parts = { box, lid, sparks, bow };
  return anim(g, t => {
    lid.position.y = 1.08 + Math.max(0, Math.sin(t * 1.2)) * 0.06; lid.rotation.z = Math.sin(t * 1.2) * 0.015;
    box.rotation.y = Math.sin(t * 0.4) * 0.12; tag.rotation.z = Math.sin(t * 1.7) * 0.08;
    sparks.children.forEach((s, i) => { const u = s.userData, a = u.a + t * u.sp; s.position.set(Math.cos(a) * u.r, u.y + Math.sin(t * 1.3 + i) * 0.05, Math.sin(a) * u.r); s.rotation.y = t * 2 + i; s.material.emissiveIntensity = 0.35 + 0.45 * (0.5 + 0.5 * Math.sin(t * 3 + i * 1.7)); });
  });
}

/* =====================================================================
   2) 釣魚：釣竿、捲線器、浮標、魚
   ===================================================================== */
function createFishingModel() {
  const g = new THREE.Group(); g.name = 'Fishing';
  // 釣竿：漸細竿身＋軟木握把＋金屬導環＋捲線器
  const rod = new THREE.Group(); rod.position.set(-0.9, 0.35, 0); rod.rotation.z = -0.95; g.add(rod);
  rod.add(mesh(cyl(0.02, 0.045, 2.4, 32), MAT.matte(C.forest, 0.42, 0.1), { p: [0, 1.2, 0] }));
  rod.add(mesh(cyl(0.07, 0.075, 0.5, 32), MAT.matte(0xB49B76, 0.82), { p: [0, -0.15, 0] }));
  rod.add(mesh(cyl(0.085, 0.085, 0.05, 32), MAT.gold(), { p: [0, 0.12, 0] }));
  rod.add(mesh(cyl(0.085, 0.085, 0.05, 32), MAT.gold(), { p: [0, -0.42, 0] }));
  for (let i = 0; i < 5; i++) { const y = 0.5 + i * 0.42; rod.add(mesh(torus(0.04 - i * 0.004, 0.006, 8, 24), MAT.gold(0.22), { p: [0.05, y, 0], r: [0, Math.PI / 2, 0] })); }
  const reel = new THREE.Group(); reel.position.set(0.12, 0.25, 0); rod.add(reel);
  reel.add(mesh(cyl(0.11, 0.11, 0.09, 40), MAT.brushed(), { r: [Math.PI / 2, 0, 0] }));
  reel.add(mesh(cyl(0.085, 0.085, 0.1, 40), MAT.matte(C.charcoal, 0.45), { r: [Math.PI / 2, 0, 0] }));
  const crank = new THREE.Group(); crank.position.z = 0.07; reel.add(crank);
  crank.add(mesh(new THREE.BoxGeometry(0.16, 0.022, 0.02), MAT.gold(), { p: [0.06, 0, 0] }));
  crank.add(mesh(capsule(0.022, 0.05, 6, 16), MAT.gloss(C.ivory), { p: [0.14, 0, 0.03], r: [Math.PI / 2, 0, 0] }));
  // 釣線 → 浮標
  const tip = new THREE.Vector3(); const lineMat = MAT.matte(0xE8E4DA, 0.4);
  let line = null;
  const bob = new THREE.Group(); bob.position.set(0.9, 0.55, 0); g.add(bob);
  bob.add(mesh(sphere(0.12, 40, 28), MAT.gloss(C.rose), { s: [1, 0.85, 1], p: [0, 0.04, 0] }));
  bob.add(mesh(new THREE.SphereGeometry(0.121, 40, 28, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), MAT.gloss(C.ivory), { s: [1, 0.85, 1], p: [0, 0.04, 0] }));
  bob.add(mesh(cyl(0.014, 0.014, 0.16, 12), MAT.gold(), { p: [0, 0.2, 0] }));
  bob.add(mesh(torus(0.125, 0.012, 10, 48), MAT.gold(), { p: [0, 0.04, 0], r: [Math.PI / 2, 0, 0] }));
  // 水面：霧面深綠圓盤＋擴散漣漪
  const water = new THREE.Group(); water.position.set(0.9, 0.42, 0); g.add(water);
  water.add(mesh(cyl(0.95, 0.95, 0.04, 64), MAT.glass(0x5C7A78, 0.55), { cast: false }));
  const ripples = []; for (let i = 0; i < 3; i++) { const r = mesh(torus(0.2, 0.008, 8, 64), MAT.matte(0xDCE6E2, 0.3), { r: [Math.PI / 2, 0, 0], p: [0, 0.03, 0], cast: false }); r.material.transparent = true; ripples.push(r); water.add(r); }
  // 魚：車床旋轉成的身體＋尾鰭＋背鰭＋胸鰭＋亮面眼
  const fish = new THREE.Group(); fish.position.set(0.95, 0.75, 0.35); fish.scale.setScalar(1.3); g.add(fish);
  const body = mesh(lathe([[0, -0.36], [0.06, -0.33], [0.13, -0.22], [0.16, -0.06], [0.15, 0.08], [0.1, 0.22], [0.05, 0.3], [0, 0.33]], 48), MAT.gloss(C.dusk), { r: [0, 0, Math.PI / 2], s: [1, 1, 0.72] }); fish.add(body);
  fish.add(mesh(lathe([[0, -0.2], [0.135, -0.05], [0.13, 0.1], [0, 0.22]], 48), MAT.matte(C.ivory, 0.45), { r: [0, 0, Math.PI / 2], s: [1, 0.86, 0.6], p: [0.02, -0.04, 0] }));
  const fin = (w, h) => { const s = new THREE.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(w * 0.6, h * 0.2, w, h); s.quadraticCurveTo(w * 0.7, h * 0.2, w * 1.05, -h * 0.05); s.quadraticCurveTo(w * 0.7, -h * 0.4, w, -h); s.quadraticCurveTo(w * 0.5, -h * 0.25, 0, 0); return new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 3, curveSegments: 16 }); };
  const tail = new THREE.Group(); tail.position.x = -0.34; fish.add(tail);
  tail.add(mesh(fin(-0.24, 0.17), MAT.matte(C.gold, 0.35, 0.6), { p: [0, 0, -0.01] }));
  fish.add(mesh(fin(0.18, 0.1), MAT.matte(C.gold, 0.35, 0.6), { p: [-0.02, 0.13, -0.01], r: [0, 0, 1.9], s: 0.8 }));
  fish.add(mesh(fin(0.12, 0.07), MAT.matte(C.gold, 0.35, 0.6), { p: [0.05, -0.04, 0.1], r: [0.5, 0.4, -0.6] }));
  const e1 = bead(0.035); e1.position.set(0.22, 0.04, 0.085); fish.add(e1);
  const e2 = bead(0.035); e2.position.set(0.22, 0.04, -0.085); e2.rotation.y = Math.PI; fish.add(e2);
  fish.add(mesh(torus(0.03, 0.008, 8, 24, Math.PI), MAT.matte(C.ink, 0.5), { p: [0.31, -0.03, 0], r: [0, Math.PI / 2, Math.PI / 2] }));
  g.userData.parts = { rod, bob, fish, water, tail, ripples };
  return anim(g, t => {
    rod.rotation.z = -0.95 + Math.sin(t * 0.9) * 0.025; crank.rotation.z = t * 1.6;
    bob.position.y = 0.55 + Math.sin(t * 2.1) * 0.03; bob.rotation.z = Math.sin(t * 1.7) * 0.08;
    ripples.forEach((r, i) => { const k = (t * 0.45 + i / 3) % 1; r.scale.setScalar(0.6 + k * 3.2); r.material.opacity = (1 - k) * 0.55; });
    const a = t * 0.8; fish.position.set(0.9 + Math.cos(a) * 0.55, 0.78 + Math.sin(t * 1.6) * 0.05, Math.sin(a) * 0.55); fish.rotation.y = -a - Math.PI / 2; tail.rotation.y = Math.sin(t * 9) * 0.35; body.rotation.y = Math.sin(t * 9) * 0.04;
    // 釣線跟著竿尖與浮標
    rod.updateWorldMatrix(true, false); tip.set(0, 2.4, 0).applyMatrix4(rod.matrixWorld); g.worldToLocal(tip);
    if (line) { line.geometry.dispose(); g.remove(line); }
    const b = bob.position; line = mesh(tube([[tip.x, tip.y, tip.z], [(tip.x + b.x) / 2, Math.min(tip.y, b.y + 0.4) - 0.1, 0], [b.x, b.y + 0.27, b.z]], 0.005, 32, 5), lineMat, { cast: false }); g.add(line);
  });
}

/* =====================================================================
   3) 拉霸機
   ===================================================================== */
function reelTexture() {
  return canvasTex(256, 1024, (x, w, h) => {
    x.fillStyle = '#FFFBF0'; x.fillRect(0, 0, w, h);
    const sy = h / 6;
    for (let i = 0; i < 6; i++) {
      const cy = i * sy + sy / 2; x.strokeStyle = 'rgba(30,45,38,.15)'; x.lineWidth = 3; x.beginPath(); x.moveTo(20, i * sy); x.lineTo(w - 20, i * sy); x.stroke();
      x.save(); x.translate(w / 2, cy);
      if (i % 3 === 0) { // 葉子
        x.fillStyle = '#3FBF6A'; x.beginPath(); x.moveTo(0, -58); x.bezierCurveTo(52, -40, 54, 30, 0, 60); x.bezierCurveTo(-54, 30, -52, -40, 0, -58); x.fill(); x.strokeStyle = '#FFF4DE'; x.lineWidth = 5; x.beginPath(); x.moveTo(0, -48); x.lineTo(0, 52); x.stroke();
      } else if (i % 3 === 1) { // 7
        x.font = '900 120px Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#E0485F'; x.fillText('7', 0, 6); x.strokeStyle = '#FFC93C'; x.lineWidth = 3; x.strokeText('7', 0, 6);
      } else { // 寶石
        x.fillStyle = '#FFC93C'; x.beginPath(); x.moveTo(0, -52); x.lineTo(46, -10); x.lineTo(0, 54); x.lineTo(-46, -10); x.closePath(); x.fill(); x.fillStyle = 'rgba(255,255,255,.35)'; x.beginPath(); x.moveTo(0, -52); x.lineTo(20, -10); x.lineTo(-20, -10); x.closePath(); x.fill();
      }
      x.restore();
    }
  });
}
function createSlotMachineModel(opt = {}) {
  const g = new THREE.Group(); g.name = 'SlotMachine';
  const shell = MAT.matte(C.forest, 0.5, 0.06), cream = MAT.matte(C.cream, 0.55), gold = MAT.brushed();
  // 底座＋機身（倒角外殼）
  g.add(mesh(roundedSlab(1.7, 0.26, 1.1, 0.1, 0.04), MAT.matte(C.charcoal, 0.5), { p: [0, 0.13, 0], r: [-Math.PI / 2, 0, 0], s: [1, 1, 0.26 / 0.26] }));
  g.add(mesh(roundedSlab(1.6, 1.9, 0.95, 0.14, 0.05), shell, { p: [0, 1.2, 0] }));
  g.add(mesh(roundedSlab(1.66, 0.06, 1.0, 0.03, 0.02), gold, { p: [0, 0.28, 0] }));
  g.add(mesh(roundedSlab(1.66, 0.06, 1.0, 0.03, 0.02), gold, { p: [0, 2.14, 0] }));
  // 頂部弧形招牌＋燈珠
  const arch = new THREE.Group(); arch.position.set(0, 2.17, 0); g.add(arch);
  const ash = new THREE.Shape(); ash.moveTo(-0.76, 0); ash.absarc(0, 0, 0.76, Math.PI, 0, true); ash.lineTo(-0.76, 0);
  arch.add(mesh(new THREE.ExtrudeGeometry(ash, { depth: 0.8, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 6, curveSegments: 64 }), cream, { p: [0, 0, -0.4], s: [1, 0.5, 1] }));
  arch.add(mesh(torus(0.8, 0.035, 16, 96, Math.PI), gold, { p: [0, 0, 0.46], s: [1, 0.5, 1] }));
  const bulbs = []; for (let i = 0; i <= 12; i++) { const a = i / 12 * Math.PI; const b = mesh(sphere(0.045, 24, 16), MAT.bulb(), { p: [Math.cos(a) * 0.68, Math.sin(a) * 0.34, 0.47], cast: false }); bulbs.push(b); arch.add(b); }
  arch.add(mesh(roundedSlab(0.9, 0.22, 0.04, 0.05, 0.015), MAT.matte(C.wine, 0.45), { p: [0, 0.14, 0.47] }));
  const lt = canvasTex(512, 128, (x, w, h) => { x.fillStyle = '#E0485F'; x.fillRect(0, 0, w, h); x.font = '800 72px Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#FFE59A'; x.fillText('JACKPOT', w / 2, h / 2 + 4); });
  arch.add(mesh(new THREE.PlaneGeometry(0.82, 0.2), TM({ map: lt, roughness: 0.45, metalness: 0.1 }), { p: [0, 0.14, 0.495], cast: false }));
  // 內凹視窗：深色背板＋三個轉輪＋金框＋玻璃
  const win = new THREE.Group(); win.position.set(0, 1.42, 0.38); g.add(win);
  win.add(mesh(roundedSlab(1.3, 0.78, 0.1, 0.08, 0.02), MAT.matte(C.ink, 0.6), { p: [0, 0, -0.02] }));
  const tex = opt.reelTex ? null : reelTexture(); const reels = [];
  for (let i = 0; i < 3; i++) {
    const r = new THREE.Group(); r.position.set((i - 1) * 0.4, 0, -0.18); win.add(r);
    const tx = opt.reelTex ? opt.reelTex(i) : tex.clone(); tx.needsUpdate = true; tx.wrapS = THREE.RepeatWrapping;
    r.add(mesh(cyl(0.38, 0.38, 0.34, 64, 1, true), TM({ map: tx, roughness: 0.5, side: THREE.DoubleSide }), { r: [0, 0, Math.PI / 2] }));
    for (const sx of [-1, 1]) r.add(mesh(cyl(0.385, 0.385, 0.02, 64), gold, { p: [sx * 0.17, 0, 0], r: [0, 0, Math.PI / 2] }));
    reels.push(r);
  }
  win.add(mesh(new THREE.ExtrudeGeometry((() => { const s = roundRectShape(1.34, 0.8, 0.1); s.holes.push(roundRectShape(1.2, 0.66, 0.07)); return s; })(), { depth: 0.04, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 4, curveSegments: 16 }), gold, { p: [0, 0, 0.05] }));
  win.add(mesh(new THREE.PlaneGeometry(1.2, 0.66), MAT.glass(0xffffff, 0.18), { p: [0, 0, 0.06], cast: false }));
  win.add(mesh(new THREE.BoxGeometry(1.2, 0.012, 0.01), MAT.gem(C.rose), { p: [0, 0, 0.065], cast: false }));
  // 按鈕列
  for (let i = 0; i < 3; i++) { g.add(mesh(cyl(0.07, 0.08, 0.05, 32), gold, { p: [(i - 1) * 0.32, 0.92, 0.47], r: [Math.PI / 2, 0, 0] })); g.add(mesh(new THREE.SphereGeometry(0.058, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), MAT.gloss([C.sage, C.ochre, C.rose][i]), { p: [(i - 1) * 0.32, 0.92, 0.5], r: [Math.PI / 2, 0, 0] })); }
  // 收獎槽
  g.add(mesh(roundedSlab(1.0, 0.3, 0.32, 0.08, 0.03), MAT.matte(C.charcoal, 0.5), { p: [0, 0.48, 0.5] }));
  g.add(mesh(roundedSlab(0.8, 0.16, 0.22, 0.05, 0.02), MAT.matte(C.ink, 0.7), { p: [0, 0.5, 0.58] }));
  g.add(mesh(new THREE.BoxGeometry(1.0, 0.03, 0.04), gold, { p: [0, 0.645, 0.66] }));
  for (let i = 0; i < 5; i++) g.add(mesh(cyl(0.05, 0.05, 0.012, 32), MAT.gold(0.2), { p: [-0.24 + i * 0.1, 0.44 + (i % 2) * 0.012, 0.6 + (i % 3) * 0.02], r: [0.2 * i, 0, 0.3] }));
  // 側邊拉桿
  const lever = new THREE.Group(); lever.position.set(0.86, 1.1, 0); g.add(lever);
  lever.add(mesh(cyl(0.11, 0.11, 0.12, 40), gold, { r: [0, 0, Math.PI / 2], p: [0.04, 0, 0] }));
  const arm = new THREE.Group(); arm.position.x = 0.1; lever.add(arm);
  arm.add(mesh(cyl(0.025, 0.03, 0.85, 24), MAT.brushed(0xD6D2C6), { p: [0.03, 0.42, 0] }));
  arm.add(mesh(sphere(0.11, 48, 32), MAT.gloss(C.wine), { p: [0.03, 0.9, 0] }));
  g.userData.parts = { reels, arm, bulbs, lever };
  return anim(g, t => {
    reels.forEach((r, i) => { r.rotation.x = t * (0.6 + i * 0.25) + i; });
    bulbs.forEach((b, i) => { b.material.emissiveIntensity = 0.25 + 0.75 * Math.max(0, Math.sin(t * 4 - i * 0.6)); });
    arm.rotation.z = -Math.pow(Math.max(0, Math.sin(t * 0.7)), 6) * 0.5;
  });
}

/* =====================================================================
   4) 幸運轉盤
   ===================================================================== */
function createWheelModel() {
  const g = new THREE.Group(); g.name = 'Wheel';
  const gold = MAT.brushed();
  // 底座與立柱
  g.add(mesh(cyl(0.7, 0.8, 0.16, 64), MAT.matte(C.forest, 0.5), { p: [0, 0.08, 0] }));
  g.add(mesh(torus(0.72, 0.025, 12, 96), gold, { p: [0, 0.16, 0], r: [Math.PI / 2, 0, 0] }));
  g.add(mesh(cyl(0.45, 0.6, 0.12, 64), MAT.matte(C.charcoal, 0.5), { p: [0, 0.22, 0] }));
  g.add(mesh(cyl(0.07, 0.1, 1.2, 32), gold, { p: [0, 0.86, -0.12] }));
  // 盤面：8 格扇形＋金色分隔＋外環
  const wheel = new THREE.Group(); wheel.position.set(0, 1.75, 0.02); g.add(wheel);
  const disc = new THREE.Group(); wheel.add(disc);
  const cols = [C.cream, C.forest, C.rose, C.sage, C.cream, C.wine, C.ochre, C.dusk];
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2;
    disc.add(mesh(cyl(0.95, 0.95, 0.1, 32, 1, false, a, Math.PI / 4), MAT.matte(cols[i], 0.5, 0.05), { r: [Math.PI / 2, 0, 0] }));
    const d = mesh(new THREE.BoxGeometry(0.022, 0.12, 0.93), gold, { r: [0, -a, 0] }); d.position.set(Math.sin(a) * 0.47, 0, Math.cos(a) * 0.47); const pivot = new THREE.Group(); pivot.rotation.x = Math.PI / 2; pivot.add(d); disc.add(pivot);
    // 每格的小寶石
    const ga = a + Math.PI / 8; disc.add(mesh(new THREE.OctahedronGeometry(0.06, 0), MAT.gem(i % 2 ? C.gold : C.ivory), { p: [Math.sin(ga) * 0.66, Math.cos(ga) * 0.66, 0.07], s: [1, 1.3, 0.5] }));
  }
  disc.add(mesh(torus(0.97, 0.06, 24, 128), gold, {}));
  disc.add(mesh(torus(1.06, 0.045, 24, 128), MAT.matte(C.forest, 0.45, 0.1), {}));
  // 外圈燈珠／釘柱
  const studs = []; for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; const s = mesh(sphere(0.034, 24, 16), MAT.bulb(), { p: [Math.sin(a) * 1.06, Math.cos(a) * 1.06, 0.05], cast: false }); studs.push(s); disc.add(s); }
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; disc.add(mesh(cyl(0.018, 0.018, 0.12, 16), MAT.gold(0.22), { p: [Math.sin(a) * 0.9, Math.cos(a) * 0.9, 0.1], r: [Math.PI / 2, 0, 0] })); }
  // 中心軸
  wheel.add(mesh(cyl(0.2, 0.22, 0.16, 48), gold, { r: [Math.PI / 2, 0, 0], p: [0, 0, 0.06] }));
  wheel.add(mesh(new THREE.SphereGeometry(0.12, 40, 24, 0, Math.PI * 2, 0, Math.PI / 2), MAT.gloss(C.forest), { r: [Math.PI / 2, 0, 0], p: [0, 0, 0.14] }));
  wheel.add(mesh(cyl(0.98, 0.98, 0.06, 96), MAT.matte(C.ink, 0.6), { r: [Math.PI / 2, 0, 0], p: [0, 0, -0.07] }));
  // 指針（頂端，帶寶石）
  const ptr = new THREE.Group(); ptr.position.set(0, 2.88, 0.12); g.add(ptr);
  const ps = new THREE.Shape(); ps.moveTo(0, -0.24); ps.lineTo(0.12, 0.02); ps.quadraticCurveTo(0.12, 0.14, 0, 0.14); ps.quadraticCurveTo(-0.12, 0.14, -0.12, 0.02); ps.closePath();
  ptr.add(mesh(new THREE.ExtrudeGeometry(ps, { depth: 0.06, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 5, curveSegments: 16 }), gold, { p: [0, 0, -0.03] }));
  ptr.add(mesh(sphere(0.045, 32, 16), MAT.gem(C.rose), { p: [0, 0.04, 0.06] }));
  let last = 0;
  return anim(g, t => {
    const sp = 0.35 + 0.25 * Math.sin(t * 0.3); disc.rotation.z = -(t * sp + Math.sin(t * 0.7) * 0.2);
    const k = Math.floor(-disc.rotation.z / (Math.PI / 4)); if (k !== last) { last = k; ptr.userData.kick = 1; }
    ptr.userData.kick = (ptr.userData.kick || 0) * 0.86; ptr.rotation.z = ptr.userData.kick * 0.25;
    studs.forEach((s, i) => { s.material.emissiveIntensity = 0.2 + 0.8 * (0.5 + 0.5 * Math.sin(t * 3 + i * 0.9)); });
  });
}

/* =====================================================================
   5) 彈珠台機台
   ===================================================================== */
function createPlinkoModel() {
  const g = new THREE.Group(); g.name = 'Plinko';
  const gold = MAT.brushed(), W = 1.6, H = 2.3;
  // 外框（挖空的倒角框）＋內凹背板
  const frameShape = roundRectShape(W, H, 0.22); frameShape.holes.push(roundRectShape(W - 0.24, H - 0.3, 0.14));
  g.add(mesh(new THREE.ExtrudeGeometry(frameShape, { depth: 0.18, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 6, curveSegments: 24 }), MAT.matte(C.cream, 0.52), { p: [0, H / 2 + 0.25, -0.09] }));
  g.add(mesh(roundedSlab(W - 0.2, H - 0.26, 0.06, 0.14, 0.02), MAT.matte(C.forest, 0.6), { p: [0, H / 2 + 0.25, -0.08] }));
  // 背板的細格線（低調的金色刻度）
  const grid = canvasTex(512, 720, (x, w, h) => { x.fillStyle = '#1F6B4A'; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(255,201,60,.16)'; x.lineWidth = 1.5; for (let i = 0; i < w; i += 32) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, h); x.stroke(); } for (let j = 0; j < h; j += 32) { x.beginPath(); x.moveTo(0, j); x.lineTo(w, j); x.stroke(); } const gr = x.createRadialGradient(w / 2, h * 0.3, 10, w / 2, h * 0.3, w * 0.8); gr.addColorStop(0, 'rgba(255,201,60,.14)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gr; x.fillRect(0, 0, w, h); });
  g.add(mesh(new THREE.PlaneGeometry(W - 0.26, H - 0.32), TM({ map: grid, roughness: 0.65 }), { p: [0, H / 2 + 0.25, -0.045], cast: false }));
  // 立體釘柱（金屬柱＋圓頂）
  const pegs = []; const top = H + 0.25 - 0.42, rows = 9, dx = 0.15, dy = 0.17;
  for (let r = 0; r < rows; r++) for (let j = 0; j <= r; j++) {
    const x = (j - r / 2) * dx, y = top - r * dy; if (Math.abs(x) > W / 2 - 0.16) continue;
    const p = new THREE.Group(); p.position.set(x, y, -0.04);
    p.add(mesh(cyl(0.018, 0.022, 0.06, 16), gold, { r: [Math.PI / 2, 0, 0], p: [0, 0, 0.03] }));
    p.add(mesh(cyl(0.03, 0.034, 0.012, 24), gold, { r: [Math.PI / 2, 0, 0], p: [0, 0, 0.004] }));
    const cap = mesh(sphere(0.032, 24, 16), MAT.gold(0.2), { p: [0, 0, 0.065], s: [1, 1, 0.8] }); p.add(cap); p.userData = { r, j, cap }; pegs.push(p); g.add(p);
  }
  // 底部分隔與收獎槽
  const slotY = 0.55; for (let i = 0; i <= 10; i++) g.add(mesh(roundedSlab(0.022, 0.28, 0.1, 0.01, 0.006), gold, { p: [(i - 5) * dx, slotY, 0.0] }));
  for (let i = 0; i < 10; i++) g.add(mesh(cyl(0.035, 0.035, 0.01, 24), MAT.gem([C.rose, C.sage, C.gold, C.dusk, C.ivory][i % 5]), { p: [(i - 4.5) * dx, slotY - 0.08, 0.06], r: [Math.PI / 2, 0, 0] }));
  g.add(mesh(roundedSlab(W + 0.1, 0.26, 0.5, 0.08, 0.03), MAT.matte(C.charcoal, 0.5), { p: [0, 0.13, 0.08] }));
  g.add(mesh(roundedSlab(W - 0.3, 0.12, 0.3, 0.05, 0.02), MAT.matte(C.ink, 0.7), { p: [0, 0.22, 0.16] }));
  g.add(mesh(new THREE.BoxGeometry(W + 0.12, 0.03, 0.04), gold, { p: [0, 0.275, 0.34] }));
  // 頂部金屬飾條與燈珠
  g.add(mesh(torus(0.5, 0.03, 12, 64, Math.PI), gold, { p: [0, H + 0.12, 0.06], s: [1.4, 0.4, 1] }));
  const bulbs = []; for (let i = 0; i < 7; i++) { const b = mesh(sphere(0.035, 24, 16), MAT.bulb(), { p: [(i - 3) * 0.2, H + 0.32, 0.08], cast: false }); bulbs.push(b); g.add(b); }
  // 正面玻璃
  g.add(mesh(new THREE.PlaneGeometry(W - 0.26, H - 0.32), MAT.glass(0xffffff, 0.12), { p: [0, H / 2 + 0.25, 0.1], cast: false }));
  // 玻璃彈珠：一顆在跑、兩顆在收獎槽
  const ballM = MAT.gloss(0xFFD86B);
  const ball = mesh(sphere(0.045, 32, 24), ballM, { p: [0, top + 0.12, 0.03] }); g.add(ball);
  g.add(mesh(sphere(0.045, 32, 24), ballM, { p: [-0.22, slotY - 0.08, 0.03] })); g.add(mesh(sphere(0.045, 32, 24), ballM, { p: [0.38, slotY - 0.08, 0.03] }));
  const path = []; let c = 0; for (let r = 0; r < rows; r++) { path.push({ x: c * dx, y: top - r * dy + 0.05, r, j: Math.round(c + r / 2) }); c += ((r * 7 + 3) % 3 ? 0.5 : -0.5); }
  path.push({ x: c * dx, y: slotY - 0.02 });
  return anim(g, t => {
    const T = (t % 4.6) / 4.2; const n = path.length - 1, f = Math.min(n, T * n), i = Math.floor(f), u = f - i;
    if (i < n) { const a = path[i], b = path[i + 1]; ball.position.x = a.x + (b.x - a.x) * u; ball.position.y = a.y + (b.y - a.y) * u + Math.sin(u * Math.PI) * 0.05; ball.visible = true;
      pegs.forEach(p => { const hit = p.userData.r === a.r && p.userData.j === a.j && u < 0.35; p.userData.cap.material = hit ? MAT.gem(C.gold) : p.userData.cap.material; p.userData.cap.scale.setScalar(hit ? 1.35 : 1); }); }
    else ball.visible = T < 1.05;
    bulbs.forEach((b, k) => b.material.emissiveIntensity = 0.25 + 0.7 * Math.max(0, Math.sin(t * 3.2 - k * 0.8)));
  });
}

/* =====================================================================
   6) Q 版兔子公仔
   ===================================================================== */
function createRabbitModel() {
  const g = new THREE.Group(); g.name = 'Rabbit';
  const fur = MAT.soft(C.cream), inner = MAT.soft(C.blush), belly = MAT.soft(C.ivory);
  const body = new THREE.Group(); g.add(body);
  body.add(mesh(sphere(0.55), fur, { p: [0, 0.62, 0], s: [1, 1.05, 0.92] }));
  body.add(mesh(sphere(0.38), belly, { p: [0, 0.58, 0.24], s: [1, 1.05, 0.55] }));
  for (const sx of [-1, 1]) {
    body.add(mesh(sphere(0.2), fur, { p: [sx * 0.3, 0.12, 0.18], s: [1, 0.62, 1.4] }));
    body.add(mesh(sphere(0.07, 24, 16), inner, { p: [sx * 0.3, 0.1, 0.44], s: [1, 0.8, 0.4] }));
    body.add(mesh(capsule(0.1, 0.24), fur, { p: [sx * 0.48, 0.66, 0.18], r: [0.5, 0, sx * 0.65] }));
  }
  body.add(mesh(sphere(0.15, 24, 16), MAT.matte(C.ivory, 0.9), { p: [0, 0.45, -0.52] }));
  // 手上捧著一顆玻璃彈珠
  const orb = mesh(sphere(0.12, 40, 28), MAT.glass(0xE6CF9C, 0.85), { p: [0, 0.62, 0.5] }); body.add(orb);
  const head = new THREE.Group(); head.position.set(0, 1.38, 0.02); g.add(head);
  head.add(mesh(sphere(0.5, 64, 48), fur, { s: [1.08, 0.94, 0.96] }));
  for (const sx of [-1, 1]) {
    const ear = new THREE.Group(); ear.position.set(sx * 0.2, 0.38, -0.04); ear.rotation.set(-0.1, 0, sx * -0.16); head.add(ear);
    ear.add(mesh(capsule(0.12, 0.6), fur, { p: [0, 0.38, 0], s: [1, 1, 0.75] }));
    ear.add(mesh(capsule(0.072, 0.48), inner, { p: [0, 0.38, 0.055], s: [1, 1, 0.4] }));
    ear.userData.sx = sx; head.userData['ear' + sx] = ear;
    const e = bead(0.068); e.position.set(sx * 0.19, 0.02, 0.44); head.add(e);
    head.add(mesh(sphere(0.085, 24, 16), inner, { p: [sx * 0.31, -0.11, 0.36], s: [1, 0.6, 0.35] }));
    head.add(mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.28, 6), MAT.matte(C.walnut, 0.6), { p: [sx * 0.3, -0.05, 0.42], r: [0, 0, Math.PI / 2 + sx * 0.12], cast: false }));
  }
  head.add(mesh(sphere(0.12, 32, 24), MAT.soft(C.ivory), { p: [0, -0.12, 0.42], s: [1.3, 0.85, 0.7] }));
  head.add(mesh(sphere(0.042, 24, 16), MAT.gloss(C.rose), { p: [0, -0.07, 0.5], s: [1.2, 0.85, 0.8] }));
  head.add(mesh(torus(0.035, 0.009, 8, 24, Math.PI), MAT.matte(C.walnut, 0.5), { p: [-0.035, -0.15, 0.49], r: [0, 0, Math.PI] }));
  head.add(mesh(torus(0.035, 0.009, 8, 24, Math.PI), MAT.matte(C.walnut, 0.5), { p: [0.035, -0.15, 0.49], r: [0, 0, Math.PI] }));
  // 領結（深森林綠＋金扣）
  const bow = new THREE.Group(); bow.position.set(0, 1.0, 0.42); g.add(bow);
  for (const sx of [-1, 1]) bow.add(mesh(new THREE.ConeGeometry(0.1, 0.2, 32), MAT.matte(C.forest, 0.48, 0.08), { p: [sx * 0.1, 0, 0], r: [0, 0, sx * Math.PI / 2], s: [1, 1, 0.5] }));
  bow.add(mesh(sphere(0.045, 24, 16), MAT.gold(0.22), {}));
  g.userData.parts = { body, head, orb };
  return anim(g, t => {
    body.scale.y = 1 + Math.sin(t * 1.6) * 0.015; body.position.y = Math.sin(t * 1.6) * 0.008;
    head.position.y = 1.38 + Math.sin(t * 1.6) * 0.02; head.rotation.z = Math.sin(t * 0.7) * 0.07; head.rotation.y = Math.sin(t * 0.45) * 0.18;
    head.userData['ear-1'].rotation.z = 0.16 + Math.sin(t * 1.3) * 0.06; head.userData.ear1.rotation.z = -0.16 - Math.sin(t * 1.3 + 0.6) * 0.06;
    bow.position.y = 1.0 + Math.sin(t * 1.6) * 0.012; orb.rotation.y = t;
  });
}

/* =====================================================================
   7) 刺蝟＋玩具小車（刺蝟過馬路）
   ===================================================================== */
function createToyCarModel(color = C.rose) {
  const g = new THREE.Group(); g.name = 'ToyCar';
  const paint = TM({ color, roughness: 0.4, metalness: 0.05, clearcoat: 0.6, clearcoatRoughness: 0.2 });
  g.add(mesh(roundedSlab(1.3, 0.42, 0.68, 0.16, 0.06), paint, { p: [0, 0.4, 0], r: [0, 0, 0] }));
  g.add(mesh(roundedSlab(0.72, 0.36, 0.6, 0.14, 0.05), paint, { p: [-0.06, 0.72, 0] }));
  for (const sz of [-1, 1]) { g.add(mesh(roundedSlab(0.28, 0.22, 0.02, 0.05, 0.008), MAT.glass(0xBFD0D4, 0.5), { p: [-0.2, 0.74, sz * 0.305] })); g.add(mesh(roundedSlab(0.26, 0.22, 0.02, 0.05, 0.008), MAT.glass(0xBFD0D4, 0.5), { p: [0.1, 0.74, sz * 0.305] })); }
  g.add(mesh(roundedSlab(0.02, 0.24, 0.5, 0.05, 0.008), MAT.glass(0xBFD0D4, 0.5), { p: [0.3, 0.74, 0] }));
  g.add(mesh(new THREE.BoxGeometry(1.34, 0.05, 0.7), MAT.brushed(), { p: [0, 0.3, 0] }));
  for (const sz of [-1, 1]) g.add(mesh(sphere(0.06, 24, 16), MAT.gem(0xF0E2B8), { p: [0.64, 0.46, sz * 0.22], s: [0.6, 1, 1] }));
  const wheels = [];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const w = new THREE.Group(); w.position.set(sx * 0.4, 0.2, sz * 0.34); g.add(w); w.add(mesh(torus(0.13, 0.065, 20, 48), MAT.matte(C.ink, 0.7), {})); w.add(mesh(cyl(0.11, 0.11, 0.06, 32), MAT.brushed(), { r: [Math.PI / 2, 0, 0] })); w.add(mesh(sphere(0.04, 16, 12), MAT.gold(0.2), { p: [0, 0, sz * 0.04] })); wheels.push(w); }
  g.userData.wheels = wheels; return g;
}
function createHedgehogModel(opt = {}) {
  const g = new THREE.Group(); g.name = 'Hedgehog';
  const hog = new THREE.Group(); hog.position.set(opt.car === false ? 0 : -0.35, 0, opt.car === false ? 0 : 0.2); g.add(hog);
  const fur = MAT.soft(C.walnut), face = MAT.soft(0xE7D6BC);
  hog.add(mesh(sphere(0.62), fur, { p: [0, 0.6, -0.05], s: [1, 0.88, 1] }));
  // 背刺：用 InstancedMesh 散佈在背面半球
  const spikeGeo = new THREE.ConeGeometry(0.06, 0.32, 12); spikeGeo.translate(0, 0.16, 0);
  const spikeMat = TM({ color: 0x5E4838, roughness: 0.6, metalness: 0.02 });
  const N = 160, spikes = new THREE.InstancedMesh(spikeGeo, spikeMat, N); spikes.castShadow = true; spikes.receiveShadow = true;
  const dummy = new THREE.Object3D(), up = new THREE.Vector3(0, 1, 0); let k = 0;
  for (let i = 0; i < 600 && k < N; i++) { const y = 1 - (i / 599) * 2, r = Math.sqrt(1 - y * y), th = i * 2.399963; const v = new THREE.Vector3(Math.cos(th) * r, y, Math.sin(th) * r); if (v.z > 0.25 || v.y < -0.35) continue;
    dummy.position.set(v.x * 0.6, 0.6 + v.y * 0.52, -0.05 + v.z * 0.6); dummy.quaternion.setFromUnitVectors(up, v.clone().normalize()); dummy.scale.setScalar(0.85 + ((i * 37) % 10) / 30); dummy.updateMatrix(); spikes.setMatrixAt(k++, dummy.matrix); }
  spikes.count = k; hog.add(spikes);
  // 臉：奶油色口鼻＋亮面鼻頭＋黑豆眼＋腮紅
  hog.add(mesh(sphere(0.44), face, { p: [0, 0.55, 0.3], s: [1, 0.9, 0.85] }));
  hog.add(mesh(sphere(0.2), face, { p: [0, 0.5, 0.62], s: [1, 0.8, 1.1] }));
  hog.add(mesh(sphere(0.07, 32, 24), MAT.gloss(0x2A2220), { p: [0, 0.55, 0.83] }));
  for (const sx of [-1, 1]) { const e = bead(0.06); e.position.set(sx * 0.17, 0.66, 0.62); hog.add(e); hog.add(mesh(sphere(0.06, 24, 16), MAT.soft(C.blush), { p: [sx * 0.27, 0.5, 0.6], s: [1, 0.6, 0.3] })); hog.add(mesh(sphere(0.08, 24, 16), fur, { p: [sx * 0.3, 0.95, 0.28], s: [1, 1, 0.6] })); hog.add(mesh(sphere(0.12, 24, 16), MAT.soft(C.cocoa), { p: [sx * 0.26, 0.1, 0.25], s: [1, 0.55, 1.3] })); }
  // 小頭盔（霧面赭黃＋金邊＋頭燈）
  const helm = new THREE.Group(); helm.position.set(0, 0.98, 0.12); helm.rotation.x = -0.25; hog.add(helm);
  helm.add(mesh(new THREE.SphereGeometry(0.3, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), MAT.matte(C.ochre, 0.45, 0.1), { s: [1, 0.75, 1] }));
  helm.add(mesh(torus(0.3, 0.025, 12, 64), MAT.gold(), { r: [Math.PI / 2, 0, 0] }));
  helm.add(mesh(cyl(0.06, 0.07, 0.06, 32), MAT.gold(), { p: [0, 0.12, 0.27], r: [1.2, 0, 0] }));
  const lamp = mesh(sphere(0.045, 24, 16), MAT.bulb(0xF4E2B8), { p: [0, 0.13, 0.31] }); helm.add(lamp);
  const car = opt.car === false ? null : createToyCarModel(C.rose); if (car) { car.position.set(0.95, 0, -0.35); car.rotation.y = -0.6; car.scale.setScalar(0.85); g.add(car); }
  // 斑馬線地貼
  if (opt.car !== false) for (let i = 0; i < 5; i++) g.add(mesh(roundedSlab(0.18, 0.9, 0.01, 0.03, 0.004), MAT.matte(C.cream, 0.7), { p: [-0.9 + i * 0.32, 0.006, 0.15], r: [-Math.PI / 2, 0, 0], cast: false }));
  g.userData.parts = { hog, spikes, lamp };
  return anim(g, t => {
    hog.position.y = Math.abs(Math.sin(t * 1.8)) * 0.05; hog.rotation.z = Math.sin(t * 1.8) * 0.03; hog.rotation.y = Math.sin(t * 0.5) * 0.25;
    spikes.rotation.x = Math.sin(t * 1.8) * 0.02; lamp.material.emissiveIntensity = 0.4 + 0.4 * Math.sin(t * 2.4);
    if (car) { car.userData.wheels.forEach(w => w.rotation.z = -t * 2); car.position.y = Math.abs(Math.sin(t * 7)) * 0.01; }
  });
}

/* =====================================================================
   8) 青蛙飛行員＋小飛機（青蛙開飛機）
   ===================================================================== */
function createFrogPlaneModel() {
  const g = new THREE.Group(); g.name = 'FrogPlane';
  const plane = new THREE.Group(); plane.position.y = 0.9; g.add(plane);
  const paint = TM({ color: C.clay, roughness: 0.42, metalness: 0.05, clearcoat: 0.5, clearcoatRoughness: 0.25 });
  const trim = MAT.brushed(), wingM = MAT.matte(C.cream, 0.5);
  // 機身（車床）沿 x 軸
  const fus = mesh(lathe([[0, -1.0], [0.08, -0.98], [0.16, -0.7], [0.27, -0.3], [0.32, 0.1], [0.31, 0.45], [0.26, 0.7], [0.2, 0.8], [0, 0.82]], 64), paint, { r: [0, 0, -Math.PI / 2] }); plane.add(fus);
  plane.add(mesh(torus(0.315, 0.02, 12, 64), trim, { p: [0.62, 0, 0], r: [0, Math.PI / 2, 0] }));
  plane.add(mesh(torus(0.27, 0.018, 12, 64), trim, { p: [-0.3, 0, 0], r: [0, Math.PI / 2, 0] }));
  // 主翼、尾翼（倒角板）
  plane.add(mesh(roundedSlab(0.5, 0.06, 2.2, 0.03, 0.025), wingM, { p: [0.15, -0.12, 0], r: [0, 0, 0] }));
  for (const sz of [-1, 1]) plane.add(mesh(new THREE.BoxGeometry(0.5, 0.015, 0.04), trim, { p: [0.15, -0.085, sz * 1.05] }));
  plane.add(mesh(roundedSlab(0.28, 0.04, 0.8, 0.02, 0.015), wingM, { p: [-0.88, 0.02, 0] }));
  const fin = new THREE.Shape(); fin.moveTo(0, 0); fin.lineTo(0.32, 0); fin.quadraticCurveTo(0.1, 0.12, 0.02, 0.38); fin.lineTo(-0.06, 0.36); fin.closePath();
  plane.add(mesh(new THREE.ExtrudeGeometry(fin, { depth: 0.025, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 4 }), paint, { p: [-0.98, 0.06, -0.012] }));
  // 駕駛艙開口＋擋風玻璃
  plane.add(mesh(torus(0.17, 0.03, 16, 48), trim, { p: [0.05, 0.27, 0], r: [Math.PI / 2, 0, 0] }));
  plane.add(mesh(new THREE.SphereGeometry(0.2, 40, 20, -Math.PI / 2, Math.PI, 0, Math.PI / 2), MAT.glass(0xCFE0E0, 0.35), { p: [0.24, 0.27, 0], r: [0, Math.PI / 2, 0], s: [1, 0.7, 0.6] }));
  // 螺旋槳
  const prop = new THREE.Group(); prop.position.set(0.86, 0, 0); plane.add(prop);
  prop.add(mesh(sphere(0.1, 32, 24), trim, { s: [1.2, 1, 1] }));
  for (let i = 0; i < 3; i++) { const b = mesh(capsule(0.035, 0.4, 8, 16), MAT.matte(C.walnut, 0.45, 0.1), { p: [0.04, 0, 0], s: [0.4, 1, 1] }); const piv = new THREE.Group(); piv.rotation.x = i / 3 * Math.PI * 2; b.position.y = 0.25; piv.add(b); prop.add(piv); }
  // 起落架
  for (const sz of [-1, 1]) { plane.add(mesh(cyl(0.015, 0.015, 0.28, 12), trim, { p: [0.3, -0.36, sz * 0.22], r: [sz * 0.25, 0, 0] })); plane.add(mesh(torus(0.07, 0.035, 12, 32), MAT.matte(C.ink, 0.7), { p: [0.3, -0.5, sz * 0.26] })); }
  // 青蛙飛行員
  const frog = new THREE.Group(); frog.position.set(0.05, 0.32, 0); plane.add(frog);
  const skin = MAT.soft(C.sage), belly = MAT.soft(0xD8DEC9);
  frog.add(mesh(sphere(0.22, 48, 32), skin, { p: [0, 0.12, 0], s: [1, 0.85, 1.05] }));
  frog.add(mesh(sphere(0.15, 32, 24), belly, { p: [0.12, 0.05, 0], s: [0.6, 0.8, 1.2] }));
  for (const sz of [-1, 1]) { frog.add(mesh(sphere(0.09, 32, 24), skin, { p: [0.06, 0.3, sz * 0.12] })); const e = bead(0.05); e.position.set(0.12, 0.31, sz * 0.12); e.rotation.y = Math.PI / 2; frog.add(e); frog.add(mesh(sphere(0.04, 16, 12), MAT.soft(C.blush), { p: [0.18, 0.1, sz * 0.15], s: [0.4, 0.6, 1] })); }
  frog.add(mesh(torus(0.09, 0.012, 8, 32, Math.PI), MAT.matte(C.forest, 0.5), { p: [0.2, 0.09, 0], r: [0, Math.PI / 2, Math.PI] }));
  // 飛行護目鏡（金框＋玻璃）
  const gog = new THREE.Group(); gog.position.set(0.02, 0.36, 0); frog.add(gog);
  for (const sz of [-1, 1]) { gog.add(mesh(torus(0.065, 0.018, 12, 40), MAT.gold(), { p: [0.04, 0, sz * 0.1], r: [0, Math.PI / 2, 0] })); gog.add(mesh(cyl(0.06, 0.06, 0.01, 32), MAT.glass(0xD7C7A0, 0.55), { p: [0.05, 0, sz * 0.1], r: [0, 0, Math.PI / 2] })); }
  gog.add(mesh(torus(0.2, 0.015, 8, 48, Math.PI), MAT.matte(C.cocoa, 0.6), { p: [-0.03, 0, 0], r: [Math.PI / 2, 0, Math.PI / 2] }));
  // 飄揚的圍巾
  const scarfMat = MAT.matte(C.forest, 0.55, 0.05); let scarf = null; g.userData.parts = { plane, prop, frog };
  return anim(g, t => {
    prop.rotation.x = t * 28; plane.position.y = 0.9 + Math.sin(t * 1.1) * 0.08; plane.rotation.x = Math.sin(t * 0.8) * 0.08; plane.rotation.z = Math.sin(t * 1.1 + 1) * 0.05;
    frog.rotation.y = Math.sin(t * 0.6) * 0.2;
    if (scarf) { scarf.geometry.dispose(); frog.remove(scarf); }
    scarf = mesh(tube([[0, 0.05, 0.1], [-0.2, 0.1 + Math.sin(t * 6) * 0.03, 0.14], [-0.42, 0.08 + Math.sin(t * 6 + 1) * 0.06, 0.1], [-0.62, 0.12 + Math.sin(t * 6 + 2) * 0.08, 0.05 + Math.sin(t * 5) * 0.05]], 0.035, 40, 10), scarfMat, { s: [1, 1, 0.6] }); frog.add(scarf);
  });
}

/* =====================================================================
   9) 松鼠挖寶：松鼠、橡實、土堆
   ===================================================================== */
function createSquirrelModel() {
  const g = new THREE.Group(); g.name = 'Squirrel';
  const fur = MAT.soft(C.clay), cream = MAT.soft(0xEDE1CB), dark = MAT.soft(0x8F5E45);
  const sq = new THREE.Group(); sq.position.set(-0.25, 0, 0); g.add(sq);
  sq.add(mesh(sphere(0.42), fur, { p: [0, 0.48, 0], s: [1, 1.1, 0.9] }));
  sq.add(mesh(sphere(0.28), cream, { p: [0, 0.45, 0.18], s: [1, 1.2, 0.6] }));
  // 大尾巴：沿曲線排列的毛球（越往上越蓬）
  const tail = new THREE.Group(); tail.position.set(0, 0.3, -0.32); sq.add(tail);
  const tc = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0.4, -0.35), new THREE.Vector3(0, 1.0, -0.4), new THREE.Vector3(0, 1.35, -0.05), new THREE.Vector3(0, 1.25, 0.2)]);
  for (let i = 0; i <= 26; i++) { const u = i / 26, p = tc.getPoint(u), r = 0.12 + Math.sin(u * Math.PI) * 0.16; tail.add(mesh(sphere(r, 32, 24), u > 0.85 ? MAT.soft(0xD9A27E) : fur, { p: [p.x + Math.sin(i * 1.7) * 0.015, p.y, p.z] })); }
  for (let i = 0; i < 18; i++) { const u = 0.2 + i / 22, p = tc.getPoint(u), r = 0.1 + Math.sin(u * Math.PI) * 0.08; tail.add(mesh(sphere(r, 24, 16), dark, { p: [p.x + (i % 2 ? 0.12 : -0.12), p.y + 0.02, p.z - 0.04] })); }
  tail.add(mesh(sphere(0.16, 32, 24), cream, { p: [0, 1.3, 0.12] }));
  const head = new THREE.Group(); head.position.set(0, 1.08, 0.05); sq.add(head);
  head.add(mesh(sphere(0.36, 48, 32), fur, { s: [1.05, 0.95, 0.95] }));
  head.add(mesh(sphere(0.2, 32, 24), cream, { p: [0, -0.1, 0.24], s: [1.2, 0.8, 0.8] }));
  head.add(mesh(sphere(0.045, 24, 16), MAT.gloss(0x3A2A22), { p: [0, -0.04, 0.38] }));
  for (const sx of [-1, 1]) { const e = bead(0.055); e.position.set(sx * 0.14, 0.04, 0.3); head.add(e); head.add(mesh(new THREE.ConeGeometry(0.09, 0.2, 24), fur, { p: [sx * 0.2, 0.34, -0.02], r: [0, 0, sx * -0.3] })); head.add(mesh(new THREE.ConeGeometry(0.05, 0.12, 24), MAT.soft(C.blush), { p: [sx * 0.2, 0.33, 0.02], r: [0, 0, sx * -0.3] })); head.add(mesh(sphere(0.05, 16, 12), MAT.soft(C.blush), { p: [sx * 0.24, -0.08, 0.27], s: [1, 0.6, 0.3] })); }
  head.add(mesh(roundedSlab(0.05, 0.06, 0.02, 0.01, 0.005), MAT.matte(C.ivory, 0.4), { p: [0, -0.17, 0.33] }));
  // 礦工帽＋頭燈
  const helm = new THREE.Group(); helm.position.set(0, 0.2, 0); helm.rotation.x = -0.15; head.add(helm);
  helm.add(mesh(new THREE.SphereGeometry(0.31, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), MAT.matte(C.ochre, 0.45, 0.1), { s: [1, 0.7, 1] }));
  helm.add(mesh(cyl(0.36, 0.36, 0.03, 64), MAT.matte(C.ochre, 0.45, 0.1), { s: [1, 1, 1.05] }));
  helm.add(mesh(cyl(0.07, 0.08, 0.07, 32), MAT.gold(), { p: [0, 0.12, 0.27], r: [1.25, 0, 0] }));
  const lamp = mesh(sphere(0.05, 24, 16), MAT.bulb(0xF4E2B8), { p: [0, 0.135, 0.31] }); helm.add(lamp);
  // 手腳＋鏟子
  const arm = new THREE.Group(); arm.position.set(0.32, 0.6, 0.15); sq.add(arm);
  arm.add(mesh(capsule(0.07, 0.2), fur, { r: [0.4, 0, -0.9] }));
  const shovel = new THREE.Group(); shovel.position.set(0.15, -0.05, 0.05); arm.add(shovel);
  shovel.add(mesh(cyl(0.022, 0.022, 0.9, 16), MAT.matte(C.walnut, 0.55), { p: [0, 0.1, 0], r: [0, 0, 0.35] }));
  const bs = new THREE.Shape(); bs.moveTo(-0.1, 0); bs.lineTo(0.1, 0); bs.quadraticCurveTo(0.12, -0.18, 0, -0.26); bs.quadraticCurveTo(-0.12, -0.18, -0.1, 0);
  shovel.add(mesh(new THREE.ExtrudeGeometry(bs, { depth: 0.015, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 3, curveSegments: 16 }), MAT.brushed(0xBDB7AA), { p: [0.15, -0.3, 0], r: [0, 0, 0.35] }));
  for (const sx of [-1, 1]) sq.add(mesh(sphere(0.13, 24, 16), dark, { p: [sx * 0.2, 0.08, 0.15], s: [1, 0.55, 1.4] }));
  sq.add(mesh(capsule(0.065, 0.14), fur, { p: [-0.32, 0.62, 0.16], r: [0.3, 0, 0.8] }));
  // 土堆＋草＋發光橡實
  const mound = new THREE.Group(); mound.position.set(0.75, 0, 0.35); g.add(mound);
  mound.add(mesh(new THREE.SphereGeometry(0.42, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), MAT.matte(0x4E3A2B, 0.85), { s: [1, 0.45, 1] }));
  for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; mound.add(mesh(new THREE.ConeGeometry(0.025, 0.14, 8), MAT.soft(C.moss), { p: [Math.cos(a) * 0.3, 0.12 + (i % 2) * 0.02, Math.sin(a) * 0.3], r: [Math.sin(a) * 0.3, 0, -Math.cos(a) * 0.3] })); }
  for (let i = 0; i < 6; i++) mound.add(mesh(new THREE.DodecahedronGeometry(0.035 + (i % 3) * 0.01, 0), MAT.matte(0x6A5040, 0.9), { p: [Math.cos(i) * 0.38, 0.02, Math.sin(i * 1.7) * 0.38] }));
  const acorn = new THREE.Group(); acorn.position.set(0, 0.32, 0); mound.add(acorn);
  acorn.add(mesh(lathe([[0, -0.2], [0.05, -0.18], [0.12, -0.08], [0.14, 0.04], [0.13, 0.1], [0, 0.1]], 48), TM({ color: 0xC69A5B, roughness: 0.32, metalness: 0.1, clearcoat: 1.0, clearcoatRoughness: 0.08 })));
  acorn.add(mesh(new THREE.SphereGeometry(0.15, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), MAT.matte(0x6B5240, 0.85), { p: [0, 0.07, 0], s: [1, 0.6, 1] }));
  acorn.add(mesh(cyl(0.015, 0.02, 0.08, 12), MAT.matte(0x4E3A2B, 0.8), { p: [0.01, 0.18, 0], r: [0, 0, -0.3] }));
  g.userData.parts = { sq, head, tail, arm, mound, acorn };
  return anim(g, t => {
    sq.position.y = Math.sin(t * 1.5) * 0.015; head.rotation.z = Math.sin(t * 0.8) * 0.08; head.rotation.y = 0.25 + Math.sin(t * 0.5) * 0.2;
    tail.rotation.x = Math.sin(t * 1.2) * 0.08; tail.rotation.z = Math.sin(t * 0.9) * 0.05; arm.rotation.z = Math.sin(t * 2) * 0.12;
    acorn.position.y = 0.32 + Math.sin(t * 2) * 0.04; acorn.rotation.y = t * 0.9; lamp.material.emissiveIntensity = 0.45 + 0.35 * Math.sin(t * 2.2);
  });
}

/* =====================================================================
   10) 熊貓＋氣球＋打氣筒（熊貓吹氣球）
   ===================================================================== */
function createPandaBalloonModel() {
  const g = new THREE.Group(); g.name = 'PandaBalloon';
  const white = MAT.soft(C.cream), black = MAT.soft(0x262826);
  const pd = new THREE.Group(); pd.position.set(-0.3, 0, 0.1); g.add(pd);
  const body = mesh(sphere(0.55), white, { p: [0, 0.6, 0], s: [1, 1, 0.92] }); pd.add(body);
  for (const sx of [-1, 1]) { pd.add(mesh(sphere(0.2), black, { p: [sx * 0.3, 0.14, 0.15], s: [1, 0.7, 1.3] })); pd.add(mesh(sphere(0.06, 16, 12), MAT.soft(0x55524C), { p: [sx * 0.3, 0.1, 0.42], s: [1, 0.8, 0.4] })); }
  const armL = mesh(capsule(0.13, 0.28), black, { p: [-0.5, 0.68, 0.12], r: [0.4, 0, 0.7] }); pd.add(armL);
  const armR = mesh(capsule(0.13, 0.28), black, { p: [0.5, 0.72, 0.18], r: [0.6, 0, -0.9] }); pd.add(armR);
  const head = new THREE.Group(); head.position.set(0, 1.32, 0.02); pd.add(head);
  head.add(mesh(sphere(0.5, 64, 48), white, { s: [1.08, 0.94, 0.96] }));
  for (const sx of [-1, 1]) {
    head.add(mesh(sphere(0.16, 32, 24), black, { p: [sx * 0.36, 0.38, -0.04], s: [1, 1, 0.6] }));
    head.add(mesh(sphere(0.12, 32, 24), black, { p: [sx * 0.18, 0.02, 0.4], r: [0, 0, sx * -0.5], s: [0.8, 1.15, 0.45] }));
    const e = bead(0.055); e.position.set(sx * 0.17, 0.04, 0.46); head.add(e);
    head.add(mesh(sphere(0.07, 24, 16), MAT.soft(C.blush), { p: [sx * 0.33, -0.12, 0.36], s: [1, 0.6, 0.3] }));
  }
  head.add(mesh(sphere(0.06, 24, 16), MAT.gloss(0x2A2A28), { p: [0, -0.1, 0.48], s: [1.3, 0.8, 0.8] }));
  head.add(mesh(torus(0.045, 0.01, 8, 24, Math.PI), black, { p: [0, -0.2, 0.46], r: [0, 0, Math.PI] }));
  // 打氣筒：森林綠筒身＋金色箍＋T 型握把＋管子
  const pump = new THREE.Group(); pump.position.set(0.55, 0, 0.35); g.add(pump);
  pump.add(mesh(roundedSlab(0.5, 0.06, 0.3, 0.05, 0.02), MAT.matte(C.charcoal, 0.5), { p: [0, 0.03, 0], r: [-Math.PI / 2, 0, 0] }));
  pump.add(mesh(cyl(0.1, 0.11, 0.7, 40), MAT.matte(C.forest, 0.45, 0.1), { p: [0, 0.42, 0] }));
  for (const y of [0.15, 0.7]) pump.add(mesh(torus(0.11, 0.018, 12, 40), MAT.gold(), { p: [0, y, 0], r: [Math.PI / 2, 0, 0] }));
  const handle = new THREE.Group(); pump.add(handle);
  handle.add(mesh(cyl(0.02, 0.02, 0.5, 16), MAT.brushed(0xD6D2C6), { p: [0, 0.95, 0] }));
  handle.add(mesh(capsule(0.035, 0.36, 8, 16), MAT.gold(), { p: [0, 1.2, 0], r: [0, 0, Math.PI / 2] }));
  // 氣球：車床外型＋亮面＋結＋線
  const bal = new THREE.Group(); bal.position.set(0.1, 2.25, -0.25); g.add(bal);
  bal.add(mesh(lathe([[0, -0.52], [0.06, -0.5], [0.22, -0.38], [0.34, -0.15], [0.38, 0.08], [0.35, 0.28], [0.24, 0.44], [0, 0.5]], 64), TM({ color: C.rose, roughness: 0.3, metalness: 0, clearcoat: 1.0, clearcoatRoughness: 0.08, sheen: 0.4 })));
  bal.add(mesh(new THREE.ConeGeometry(0.05, 0.08, 24), MAT.matte(C.rose, 0.4), { p: [0, -0.56, 0], r: [Math.PI, 0, 0] }));
  bal.add(mesh(torus(0.032, 0.012, 8, 24), MAT.gold(), { p: [0, -0.6, 0], r: [Math.PI / 2, 0, 0] }));
  let str = null; const strMat = MAT.matte(0xD9D3C6, 0.5); g.userData.parts = { pd, body, head, handle, bal, pump, armR };
  return anim(g, t => {
    body.scale.y = 1 + Math.sin(t * 1.6) * 0.015; head.position.y = 1.32 + Math.sin(t * 1.6) * 0.02; head.rotation.z = Math.sin(t * 0.7) * 0.06;
    const pumpY = Math.max(0, Math.sin(t * 1.4)); handle.position.y = -pumpY * 0.22; armR.position.y = 0.72 - pumpY * 0.05;
    bal.position.x = 0.1 + Math.sin(t * 0.6) * 0.08; bal.position.y = 2.25 + Math.sin(t * 0.9) * 0.06; bal.rotation.z = Math.sin(t * 0.6) * 0.1; bal.scale.setScalar(1 + pumpY * 0.025);
    if (str) { str.geometry.dispose(); g.remove(str); }
    const b = bal.position; str = mesh(tube([[b.x, b.y - 0.62, b.z], [b.x - 0.1, b.y - 1.0, b.z + 0.1], [-0.05, 1.1, 0.25], [0.2, 0.78, 0.33]], 0.006, 40, 5), strMat, { cast: false }); g.add(str);
  });
}


/* =====================================================================
   遊戲用攝影棚：透明背景（沿用遊戲的霧面黑背景）、三點打光、環境反射、投影接收面
   ===================================================================== */
function makeStage(host, o = {}) {
  if (!o.onSlow) o.onSlow = () => ONSLOW && ONSLOW();
  const wrap = document.createElement('div'); wrap.className = 'g3-wrap' + (o.cls ? ' ' + o.cls.replace(/^g3-/, 'g3w-') : '');
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  let pr = Math.min(window.devicePixelRatio || 1, 1.75); renderer.setPixelRatio(pr);
  renderer.shadowMap.enabled = o.shadow !== false; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.NoToneMapping; renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setClearColor(0x000000, 0);
  wrap.appendChild(renderer.domElement); renderer.domElement.className = 'g3-cv';
  (o.before ? host.insertBefore(wrap, o.before) : host.appendChild(wrap));
  const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(o.fov || 32, 1, 0.05, 200);
  const key = new THREE.DirectionalLight(0xFFF6E8, o.key ?? 2.4); key.position.set(3.5, 6, 4); key.castShadow = o.shadow !== false;
  key.shadow.mapSize.set(1024, 1024); key.shadow.camera.left = -6; key.shadow.camera.right = 6; key.shadow.camera.top = 6; key.shadow.camera.bottom = -6; key.shadow.camera.far = 40; key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02; key.shadow.radius = 4;
  scene.add(key, key.target);
  scene.add(new THREE.HemisphereLight(0xFFFFFF, 0x8A7A6A, 1.5));
  const rim = new THREE.DirectionalLight(0xFFF1D6, 0.6); rim.position.set(-4, 3.5, -4.5); scene.add(rim);
  const olMat = new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { w: { value: o.ol ?? 2.2 }, res: { value: new THREE.Vector2(1, 1) }, col: { value: new THREE.Color(0x22140C) } },
    vertexShader: 'uniform float w; uniform vec2 res; void main(){ vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); vec4 cn = projectionMatrix * vec4(normalMatrix * normal, 0.0); vec2 d = cn.xy; float L = length(d); d = L > 1e-6 ? d / L : vec2(0.0); p.xy += d * w * p.w * 2.0 / res; gl_Position = p; }',
    fragmentShader: 'uniform vec3 col; void main(){ gl_FragColor = vec4(col, 1.0); \n#include <colorspace_fragment>\n }' });
  const OL = [], FLAT = /^(Plane|Circle|Ring|Shape)Geometry$/;
  const outline = () => { scene.traverse(m => { if (!m.isMesh || m.userData.ol || m.userData.olDone || m.isInstancedMesh) return; m.userData.olDone = true; const mt = m.material; if (!m.castShadow || !mt || Array.isArray(mt) || !mt.isMeshToonMaterial || mt.transparent || FLAT.test(m.geometry.type)) return; const e = new THREE.Mesh(m.geometry, olMat); e.userData.ol = true; e.castShadow = e.receiveShadow = false; e.raycast = () => {}; m.add(e); OL.push(e); });
    for (const e of OL) { const mt = e.parent && e.parent.material; e.visible = !!mt && !(mt.transparent && mt.opacity < 0.95); } };
  let W = 1, H = 1; const fit = () => { const r = host === wrap.parentNode ? wrap.getBoundingClientRect() : wrap.getBoundingClientRect(); W = Math.max(1, r.width); H = Math.max(1, r.height); renderer.setSize(W, H, false); camera.aspect = W / H; camera.updateProjectionMatrix(); olMat.uniforms.res.value.set(W, H); o.onFit && o.onFit(W, H); };
  const ro = new ResizeObserver(fit); ro.observe(wrap); fit();
  const ticks = []; let raf = 0, alive = true; const clock = new THREE.Clock();
  // 自動降級：前 1.5 秒太慢 → 降解析度、關陰影；還是太慢 → 交回 2D（o.onSlow）
  const FT = []; let level = 0, lastNow = performance.now();
  let winStart = performance.now();
  const perf = () => { const n = performance.now(), d = n - lastNow; lastNow = n; if (window.__g3force || level >= 2) return; FT.push(d); if (n - winStart < 1500 || FT.length < 6) return; winStart = n; const med = FT.slice(1).sort((a, b) => a - b)[(FT.length - 1) >> 1]; FT.length = 0;
    if (med > 34 && level === 0) { level = 1; pr = 1; renderer.setPixelRatio(1); renderer.shadowMap.enabled = false; scene.traverse(x => { if (x.material) (Array.isArray(x.material) ? x.material : [x.material]).forEach(m => m.needsUpdate = true); }); fit(); }
    else if (med > 45 && level === 1) { level = 2; o.onSlow && o.onSlow(); } };
  const loop = () => { if (!alive) return; const dt = Math.min(0.05, clock.getDelta()), t = clock.elapsedTime; for (const f of ticks) { try { f(t, dt); } catch (e) { console.warn('g3', e); } } outline(); renderer.render(scene, camera); perf(); raf = requestAnimationFrame(loop); };
  raf = requestAnimationFrame(loop);
  const ray = new THREE.Raycaster(), v2 = new THREE.Vector2(), hit = new THREE.Vector3();
  const st = {
    wrap, renderer, scene, camera, key, get W() { return W; }, get H() { return H; }, fit,
    tick(f) { ticks.push(f); },
    // 畫面上的一點（相對 wrap 的像素）投射到一個平面上 → 3D 座標（讓 3D 物件對齊原本可以點的 DOM 元素）
    toWorld(px, py, plane) { v2.set(px / W * 2 - 1, -(py / H) * 2 + 1); ray.setFromCamera(v2, camera); return ray.ray.intersectPlane(plane, hit) ? hit.clone() : null; },
    // DOM 元素中心 → 相對 wrap 的像素
    elXY(el) { const a = el.getBoundingClientRect(), b = wrap.getBoundingClientRect(); return [a.left - b.left + a.width / 2, a.top - b.top + a.height / 2, a.width, a.height]; },
    shadowCatcher(y = 0, size = 30, op = 0.32) { const m = mesh(new THREE.PlaneGeometry(size, size), new THREE.ShadowMaterial({ opacity: op }), { r: [-Math.PI / 2, 0, 0], p: [0, y, 0], cast: false }); scene.add(m); return m; },
    dispose() { alive = false; cancelAnimationFrame(raf); ro.disconnect(); scene.traverse(x => { if (x.geometry) x.geometry.dispose(); const m = x.material; if (m) (Array.isArray(m) ? m : [m]).forEach(mm => { if (mm.map) mm.map.dispose(); mm.dispose(); }); }); renderer.dispose(); try { renderer.forceContextLoss(); } catch (e) {} wrap.remove(); },
  };
  return st;
}
const lerp = (a, b, k) => a + (b - a) * k;
const ease = k => 1 - Math.pow(1 - Math.min(1, Math.max(0, k)), 3);
const back = k => { const c = 1.70158, x = Math.min(1, Math.max(0, k)) - 1; return 1 + (c + 1) * x * x * x + c * x * x; };
const hexOf = el => { const c = getComputedStyle(el).getPropertyValue('--c').trim(); return c || '#FF7A8A'; };
// 低飽和化：把遊戲原本的顏色往暖米白拉，符合精品配色
function mute(hex) { return pop(new THREE.Color(hex)); }
// 小粒子（3D 火花）
function sparkBurst(stage, pos, o = {}) {
  const n = o.n || 14, grp = new THREE.Group(); stage.scene.add(grp);
  const cols = o.cols || [C.gold, 0xF4E2B8, C.ivory];
  for (let i = 0; i < n; i++) { const m = mesh(new THREE.OctahedronGeometry(o.size || 0.06, 0), MAT.bulb(cols[i % cols.length]), { cast: false }); m.position.copy(pos); const a = Math.random() * Math.PI * 2, u = Math.random() * 0.9 + 0.2; m.userData.v = new THREE.Vector3(Math.cos(a) * u, (o.up ?? 1.2) + Math.random() * 1.4, Math.sin(a) * u).multiplyScalar(o.speed || 2.4); grp.add(m); }
  let life = o.life || 1.1; stage.tick((t, dt) => { if (life <= 0) return; life -= dt; grp.children.forEach(m => { m.userData.v.y -= (o.g ?? 6) * dt; m.position.addScaledVector(m.userData.v, dt); m.rotation.x += dt * 8; m.scale.setScalar(Math.max(0.01, life / (o.life || 1.1))); }); if (life <= 0) { stage.scene.remove(grp); grp.traverse(x => x.geometry && x.geometry.dispose()); } });
}
// 文字牌（CanvasTexture，Noto Sans TC）
function labelTex(text, o = {}) {
  return canvasTex(o.w || 512, o.h || 160, (x, w, h) => {
    const r = o.r ?? 44; x.fillStyle = o.bg || '#FFFBF0'; x.beginPath(); x.moveTo(r, 0); x.arcTo(w, 0, w, h, r); x.arcTo(w, h, 0, h, r); x.arcTo(0, h, 0, 0, r); x.arcTo(0, 0, w, 0, r); x.fill();
    x.strokeStyle = o.bd || '#22140C'; x.lineWidth = 12; x.stroke();
    x.font = `800 ${o.fs || 62}px "Noto Sans TC","PingFang TC",sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = o.fg || '#22140C'; x.fillText(String(text).slice(0, 10), w / 2, h / 2 + 4);
  });
}

/* ---------------- 1) 禮物雨：禮物盒從天而降、點擊會擠壓、打開時蓋子飛出 ---------------- */
function viewRain(ov) {
  const stageEl = ov.querySelector('.gmx-c'), drop = ov.querySelector('.grx-drop'), boxB = ov.querySelector('.gmx-box'); if (!stageEl || !drop) return null;
  const S = makeStage(stageEl, { cls: 'g3-rain', before: drop, fov: 30 });
  S.camera.position.set(0, 2.2, 6.2); S.camera.lookAt(0, 0.9, 0); S.shadowCatcher(0, 20, 0.4);
  const gift = createGiftBoxModel(); S.scene.add(gift); const P = gift.userData.parts; gift.position.y = 6;
  let vy = 0, landed = false, squash = 0, opened = 0, lidV = null, revealK = 0;
  const mo = new MutationObserver(() => { if (boxB.classList.contains('wig')) squash = 1; }); mo.observe(boxB, { attributes: true, attributeFilter: ['class'] });
  S.tick((t, dt) => {
    if (!ov.classList.contains('hit') && !landed) { gift.position.y = Math.max(0, gift.position.y - 0.0); }
    if (!landed) { vy -= 22 * dt; gift.position.y += vy * dt; if (gift.position.y <= 0) { gift.position.y = 0; vy = -vy * 0.32; if (Math.abs(vy) < 1.2) { landed = true; vy = 0; } squash = 0.8; sparkBurst(S, new THREE.Vector3(0, 0.1, 0), { n: 10, cols: [0x8A6A4F, C.cream, C.gold], up: 0.6, speed: 1.6 }); } }
    squash = Math.max(0, squash - dt * 3.2); const sq = Math.sin(squash * Math.PI) * 0.22 * squash;
    gift.scale.set(1 + sq * 0.6, 1 - sq, 1 + sq * 0.6); gift.rotation.y = 0.5 + Math.sin(t * 0.8) * 0.15 + squash * 0.3; gift.rotation.z = Math.sin(t * 9) * 0.05 * squash;
    P.sparks.children.forEach((s, i) => { const u = s.userData, a = u.a + t * u.sp; s.position.set(Math.cos(a) * u.r, u.y + Math.sin(t * 1.3 + i) * 0.05, Math.sin(a) * u.r); s.material.emissiveIntensity = 0.35 + 0.45 * Math.sin(t * 3 + i); });
    if (ov.classList.contains('open') && !opened) { opened = 1; lidV = new THREE.Vector3(1.2, 7.5, 0.8); sparkBurst(S, new THREE.Vector3(0, 1.3, 0), { n: 26, speed: 3, up: 1.6 }); }
    if (opened && lidV) { lidV.y -= 9 * dt; P.lid.position.addScaledVector(lidV, dt); P.lid.rotation.x += dt * 4; P.lid.rotation.z -= dt * 3; }
    if (ov.classList.contains('reveal')) { revealK = Math.min(1, revealK + dt * 1.6); gift.position.y = -revealK * 0.6; gift.scale.multiplyScalar(1 - revealK * 0.25); }
    else if (!opened) P.lid.position.y = 1.08 + Math.max(0, Math.sin(t * 2)) * 0.03;
  });
  return { dispose() { mo.disconnect(); S.dispose(); } };
}

/* ---------------- 2) 拉霸：3D 機台，轉輪照獎品清單排列，停在伺服器決定的獎品 ---------------- */
function viewSlot(ov, info) {
  const mach = ov.querySelector('.gmx-mach'); if (!mach) return null;
  const P = info.prizes, g = info.gift, N = Math.max(4, P.length), seg = Array.from({ length: 8 }, (_, i) => P[i % P.length]);
  const S = makeStage(mach, { cls: 'g3-slot', before: mach.querySelector('.gmx-reels'), fov: 28 });
  const tex = () => canvasTex(256, 1024, (x, w, h) => {
    x.fillStyle = '#FFFBF0'; x.fillRect(0, 0, w, h); const sy = h / 8;
    seg.forEach((p, i) => { const cy = i * sy + sy / 2; x.strokeStyle = 'rgba(30,45,38,.18)'; x.lineWidth = 3; x.beginPath(); x.moveTo(16, i * sy); x.lineTo(w - 16, i * sy); x.stroke();
      const col = ['#3FBF6A', '#E0485F', '#FFC93C', '#5BB8FF', '#FF9A5C', '#8EE07A', '#FF7A8A', '#8A5A3A'][P.indexOf(p) % 8];
      x.fillStyle = col; x.beginPath(); x.arc(w / 2, cy - 22, 30, 0, 7); x.fill(); x.fillStyle = 'rgba(255,255,255,.4)'; x.beginPath(); x.arc(w / 2 - 9, cy - 32, 9, 0, 7); x.fill();
      x.font = '800 34px "Noto Sans TC","PingFang TC",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#1F6B4A'; x.fillText(String(p.t || '').slice(0, 6), w / 2, cy + 36); });
  });
  const m = createSlotMachineModel({ reelTex: () => tex() }); S.scene.add(m); const Pp = m.userData.parts;
  S.camera.position.set(0, 1.5, 5.6); S.camera.lookAt(0, 1.32, 0); S.shadowCatcher(0, 12, 0.35);
  const strips = [...mach.querySelectorAll('.gmx-strip')], lever = mach.querySelector('.gmx-lever');
  const tgtIdx = r => { if (g.nil) return (r * 3 + 1) % 8; const k = seg.findIndex(p => p.t === g.t); return k < 0 ? 0 : k; };
  const st = [0, 1, 2].map(r => ({ a: r * 0.7, v: 0.4, land: null }));
  let pulled = 0; const segA = Math.PI * 2 / 8;
  // 點機台＝拉桿
  S.wrap.addEventListener('click', () => lever && !lever.disabled && lever.click());
  const hint = ov.querySelector('.gmx-hint'); if (hint && /拉桿/.test(hint.textContent)) hint.textContent = '點一下機台拉桿！';
  S.tick((t, dt) => {
    const pull = lever && lever.classList.contains('pull'); pulled = pull ? Math.min(1, pulled + dt * 5) : Math.max(0, pulled - dt * 2); Pp.arm.rotation.z = -back(pulled) * 0.9;
    strips.forEach((s, r) => { const R = st[r], spin = s.classList.contains('spin'), landed = s.classList.contains('land');
      if (spin) { R.v = Math.min(16, R.v + dt * 40); R.a += R.v * dt; R.land = null; }
      else if (landed) { if (!R.land) { const base = Math.ceil(R.a / (Math.PI * 2)) * Math.PI * 2 + Math.PI * 2; R.land = { from: R.a, to: base + tgtIdx(r) * segA, k: 0 }; } R.land.k = Math.min(1, R.land.k + dt * 1.6); R.a = lerp(R.land.from, R.land.to, back(R.land.k)); }
      else R.a += 0.4 * dt;
      Pp.reels[r].rotation.x = R.a; });
    const win = mach.classList.contains('win');
    Pp.bulbs.forEach((b, i) => b.material.emissiveIntensity = win ? 0.3 + 0.9 * Math.max(0, Math.sin(t * 14 - i)) : 0.25 + 0.7 * Math.max(0, Math.sin(t * 4 - i * 0.6)));
    m.rotation.y = Math.sin(t * 0.5) * 0.06; m.position.y = win ? Math.abs(Math.sin(t * 10)) * 0.03 : 0;
  });
  return { dispose: () => S.dispose() };
}

/* ---------------- 3) 轉盤：3D 輪盤，角度完全跟著原本的轉盤（同步、指針會被撥） ---------------- */
function viewWheel(ov) {
  const box = ov.querySelector('.gmx-wbox'), w2 = box && box.querySelector('.gmx-wheel'); if (!w2) return null;
  const paths = [...w2.querySelectorAll('path')], texts = [...w2.querySelectorAll('text')], N = paths.length;
  const S = makeStage(box, { cls: 'g3-wheel', fov: 26 });
  const cols = ['#FFF4DE', '#1F6B4A', '#FF7A8A', '#8EE07A', '#FFB347', '#E0485F', '#5BB8FF', '#FF9A5C'];
  const face = canvasTex(1024, 1024, (x, w, h) => { const cx = w / 2, cy = h / 2, R = w / 2;
    for (let i = 0; i < N; i++) { const a0 = -Math.PI / 2 + i / N * Math.PI * 2, a1 = a0 + Math.PI * 2 / N; const fc = paths[i].getAttribute('fill') || cols[i % cols.length], nil = fc === '#4A4F57';
      x.fillStyle = nil ? '#3B4250' : fc; x.beginPath(); x.moveTo(cx, cy); x.arc(cx, cy, R, a0, a1); x.closePath(); x.fill();
      const am = (a0 + a1) / 2; x.save(); x.translate(cx + Math.cos(am) * R * 0.62, cy + Math.sin(am) * R * 0.62); let rot = am + Math.PI / 2; if (Math.cos(am + Math.PI / 2) < -0.01 && Math.sin(am) > 0) rot += Math.PI; x.rotate(rot);
      const tt = (texts[i] && texts[i].textContent || '').slice(0, 6); x.font = '900 56px "Noto Sans TC","PingFang TC",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.lineWidth = 12; x.strokeStyle = '#22140C'; x.strokeText(tt, 0, 0); x.fillStyle = '#FFFFFF'; x.fillText(tt, 0, 0); x.restore();
      x.strokeStyle = '#22140C'; x.lineWidth = 9; x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + Math.cos(a0) * R, cy + Math.sin(a0) * R); x.stroke(); }
    const gr = x.createRadialGradient(cx, cy, R * 0.2, cx, cy, R); gr.addColorStop(0, 'rgba(255,255,255,.08)'); gr.addColorStop(1, 'rgba(0,0,0,.18)'); x.fillStyle = gr; x.beginPath(); x.arc(cx, cy, R, 0, 7); x.fill(); });
  const wheel = new THREE.Group(); S.scene.add(wheel); const disc = new THREE.Group(); wheel.add(disc);
  disc.add(mesh(cyl(1, 1, 0.12, 128), MAT.matte(C.forest, 0.5), { r: [Math.PI / 2, 0, 0] }));
  disc.add(mesh(new THREE.CircleGeometry(1, 128), TM({ map: face, roughness: 0.48, metalness: 0.04 }), { p: [0, 0, 0.062] }));
  disc.add(mesh(torus(1.02, 0.065, 24, 160), MAT.brushed(), {}));
  disc.add(mesh(torus(1.12, 0.05, 24, 160), MAT.matte(C.forest, 0.45, 0.1), {}));
  const studs = []; for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; const s = mesh(sphere(0.036, 24, 16), MAT.bulb(), { p: [Math.sin(a) * 1.12, Math.cos(a) * 1.12, 0.06], cast: false }); studs.push(s); disc.add(s); }
  for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2; disc.add(mesh(cyl(0.02, 0.02, 0.12, 16), MAT.gold(0.22), { p: [Math.sin(a) * 0.95, Math.cos(a) * 0.95, 0.1], r: [Math.PI / 2, 0, 0] })); }
  wheel.add(mesh(cyl(0.2, 0.22, 0.18, 48), MAT.brushed(), { r: [Math.PI / 2, 0, 0], p: [0, 0, 0.08] }));
  wheel.add(mesh(new THREE.SphereGeometry(0.13, 40, 24, 0, Math.PI * 2, 0, Math.PI / 2), MAT.gloss(C.forest), { r: [Math.PI / 2, 0, 0], p: [0, 0, 0.17] }));
  wheel.add(mesh(cyl(0.07, 0.1, 1.4, 32), MAT.brushed(), { p: [0, -1.4, -0.2] }));
  wheel.add(mesh(cyl(0.55, 0.65, 0.12, 64), MAT.matte(C.forest, 0.5), { p: [0, -2.08, -0.2] }));
  const ptr = new THREE.Group(); ptr.position.set(0, 1.18, 0.16); wheel.add(ptr);
  const ps = new THREE.Shape(); ps.moveTo(0, -0.26); ps.lineTo(0.13, 0.02); ps.quadraticCurveTo(0.13, 0.15, 0, 0.15); ps.quadraticCurveTo(-0.13, 0.15, -0.13, 0.02); ps.closePath();
  ptr.add(mesh(new THREE.ExtrudeGeometry(ps, { depth: 0.06, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 5, curveSegments: 16 }), MAT.brushed(), { p: [0, 0, -0.03] }));
  ptr.add(mesh(sphere(0.045, 32, 16), MAT.gem(C.rose), { p: [0, 0.05, 0.06] }));
  S.camera.position.set(1.1, 0.2, 6.6); S.camera.lookAt(0, -0.45, 0);
  let last = null, kick = 0, flash = 0;
  S.tick((t, dt) => {
    const m = getComputedStyle(w2).transform.match(/matrix\(([^,]+),([^,]+)/); const deg = m ? Math.atan2(+m[2], +m[1]) * 180 / Math.PI : 0;
    disc.rotation.z = -deg * Math.PI / 180; const sl = Math.floor(((360 - ((deg % 360) + 360) % 360) % 360) / (360 / N));
    if (last !== null && sl !== last) kick = 1; last = sl; kick *= Math.pow(0.0008, dt); ptr.rotation.z = -kick * 0.35;
    if (w2.classList.contains('done')) flash += dt; studs.forEach((s, i) => s.material.emissiveIntensity = flash ? 0.3 + 0.9 * Math.max(0, Math.sin(t * 12 - i)) : 0.2 + 0.7 * (0.5 + 0.5 * Math.sin(t * 3 + i * 0.9)));
    wheel.rotation.y = Math.sin(t * 0.5) * 0.08;
  });
  return { dispose: () => S.dispose() };
}

/* ---------------- 4) 彈珠台：釘子、彈珠、兔子的位置都對齊原本的盤面（落點同步） ---------------- */
function viewPlinko(ov) {
  const bd = ov.querySelector('.gmk-bd'); if (!bd) return null;
  const svg = bd.querySelector('.gmk-svg'), ball = bd.querySelector('.gmk-ball'), rb = bd.querySelector('.gmk-rb');
  const S = makeStage(bd, { cls: 'g3-plinko', fov: 24, before: bd.querySelector('.gmk-sl') });
  S.camera.position.set(0.0, 0.35, 12); S.camera.lookAt(0, 0, 0);
  const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  const backP = mesh(new THREE.PlaneGeometry(1, 1), TM({ roughness: 0.62, metalness: 0.02, map: canvasTex(512, 720, (x, w, h) => { x.fillStyle = '#1F6B4A'; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(255,201,60,.14)'; x.lineWidth = 1.5; for (let i = 0; i < w; i += 28) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, h); x.stroke(); } for (let j = 0; j < h; j += 28) { x.beginPath(); x.moveTo(0, j); x.lineTo(w, j); x.stroke(); } const gr = x.createRadialGradient(w / 2, h * 0.25, 10, w / 2, h * 0.25, w * 0.9); gr.addColorStop(0, 'rgba(255,201,60,.2)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gr; x.fillRect(0, 0, w, h); }) }), { p: [0, 0, -0.12], cast: false });
  S.scene.add(backP);
  const frame = new THREE.Group(); S.scene.add(frame);
  const pegs = []; const pegEls = svg ? [...svg.querySelectorAll('circle')] : [];
  const goldCap = MAT.gold(0.2), hitCap = MAT.gem(C.gold);
  pegEls.forEach(el => { const p = new THREE.Group(); p.add(mesh(cyl(0.035, 0.045, 0.14, 16), MAT.brushed(), { r: [Math.PI / 2, 0, 0], p: [0, 0, 0.0] })); const cap = mesh(sphere(0.06, 24, 16), goldCap, { p: [0, 0, 0.09], s: [1, 1, 0.75] }); p.add(cap); p.userData = { el, cap }; pegs.push(p); S.scene.add(p); });
  const ballM = TM({ color: 0xE6CF9C, roughness: 0.08, metalness: 0.35, clearcoat: 1, clearcoatRoughness: 0.06, emissive: 0x6B4A1A, emissiveIntensity: 0.15 });
  const b3 = mesh(sphere(0.11, 32, 24), ballM, { p: [0, 0, 0.12] }); S.scene.add(b3);
  const bun = createRabbitModel(); bun.scale.setScalar(0.42); S.scene.add(bun);
  const trail = []; for (let i = 0; i < 8; i++) { const tm = TM({ color: 0xE6CF9C, emissive: 0xC8A96A, emissiveIntensity: 0.5, transparent: true, opacity: 0.25 * (1 - i / 8), roughness: 0.4 }); const tr = mesh(sphere(0.1 * (1 - i / 10), 16, 12), tm, { cast: false }); trail.push(tr); S.scene.add(tr); }
  let layoutDone = false; const hist = [];
  const layout = () => { const tl = S.toWorld(0, 0, plane), br = S.toWorld(S.W, S.H, plane); if (!tl || !br) return; const w = br.x - tl.x, h = tl.y - br.y;
    backP.scale.set(w, h, 1); backP.position.set((tl.x + br.x) / 2, (tl.y + br.y) / 2, -0.12);
    frame.clear(); const fr = roundRectShape(w + 0.4, h + 0.4, 0.3); fr.holes.push(roundRectShape(w - 0.02, h - 0.02, 0.22)); frame.add(mesh(new THREE.ExtrudeGeometry(fr, { depth: 0.22, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 5, curveSegments: 20 }), MAT.matte(C.cream, 0.5), { p: [backP.position.x, backP.position.y, -0.12] }));
    pegs.forEach(p => { const [x, y] = S.elXY(p.userData.el); const q = S.toWorld(x, y, plane); if (q) p.position.set(q.x, q.y, 0); }); layoutDone = true; };
  S.tick((t, dt) => {
    if (!layoutDone || t < 0.3) layout();
    pegs.forEach(p => { const on = p.userData.el.classList.contains('hit'); p.userData.cap.material = on ? hitCap : goldCap; p.userData.cap.scale.setScalar(on ? 1.5 : 1); });
    const [bx, by] = S.elXY(ball), q = S.toWorld(bx, by, plane); if (q) { b3.position.set(q.x, q.y, 0.14); b3.rotation.z -= dt * 6; hist.unshift(q.clone()); hist.length = 9; trail.forEach((tr, i) => { const h = hist[i + 1] || q; tr.position.set(h.x, h.y, 0.13); tr.visible = !ball.classList.contains('in'); }); }
    const [rx, ry] = S.elXY(rb), qr = S.toWorld(rx, ry + 8, plane); if (qr) { bun.position.set(qr.x, qr.y - 0.5, 0.25); }
    bun.userData.update && bun.userData.update(t, dt); if (rb.classList.contains('throw')) bun.rotation.z = Math.sin(t * 20) * 0.08;
  });
  return { dispose: () => S.dispose() };
}

/* ---------------- 5) 釣魚：3D 釣竿與水面，收線時竿子彎、魚跳出水面 ---------------- */
function viewFish(ov) {
  const sea = ov.querySelector('.gmx-sea'); if (!sea) return null;
  const S = makeStage(sea, { cls: 'g3-fish', fov: 30, before: sea.querySelector('.gmx-catch') });
  const m = createFishingModel(); S.scene.add(m); const P = m.userData.parts; S.shadowCatcher(0.4, 20, 0.3);
  S.camera.position.set(1.0, 2.2, 3.6); S.camera.lookAt(0.6, 0.6, 0);
  let landK = 0, splashed = false;
  S.tick((t, dt) => {
    m.userData.update(t, dt);
    const meter = parseFloat(sea.style.getPropertyValue('--m')) || 0, landed = ov.classList.contains('land');
    P.rod.rotation.z = -0.95 - meter * 0.25 + Math.sin(t * 20) * 0.01 * meter; P.bob.position.y = 0.55 - meter * 0.12 + Math.sin(t * 9) * 0.02 * meter;
    if (landed) { landK = Math.min(1, landK + dt * 0.9); if (!splashed) { splashed = true; sparkBurst(S, new THREE.Vector3(0.9, 0.5, 0), { n: 24, cols: [0xDCE6E2, 0xAFC7D3, C.ivory], up: 2, speed: 2.2 }); }
      const k = landK; P.fish.position.set(lerp(0.9, 0.2, k), 0.6 + Math.sin(k * Math.PI) * 1.6 + k * 0.4, lerp(0.3, 0.4, k)); P.fish.rotation.set(0, Math.PI / 2, -0.6 + k * 1.4 + Math.sin(t * 18) * 0.15); P.tail.rotation.y = Math.sin(t * 22) * 0.5; P.bob.visible = false; }
  });
  return { dispose: () => S.dispose() };
}

/* ---------------- 6) 刺蝟過馬路：3D 馬路，玩具車來回，過關放下柵欄，鏡頭跟著刺蝟 ---------------- */
function viewCross(ov, info) {
  const v = ov.querySelector('.gmc-v'); if (!v) return null;
  const P = info.lad, N = P.length, LZ = 1.7;
  const S = makeStage(v, { cls: 'g3-cross', fov: 38 });
  S.scene.fog = new THREE.Fog(0x101412, 14, 30);
  const road = new THREE.Group(); S.scene.add(road);
  const zOf = k => k <= 0 ? 1.2 : k > N ? -(N * LZ) - 1.2 : -(k - 0.5) * LZ;
  road.add(mesh(new THREE.BoxGeometry(9, 0.2, 2.4), MAT.matte(0x55724F, 0.8), { p: [0, -0.1, 1.2] }));
  road.add(mesh(new THREE.BoxGeometry(9, 0.2, 2.4), MAT.matte(0x55724F, 0.8), { p: [0, -0.1, -(N * LZ) - 1.2] }));
  for (let i = 0; i < 9; i++) road.add(mesh(new THREE.BoxGeometry(0.5, 0.02, 0.5), MAT.matte(i % 2 ? C.cream : C.ink, 0.6), { p: [-4 + i, 0.01, -(N * LZ) - 0.5] }));
  const flag = new THREE.Group(); flag.position.set(2.6, 0, -(N * LZ) - 1.4); road.add(flag); flag.add(mesh(cyl(0.03, 0.03, 1.4, 12), MAT.brushed(), { p: [0, 0.7, 0] })); flag.add(mesh(roundedSlab(0.6, 0.36, 0.02, 0.04, 0.01), MAT.matte(C.gold, 0.4, 0.5), { p: [0.3, 1.2, 0] }));
  const lanes = []; const carCols = [C.rose, C.dusk, C.ochre, C.sage, C.clay, C.wine];
  for (let i = 0; i < N; i++) {
    const L = new THREE.Group(); L.position.z = -(i + 0.5) * LZ; road.add(L);
    L.add(mesh(new THREE.BoxGeometry(9, 0.16, LZ), MAT.matte(0x2E3236, 0.7), { p: [0, -0.08, 0] }));
    for (let k = -4; k <= 4; k++) L.add(mesh(new THREE.BoxGeometry(0.5, 0.012, 0.06), MAT.matte(C.cream, 0.6), { p: [k, 0.005, LZ / 2 - 0.02], cast: false }));
    const cars = [0, 1].map(k => { const c = createToyCarModel(carCols[(i * 2 + k) % carCols.length]); c.scale.setScalar(0.62); c.position.set(0, 0, (k ? 0.35 : -0.35)); c.rotation.y = i % 2 ? Math.PI : 0; c.userData.off = k * 4.5 + i * 1.3; L.add(c); return c; });
    const bar = new THREE.Group(); bar.position.set(0, 0, LZ / 2 - 0.12); bar.scale.x = 0.001; L.add(bar);
    bar.add(mesh(new THREE.BoxGeometry(8.6, 0.14, 0.1), TM({ roughness: 0.5, map: canvasTex(512, 32, (x, w, h) => { for (let s = 0; s < w; s += 32) { x.fillStyle = (s / 32) % 2 ? '#1B1D1C' : '#FFC93C'; x.beginPath(); x.moveTo(s, 0); x.lineTo(s + 32, 0); x.lineTo(s + 16, h); x.lineTo(s - 16, h); x.fill(); } }) }), { p: [0, 0.35, 0] }));
    for (const sx of [-4.2, 4.2]) bar.add(mesh(cyl(0.05, 0.05, 0.4, 12), MAT.brushed(), { p: [sx, 0.2, 0] }));
    const sign = new THREE.Group(); sign.position.set(1.75, 0, -0.1); sign.rotation.y = -0.35; L.add(sign);
    sign.add(mesh(cyl(0.025, 0.025, 0.7, 12), MAT.brushed(), { p: [0, 0.35, 0] }));
    sign.add(mesh(new THREE.PlaneGeometry(1.15, 0.36), TM({ map: labelTex(P[i].t), transparent: true, roughness: 0.5 }), { p: [0, 0.85, 0], cast: false }));
    const hitCar = createToyCarModel(C.ink); hitCar.scale.setScalar(0.7); hitCar.position.set(-7, 0, 0); hitCar.visible = false; L.add(hitCar);
    lanes.push({ L, cars, bar, hitCar, el: null, safeK: 0, boomK: 0, dir: i % 2 ? -1 : 1, sp: 2.6 + (i % 3) * 0.8 });
  }
  const laneEls = [...v.querySelectorAll('.gmc-ln')]; laneEls.forEach((el, i) => lanes[i] && (lanes[i].el = el));
  const hogM = createHedgehogModel({ car: false }); hogM.scale.setScalar(0.7); hogM.rotation.y = Math.PI / 2 - 0.25; S.scene.add(hogM);
  const hogEl = v.querySelector('.gmc-hog'), world = v.querySelector('.gmc-w');
  let cur = 0, from = 0, hopK = 1, splat = 0; const camT = new THREE.Vector3(), camP = new THREE.Vector3(3, 4.6, 6);
  S.tick((t, dt) => {
    const k = +(world?.dataset.k || 0); if (k !== cur) { from = cur; cur = k; hopK = 0; }
    hopK = Math.min(1, hopK + dt * 2.2); const z = lerp(zOf(from), zOf(cur), ease(hopK)); const hop = Math.sin(Math.min(1, hopK) * Math.PI) * 0.7;
    const crouch = hogEl.classList.contains('crouch'), yay = hogEl.classList.contains('yay'); if (hogEl.classList.contains('splat')) splat = Math.min(1, splat + dt * 6);
    hogM.position.set(-1.2, hop + (yay ? Math.abs(Math.sin(t * 8)) * 0.4 : 0), z); hogM.scale.set(0.7 * (1 + splat * 0.5), 0.7 * (crouch ? 0.86 + Math.sin(t * 18) * 0.03 : 1) * (1 - splat * 0.75), 0.7 * (1 + splat * 0.3));
    hogM.userData.update && !splat && hogM.userData.update(t, dt);
    lanes.forEach((ln, i) => { const safe = ln.el && ln.el.classList.contains('safe'), boom = ln.el && ln.el.classList.contains('boom');
      ln.safeK = safe ? Math.min(1, ln.safeK + dt * 2.5) : 0; ln.bar.scale.x = Math.max(0.001, back(ln.safeK));
      ln.cars.forEach(c => { if (!safe && !boom) { const x = ((t * ln.sp + c.userData.off) % 11) - 5.5; c.position.x = ln.dir * x; c.userData.wheels.forEach(w => w.rotation.z = -t * 8 * ln.dir); } c.position.y = safe ? 0 : Math.abs(Math.sin(t * 9 + c.userData.off)) * 0.015; });
      if (boom) { ln.boomK = Math.min(1, ln.boomK + dt * 2.4); ln.hitCar.visible = true; ln.hitCar.position.x = lerp(-7, -1.7, ease(ln.boomK)); ln.hitCar.userData.wheels.forEach(w => w.rotation.z = -t * 20); } });
    camT.set(0.2, 0.2, z - 1.8); camP.lerp(new THREE.Vector3(1.5, 4.2, z + 5.0), Math.min(1, dt * 3)); S.camera.position.copy(camP); S.camera.lookAt(camT);
    S.key.position.set(3.5, 7, z + 4); S.key.target.position.set(0, 0, z - 1);
  });
  return { dispose: () => S.dispose() };
}

/* ---------------- 7) 松鼠挖寶：3D 土堆對齊原本可以點的格子，挖到橡實或蛇 ---------------- */
function createSnake() {
  const g = new THREE.Group(); const skin = TM({ color: 0x6E5A86, roughness: 0.38, metalness: 0.02, clearcoat: 0.8, clearcoatRoughness: 0.15 });
  const pts = []; for (let i = 0; i <= 40; i++) { const u = i / 40, a = u * Math.PI * 3.2; pts.push([Math.cos(a) * (0.32 - u * 0.18), u * 0.42, Math.sin(a) * (0.32 - u * 0.18)]); }
  g.add(mesh(tube(pts, 0.085, 120, 16), skin));
  const head = new THREE.Group(); head.position.set(pts[40][0], 0.5, pts[40][2]); g.add(head);
  head.add(mesh(sphere(0.14, 32, 24), skin, { s: [1.2, 0.85, 1] }));
  for (const sx of [-1, 1]) { const e = bead(0.04); e.position.set(sx * 0.07, 0.07, 0.11); head.add(e); }
  head.add(mesh(new THREE.ConeGeometry(0.015, 0.12, 8), MAT.gloss(C.rose), { p: [0, -0.02, 0.2], r: [Math.PI / 2, 0, 0] }));
  g.userData.head = head; return g;
}
function viewMines(ov) {
  const gm = ov.querySelector('.gmm'), grid = gm && gm.querySelector('.gmm-g'); if (!grid) return null;
  const cells = [...grid.querySelectorAll('.gmm-c')];
  const S = makeStage(gm, { cls: 'g3-mines', fov: 30, before: gm.firstChild });
  S.camera.position.set(0, 7.5, 5.2); S.camera.lookAt(0, 0, 0.1);
  const ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  S.scene.add(mesh(new THREE.BoxGeometry(14, 0.4, 12), TM({ color: 0x4A3626, roughness: 0.92, metalness: 0 }), { p: [0, -0.2, 0], cast: false }));
  const M = cells.map(el => {
    const grp = new THREE.Group(); S.scene.add(grp);
    const mound = new THREE.Group(); grp.add(mound);
    mound.add(mesh(new THREE.SphereGeometry(0.5, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), TM({ color: 0x6E5038, roughness: 0.85 }), { s: [1, 0.55, 1] }));
    for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2 + 0.4; mound.add(mesh(new THREE.ConeGeometry(0.03, 0.18, 8), MAT.soft(C.moss), { p: [Math.cos(a) * 0.22, 0.24, Math.sin(a) * 0.22], r: [Math.sin(a) * 0.3, 0, -Math.cos(a) * 0.3] })); }
    const acorn = new THREE.Group(); acorn.visible = false; grp.add(acorn);
    acorn.add(mesh(lathe([[0, -0.2], [0.05, -0.18], [0.12, -0.08], [0.14, 0.04], [0.13, 0.1], [0, 0.1]], 40), TM({ color: 0xC69A5B, roughness: 0.3, metalness: 0.15, clearcoat: 1, clearcoatRoughness: 0.08, emissive: 0x6B4A1A, emissiveIntensity: 0.25 })));
    acorn.add(mesh(new THREE.SphereGeometry(0.15, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), MAT.matte(0x6B5240, 0.85), { p: [0, 0.07, 0], s: [1, 0.6, 1] }));
    acorn.add(mesh(cyl(0.015, 0.02, 0.08, 12), MAT.matte(0x4E3A2B, 0.8), { p: [0.01, 0.18, 0], r: [0, 0, -0.3] }));
    const snake = createSnake(); snake.visible = false; grp.add(snake);
    return { el, grp, mound, acorn, snake, k: 0, popped: false };
  });
  // 標題的松鼠換成 3D（第二個小攝影棚）
  const hdSvg = gm.querySelector('.gmm-sq'); let S2 = null;
  if (hdSvg) { hdSvg.classList.add('g3-hide'); S2 = makeStage(gm.querySelector('.gmm-hd'), { cls: 'g3-sq', fov: 26, shadow: false, before: hdSvg }); const sq = createSquirrelModel(); sq.userData.parts.mound.visible = false; S2.scene.add(sq); S2.camera.position.set(0.4, 1.3, 4.6); S2.camera.lookAt(-0.1, 0.95, 0); S2.tick((t, dt) => sq.userData.update(t, dt)); }
  S.tick((t, dt) => {
    M.forEach((m, i) => { const [x, y, w] = S.elXY(m.el); const q = S.toWorld(x, y + w * 0.12, ground); if (q) m.grp.position.copy(q); const sc = Math.max(0.4, Math.min(1.1, (w / S.W) * 3.6)); m.grp.scale.setScalar(sc);
      const cl = m.el.classList, dig = cl.contains('dig'), ok = cl.contains('ok'), bad = cl.contains('bad'), ghost = cl.contains('ghost');
      m.mound.rotation.z = dig ? Math.sin(t * 30) * 0.12 : 0; m.mound.position.y = dig ? Math.abs(Math.sin(t * 15)) * 0.05 : 0;
      if ((ok || bad) && !m.popped) { m.popped = true; sparkBurst(S, m.grp.position.clone().add(new THREE.Vector3(0, 0.3, 0)), { n: ok ? 18 : 14, cols: ok ? [C.gold, 0xF4E2B8, C.ivory] : [0x6E5A86, C.rose, C.ivory], speed: 1.6, size: 0.05 }); }
      if (ok || bad) { m.k = Math.min(1, m.k + dt * 2.4); m.mound.scale.set(1, Math.max(0.25, 1 - m.k * 0.75), 1); }
      if (ok) { m.acorn.visible = true; m.acorn.position.y = 0.2 + back(m.k) * 0.45 + Math.sin(t * 3 + i) * 0.04; m.acorn.rotation.y = t * 2.4; m.acorn.scale.setScalar(back(m.k)); }
      if (bad) { m.snake.visible = true; m.snake.scale.setScalar(back(m.k) * (ghost ? 0.85 : 1.1)); m.snake.position.y = 0.05; m.snake.rotation.y = Math.sin(t * 2 + i) * 0.4; m.snake.userData.head.rotation.x = Math.sin(t * 6 + i) * 0.2; m.snake.traverse(o => { if (o.material && !o.userData.ol && o.material.opacity !== undefined) { o.material.transparent = ghost; o.material.opacity = ghost ? 0.55 : 1; } }); }
    });
  });
  return { dispose() { S.dispose(); S2 && S2.dispose(); } };
}

/* ---------------- 8) 熊貓吹氣球：氣球大小、顏色、打氣、破掉、飛走全部跟著遊戲 ---------------- */
function viewPump(ov) {
  const el = ov.querySelector('.gmp'), ball = el && el.querySelector('.gmp-b'); if (!ball) return null;
  const S = makeStage(el, { cls: 'g3-pump', fov: 30 });
  const m = createPandaBalloonModel(); S.scene.add(m); const P = m.userData.parts; S.shadowCatcher(0, 20, 0.35);
  S.camera.position.set(0.3, 1.9, 7.6); S.camera.lookAt(0.05, 1.6, 0);
  const balMat = P.bal.children[0].material; let popped = 0, flyK = 0, burst = false, pumpK = 0;
  const pieces = new THREE.Group(); S.scene.add(pieces);
  const mo = new MutationObserver(() => { if (el.classList.contains('pmp')) pumpK = 1; }); mo.observe(el, { attributes: true, attributeFilter: ['class'] });
  S.tick((t, dt) => {
    m.userData.update(t, dt);
    const s = parseFloat(ball.style.getPropertyValue('--s')) || 0.6; const col = mute(hexOf(ball), 0.25); balMat.color.lerp(col, Math.min(1, dt * 4));
    const wob = ball.classList.contains('wob') ? Math.sin(t * 22) * 0.04 : 0; const k = 0.45 + s * 0.75;
    pumpK = Math.max(0, pumpK - dt * 2.6); P.handle.position.y = -Math.sin(pumpK * Math.PI) * 0.25; P.armR.position.y = 0.72 - Math.sin(pumpK * Math.PI) * 0.06;
    if (el.classList.contains('popd')) { if (!burst) { burst = true; P.bal.visible = false; sparkBurst(S, P.bal.position.clone(), { n: 30, cols: [col.getHex(), C.cream, C.gold], speed: 3.2, up: 0.8, g: 3 }); for (let i = 0; i < 10; i++) { const sh = mesh(new THREE.CircleGeometry(0.12 + Math.random() * 0.08, 5), TM({ color: col, roughness: 0.4, side: THREE.DoubleSide }), { cast: false }); sh.position.copy(P.bal.position); sh.userData.v = new THREE.Vector3((Math.random() - 0.5) * 4, Math.random() * 3, (Math.random() - 0.5) * 2); pieces.add(sh); } }
      popped += dt; P.head.rotation.x = -Math.min(0.35, popped * 2); pieces.children.forEach(p => { p.userData.v.y -= 6 * dt; p.position.addScaledVector(p.userData.v, dt); p.rotation.x += dt * 6; p.rotation.y += dt * 4; }); }
    else if (el.classList.contains('fly')) { flyK += dt * 0.5; P.bal.position.y = 2.25 + flyK * 3; P.bal.position.x = 0.1 + flyK * 0.8; }
    if (!burst) { P.bal.scale.set(k * (1 + wob), k * (1 - wob), k * (1 + wob)); }
  });
  return { dispose() { mo.disconnect(); S.dispose(); } };
}

/* ---------------- 9) 青蛙開飛機：3D 飛機位置跟著遊戲，爆炸／跳傘 ---------------- */
function createChute() {
  const g = new THREE.Group();
  const canopy = mesh(new THREE.SphereGeometry(0.8, 48, 16, 0, Math.PI * 2, 0, Math.PI / 2.6), TM({ color: C.ochre, roughness: 0.55, side: THREE.DoubleSide, map: canvasTex(512, 64, (x, w, h) => { for (let i = 0; i < 12; i++) { x.fillStyle = i % 2 ? '#FFB347' : '#FFF4DE'; x.fillRect(i * w / 12, 0, w / 12 + 1, h); } }) }), { p: [0, 1.25, 0] }); g.add(canopy);
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; g.add(mesh(tube([[Math.cos(a) * 0.62, 1.05, Math.sin(a) * 0.62], [0, 0.25, 0]], 0.006, 4, 4), MAT.matte(C.cream, 0.5), { cast: false })); }
  const frog = new THREE.Group(); g.add(frog); const skin = MAT.soft(C.sage);
  frog.add(mesh(sphere(0.22, 40, 28), skin, { s: [1, 0.9, 0.95] }));
  for (const sx of [-1, 1]) { frog.add(mesh(sphere(0.09, 24, 16), skin, { p: [sx * 0.11, 0.17, 0.05] })); const e = bead(0.05); e.position.set(sx * 0.11, 0.19, 0.12); frog.add(e); frog.add(mesh(capsule(0.04, 0.16), skin, { p: [sx * 0.17, -0.18, 0], r: [0, 0, sx * 0.4] })); }
  g.userData.frog = frog; return g;
}
function viewCrash(ov) {
  const sky = ov.querySelector('.gmf-sky'), plane = sky && sky.querySelector('.gmf-pl'); if (!plane) return null;
  const S = makeStage(sky, { cls: 'g3-crash', fov: 34, shadow: false, before: sky.querySelector('.gmf-hud') });
  S.camera.position.set(0, 0, 10); S.camera.lookAt(0, 0, 0); const pl = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  const fp = createFrogPlaneModel(); fp.scale.setScalar(0.55); S.scene.add(fp); const P = fp.userData.parts;
  const clouds = []; for (let i = 0; i < 7; i++) { const c = new THREE.Group(); for (let k = 0; k < 5; k++) c.add(mesh(sphere(0.35 + Math.random() * 0.25, 24, 16), MAT.matte(0xF1EEE7, 0.9, 0), { p: [k * 0.38 - 0.8, Math.sin(k) * 0.12, Math.random() * 0.2], cast: false })); c.position.set(-7 + i * 2.4, -3 + (i * 1.7) % 6, -3 - (i % 3) * 2); c.scale.setScalar(0.6 + (i % 3) * 0.3); clouds.push(c); S.scene.add(c); }
  const chute = createChute(); chute.visible = false; chute.scale.setScalar(0.7); S.scene.add(chute);
  const fire = mesh(sphere(0.6, 40, 28), TM({ color: 0xF2C27A, emissive: 0xE08A3A, emissiveIntensity: 1.6, roughness: 0.6, transparent: true, opacity: 0.9 }), { cast: false }); fire.visible = false; S.scene.add(fire);
  const debris = new THREE.Group(); S.scene.add(debris);
  let fin = null, fk = 0, last = null;
  S.tick((t, dt) => {
    const sp = parseFloat(getComputedStyle(sky).getPropertyValue('--sp')) || 1.2;
    clouds.forEach((c, i) => { if (!fin) c.position.x -= dt * sp * (0.6 + (i % 3) * 0.4); if (c.position.x < -9) c.position.x = 9; });
    const [x, y] = S.elXY(plane), q = S.toWorld(x, y, pl);
    if (!fin) { if (q) { fp.position.lerp(q, last ? Math.min(1, dt * 12) : 1); last = q; } const mm = getComputedStyle(plane).transform.match(/matrix\(([^,]+),([^,]+)/); fp.rotation.z = mm ? -Math.atan2(+mm[2], +mm[1]) : 0.2; fp.rotation.y = -0.35; fp.userData.update(t, dt); P.plane.position.y = 0; }
    if (!fin && sky.classList.contains('bust')) { fin = 'bust'; fp.visible = false; fire.visible = true; fire.position.copy(fp.position); for (let i = 0; i < 14; i++) { const d = mesh(new THREE.BoxGeometry(0.12 + Math.random() * 0.15, 0.05, 0.08), MAT.matte([C.clay, C.cream, C.gold, C.charcoal][i % 4], 0.5, 0.3), { cast: false }); d.position.copy(fp.position); d.userData.v = new THREE.Vector3((Math.random() - 0.5) * 6, Math.random() * 5, (Math.random() - 0.5) * 3); debris.add(d); } sparkBurst(S, fp.position.clone(), { n: 30, cols: [0xF2C27A, 0xE08A3A, C.ivory], speed: 3.4 }); chute.visible = true; chute.position.copy(fp.position); }
    if (!fin && sky.classList.contains('win')) { fin = 'win'; chute.visible = true; chute.position.copy(fp.position); P.frog.visible = false; }
    if (fin) { fk += dt; chute.position.y -= dt * 0.55; chute.position.x += Math.sin(fk * 1.4) * dt * 0.3; chute.rotation.z = Math.sin(fk * 1.6) * 0.15; chute.userData.frog.rotation.z = Math.sin(fk * 3) * 0.1;
      if (fin === 'bust') { fire.scale.setScalar(1 + fk * 3); fire.material.opacity = Math.max(0, 0.9 - fk * 1.2); fire.material.emissiveIntensity = Math.max(0, 1.6 - fk * 2); debris.children.forEach(d => { d.userData.v.y -= 7 * dt; d.position.addScaledVector(d.userData.v, dt); d.rotation.x += dt * 7; d.rotation.y += dt * 5; }); }
      else { fp.position.x += dt * 3; fp.position.y += dt * 1.4; fp.userData.update(t, dt); } }
  });
  return { dispose: () => S.dispose() };
}

const VIEWS = { rain: viewRain, slot: viewSlot, wheel: viewWheel, plinko: viewPlinko, fish: viewFish, cross: viewCross, mines: viewMines, pump: viewPump, crash: viewCrash };
// 給遊戲呼叫：在這個彩蛋畫面掛上 3D；失敗就回傳 null（遊戲繼續用原本的 2D）
let SLOW = false; // 這台裝置太慢：之後的彩蛋都直接用 2D
export function mount(mode, ov, info = {}) {
  if (SLOW) return null;
  try { const f = VIEWS[mode]; if (!f) return null; ONSLOW = null; const v = f(ov, info); if (!v) return null; ov.classList.add('g3-on', 'g3-' + mode);
    let gone = false; const off = () => { if (gone) return; gone = true; try { v.dispose(); } catch (e) {} ov.classList.remove('g3-on', 'g3-' + mode); ov.querySelectorAll('.g3-hide').forEach(x => x.classList.remove('g3-hide')); };
    ONSLOW = () => { SLOW = true; console.warn('3D 太慢，改用 2D'); off(); };
    return { dispose: off }; } catch (e) { console.warn('g3 mount', mode, e); return null; }
}
let ONSLOW = null;
export function supported() { try { const c = document.createElement('canvas'); return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl'))); } catch (e) { return false; } }
export { makeStage as _stage, createGiftBoxModel, createFishingModel, createSlotMachineModel, createWheelModel, createPlinkoModel, createRabbitModel, createHedgehogModel, createToyCarModel, createFrogPlaneModel, createSquirrelModel, createPandaBalloonModel };
