// Label artwork, redrawn from the product photo. Two identical fronts per wrap, info panels between.
const W = 4096, H = 1088;

export const labelFonts = ['Luckiest Guy', 'Pacifico', 'Kaushan Script', 'Knewave', 'Anton', 'Chango'];

const rng = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;

function tint(logo, color) {
  const c = document.createElement('canvas'); c.width = logo.naturalWidth; c.height = logo.naturalHeight;
  const x = c.getContext('2d'); x.drawImage(logo, 0, 0);
  x.globalCompositeOperation = 'source-in'; x.fillStyle = color; x.fillRect(0, 0, c.width, c.height);
  return c;
}
function mark(x, logo, cx, cy, w, color, edge) {
  const h = w * logo.naturalHeight / logo.naturalWidth, L = cx - w / 2, T = cy - h / 2;
  if (edge) { const e = tint(logo, edge); for (let a = 0; a < 24; a++) x.drawImage(e, L + 9 * Math.cos(a * .262), T + 9 * Math.sin(a * .262), w, h); }
  x.drawImage(tint(logo, color), L, T, w, h);
}
function text(x, str, cx, cy, size, font, { fill = '#fff', stroke, lw = 20, drop, rot = 0, skew = 0, max = 1250 } = {}) {
  x.save(); x.translate(cx, cy); x.rotate(rot); x.transform(1, 0, skew, 1, 0, 0);
  x.font = `${size}px "${font}"`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
  const k = Math.min(1, max / x.measureText(str).width); x.scale(k, k);
  if (drop) { x.fillStyle = x.strokeStyle = drop; x.lineWidth = lw; for (let i = 14; i > 0; i -= 2) { x.strokeText(str, i, i); x.fillText(str, i, i); } }
  if (stroke) { x.strokeStyle = stroke; x.lineWidth = lw; x.strokeText(str, 0, 0); }
  x.fillStyle = fill; x.fillText(str, 0, 0); x.restore();
}
function grad(x, ...stops) {
  const g = x.createLinearGradient(0, 0, 0, H); stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s)); return g;
}
function slice(x, cx, cy, r, rot = 0) {
  x.save(); x.translate(cx, cy); x.rotate(rot);
  const disc = (rr, c) => { x.fillStyle = c; x.beginPath(); x.arc(0, 0, rr, 0, 7); x.fill(); };
  disc(r, '#ff8a00'); disc(r * .92, '#fff0c4'); 
  for (let i = 0; i < 10; i++) {
    x.save(); x.rotate(i * Math.PI / 5); x.fillStyle = i % 2 ? '#ff9a1a' : '#ff8c0d';
    x.beginPath(); x.moveTo(0, -r * .08); x.quadraticCurveTo(r * .3, -r * .6, r * .2, -r * .8);
    x.quadraticCurveTo(0, -r * .9, -r * .2, -r * .8); x.quadraticCurveTo(-r * .3, -r * .6, 0, -r * .08); x.fill(); x.restore();
  }
  x.restore();
}
function leaf(x, cx, cy, s, rot, c = '#2f9e3a', vein = '#8fdc7a') {
  x.save(); x.translate(cx, cy); x.rotate(rot); x.fillStyle = c;
  x.beginPath(); x.moveTo(-s, 0); x.quadraticCurveTo(-s * .1, -s * .75, s, 0); x.quadraticCurveTo(-s * .1, s * .75, -s, 0); x.fill();
  x.strokeStyle = vein; x.lineWidth = s * .05; x.beginPath(); x.moveTo(-s * .9, 0); x.lineTo(s * .8, 0); x.stroke(); x.restore();
}
function splash(x, cx, cy, s, color, seed) {
  const r = rng(seed); x.fillStyle = color; x.beginPath();
  const n = 13, p = Array.from({ length: n * 2 }, (_, i) => { const a = i / (n * 2) * Math.PI * 2, d = s * (i % 2 ? .5 + r() * .12 : .75 + r() * .5); return [cx + Math.cos(a) * d * 1.5, cy + Math.sin(a) * d * .72]; });
  p.forEach(([a, b], i) => { const [c, d] = p[(i + 1) % p.length]; const m = [(a + c) / 2, (b + d) / 2]; i ? x.quadraticCurveTo(a, b, ...m) : x.moveTo(...m); });
  x.closePath(); x.fill();
  for (let i = 0; i < 16; i++) { const a = r() * 6.3, d = s * (1.1 + r() * .5); x.beginPath(); x.arc(cx + Math.cos(a) * d * 1.4, cy + Math.sin(a) * d * .7, 6 + r() * 20, 0, 7); x.fill(); }
}

