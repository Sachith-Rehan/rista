// The flying objects. Every one is its own 3D model, about 2 units across, centred on the origin.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { capGeometry } from './bottle.js';

const rng = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;
const canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')); return c; };
const tex = (c, srgb = true) => { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const mix = (a, b, t) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString();
const wobble = (x, y, z, k) => Math.sin(x * k + 1.3 * Math.sin(y * k * .7)) * Math.sin(y * k * 1.1 + z) * Math.sin(z * k * .9 + x * 1.7);
const phys = (o) => new THREE.MeshPhysicalMaterial(o);
const skin = (side = THREE.FrontSide, i = 1.2) => phys({ color: '#000', roughness: .04, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, envMapIntensity: i, side });
const group = (...m) => { const g = new THREE.Group(); g.add(...m); return g; };
const displace = (geo, fn) => { const p = geo.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); fn(v); p.setXYZ(i, v.x, v.y, v.z); } geo.computeVertexNormals(); return geo; };

const pores = (n, seed, lo = 90) => tex(canvas(2048, 1024, (x) => { const r = rng(seed); x.fillStyle = '#b0b0b0'; x.fillRect(0, 0, 2048, 1024);
  for (let i = 0; i < n; i++) { const a = r() * 2048, b = r() * 1024, s = 3 + r() * 5, g = x.createRadialGradient(a, b, 0, a, b, s); g.addColorStop(0, `rgb(${lo},${lo},${lo})`); g.addColorStop(1, 'rgba(176,176,176,0)'); x.fillStyle = g; x.fillRect(a - s, b - s, s * 2, s * 2); } }), false);

function leafMesh(size = 1, bend = .35) {
  const g = new THREE.PlaneGeometry(2, 1, 60, 24), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), v = p.getY(i) * 2, u = (x + 1) / 2, w = .5 * Math.pow(Math.sin(Math.PI * Math.pow(u, .8)), .8) * (1 - .12 * u);
    p.setXYZ(i, x, v * w, -bend * x * x + .16 * Math.abs(v) + .025 * Math.sin(u * 40) * v * v); }
  g.computeVertexNormals(); g.scale(size, size, size);
  const map = tex(canvas(1024, 512, (x) => { const r = rng(3); const gr = x.createLinearGradient(0, 0, 1024, 0); gr.addColorStop(0, '#2c7d22'); gr.addColorStop(.6, '#3f9c2b'); gr.addColorStop(1, '#58b338'); x.fillStyle = gr; x.fillRect(0, 0, 1024, 512);
    for (let i = 0; i < 4000; i++) { x.fillStyle = `rgba(${r() > .5 ? '190,240,120' : '10,60,10'},.06)`; x.fillRect(r() * 1024, r() * 512, 10, 4); }
    x.strokeStyle = '#a9de7c'; x.lineWidth = 9; x.beginPath(); x.moveTo(0, 256); x.lineTo(1024, 256); x.stroke();
    x.lineWidth = 3.5; x.globalAlpha = .7; for (let i = 1; i < 15; i++) for (const s of [-1, 1]) { x.beginPath(); x.moveTo(i * 66, 256); x.quadraticCurveTo(i * 66 + 60, 256 + s * 110, i * 66 + 130, 256 + s * 256); x.stroke(); } }));
  return new THREE.Mesh(g, phys({ map, side: THREE.DoubleSide, roughness: .38, clearcoat: .5, clearcoatRoughness: .3, emissive: '#1d5a10', emissiveIntensity: .25 }));
}

