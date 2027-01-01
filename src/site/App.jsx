import { useCallback, useEffect, useRef, useState } from 'react';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { contact, scenes } from './content.js';
import Hero from './Hero.jsx';
import Story, { sceneTop } from './Story.jsx';
import Lineup from './Lineup.jsx';
import About from './About.jsx';
import Stock from './Stock.jsx';
import Footer from './Footer.jsx';

// Scroll scenes are taller than the screen; menu links land where the scene has finished arriving.
const settle = (h) => { const el = document.querySelector(h); return el.offsetTop + (el.offsetHeight - innerHeight) * (matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : +(el.dataset.stop ?? 0)); };

export default function App() {
  const [at, setAt] = useState(0), [past, setPast] = useState(false), [intro, setIntro] = useState(true), lenis = useRef(null);
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const to = useCallback((target) => lenis.current ? lenis.current.scrollTo(target, { duration: 1.6 }) : scrollTo({ top: typeof target === 'number' ? target : document.querySelector(target).offsetTop }), []);
  const go = useCallback((i) => to(sceneTop(i)), [to]);
  const jump = (e) => { e.preventDefault(); const h = e.currentTarget.hash; h === '#water' ? go(7) : h === '#top' ? to(0) : to(settle(h)); };

  useEffect(() => {
    let tick;
    if (!calm) { const l = lenis.current = new Lenis({ lerp: .11 }); l.on('scroll', ScrollTrigger.update); tick = (t) => l.raf(t * 1000); gsap.ticker.add(tick); gsap.ticker.lagSmoothing(0); }
    const story = document.getElementById('flavours'), check = () => { setPast(scrollY > story.offsetTop + story.offsetHeight - innerHeight + 4); setIntro(scrollY < story.offsetTop + innerHeight * .1); };
    check(); addEventListener('scroll', check, { passive: true });
    return () => { removeEventListener('scroll', check); if (tick) gsap.ticker.remove(tick); lenis.current?.destroy(); lenis.current = null; };
  }, []);

  const glow = past ? '#ffb04a' : scenes[at].glow;
  return (<>
    <a className="skip" href="#range">Skip to all flavours</a>
    <header className={past ? 'bar solid' : 'bar'} style={{ '--glow': glow }}>
      <a className="logo" href="#top" aria-label="Rista, back to top" onClick={jump} />
      <nav aria-label="Main"><a href="#range" onClick={jump}>Flavours</a><a href="#water" onClick={jump}>Water</a><a href="#about" onClick={jump}>About us</a><a href="#stock" onClick={jump}>Stock Rista</a></nav>
      <a className="cta" href={`tel:${contact.hotline.tel}`}><span className="wide">Call {contact.hotline.label}</span><span className="narrow">Call us</span></a>
    </header>
    <main id="top">
      <Hero />
      <Story onScene={setAt} />
      <div className={past || intro ? 'levels off' : 'levels'} role="group" aria-label="Jump to a drink">
        {scenes.map((v, i) => <button key={v.id} aria-label={v.name} aria-current={i === at} tabIndex={past || intro ? -1 : 0} style={{ '--glow': v.glow }} onClick={() => go(i)} />)}
      </div>
      <Lineup go={go} />
      <About />
      <Stock />
    </main>
    <Footer jump={jump} />
  </>);
}
