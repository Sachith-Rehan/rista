import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import art from './strokes.json';

// The hand-painted tagline. A mask follows the original brush strokes, so it paints on in writing order.
export default function Tagline() {
  const root = useRef(null);
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const strokes = root.current.querySelectorAll('mask path'), all = root.current.querySelector('mask rect');
    strokes.forEach((p, i) => { const l = p.getTotalLength() + 2; gsap.set(p, { strokeDasharray: l, strokeDashoffset: l, opacity: 0 }); art.strokes[i].l = l; });
    gsap.set(all, { opacity: 0 });
    const tl = gsap.timeline({ paused: true });
    art.strokes.forEach((s, i) => { const big = i === art.strokes.length - 1; tl.set(strokes[i], { opacity: 1 }, big ? '+=.12' : '>').to(strokes[i], { strokeDashoffset: 0, duration: big ? .75 : Math.max(.07, s.l / 5200), ease: big ? 'power2.inOut' : 'sine.inOut' }, '<'); });
    tl.to(all, { opacity: 1, duration: .3 }, '-=.1');
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { tl.play(); io.disconnect(); } }, { threshold: .45 });
    io.observe(root.current);
    return () => { io.disconnect(); tl.kill(); };
  }, []);
  return (
    <svg ref={root} className="tag" viewBox={`0 0 ${art.w} ${art.h}`} role="img" lang="si" aria-label="රස මතක ගොඩක්">
      <mask id="brush" maskUnits="userSpaceOnUse" x="0" y="0" width={art.w} height={art.h}>
        <g fill="none" stroke="#fff" strokeWidth="96" strokeLinecap="round" strokeLinejoin="round">{art.strokes.map((s, i) => <path key={i} d={s.d} />)}</g>
        <rect width={art.w} height={art.h} fill="#fff" />
      </mask>
      <image href="/tagline.webp" width={art.w} height={art.h} mask="url(#brush)" />
    </svg>);
}