function citrus({ rind, pith, pulp, light, dark }) {
  const face = canvas(2048, 2048, (x) => {
    const r = rng(17), R = 1024; x.translate(R, R);
    const disc = (k, c) => { x.fillStyle = c; x.beginPath(); x.arc(0, 0, R * k, 0, 7); x.fill(); };
    disc(1.42, rind); disc(.955, mix(rind, pith, .55)); disc(.93, pith);
    const n = 10, step = Math.PI * 2 / n;
    for (let i = 0; i < n; i++) {
      x.save(); x.rotate(i * step + (r() - .5) * .05); const h = step / 2 - .035, o = R * (.86 + r() * .015);
      x.beginPath(); x.moveTo(0, -R * .07); x.lineTo(Math.sin(h) * o * .93, -Math.cos(h) * o * .93); x.quadraticCurveTo(Math.sin(h * .92) * o * 1.01, -Math.cos(h * .92) * o * 1.01, Math.sin(h * .6) * o, -Math.cos(h * .6) * o);
      x.quadraticCurveTo(0, -o * 1.035, -Math.sin(h * .6) * o, -Math.cos(h * .6) * o); x.quadraticCurveTo(-Math.sin(h * .92) * o * 1.01, -Math.cos(h * .92) * o * 1.01, -Math.sin(h) * o * .93, -Math.cos(h) * o * .93); x.closePath(); x.clip();
      const g = x.createRadialGradient(0, 0, 0, 0, 0, o); g.addColorStop(0, light); g.addColorStop(.35, pulp); g.addColorStop(1, mix(pulp, dark, .45)); x.fillStyle = g; x.fillRect(-R, -R, R * 2, R * 2);
      for (let k = 0; k < 420; k++) {                       // juice sacs, all pointing at the core
        const a = (r() - .5) * step, d = R * (.1 + Math.sqrt(r()) * .8), L = R * (.05 + r() * .13), w = R * (.006 + r() * .012);
        x.save(); x.rotate(a); x.translate(0, -d); x.globalAlpha = .18 + r() * .34; x.fillStyle = r() > .5 ? light : dark;
        x.beginPath(); x.moveTo(0, L); x.quadraticCurveTo(w * 1.6, -L * .2, 0, -L * .5); x.quadraticCurveTo(-w * 1.6, -L * .2, 0, L); x.fill(); x.restore();
      }
      x.globalAlpha = .5; x.strokeStyle = light; x.lineWidth = 10; x.stroke(); x.restore();
    }
    disc(.06, mix(pith, pulp, .25));
  });
  const map = tex(face), bump = tex(face, false);
  const pts = [[0, -.13], [.93, -.13], [.985, -.1], [1, -.04], [1, .04], [.985, .1], [.93, .13], [0, .13]].map(([a, b]) => new THREE.Vector2(a, b));
  const g = new THREE.LatheGeometry(pts, 160), p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, .5 + p.getX(i) / 2, .5 + p.getZ(i) / 2);
  g.computeVertexNormals(); g.rotateX(Math.PI / 2);
  return new THREE.Mesh(g, phys({ map, bumpMap: bump, bumpScale: 1.4, emissiveMap: map, emissive: '#fff', emissiveIntensity: .28, roughness: .24, clearcoat: .8, clearcoatRoughness: .12, envMapIntensity: .8 }));
}

function wholeOrange() {
  const body = new THREE.Mesh(displace(new THREE.SphereGeometry(1, 128, 96), (v) => { const top = Math.max(0, v.y); v.y *= .94; v.y -= .1 * Math.exp(-(v.x * v.x + v.z * v.z) * 14) * (top > 0 ? 1 : -1); }),
    phys({ color: '#ff8411', bumpMap: pores(9000, 5), bumpScale: 2.2, roughness: .42, clearcoat: .45, clearcoatRoughness: .3, emissive: '#ff5a00', emissiveIntensity: .12 }));
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(.05, .09, .12, 10), phys({ color: '#4d6b25', roughness: .8 })); stem.position.y = .88;
  const leaf = leafMesh(.5, .3); leaf.position.set(.42, 1.0, .12); leaf.rotation.set(-1.0, .1, .32);
  return group(body, stem, leaf);
}

function iceCube(seed) {
  const g = displace(new RoundedBoxGeometry(1.6, 1.5, 1.6, 14, .2), (v) => { const k = 1 + .045 * wobble(v.x + seed, v.y, v.z, 2.1) + .018 * wobble(v.x, v.y + seed, v.z, 5.5); v.multiplyScalar(k); });
  const core = displace(new THREE.IcosahedronGeometry(.62, 24), (v) => v.multiplyScalar(1 + .3 * wobble(v.x + seed, v.y, v.z, 5)));
  const a = new THREE.Mesh(g, skin(THREE.BackSide, .9)), b = new THREE.Mesh(core, phys({ color: '#fff', transparent: true, opacity: .16, roughness: .5, depthWrite: false })),
    c = new THREE.Mesh(g, phys({ color: '#d9eefb', transparent: true, opacity: .3, roughness: .12, depthWrite: false })), d = new THREE.Mesh(g, skin(THREE.FrontSide, 1.25));
  [a, b, c, d].forEach((m, i) => { m.renderOrder = i; }); return group(a, b, c, d);
}

function gingerRoot() {
  const hi = new THREE.Color('#e6bd84'), lo = new THREE.Color('#a56c36'), cut = new THREE.Color('#f3d98a'), c = new THREE.Color(), root = new THREE.Group();
  const mat = phys({ vertexColors: true, roughness: .58, clearcoat: .2, clearcoatRoughness: .45, bumpMap: pores(5000, 8, 120), bumpScale: 1.2 });
  // Knuckles: overlapping knobbly lobes ringed with growth scars. [x, y, z, length, thickness, angle, sliced end]
  for (const [x, y, z, len, th, rot, slice] of [[-.42, -.06, 0, .5, .3, .12], [.12, .02, .02, .5, .33, -.05], [.62, .08, 0, .42, .27, .2, 1], [-.36, .36, .04, .4, .21, 1.35], [.3, .42, -.04, .42, .2, 1.05], [.1, -.36, .1, .34, .19, -1.2], [-.82, -.22, .02, .3, .19, .8], [-.52, .68, .06, .22, .15, 2.0]]) {
    const g = new THREE.SphereGeometry(1, 96, 64); g.rotateZ(Math.PI / 2); const col = [], p = g.attributes.position;
    for (let k = 0; k < p.count; k++) {
      let u = p.getX(k), v = p.getY(k), w = p.getZ(k); const ring = Math.pow(.5 + .5 * Math.cos(u * 15 + x * 9 + .5 * v), 10), n = wobble(u + x * 5, v + y * 5, w, 3.2);
      const fat = 1 + .13 * n - .06 * ring, blunt = Math.sign(u) * Math.pow(Math.abs(u), .82), end = slice && u > .72;
      p.setXYZ(k, (end ? .78 : blunt) * len, v * th * fat, w * th * fat);
      c.copy(hi).lerp(lo, Math.min(1, .65 * ring + .3 * Math.max(0, -n) + .12)); if (end) c.copy(cut); col.push(c.r, c.g, c.b);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); g.rotateZ(rot); g.translate(x, y, z); root.add(new THREE.Mesh(g, mat));
  }
  root.position.set(0, -.12, 0); return group(root);
}

