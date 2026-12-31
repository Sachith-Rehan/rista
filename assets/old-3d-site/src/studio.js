// Development only: renders every object to its own transparent stills, scroll frames and turntable frames.
import * as THREE from 'three';
import '@fontsource/luckiest-guy'; import '@fontsource/pacifico'; import '@fontsource/kaushan-script';
import '@fontsource/knewave'; import '@fontsource/anton'; import '@fontsource/chango';
import '@fontsource/inter/500.css'; import '@fontsource/inter/700.css';
import { flavours, water } from './flavours.js';
import { createBottle, HEIGHT } from './bottle.js';
import { labelFonts } from './labels.js';
import { studioEnvironment } from './light.js';
import { props } from './props.js';

const logo = new Image(); logo.src = '/rista-logo.png';
await Promise.all([...labelFonts.map((f) => document.fonts.load(`80px "${f}"`)), document.fonts.load('700 38px Inter'), document.fonts.load('500 31px Inter'), logo.decode()]);
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.toneMapping = THREE.NeutralToneMapping;
const scene = new THREE.Scene(); scene.background = new THREE.Color(); scene.environment = studioEnvironment(renderer);
const key = new THREE.DirectionalLight('#fff', 1.4); key.position.set(-5, 8, 9); scene.add(key);
const camera = new THREE.PerspectiveCamera(20, 1, .1, 200);

const made = new Map();
function object(id) {
  if (made.has(id)) return made.get(id);
  const f = [...flavours, water].find((v) => 'bottle-' + v.id === id), p = props.find((v) => v.id === id), pivot = new THREE.Group();
  // Coloured drinks are rendered solid so the cut-out keeps its full colour on any page background.
  const m = f ? createBottle({ ...f, transmission: f.transmission === 1 ? 1 : 0 }, { logo, anisotropy: 16 }) : p.make();
  if (f) m.position.y = -HEIGHT / 2; else m.rotation.set(...p.tilt);
  pivot.add(m); const o = { pivot, bottle: !!f, h: f ? 8.5 : 2.7, aspect: f ? .29 : 1, bg: f ? f.bg ?? '#1540c4' : '#fff0d6' }; made.set(id, o); return o;
}
const grab = document.createElement('canvas'), gx = grab.getContext('2d', { willReadFrequently: true });
function shoot(o, angle, h, w, bg) {
  scene.children.filter((c) => c.isGroup).forEach((c) => scene.remove(c)); scene.add(o.pivot); o.pivot.rotation.y = angle;
  const over = Math.min(2, 4096 / h); renderer.setSize(Math.round(w * over), Math.round(h * over), false);
  camera.aspect = w / h; camera.position.set(0, 0, o.h / 2 / Math.tan(THREE.MathUtils.degToRad(10))); camera.lookAt(0, 0, 0); camera.updateProjectionMatrix();
  grab.width = w; grab.height = h; gx.imageSmoothingQuality = 'high';
  const pass = (c) => { scene.background.set(c); renderer.render(scene, camera); gx.drawImage(renderer.domElement, 0, 0, w, h); return gx.getImageData(0, 0, w, h); };
  if (bg) { pass(bg); return grab; }
  // Shoot on black, then on white: the difference is the exact transparency, highlights included.
  const B = pass('#000'), W = pass('#fff'), b = B.data, q = W.data;
  for (let i = 0; i < b.length; i += 4) {
    const a = 255 - Math.min(q[i] - b[i], q[i + 1] - b[i + 1], q[i + 2] - b[i + 2]), k = a > 2 ? 255 / a : 0;
    b[i] *= k; b[i + 1] *= k; b[i + 2] *= k; b[i + 3] = a > 2 ? a : 0;
  }
  gx.putImageData(B, 0, 0); return grab;
}
const blob = (c, t, q) => new Promise((r) => c.toBlob(r, t, q));
const save = async (path, c, t, q) => { const r = await fetch('/__save?path=' + encodeURIComponent(path), { method: 'POST', body: await blob(c, t, q) }); if (!r.ok) throw new Error(await r.text()); };

window.studio = {
  ids: [...flavours.map((f) => 'bottle-' + f.id), 'bottle-water', ...props.map((p) => p.id)],
  async sheet(ids) { const s = document.getElementById('sheet'); s.replaceChildren(); for (const id of ids) { const o = object(id), i = new Image(); i.src = shoot(o, 0, 520, Math.round(520 * o.aspect)).toDataURL(); i.title = id; s.append(i); await i.decode(); } return ids.length; },
  async still(id) { const o = object(id), big = o.bottle ? 3000 : 1600; await save(`assets/images/${id}.png`, shoot(o, 0, big, Math.round(big * o.aspect)), 'image/png');
    const small = o.bottle ? 1300 : 640; await save(`public/img/${id}.webp`, shoot(o, 0, small, Math.round(small * o.aspect)), 'image/webp', .86); },
  async frames(id, n = 37) { const o = object(id); for (let i = 0; i < n; i++) await save(`public/frames/${id}/${String(i).padStart(2, '0')}.webp`, shoot(o, -(Math.PI / 2) + i / (n - 1) * Math.PI, 1300, 377), 'image/webp', .8); },
  async turntable(id, n = 120) { const o = object(id); for (let i = 0; i < n; i++) await save(`.render/${id}/${String(i).padStart(3, '0')}.jpg`, shoot(o, i / n * Math.PI * 2, 1080, 1080, o.bg), 'image/jpeg', .93); },
};
document.title = 'ready';
