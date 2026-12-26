import { useEffect, useState } from 'react';
import { site, img } from '../lib/format';

// Section links on the home page; "Blog" is its own page
const LINKS: [string, string][] = [
  ['#home', 'Home'], ['#about', 'About Us'], ['#services', 'Services'], ['#guards', 'Our Team'],
  ['#why', 'Why Us'], ['/careers/', 'Careers'], ['/blog/', 'Blog'], ['#contact', 'Contact Us'],
];

// page="home" scrolls within the page; on other pages (the blog) links go back to the home page
export default function Header({ page = 'home' }: { page?: 'home' | 'blog' | 'careers' }) {
  const c = site.company || {};
  const onHome = page === 'home';
  const href = (h: string) => (h.startsWith('#') && !onHome ? `/${h}` : h);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(onHome ? 0 : LINKS.findIndex(([h]) => h === `/${page}/`));

  // Highlight the menu link of the section being viewed
  useEffect(() => {
    if (!onHome) return;
    const onScroll = () => {
      const y = window.scrollY + 140;
      let idx = 0;
      LINKS.forEach(([h], i) => {
        if (!h.startsWith('#')) return;
        const el = document.querySelector<HTMLElement>(h);
        if (el && el.offsetTop <= y) idx = i;
      });
      setActive(idx);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [onHome]);

  return (
    <header>
      <div className="container nav">
        <a href={href('#home')} className="logo">
          <img src={img(c.logo)} alt={`${c.short_name ?? ''} logo`} />
          <div><b>{c.short_name}</b><small>{c.full_name}</small></div>
        </a>
        <ul id="menu" className={open ? 'open' : undefined}>
          {LINKS.map(([h, label], i) => (
            <li key={h}>
              <a href={href(h)} className={i === active ? 'active' : undefined} onClick={() => setOpen(false)}>{label}</a>
            </li>
          ))}
        </ul>
        <div className="cta">
          <a href={href('#contact')} className="btn gold">Free Quote</a>
          <button className="burger" type="button" aria-label="Open menu" aria-controls="menu" aria-expanded={open}
            onClick={() => setOpen(o => !o)}><span></span><span></span><span></span></button>
        </div>
      </div>
    </header>
  );
}
