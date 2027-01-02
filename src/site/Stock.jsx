import { memo, useEffect, useRef } from 'react';
import gsap from 'gsap';
import { contact, stock } from './content.js';

// The hand's route across the glass, as fractions of the door: broad sweeps, like wiping a window.
const ROUTE = [[-.05, .2], [.3, .1], [.7, .13], [1.05, .22], [.72, .34], [.3, .36], [-.05, .45], [.32, .52], [.75, .5], [1.05, .62], [.7, .72], [.3, .72], [-.05, .84], [.35, .9], [1.05, .93]];

// A cold fridge door: scrolling wipes the fog away, and so does the visitor's own hand.
function useFog(door, canvas) {
  useEffect(() => {
    const c = canvas.current, x = c.getContext('2d'), img = new Image(); img.src = '/scenes/fridge-fog.webp';
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { c.style.display = 'none'; return; }
    let W, H, done = 0, last = null, live = true;
    const cover = () => {                                   // breathe a full coat of fog back on
      const r = Math.min(devicePixelRatio, 1.5); W = c.width = Math.round(c.clientWidth * r); H = c.height = Math.round(c.clientHeight * r); done = 0;
      const k = Math.max(W / img.naturalWidth, H / img.naturalHeight), w = img.naturalWidth * k, h = img.naturalHeight * k; x.globalCompositeOperation = 'source-over'; x.drawImage(img, (W - w) / 2, 0, w, h);
    };
    const wipe = (ax, ay, bx, by, R) => {
      x.globalCompositeOperation = 'destination-out'; const d = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.ceil(d / (R * .16)));
      for (let i = 1; i <= n; i++) { const px = ax + (bx - ax) * i / n, py = ay + (by - ay) * i / n, g = x.createRadialGradient(px, py, R * .25, px, py, R); g.addColorStop(0, 'rgba(0,0,0,.55)'); g.addColorStop(.72, 'rgba(0,0,0,.28)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(px - R, py - R, R * 2, R * 2); }
    };
    const at = (t) => { const s = Math.min(ROUTE.length - 1.0001, Math.max(0, t * (ROUTE.length - 1))), i = Math.floor(s), f = s - i, e = f * f * (3 - 2 * f), [a, b] = [ROUTE[i], ROUTE[i + 1]]; return [(a[0] + (b[0] - a[0]) * f) * W, (a[1] + (b[1] - a[1]) * e) * H]; };
    const sweep = (t) => { if (!W) return; while (done < t) { const n = Math.min(t, done + .006), [ax, ay] = at(done), [bx, by] = at(n); wipe(ax, ay, bx, by, Math.max(W * .15, H * .13)); done = n; } };
    const move = (e) => { const b = c.getBoundingClientRect(), px = (e.clientX - b.left) * W / b.width, py = (e.clientY - b.top) * H / b.height; if (last && W) wipe(last[0], last[1], px, py, H * .085); last = [px, py]; };
    const leave = () => { last = null; };
    const ctx = gsap.context(() => {
      const st = { trigger: '.stock', start: 'top 25%', end: 'bottom 118%' };
      img.decode().then(() => { if (!live) return; cover(); ctx.add(() => gsap.to({ v: 0 }, { v: 1, ease: 'none', scrollTrigger: { ...st, scrub: .5 }, onUpdate() { sweep(this.targets()[0].v); } })); }).catch(() => { c.style.display = 'none'; });
      gsap.fromTo('.stock-copy > :not(.needs), .needs li', { opacity: 0, y: 28 }, { opacity: 1, y: 0, clearProps: 'transform', duration: .7, ease: 'power3.out', stagger: .08, scrollTrigger: { trigger: '.stock', start: 'top 45%' } });
    });
    const io = new IntersectionObserver(([e]) => { if (!e.isIntersecting && done > .2 && scrollY < door.current.closest('.stock').offsetTop) cover(); }); io.observe(door.current);
    let w0 = innerWidth; const fit = () => { if (innerWidth === w0 || !W) return; w0 = innerWidth; const t = done; cover(); sweep(t); };
    c.addEventListener('pointermove', move); c.addEventListener('pointerleave', leave); c.addEventListener('pointerdown', leave); addEventListener('resize', fit);
    return () => { live = false; ctx.revert(); io.disconnect(); removeEventListener('resize', fit); c.removeEventListener('pointermove', move); c.removeEventListener('pointerleave', leave); c.removeEventListener('pointerdown', leave); };
  }, []);
}

export default memo(function Stock() {
  const door = useRef(null), fog = useRef(null); useFog(door, fog);
  return (
    <section id="stock" className="stock" data-stop=".7">
      <div className="stock-stage">
        <div className="stock-copy">
          <h2>{stock.title}</h2>
          <p>{stock.lead}</p>
          <ul className="needs">{stock.needs.map(([a, b]) => <li key={a}><strong>{a}</strong><span>{b}</span></li>)}</ul>
          <a className="cta big" style={{ '--glow': '#ffb04a' }} href={`tel:${contact.hotline.tel}`}>Call {contact.hotline.label}</a>
        </div>
        <div className="door" ref={door}>
          <img src="/scenes/fridge.webp" width="1800" height="1940" alt="A fridge stocked with every Rista soft drink" loading="lazy" />
          <canvas ref={fog} aria-hidden="true" />
        </div>
      </div>
    </section>);
});
