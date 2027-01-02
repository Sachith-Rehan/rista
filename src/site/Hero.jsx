import { memo, useEffect, useRef } from 'react';
import gsap from 'gsap';
import { hero } from './content.js';

// Where the Orange bottle stands in each photo (centre x, centre y, height), measured by scripts/compare.py,
// and where the very same bottle stands in the first flavour scene.
const WIDE = { x: .4812, y: .5786, h: .7115, ratio: 16 / 9 }, TALL = { x: .4993, y: .635, h: .48, ratio: 9 / 16 }, SCENE = { x: -.0004 * 16 / 9, y: .5034, h: .8774 };
const tallQuery = '(max-aspect-ratio: 5/4)';

const Photo = ({ className }) => (
  <picture>
    <source media={tallQuery} srcSet="/scenes/phone.webp" />
    <img className={className} src="/scenes/family.webp" srcSet="/scenes/family-m.webp 1600w, /scenes/family.webp 2688w" sizes="178vh" alt={className.includes('front') ? '' : hero.alt} fetchPriority="high" />
  </picture>);

// The whole family in one picture. Scrolling pushes in on Orange until it lands exactly on the first flavour scene.
export default memo(function Hero() {
  const root = useRef(null), mist = useRef(null);
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const el = root.current, aim = () => { const b = matchMedia(tallQuery).matches ? TALL : WIDE, H = el.querySelector('.family').clientHeight, s = SCENE.h / b.h; return { s, x: (SCENE.x - (b.x - .5) * b.ratio * s) * H, y: (SCENE.y - .5 - (b.y - .5) * s) * H }; };
    const ctx = gsap.context(() => {
      // arrival: the lights come up and the headline rises from behind the bottles
      gsap.timeline().fromTo('.family', { filter: 'brightness(0)' }, { filter: 'brightness(1)', duration: 1.8, ease: 'power2.out', clearProps: 'filter' }, .1)
        .fromTo('.hero h1 span', { yPercent: 105 }, { yPercent: 0, duration: 1.2, ease: 'power4.out', stagger: .09 }, .5).fromTo('.hero-foot', { opacity: 0 }, { opacity: 1, duration: .8 }, 1.3);
      gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: el, start: 'top top', end: 'bottom bottom', scrub: .35, invalidateOnRefresh: true } })
        .to('.family', { scale: () => aim().s, x: () => aim().x, y: () => aim().y, duration: 70, ease: 'power1.inOut' }, 0)
        .to('.hero h1', { opacity: 0, y: () => -innerHeight * .12, duration: 30 }, 2).to('.hero-foot div', { opacity: 0, duration: 14 }, 0)
        .to('.hero-stage', { autoAlpha: 0, duration: 22 }, 74).to({}, { duration: 4 });
    }, el);

    // fine cold spray drifting through the light
    const c = mist.current, x = c.getContext('2d'); let raf, seen = true, W, H, last = 0; const fit = () => { W = c.width = c.clientWidth; H = c.height = c.clientHeight; }; fit();
    const dots = Array.from({ length: innerWidth < 800 ? 34 : 70 }, () => ({ x: Math.random(), y: Math.random(), z: Math.random() ** 2, p: Math.random() * 6.3 }));
    const draw = (t) => { raf = requestAnimationFrame(draw); if (!seen) return; const dt = Math.min(.05, (t - last) / 1000); last = t; x.clearRect(0, 0, W, H);
      for (const d of dots) { d.y -= dt * (.012 + .05 * d.z); d.x += dt * (.006 + .018 * d.z); if (d.y < -.05) { d.y = 1.05; d.x = Math.random(); } if (d.x > 1.05) d.x = -.05; const r = .8 + d.z * 5, a = (.10 + .34 * (1 - d.z)) * (.55 + .45 * Math.sin(t / 900 + d.p)); x.fillStyle = `rgba(${d.x < .5 ? '255,226,196' : '205,228,255'},${a})`; x.beginPath(); x.arc(d.x * W, d.y * H, r, 0, 7); x.fill(); } };
    raf = requestAnimationFrame(draw); const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; }); io.observe(el); addEventListener('resize', fit);
    return () => { cancelAnimationFrame(raf); io.disconnect(); removeEventListener('resize', fit); ctx.revert(); };
  }, []);
  return (
    <section className="hero" ref={root} aria-label="Rista">
      <div className="hero-stage">
        <div className="family"><Photo className="shot" /></div>
        <h1>{hero.title.map((l) => <b key={l}><span>{l} </span></b>)}</h1>
        <div className="family front" aria-hidden="true"><Photo className="shot front" /></div>
        <canvas className="mist" ref={mist} aria-hidden="true" />
        <div className="hero-foot"><div>{hero.line}</div><div>{hero.cue}</div></div>
      </div>
    </section>);
});
