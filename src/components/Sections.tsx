// The informational sections of the home page, top to bottom.
import { useEffect, useRef, useState } from 'react';
import { site, img, bg, list, pad2, extUrl } from '../lib/format';
import { Arrow, ArrowLeft, Heading, Icon, MoreArrow, Reveal, StarIcon } from './ui';
import { IndustryIcon } from './IndustryIcons';

const ICONS = ['guard', 'dog', 'cam', 'bell', 'vip', 'search', 'finger', 'bolt', 'gps', 'clip', 'event', 'shield'];

export function Stats() {
  return (
    <section className="stats">
      <div className="container grid">
        {list(site.stats).map((s, i) => (
          <div className="stat" key={i}><strong>{s.value}<em>{s.suffix}</em></strong><span>{s.label}</span></div>
        ))}
      </div>
    </section>
  );
}

export function About() {
  const a = site.about || {};
  return (
    <section className="welcome layout_padding" id="about">
      <div className="row">
        <Reveal className="img-col"><img src={img(a.image)} alt={a.image_alt || ''} style={{ objectPosition: a.image_position || 'center' }} /></Reveal>
        <Reveal className="text-col">
          <div>
            <Heading label={a.label} title={a.heading} />
            <p>{a.text}</p>
            <ul className="checks">{list(a.checks).map((x, i) => <li key={i}>{x}</li>)}</ul>
            <div className="mv">
              <div><h4>Our Mission</h4><p>{a.mission}</p></div>
              <div><h4>Our Vision</h4><p>{a.vision}</p></div>
            </div>
            <a href="#svc-list" className="more">Explore Our Services <MoreArrow /></a>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

export function Services() {
  const sv = site.services || {};
  return (
    <section className="services" id="services">
      <div className="container">
        <Heading label={sv.label} title={sv.heading} variant="short" />
        <div className="mosaic">
          {list(sv.tiles).map((t, i) => (
            <a key={i} href="#svc-list" className={`tile ${t.size === 'narrow' ? 'w40' : 'w60'}`} style={bg(t.image, t.image_position)}><span>{t.label}</span></a>
          ))}
        </div>
        <div className="svc-grid" id="svc-list">
          {list(sv.items).map((s, i) => (
            <Reveal key={i} className="svc">
              <span className="no">{pad2(i + 1)}</span>
              <div className="top"><div className="ico"><Icon name={ICONS.includes(s.icon || '') ? s.icon! : 'shield'} size={24} /></div><h4>{s.title}</h4></div>
              <ul>{list(s.points).map((p, k) => <li key={k}>{p}</li>)}</ul>
            </Reveal>
          ))}
          <Reveal className="svc" style={{ background: 'var(--navy)', color: '#fff', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
            <h4 style={{ color: '#fff' }}>{sv.cta_title}</h4>
            <p style={{ color: '#c3cde6', fontSize: '.92rem', marginTop: 8 }}>{sv.cta_text}</p>
            <a href="#contact" className="more light" style={{ marginTop: 16 }}>Get a Free Quote <MoreArrow /></a>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

// "Our Team" carousel: arrows, loops, autoplays every 4 seconds, pauses on hover
export function Team() {
  const t = site.team || {};
  const track = useRef<HTMLDivElement>(null);
  const paused = useRef(false);
  const move = (dir: number) => {
    const el = track.current;
    const item = el?.querySelector<HTMLElement>('.g-item');
    if (!el || !item) return;
    const max = el.scrollWidth - el.clientWidth - 5;
    if (dir > 0 && el.scrollLeft >= max) el.scrollTo({ left: 0 });
    else if (dir < 0 && el.scrollLeft <= 5) el.scrollTo({ left: el.scrollWidth });
    else el.scrollBy({ left: dir * (item.offsetWidth + 20) });
  };
  useEffect(() => {
    const id = window.setInterval(() => { if (!paused.current) move(1); }, 4000);
    return () => window.clearInterval(id);
  }, []);
  return (
    <section className="guards layout_padding" id="guards">
      <Heading label={t.label} title={t.heading} variant="center" />
      <div className="track-wrap" onMouseEnter={() => { paused.current = true; }} onMouseLeave={() => { paused.current = false; }}>
        <button className="arrow prev" type="button" aria-label="Previous" onClick={() => move(-1)}><ArrowLeft /></button>
        <div className="track" id="guardTrack" ref={track}>
          {list(t.members).map((m, i) => (
            <div className="g-item" key={i}>
              <div className="g-box" style={bg(m.image, m.image_position)}><div className="cap"><h4>{m.title}</h4></div></div>
            </div>
          ))}
        </div>
        <button className="arrow next" type="button" aria-label="Next" onClick={() => move(1)}><Arrow /></button>
      </div>
      <div className="center-btn"><a href="#careers" className="more">Join Our Team <MoreArrow /></a></div>
    </section>
  );
}

export function Why() {
  const w = site.why || {};
  return (
    <section className="why layout_padding" id="why">
      <div className="container">
        <Heading label={w.label} title={w.heading} variant="center" />
        <div className="why-grid">
          {list(w.items).map((x, i) => (
            <Reveal key={i} className="why-item"><span className="num">{pad2(i + 1)}</span><h4>{x.title}</h4><p>{x.text}</p></Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Steps() {
  const s = site.steps || {};
  return (
    <section className="process layout_padding">
      <div className="container">
        <Heading label={s.label} title={s.heading} variant="center" />
        <div className="steps">
          {list(s.items).map((x, i) => <div className="step" key={i}><h4>{x.title}</h4><p>{x.text}</p></div>)}
        </div>
      </div>
    </section>
  );
}

// Success stories: rotates every 7 seconds
export function Stories() {
  const st = site.stories || {};
  const items = list(st.items);
  const [cur, setCur] = useState(0);
  useEffect(() => {
    if (items.length < 2) return;
    const id = window.setInterval(() => setCur(i => (i + 1) % items.length), 7000);
    return () => window.clearInterval(id);
  }, [items.length]);
  if (!items.length) return null;
  const review = extUrl(site.contact?.google_review_url);
  return (
    <section className="story">
      <Reveal className="box">
        <div className="img" role="img" aria-label={`${site.company?.short_name ?? ''} security officer`} style={bg(st.image, st.image_position)}></div>
        <div className="txt">
          <Heading label={st.label} title={st.heading} />
          <div className="quotes">
            {items.map((q, i) => (
              <div key={i} className={i === cur ? 'quote active' : 'quote'}>
                <p>"{q.quote}"</p>
                <div className="who"><b>{q.name}</b>{q.place ? ` · ${q.place}` : ''}</div>
              </div>
            ))}
          </div>
          <div className="q-dots">
            {items.map((_, i) => (
              <button key={i} type="button" className={i === cur ? 'active' : undefined} aria-label={`Story ${i + 1}`} onClick={() => setCur(i)} />
            ))}
          </div>
          {st.note && <small className="note">{st.note}</small>}
          {review && <a className="review-btn" href={review} target="_blank" rel="noopener"><StarIcon /> Review us on Google</a>}
        </div>
      </Reveal>
    </section>
  );
}

// Client logos: shown only once at least one logo is added in the editor (with the client's permission)
export function Clients() {
  const cl = site.clients || {};
  const items = list(cl.items).filter(x => x.logo);
  if (!items.length) return null;
  return (
    <section className="clients layout_padding">
      <div className="container">
        <Heading label={cl.label} title={cl.heading} variant="center" />
        {cl.text && <p className="clients-text">{cl.text}</p>}
        <ul className="logo-row">
          {items.map((x, i) => {
            const logo = <img src={img(x.logo)} alt={x.name || 'Client logo'} loading="lazy" />;
            const link = extUrl(x.url);
            return <li key={i}>{link ? <a href={link} target="_blank" rel="noopener" title={x.name}>{logo}</a> : logo}</li>;
          })}
        </ul>
      </div>
    </section>
  );
}

export function Industries() {
  const d = site.industries || {};
  return (
    <section className="industries layout_padding">
      <div className="container">
        <Heading label={d.label} title={d.heading} variant="center" />
        <div className="ind-grid">
          {list(d.items).map((x, i) => <div className="ind" key={i}><span className="e"><IndustryIcon icon={x.icon} name={x.name} /></span>{x.name}</div>)}
        </div>
      </div>
    </section>
  );
}

// Branches & coverage: heading and text on the left, the town list on the right
export function Coverage() {
  const cv = site.coverage || {};
  return (
    <section className="coverage" id="coverage" style={{ paddingBottom: 80 }}>
      <div className="container row">
        <Reveal>
          <Heading label={cv.label} title={cv.heading} />
          <p style={{ marginTop: 14 }}>{cv.text}</p>
        </Reveal>
        <Reveal className="towns">
          {list(cv.towns).map((t, i) => (
            <div className="town" key={i}><span><Icon name="pin" size={16} />{t.name}</span>{t.badge && <small>{t.badge}</small>}</div>
          ))}
        </Reveal>
      </div>
    </section>
  );
}

export function Faq() {
  const f = site.faq || {};
  return (
    <section className="faq layout_padding">
      <div className="container">
        <Heading label={f.label} title={f.heading} variant="center" />
        <div className="faq-list">
          {list(f.items).map((x, i) => <details key={i}><summary>{x.question}</summary><p>{x.answer}</p></details>)}
        </div>
      </div>
    </section>
  );
}
