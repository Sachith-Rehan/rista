import { useCallback, useEffect, useRef, useState } from 'react';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { contact, scenes } from './content.js';
import Hero from './Hero.jsx';
import Story, { sceneTop } from './Story.jsx';
import About from './About.jsx';
import Stock from './Stock.jsx';
import Footer from './Footer.jsx';

gsap.registerPlugin(ScrollTrigger);   // every scroll scene on the page depends on this

// Scroll scenes are taller than the screen; menu links land where the scene has finished arriving.
const settle = (h) => { const el = document.querySelector(h); return el.offsetTop + (el.offsetHeight - innerHeight) * (matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : +(el.dataset.stop ?? 0)); };

const place = (h) => h === '#flavours' ? sceneTop(0) : h === '#water' ? sceneTop(7) : h === '#about' || h === '#stock' ? settle(h) : 0;

// Menu links on touch screens: the page glides there, and a finger on the screen stops it.
function glide(y) {
  const from = scrollY, t0 = performance.now(), stop = new AbortController(); let on = true;
  addEventListener('touchstart', () => { on = false; stop.abort(); }, { passive: true, signal: stop.signal });
  const step = (t) => { if (!on) return; const p = Math.min(1, Math.max(0, (t - t0) / 1300)); scrollTo(0, from + (y - from) * (1 - (1 - p) ** 4)); p < 1 ? requestAnimationFrame(step) : stop.abort(); };
  requestAnimationFrame(step);
}

// Remembers the scene and how far through it the visitor is, so turning a phone or resizing the window keeps their place.
function keepPlace(move) {
  const parts = ['flavours', 'about', 'stock'].map((id) => document.getElementById(id)), touch = matchMedia('(pointer: coarse)').matches;
  let w = innerWidth, h = innerHeight, el, part;
  const mark = () => {
    if (innerWidth !== w) return;
    el = parts.findLast((p) => p.offsetTop <= scrollY); if (!el) { part = scrollY / innerHeight; return; }
    const y = scrollY - el.offsetTop, run = el.offsetHeight - innerHeight; part = y <= run ? y / run : 1 + (y - run) / innerHeight;
  };
  const fit = () => {
    if (innerWidth === w && (touch || innerHeight === h)) return;      // a phone's address bar sliding away is not a resize
    w = innerWidth; h = innerHeight; const run = el ? el.offsetHeight - h : 0;
    move(!el ? part * h : el.offsetTop + (part <= 1 ? part * run : run + (part - 1) * h));
  };
  mark(); addEventListener('scroll', mark, { passive: true }); addEventListener('resize', fit);
  return () => { removeEventListener('scroll', mark); removeEventListener('resize', fit); };
}

export default function App() {
  const [at, setAt] = useState(0), [past, setPast] = useState(false), [intro, setIntro] = useState(true), lenis = useRef(null), [menu, setMenu] = useState(false);
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const to = useCallback((y) => lenis.current ? lenis.current.scrollTo(y, { duration: 1.6 }) : calm ? scrollTo(0, y) : glide(y), []);
  const go = useCallback((i) => to(sceneTop(i)), [to]);
  const jump = (e) => { e.preventDefault(); setMenu(false); to(place(e.currentTarget.hash)); };

  useEffect(() => {
    let tick;
    if (!calm && !matchMedia('(pointer: coarse)').matches) {   // phones already scroll smoothly by themselves; a library on top only gets in the way
      const l = lenis.current = new Lenis({ lerp: .11 }); l.on('scroll', ScrollTrigger.update); tick = (t) => l.raf(t * 1000); gsap.ticker.add(tick); gsap.ticker.lagSmoothing(0); }
    const story = document.getElementById('flavours'), check = () => { setPast(scrollY > story.offsetTop + story.offsetHeight - innerHeight + 4); setIntro(scrollY < story.offsetTop + innerHeight * .1); };
    check(); addEventListener('scroll', check, { passive: true });
    const snap = (y) => { const l = lenis.current; if (l) { l.resize(); l.scrollTo(y, { immediate: true, force: true }); } else scrollTo(0, y); };
    const drop = keepPlace(snap);
    const open = location.hash && performance.getEntriesByType('navigation')[0]?.type === 'navigate' ? requestAnimationFrame(() => snap(place(location.hash))) : 0;   // links such as /#about open at that scene
    return () => { cancelAnimationFrame(open); drop(); removeEventListener('scroll', check); if (tick) gsap.ticker.remove(tick); lenis.current?.destroy(); lenis.current = null; };
  }, []);

  useEffect(() => { document.documentElement.style.overflow = menu ? 'hidden' : ''; }, [menu]);
  useEffect(() => { const esc = (e) => e.key === 'Escape' && setMenu(false); addEventListener('keydown', esc); return () => removeEventListener('keydown', esc); }, []);

  const glow = past ? '#ffb04a' : scenes[at].glow;
  return (<>
    <a className="skip" href="#about">Skip past the flavours</a>
    <header className={`bar${past ? ' solid' : ''}${menu ? ' open' : ''}`} style={{ '--glow': glow }}>
      <a className="logo" href="#top" aria-label="Rista, back to top" onClick={jump} />
      <nav id="menu" aria-label="Main"><a href="#flavours" onClick={jump}>Flavours</a><a href="#water" onClick={jump}>Water</a><a href="#about" onClick={jump}>About us</a><a href="#stock" onClick={jump}>Stock Rista</a></nav>
      <a className="cta" href={`tel:${contact.hotline.tel}`}><span className="wide">Call {contact.hotline.label}</span><span className="narrow">Call us</span></a>
      <button className="burger" aria-label={menu ? 'Close menu' : 'Open menu'} aria-expanded={menu} aria-controls="menu" onClick={() => setMenu(!menu)}><i /><i /></button>
    </header>
    <main id="top">
      <Hero />
      <Story onScene={setAt} />
      <div className={past || intro ? 'levels off' : 'levels'} role="group" aria-label="Jump to a drink">
        {scenes.map((v, i) => <button key={v.id} aria-label={v.name} aria-current={i === at} tabIndex={past || intro ? -1 : 0} style={{ '--glow': v.glow }} onClick={() => go(i)}><img src={`/scenes/cut-${v.id}.webp`} alt="" /></button>)}
      </div>
      <About />
      <Stock />
    </main>
    <Footer jump={jump} />
  </>);
}
