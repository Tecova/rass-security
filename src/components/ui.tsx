import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import iconsRaw from '../icons.html?raw';

// SVG icon sprite (the <symbol> list from icons.html), used by <Icon name="…">
const SYMBOLS = iconsRaw.replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '');
export function IconSprite() {
  return <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true" dangerouslySetInnerHTML={{ __html: SYMBOLS }} />;
}

export function Icon({ name, size = 18 }: { name: string; size?: number }) {
  return <svg width={size} height={size}><use href={`#i-${name}`} /></svg>;
}
export const Arrow = () => <svg width="22" height="14"><use href="#i-arrow" /></svg>;
export const ArrowLeft = () => <svg width="22" height="14"><use href="#i-arrow-l" /></svg>;
export const MoreArrow = () => <svg height="14"><use href="#i-arrow" /></svg>;

export function WhatsAppIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.4-.7-2.8-1.1-4.6-4-4.8-4.2-.1-.2-1.1-1.5-1.1-2.9s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.4 0 .5l-.4.6-.3.4c-.1.1-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.1 1 2.1 1.3 2.4 1.5.3.1.5.1.6-.1l.9-1c.2-.3.4-.2.6-.1l2 1c.3.1.4.2.5.3 0 .1 0 .7-.4 1.3Z" /></svg>
  );
}
export function StarIcon() {
  return <svg width="18" height="18" viewBox="0 0 24 24"><path fill="currentColor" d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1L12 2Z" /></svg>;
}

// "*word*" in a title becomes the yellow highlighted part
export function Hl({ text }: { text?: string }) {
  const parts = String(text ?? '').split(/\*([^*]+)\*/);
  return <>{parts.map((p, i) => (i % 2 ? <span key={i}>{p}</span> : p))}</>;
}

export function Heading({ label, title, variant }: { label?: string; title?: string; variant?: 'short' | 'center' }) {
  return (
    <div className={variant ? `heading ${variant}` : 'heading'}>
      <h3>{label}</h3>
      <h2><Hl text={title} /></h2>
    </div>
  );
}

// A <div> that fades in the first time it scrolls into view
export function Reveal({ className, style, children }: { className?: string; style?: CSSProperties; children?: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || shown) return;
    if (!('IntersectionObserver' in window)) { setShown(true); return; }
    const io = new IntersectionObserver(es => {
      if (es.some(e => e.isIntersecting)) { setShown(true); io.disconnect(); }
    }, { threshold: 0.12 });
    io.observe(el);
    return () => io.disconnect();
  }, [shown]);
  const cls = [className, 'reveal', shown && 'in'].filter(Boolean).join(' ');
  return <div ref={ref} className={cls} style={style}>{children}</div>;
}
