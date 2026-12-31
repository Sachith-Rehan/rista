import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { scenes } from './content.js';
gsap.registerPlugin(ScrollTrigger);

const X = [11.9, 24.6, 37.3, 50, 62.7, 75.4, 88.1];     // where each bottle stands in the photo, in %

// The bottles wait in the dark; scrolling switches the lights on one by one.
export default function Lineup({ go }) {
  const root = useRef(null), track = useRef(null);
  useEffect(() => {
    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const tl = gsap.timeline({ scrollTrigger: { trigger: root.current, start: 'top top', end: 'bottom bottom', scrub: .6 } });
        tl.fromTo('.lamp', { opacity: 0 }, { opacity: 1, duration: 1, stagger: .55, ease: 'power2.in' }, 0)
          .fromTo('.names button', { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: .5, stagger: .55 }, .5)
          .fromTo(track.current, { x: 0 }, { x: () => Math.min(0, innerWidth - track.current.offsetWidth), duration: 4.3, ease: 'none' }, 0)
          .to('.whole', { opacity: 1, duration: 1.2 }, 4.1);
      });
    }, root);
    return () => ctx.revert();
  }, []);
  return (
    <section id="range" className="range" ref={root}>
      <div className="range-stage">
        <h2>Seven ways to cool down.</h2>
        <div className="track" ref={track}>
          <div className="photo">
          <img className="dark" src="/scenes/lineup.webp" alt="All seven Rista soft drinks standing on wet stone" loading="lazy" />
          {X.map((x) => <img key={x} className="lamp" src="/scenes/lineup.webp" alt="" loading="lazy" style={{ '--x': `${x}%` }} />)}
          <img className="whole" src="/scenes/lineup.webp" alt="" loading="lazy" />
          </div>
          <div className="names">{scenes.slice(0, 7).map((s, i) => <button key={s.id} style={{ left: `${X[i]}%`, '--glow': s.glow }} onClick={() => go(i)}>{s.name}</button>)}</div>
        </div>
      </div>
    </section>);
}