function swirlCandy() {
  const map = tex(canvas(1024, 1024, (x) => { x.fillStyle = '#fff3c4'; x.fillRect(0, 0, 1024, 1024); x.translate(512, 512);
    for (let k = 0; k < 7; k++) { x.save(); x.rotate(k * Math.PI * 2 / 7); x.fillStyle = k % 2 ? '#8a2fb0' : '#ffb400'; x.beginPath(); x.moveTo(0, 0); for (let t = 0; t <= 1; t += .02) x.lineTo(Math.cos(t * 2.4) * t * 760, Math.sin(t * 2.4) * t * 760); for (let t = 1; t >= 0; t -= .02) x.lineTo(Math.cos(t * 2.4 + .46) * t * 760, Math.sin(t * 2.4 + .46) * t * 760); x.fill(); x.restore(); } }));
  const pts = []; for (let i = 0; i <= 40; i++) { const a = -Math.PI / 2 + i / 40 * Math.PI; pts.push(new THREE.Vector2(Math.max(0, .72 * Math.pow(Math.max(0, Math.cos(a)), .55) + .28 * Math.cos(a)), .3 * Math.sin(a))); }
  const g = new THREE.LatheGeometry(pts, 128), p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, .5 + p.getX(i) / 2, .5 + p.getZ(i) / 2); g.computeVertexNormals(); g.rotateX(Math.PI / 2);
  return new THREE.Mesh(g, phys({ map, roughness: .16, clearcoat: 1, clearcoatRoughness: .05 }));
}

const sprinkle = (color) => new THREE.Mesh(new THREE.CapsuleGeometry(.36, 1.2, 24, 48), phys({ color, roughness: .2, clearcoat: 1, clearcoatRoughness: .08 }));
const cap = (color) => { const g = capGeometry(); g.translate(0, -.28, 0).scale(1.9, 1.9, 1.9); return new THREE.Mesh(g, phys({ color, roughness: .34, clearcoat: .4, side: THREE.DoubleSide })); };
const bubble = () => { const g = new THREE.SphereGeometry(.95, 96, 64); const a = new THREE.Mesh(g, skin(THREE.BackSide, .8)), b = new THREE.Mesh(g, phys({ color: '#eaf6ff', transparent: true, opacity: .12, roughness: .05, depthWrite: false })), c = new THREE.Mesh(g, skin(THREE.FrontSide, 1.3)); [a, b, c].forEach((m, i) => { m.renderOrder = i; }); return group(a, b, c); };

// `tilt` is the flattering resting pose used for the still image.
export const props = [
  { id: 'orange', make: wholeOrange, tilt: [.3, .3, -.15] },
  { id: 'orange-slice', make: () => citrus({ rind: '#ff8a10', pith: '#fff0cc', pulp: '#ff8d12', light: '#ffc14d', dark: '#f26400' }), tilt: [-.45, .55, .2] },
  { id: 'lime-slice', make: () => citrus({ rind: '#3d9c1f', pith: '#f1fbd2', pulp: '#a5d63a', light: '#e2f58e', dark: '#6fae1c' }), tilt: [-.4, -.55, 0] },
  { id: 'leaf', make: () => leafMesh(1), tilt: [-.35, .35, .3] },
  { id: 'ice', make: () => iceCube(1), tilt: [.55, .7, .15] },
  { id: 'ginger', make: gingerRoot, tilt: [.2, .35, .1] },
  { id: 'swirl-candy', make: swirlCandy, tilt: [-.3, .5, 0] },
  { id: 'sprinkle-blue', make: () => sprinkle('#27a9e1'), tilt: [.3, .3, .9] },
  { id: 'sprinkle-yellow', make: () => sprinkle('#ffc629'), tilt: [.4, 0, -.6] },
  { id: 'sprinkle-purple', make: () => sprinkle('#7d1b9c'), tilt: [.2, .4, .3] },
  { id: 'cap-blue', make: () => cap('#1f35b5'), tilt: [.65, .3, .35] },
  { id: 'cap-red', make: () => cap('#d8181f'), tilt: [.6, -.2, -.4] },
  { id: 'bubble', make: bubble, tilt: [0, 0, 0] },
];
