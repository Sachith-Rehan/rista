import * as THREE from 'three';
import { drawLabel } from './labels.js';

const TAU = Math.PI * 2;
const LABEL = { y0: 3.9, y1: 5.72, r: 1.064 };
export const FILL_Y = 6.3;
export const HEIGHT = 8.3;

// Outline traced from the 750 ml bottle photo: [radius, height], base centre to neck.
const OUTLINE = [
  [0, .36], [.3, .3], [.56, .1], [.72, .02], [.87, .1], [.99, .42], [1.055, .9], [1.065, 1.3], [1.01, 1.95],
  [.97, 2.6], [1.0, 3.2], [1.065, 3.62], [1.08, 3.8], [1.05, 3.88], [1.05, 4.5], [1.05, 5.1],
  [1.05, 5.74], [1.08, 5.82], [1.06, 6.02], [.97, 6.38], [.79, 6.85], [.58, 7.25], [.43, 7.5], [.39, 7.62], [.39, 7.95],
];
// The drinking-water bottle: straight sides with moulded rings.
const WATER = [
  [0, .36], [.3, .3], [.56, .1], [.72, .02], [.9, .06], [1.0, .3], [1.04, .7], [1.04, 1.6], [1.04, 2.6], [1.04, 3.5], [1.07, 3.8], [1.04, 3.88],
  [1.04, 4.5], [1.04, 5.1], [1.04, 5.74], [1.07, 5.82], [1.07, 6.05], [1.0, 6.5], [.84, 6.95], [.6, 7.3], [.44, 7.5], [.39, 7.62], [.39, 7.95],
];
const trace = (pts) => new THREE.CatmullRomCurve3(pts.map(([r, y]) => new THREE.Vector3(r, y, 0)), false, 'centripetal').getSpacedPoints(190);
const PROFILES = { soft: trace(OUTLINE), water: trace(WATER) };

const smooth = (a, b, x) => THREE.MathUtils.smoothstep(x, a, b);

// Moulded detail on top of the turned outline: five feet and the wavy grip.
function relief(r, y, th, shape) {
  if (shape === 'water') {
    const foot = (1 - smooth(.1, .8, y)) * Math.pow(.5 + .5 * Math.cos(5 * th), 3) * smooth(.12, .7, r);
    const rings = smooth(.8, 1.1, y) * (1 - smooth(3.4, 3.7, y));
    return r * (1 - .16 * foot) - .05 * rings * Math.pow(.5 + .5 * Math.cos(y * 12.6), 5);
  }
  const foot = 1 - smooth(.1, 1.15, y);
  const valley = Math.pow(.5 + .5 * Math.cos(5 * th), 3);
  r *= 1 - .24 * foot * valley * smooth(.12, .7, r);
  const zone = smooth(1.05, 1.5, y) * (1 - smooth(3.2, 3.6, y));
  const wave = Math.sin(y * 8.4 + .85 * Math.sin(3 * th));
  return r + .026 * zone * (Math.pow(.5 + .5 * wave, 2.2) * 2 - 1);
}

