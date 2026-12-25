import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { site, img, list, plain } from '../lib/format';
import { Arrow, Hl } from './ui';

// Full-screen slider: slides move up every 6 seconds, pauses while the mouse is over it
export default function Hero() {
  const slides = list(site.hero?.slides);
  const [current, setCurrent] = useState(0);
  const [leaving, setLeaving] = useState<number | null>(null);
  const [restart, setRestart] = useState(0); // bumping this restarts the 6-second timer
  const currentRef = useRef(0);
  const paused = useRef(false);
  const leaveTimer = useRef<number | undefined>(undefined);

  const go = (n: number) => {
    const next = (n + slides.length) % slides.length;
    const prev = currentRef.current;
    if (next === prev) return;
    currentRef.current = next;
    setLeaving(prev);
    setCurrent(next);
    window.clearTimeout(leaveTimer.current);
    leaveTimer.current = window.setTimeout(() => setLeaving(null), 950);
  };
  const goRef = useRef(go);
  goRef.current = go;

  useEffect(() => {
    if (slides.length < 2) return;
    const t = window.setInterval(() => { if (!paused.current) goRef.current(currentRef.current + 1); }, 6000);
    return () => window.clearInterval(t);
  }, [slides.length, restart]);
  useEffect(() => () => window.clearTimeout(leaveTimer.current), []);

  const vtext = [...String(site.hero?.side_text || '')];

  return (
    <section className="hero" id="home" aria-roledescription="carousel" aria-label={`${site.company?.short_name ?? ''} highlights`}
      onMouseEnter={() => { paused.current = true; }}
      onMouseLeave={() => { paused.current = false; setRestart(r => r + 1); }}>
      {slides.map((s, i) => {
        const pos = s.image_position || 'center';
        const framed = s.layout !== 'background';
        const cls = ['slide', i === current && 'active', i === leaving && 'prev', framed && 'cutout'].filter(Boolean).join(' ');
        const style: CSSProperties = framed
          ? ({ '--slide-img': `url('${img(s.image)}')`, '--slide-pos': pos } as CSSProperties)
          : { backgroundImage: `url('${img(s.image)}')`, backgroundPosition: pos };
        return (
          <div key={i} className={cls} style={style}>
            {framed && <img className="guard-cut" src={img(s.image)} alt={plain(s.title)} style={{ objectPosition: pos }} />}
            <div className="slide-detail">
              <h2>{s.eyebrow}</h2>
              <h1><Hl text={s.title} /></h1>
              <p>{s.text}</p>
              {s.button_label && <div><a href={s.button_link || '#contact'} className="btn">{s.button_label} <Arrow /></a></div>}
            </div>
          </div>
        );
      })}
      <div className="hero-dots" aria-label="Choose slide">
        {slides.map((_, i) => (
          <button key={i} type="button" className={i === current ? 'active' : undefined} aria-label={`Slide ${i + 1}`}
            onClick={() => { go(i); setRestart(r => r + 1); }} />
        ))}
      </div>
      <div className="hero-vtext" aria-hidden="true">
        {vtext.map((ch, i) => (ch === ' ' ? <span key={i} className="gap"></span> : <span key={i}>{ch}</span>))}
      </div>
    </section>
  );
}