const BLUE = '#1b2f9c';
const art = {
  water: { bg: (x) => grad(x, '#0f2fb0', '#1746d6', '#0e2a9c'), front(x, c, logo) {
    x.strokeStyle = 'rgba(255,255,255,.16)'; x.lineWidth = 14;
    for (let k = 0; k < 5; k++) { x.beginPath(); for (let a = -1024; a <= 1024; a += 16) x.lineTo(c + a, 880 + k * 44 + 26 * Math.sin(a / 163 * 1 + k * .5)); x.stroke(); }
    mark(x, logo, c, 360, 900, '#fff');
    x.fillStyle = '#fff'; x.textAlign = 'center';
    x.font = '700 92px Inter,sans-serif'; x.fillText('Bottled Drinking Water', c, 700);
    x.font = '600 84px "Nirmala UI","Noto Sans Sinhala",sans-serif'; x.fillText('බෝතල් කළ පානීය ජලය', c, 815); } },
  orange: { bg: (x) => grad(x, '#e8301a', '#ff6a1a', '#e2331a'), front(x, c, logo) {
    splash(x, c + 40, 600, 480, '#ff9d1e', 77); splash(x, c + 40, 600, 330, '#ffb93f', 31);
    slice(x, c + 520, 790, 230, .2); slice(x, c - 560, 850, 170, .5); leaf(x, c + 380, 930, 120, -.5); leaf(x, c + 590, 520, 100, .7);
    mark(x, logo, c - 230, 235, 560, BLUE, '#fff');
    text(x, 'ORANGE', c, 610, 390, 'Luckiest Guy', { stroke: '#176b2c', lw: 34, drop: '#0d4a1d', rot: -.1, max: 1180 }); } },
  'cream-soda': { bg: () => '#43154f', front(x, c, logo) {
    x.save(); x.beginPath(); x.rect(c - 1024, 0, 2048, H); x.clip(); x.translate(c, 600); x.fillStyle = '#f0b63a';
    for (let i = 0; i < 40; i++) { const a = i * Math.PI / 20; x.beginPath(); x.moveTo(0, 0); x.lineTo(1500 * Math.cos(a), 1500 * Math.sin(a)); x.lineTo(1500 * Math.cos(a + .075), 1500 * Math.sin(a + .075)); x.fill(); }
    x.restore();
    mark(x, logo, c - 270, 205, 520, BLUE, '#fff');
    const o = { fill: '#ffe45c', stroke: '#2f0d3a', lw: 44, drop: '#2f0d3a', rot: -.07 };
    text(x, 'CREAM', c - 40, 510, 350, 'Luckiest Guy', o); text(x, 'SODA', c + 90, 820, 350, 'Luckiest Guy', o); } },
  cola: { bg: (x) => grad(x, '#d3141d', '#c10f18', '#9c0a12'), front(x, c, logo) {
    const r = rng(9); for (let i = 0; i < 70; i++) { x.strokeStyle = `rgba(255,255,255,${.08 + r() * .2})`; x.lineWidth = 5; x.beginPath(); x.arc(c - 900 + r() * 1800, H - Math.pow(r(), 2) * 900, 8 + r() * 38, 0, 7); x.stroke(); }
    mark(x, logo, c - 230, 230, 540, '#fff');
    text(x, 'Cola', c + 60, 610, 500, 'Pacifico', { drop: '#6d0509', rot: -.06 }); } },
  prite: { bg: (x) => grad(x, '#152a78', '#0c7a45', '#17a34c'), front(x, c, logo) {
    x.save(); x.translate(c, 640); x.rotate(-.1); x.fillStyle = '#075a2c'; x.beginPath(); x.moveTo(-660, -190); x.quadraticCurveTo(0, -330, 690, -210); x.quadraticCurveTo(560, 60, 610, 230); x.quadraticCurveTo(0, 330, -640, 230); x.quadraticCurveTo(-540, 0, -660, -190); x.fill(); x.strokeStyle = '#a6ec4b'; x.lineWidth = 12; x.stroke(); x.restore();
    leaf(x, c + 600, 370, 130, -.6, '#7fd53a', '#e2ffc0'); leaf(x, c + 700, 480, 95, .3, '#5cc134', '#e2ffc0');
    mark(x, logo, c - 300, 205, 520, '#fff');
    text(x, 'Prite', c, 635, 480, 'Kaushan Script', { drop: '#03361a', rot: -.08 }); } },
  rgb: { bg: (x) => grad(x, '#5a130c', '#8a2413', '#4a0f0a'), front(x, c, logo) {
    splash(x, c, 640, 460, '#b5421a', 51); splash(x, c, 640, 300, '#d0621f', 12);
    x.fillStyle = '#e8b56a'; x.strokeStyle = '#a8692a'; x.lineWidth = 8;                     // ginger root
    for (const [a, b, w, h, t] of [[330, 880, 190, 74, -.15], [480, 800, 110, 60, -1], [210, 930, 120, 56, .5], [560, 900, 110, 54, .5]]) { x.beginPath(); x.ellipse(c + a, b, w, h, t, 0, 7); x.fill(); x.stroke(); }
    leaf(x, c + 80, 330, 130, -.5); leaf(x, c + 250, 350, 105, .35, '#25832f');
    mark(x, logo, c - 330, 215, 500, '#fff');
    text(x, 'RGB', c, 640, 470, 'Knewave', { stroke: '#2a0704', lw: 40, drop: '#2a0704', rot: -.06 }); } },
  soda: { bg: (x) => grad(x, '#1a1c1f', '#08090a', '#15171a'), front(x, c, logo) {
    mark(x, logo, c - 270, 225, 520, '#fff');
    const t = document.createElement('canvas'); t.width = 1400; t.height = 700; const y = t.getContext('2d'), r = rng(5);
    for (let i = 0; i < 9000; i++) { const s = 2 + Math.pow(r(), 5) * 24, a = r() * 1400, b = r() * 700, g = y.createRadialGradient(a - s * .3, b - s * .3, 0, a, b, s); g.addColorStop(0, '#fff'); g.addColorStop(.6, '#c3ccd4'); g.addColorStop(1, '#59626b'); y.fillStyle = g; y.beginPath(); y.arc(a, b, s, 0, 7); y.fill(); }
    y.globalCompositeOperation = 'destination-in'; text(y, 'SODA', 700, 370, 560, 'Anton', { max: 1300 });
    x.drawImage(t, c - 700, 330); } },
  risto: { bg: (x) => grad(x, '#6b1a86', '#a3197c', '#7d1b80'), front(x, c, logo) {
    const r = rng(23), cs = ['#27a9e1', '#ff4f9a', '#ffc629', '#7ed348', '#ff6a2b'];
    for (let i = 0; i < 46; i++) { x.save(); x.translate(c - 900 + r() * 1800, 60 + r() * 850); x.rotate(r() * 6); x.fillStyle = cs[i % 5]; x.beginPath(); x.ellipse(0, 0, 34 + r() * 70, 18 + r() * 22, 0, 0, 7); x.fill(); x.restore(); }
    x.fillStyle = '#ffc629'; x.fillRect(c - 1024, H - 110, 2048, 110);
    mark(x, logo, c - 270, 205, 520, BLUE, '#fff');
    text(x, 'Risto', c, 610, 430, 'Chango', { stroke: '#4c0d5e', lw: 46, drop: '#4c0d5e', rot: -.08, max: 1180 }); } },
};

