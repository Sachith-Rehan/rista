import { memo, useEffect, useRef } from 'react';
import gsap from 'gsap';
import { about } from './content.js';

// Opens close on the Orange bottle, pulls back to the hills at first light, then tells the story word by word.
export default memo(function About() {
  const root = useRef(null);
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const ctx = gsap.context(() => {
      gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: root.current, start: 'top top', end: 'bottom bottom', scrub: .6, invalidateOnRefresh: true } })
        .fromTo('.view', { scale: 2.3 }, { scale: 1, duration: 42, ease: 'power2.out' }, 0)
        .fromTo('.about h2', { opacity: 0, yPercent: 30 }, { opacity: 1, yPercent: 0, duration: 10, ease: 'power2.out' }, 10)
        .to('.about h2', { opacity: 0, yPercent: -40, duration: 8, ease: 'power1.in' }, 36)
        .fromTo('.dusk', { opacity: 0 }, { opacity: 1, duration: 12 }, 34)
        .fromTo('.story-text span', { opacity: 0 }, { opacity: .16, duration: 4 }, 41)
        .to('.story-text span', { opacity: 1, duration: 3, stagger: { amount: 27 } }, 45)
        .fromTo('.print:first-child', { y: () => innerHeight, rotate: 14 }, { y: 0, rotate: 3, duration: 13, ease: 'power3.out' }, 57)
        .fromTo('.print:last-child', { y: () => innerHeight, rotate: -14 }, { y: 0, rotate: -3, duration: 13, ease: 'power3.out' }, 61)   // not one staggered tween: that leaves the second photo on screen from the start
        .fromTo('.about .facts', { opacity: 0 }, { opacity: 1, duration: 8 }, 74)
        .to({}, { duration: 14 });
    }, root);
    return () => ctx.revert();
  }, []);
  return (
    <section id="about" className="about" ref={root} data-stop=".9">
      <div className="about-stage">
        <img className="view" src="/scenes/omalpe.webp" srcSet="/scenes/omalpe-m.webp 1600w, /scenes/omalpe.webp 2688w" sizes="(max-width: 700px) 180vh, 100vw" alt="Rista Cream Soda, Orange and Prite on a wooden table, with misty hills and paddy fields behind at first light" loading="lazy" />
        <div className="dusk" />
        <h2>{about.title}</h2>
        <div className="about-body">
          <p className="story-text">{about.story.split(' ').map((w, i) => <span key={i}>{w} </span>)}</p>
          <div className="prints">{about.photos.map(({ note, ...img }) => <figure className="print" key={img.src}><img {...img} loading="lazy" /><figcaption>{note}</figcaption></figure>)}</div>
          <dl className="facts">{about.facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
        </div>
      </div>
    </section>);
});
