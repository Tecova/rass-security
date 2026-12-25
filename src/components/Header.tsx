import { useEffect, useState } from 'react';
import { site, img } from '../lib/format';

const LINKS: [string, string][] = [
  ['#home', 'Home'], ['#about', 'About Us'], ['#services', 'Services'], ['#guards', 'Our Team'],
  ['#why', 'Why Us'], ['#careers', 'Careers'], ['#contact', 'Contact Us'],
];

export default function Header() {
  const c = site.company || {};
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);

  // Highlight the menu link of the section being viewed
  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY + 140;
      let idx = 0;
      LINKS.forEach(([href], i) => {
        const el = document.querySelector<HTMLElement>(href);
        if (el && el.offsetTop <= y) idx = i;
      });
      setActive(idx);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header>
      <div className="container nav">
        <a href="#home" className="logo">
          <img src={img(c.logo)} alt={`${c.short_name ?? ''} logo`} />
          <div><b>{c.short_name}</b><small>{c.full_name}</small></div>
        </a>
        <ul id="menu" className={open ? 'open' : undefined}>
          {LINKS.map(([href, label], i) => (
            <li key={href}>
              <a href={href} className={i === active ? 'active' : undefined} onClick={() => setOpen(false)}>{label}</a>
            </li>
          ))}
        </ul>
        <div className="cta">
          <a href="#contact" className="btn gold">Free Quote</a>
          <button className="burger" type="button" aria-label="Open menu" aria-controls="menu" aria-expanded={open}
            onClick={() => setOpen(o => !o)}><span></span><span></span><span></span></button>
        </div>
      </div>
    </header>
  );
}