export function drawLabel(f, logo) {
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d'), a = art[f.id];
  x.fillStyle = a.bg(x); x.fillRect(0, 0, W, H);
  // Fronts at 0 (wrapped over the seam) and W/2.
  for (const cx of [0, W / 2, W]) { x.save(); x.beginPath(); x.rect(cx - W / 4, 0, W / 2, H); x.clip(); a.front(x, cx, logo); x.restore(); }
  for (const cx of [W / 4, W * 3 / 4]) {
    x.fillStyle = 'rgba(0,0,0,.42)'; x.beginPath(); x.roundRect(cx - 235, 190, 470, 700, 36); x.fill();
    mark(x, logo, cx, 310, 330, '#fff');
    x.fillStyle = '#fff'; x.textAlign = 'center';
    x.font = '600 50px "Nirmala UI","Noto Sans Sinhala",sans-serif'; x.fillText('රස මතක ගොඩක්', cx, 510);
    x.font = '700 38px Inter,sans-serif'; x.fillText('Sisilro Beverages', cx, 630); x.fillText('(Pvt) Ltd', cx, 680);
    x.font = '500 31px Inter,sans-serif'; x.fillText('Potawa, Godawela,', cx, 755); x.fillText('Omalpe, Sri Lanka', cx, 800);
  }
  return c;
}
