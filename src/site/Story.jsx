import { memo, useEffect, useRef, useState } from 'react';
import { hero, scenes } from './content.js';
import { createStage } from './stage.js';

const N = scenes.length, HOLD = .42;           // share of each step where a flavour rests before the next pour
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const travel = (el) => el.offsetHeight - el.firstElementChild.offsetHeight;   // how far a pinned scene scrolls; unlike innerHeight, steady while a phone's address bar slides
export const sceneTop = (i) => { const el = document.getElementById('flavours'); return el.offsetTop + Math.max(i ? 0 : innerHeight * .34, travel(el) * ((i + (i ? .04 : 0)) / (N - .7))); };   // the first scene shows once the opening photo has dissolved

export default memo(function Story({ onScene }) {
  const root = useRef(null), canvas = useRef(null), caps = useRef([]), veil = useRef(null), [flat, setFlat] = useState(false);

  useEffect(() => {
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches, touch = matchMedia('(pointer: coarse)').matches;
    let stage = null; try { stage = createStage(canvas.current, { still }); } catch (e) { console.error(e); }
    let raf, seen = true, shown = -1, pos = 0, last = 0, drawn = 0; const mouse = [.5, .5], aim = [.5, .5];
    const place = () => clamp((scrollY - root.current.offsetTop) / travel(root.current)) * (N - .7);
    const frame = (now) => {
      raf = requestAnimationFrame(frame); if (!seen) return;
      const dt = Math.min(100, now - last); last = now;
      if (drawn > 20 && !still && scrollY < root.current.offsetTop * .9) return;   // the opening photo still covers everything
      const goal = place(); pos = still ? goal : pos + (goal - pos) * (1 - Math.exp(-dt / (touch ? 70 : 110)));   // same feel at 30, 60 or 120 frames a second
      if (Math.abs(goal - pos) < .0004) pos = goal;
      mouse[0] += (aim[0] - mouse[0]) * .05; mouse[1] += (aim[1] - mouse[1]) * .05;
      const base = Math.min(N - 1, Math.floor(pos)), raw = base < N - 1 ? clamp((pos - base - HOLD) / (1 - HOLD)) : 0;
      const pour = still ? (raw > .5 ? 1 : 0) : raw * raw * (3 - 2 * raw);
      const ease = clamp((pos - .22) * 7); if (stage?.draw(pos, pour, mouse.map((m) => .5 + (m - .5) * ease), now)) drawn++;   // hold still while the opening photo lands on this bottle
      const cur = pour > .5 ? base + 1 : base;
      caps.current.forEach((el, i) => { const o = clamp((.40 - Math.abs(pos - i)) * 8); if (!o && el.style.visibility === 'hidden') return; el.style.opacity = o; el.style.visibility = o ? 'visible' : 'hidden'; el.style.transform = still ? '' : `translateY(${(i - pos) * 90}px)`; });
      if (cur !== shown) { shown = cur; onScene(cur); }
    };
    if (stage) stage.ready().then(() => { veil.current.classList.add('gone'); }); else { setFlat(true); veil.current.classList.add('gone'); }
    raf = requestAnimationFrame(frame);
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; }); io.observe(root.current);
    const area = () => `${canvas.current?.clientWidth}x${canvas.current?.clientHeight}`; let was = area(); const fit = () => { if (area() === was) return; was = area(); stage?.resize(); };   // a sliding address bar leaves the picture's size alone
    const move = (e) => { if (e.pointerType === 'mouse') { aim[0] = e.clientX / innerWidth; aim[1] = e.clientY / innerHeight; } };
    addEventListener('resize', fit); addEventListener('pointermove', move, { passive: true });
    return () => { cancelAnimationFrame(raf); io.disconnect(); removeEventListener('resize', fit); removeEventListener('pointermove', move); };
  }, []);

  return (
    <section id="flavours" className="story" ref={root} style={{ height: `${N * 125}svh` }} aria-label="Rista flavours">
      <div className="stage">
        {flat ? <img className="flat" src="/scenes/family.webp" alt={hero.alt} /> : <canvas ref={canvas} aria-hidden="true" />}
        {scenes.map((s, i) => (
          <div key={s.id} className="caption" ref={(e) => { caps.current[i] = e; }} style={{ '--glow': s.glow }}>
            <h2>{s.name}</h2><p>{s.line}</p>
          </div>))}
        <div className="veil" ref={veil}><span className="logo" /></div>
      </div>
    </section>);
});
