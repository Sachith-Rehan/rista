import { useCallback, useEffect, useRef, useState } from 'react';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { contact, scenes } from './content.js';
import Story, { sceneTop } from './Story.jsx';
import Lineup from './Lineup.jsx';

export default function App() {
  const [at, setAt] = useState(0), [past, setPast] = useState(false), lenis = useRef(null), shop = useRef(null);
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const to = useCallback((target) => lenis.current ? lenis.current.scrollTo(target, { duration: 1.6 }) : scrollTo({ top: typeof target === 'number' ? target : document.querySelector(target).offsetTop }), []);
  const go = useCallback((i) => to(sceneTop(i)), [to]);
  const jump = (e) => { e.preventDefault(); const h = e.currentTarget.hash; h === '#water' ? go(7) : h === '#top' ? to(0) : to(h); };

  useEffect(() => {
    let tick;
    if (!calm) { const l = lenis.current = new Lenis({ lerp: .11 }); l.on('scroll', ScrollTrigger.update); tick = (t) => l.raf(t * 1000); gsap.ticker.add(tick); gsap.ticker.lagSmoothing(0); }
    const story = document.getElementById('flavours'), check = () => setPast(scrollY > story.offsetTop + story.offsetHeight - innerHeight + 4);
    check(); addEventListener('scroll', check, { passive: true });
    const ctx = gsap.context(() => { if (!calm) gsap.fromTo('.shop-photo', { scale: 1.18, yPercent: -5 }, { scale: 1, yPercent: 4, ease: 'none', scrollTrigger: { trigger: shop.current, start: 'top bottom', end: 'bottom top', scrub: true } }); });
    return () => { ctx.revert(); removeEventListener('scroll', check); if (tick) gsap.ticker.remove(tick); lenis.current?.destroy(); lenis.current = null; };
  }, []);

  const glow = past ? '#ffb04a' : scenes[at].glow;
  return (<>
    <a className="skip" href="#range">Skip to all flavours</a>
    <header className={past ? 'bar solid' : 'bar'} style={{ '--glow': glow }}>
      <a className="logo" href="#top" aria-label="Rista, back to top" onClick={jump} />
      <nav aria-label="Main"><a href="#range" onClick={jump}>Flavours</a><a href="#water" onClick={jump}>Water</a><a href="#stock" onClick={jump}>Stock Rista</a></nav>
      <a className="cta" href={`tel:${contact.hotline.tel}`}><span className="wide">Call {contact.hotline.label}</span><span className="narrow">Call us</span></a>
    </header>
    <main id="top">
      <h1 className="sr">Rista soft drinks and drinking water from Sri Lanka</h1>
      <Story onScene={setAt} />
      <div className={past ? 'levels off' : 'levels'} role="group" aria-label="Jump to a drink">
        {scenes.map((v, i) => <button key={v.id} aria-label={v.name} aria-current={i === at} tabIndex={past ? -1 : 0} style={{ '--glow': v.glow }} onClick={() => go(i)} />)}
      </div>
      <Lineup go={go} />
      <section id="stock" className="stock" ref={shop}>
        <img className="shop-photo" src="/scenes/shop.webp" srcSet="/scenes/shop-m.webp 1600w, /scenes/shop.webp 2688w" sizes="100vw" alt="" loading="lazy" />
        <div className="stock-copy">
          <h2>Distributors wanted.</h2>
          <p>We’re looking for people to carry Rista and Sisilro into more towns. You’ll need:</p>
          <ul><li>An adequate bank guarantee</li><li>Staff, a warehouse and a vehicle</li></ul>
          <p>Experience distributing everyday goods is an added advantage.</p>
          <a className="cta big" style={{ '--glow': '#ffb04a' }} href={`tel:${contact.hotline.tel}`}>Call {contact.hotline.label}</a>
        </div>
      </section>
    </main>
    <footer>
      <p className="tag" lang="si">රස මතක ගොඩක්</p>
      <div className="foot">
        <div className="logo" role="img" aria-label="Rista" />
        <address><strong>Sisilro Beverages (Pvt) Ltd</strong><br />{contact.address}</address>
        <p>Customer care <a href={`tel:${contact.care.tel}`}>{contact.care.label}</a><br /><a href={`mailto:${contact.email}`}>{contact.email}</a></p>
      </div>
    </footer>
  </>);
}