function surface(profile, inset, shape, segs = 112) {
  const pos = [], nor = [], uv = [], idx = [];
  const n = profile.length;
  const at = (i, th) => {
    const p = profile[THREE.MathUtils.clamp(i, 0, n - 1)];
    const r = Math.max(0, relief(p.x, p.y, th, shape) - inset * Math.min(1, p.x * 3));
    return new THREE.Vector3(Math.sin(th) * r, p.y + inset * (1 - smooth(.1, .5, p.y)), Math.cos(th) * r);
  };
  const a = new THREE.Vector3(), b = new THREE.Vector3();
  for (let i = 0; i < n; i++) for (let j = 0; j <= segs; j++) {
    const th = (j % segs) / segs * TAU, p = at(i, th);
    a.subVectors(at(i + 1, th), at(i - 1, th));
    b.subVectors(at(i, th + .012), at(i, th - .012));
    const nn = b.cross(a).normalize();
    if (nn.lengthSq() < .5) nn.set(0, -1, 0);
    pos.push(p.x, p.y, p.z); nor.push(nn.x, nn.y, nn.z); uv.push(j / segs, i / (n - 1));
    if (i < n - 1 && j < segs) {
      const k = i * (segs + 1) + j, m = k + segs + 1;
      idx.push(k, k + 1, m, k + 1, m + 1, m);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

export function capGeometry() {
  const pts = [[0, .56], [.36, .56], [.42, .54], [.45, .49], [.455, .1], [.47, .08], [.47, 0], [.4, 0]]
    .map(([r, y]) => new THREE.Vector2(r, y)).reverse();
  const g = new THREE.LatheGeometry(pts, 240);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {           // ridged grip
    const y = p.getY(i); if (y < .09 || y > .5) continue;
    const k = 1 + .022 * Math.sign(Math.sin(Math.atan2(p.getX(i), p.getZ(i)) * 60));
    p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k);
  }
  g.computeVertexNormals();
  return g;
}

// Geometry is identical for every flavour, so build it once.
const shared = {};
function geometry(shape) {
  if (shared[shape]) return shared[shape];
  const PROFILE = PROFILES[shape];
  const wet = PROFILE.filter((p) => p.y <= FILL_Y || p.y < 1);
  const topR = wet.at(-1).x - .03;
  return shared[shape] = {
    shell: surface(PROFILE, 0, shape),
    head: surface(PROFILE.filter((p) => p.y > FILL_Y - .04), .004, shape),
    liquid: surface(wet, .03, shape),
    top: new THREE.CircleGeometry(topR, 96).rotateX(-Math.PI / 2).translate(0, wet.at(-1).y, 0),
    label: new THREE.CylinderGeometry(LABEL.r, LABEL.r, LABEL.y1 - LABEL.y0, 160, 1, true)
      .translate(0, (LABEL.y0 + LABEL.y1) / 2, 0),
    cap: capGeometry().translate(0, 7.72, 0),
    ring: new THREE.TorusGeometry(.42, .045, 16, 96).rotateX(Math.PI / 2).translate(0, 7.62, 0),
    drop: new THREE.SphereGeometry(1, 8, 6),
  };
}

function droplets(geo, count, seed, shape) {
  const PROFILE = PROFILES[shape];
  let s = seed; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const mesh = new THREE.InstancedMesh(geo, new THREE.MeshPhysicalMaterial({
    color: '#ffffff', transparent: true, opacity: .34, roughness: .03, envMapIntensity: 2.2, depthWrite: false,
  }), count);
  const o = new THREE.Object3D(), n = new THREE.Vector3();
  for (let i = 0; i < count;) {
    const p = PROFILE[Math.floor(rnd() * PROFILE.length)];
    if (p.y < .5 || p.y > 7.3 || (p.y > LABEL.y0 - .06 && p.y < LABEL.y1 + .06)) continue;
    const th = rnd() * TAU, r = relief(p.x, p.y, th, shape), size = .009 + .032 * Math.pow(rnd(), 3.2);
    o.position.set(Math.sin(th) * r, p.y, Math.cos(th) * r);
    n.set(Math.sin(th), p.y > 6 ? .6 : 0, Math.cos(th)).add(o.position);
    o.lookAt(n);
    o.scale.set(size, size * (1 + rnd() * .5), size * .5);
    o.updateMatrix(); mesh.setMatrixAt(i++, o.matrix);
  }
  return mesh;
}

export function createBottle(f, { logo, anisotropy = 8 }) {
  const shape = f.shape ?? 'soft', g = geometry(shape), group = new THREE.Group();
  group.name = `rista-${f.id}`;
  const add = (name, geo, mat, order = 0) => {
    const m = new THREE.Mesh(geo, mat); m.name = name; m.renderOrder = order; group.add(m); return m;
  };

  const liquid = new THREE.MeshPhysicalMaterial({
    color: f.transmission === 1 ? '#ffffff' : f.liquid, roughness: .08, transmission: f.transmission,
    thickness: 1.6, ior: 1.33, attenuationColor: f.liquid, attenuationDistance: f.depth, envMapIntensity: .7,
  });
  add('liquid', g.liquid, liquid);
  add('liquid-top', g.top, liquid);

  const map = new THREE.CanvasTexture(drawLabel(f, logo));
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = anisotropy;
  map.wrapS = THREE.RepeatWrapping; map.offset.x = .5;   // artwork centre faces +Z
  add('label', g.label, new THREE.MeshPhysicalMaterial({
    map, roughness: .38, clearcoat: .55, clearcoatRoughness: .22, envMapIntensity: .75,
  }));

  add('cap', g.cap, new THREE.MeshPhysicalMaterial({ color: f.cap, roughness: .36, clearcoat: .3 }));
  const pet = f.tintedPet ?? '#ffffff';
  add('neck-ring', g.ring, new THREE.MeshPhysicalMaterial({
    color: pet, transparent: true, opacity: .5, roughness: .08 }), 1);
  add('headspace', g.head, new THREE.MeshPhysicalMaterial({
    color: pet, transparent: true, opacity: f.tintedPet ? .62 : .2, roughness: .06, side: THREE.DoubleSide, depthWrite: false }), 1);
  // Black + additive = nothing but reflections: the glossy plastic skin.
  add('gloss', g.shell, new THREE.MeshPhysicalMaterial({
    color: '#000000', roughness: .05, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, envMapIntensity: 1.15 }), 2);

  const wet = droplets(g.drop, 520, 4242, shape); wet.name = 'condensation'; wet.renderOrder = 3; group.add(wet);
  return group;
}
