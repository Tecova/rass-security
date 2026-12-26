// Call band, careers, the quote form with map, footer info and the floating WhatsApp button.
import { useEffect, useState, type FormEvent } from 'react';
import { site, img, bg, list, telHref, waHref, extUrl } from '../lib/format';
import { sendEnquiry, type Enquiry, type FormStatus } from '../lib/enquiry';
import { Arrow, Heading, Icon, MoreArrow, Reveal, StarIcon, WhatsAppIcon } from './ui';

const ct = site.contact || {};
const wa = waHref(ct.whatsapp, ct.whatsapp_message);

function StatusMessage({ status }: { status: FormStatus | null }) {
  return (
    <div className={status ? `form-msg ${status.kind}` : 'form-msg'} role="status" aria-live="polite">
      {status && <>{status.text}{status.whatsapp && <><br /><a href={status.whatsapp.href} target="_blank" rel="noopener">{status.whatsapp.label}</a></>}</>}
    </div>
  );
}

// Hidden spam trap: real visitors never see or fill it
function Honeypot({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div className="hp" aria-hidden="true">
      <label>Leave empty <input type="text" name="website" tabIndex={-1} autoComplete="off" value={value} onChange={e => onChange(e.target.value)} /></label>
    </div>
  );
}

export function Band() {
  const b = site.band || {};
  return (
    <section className="band">
      <div className="container">
        <div><h2>{b.heading}</h2><p>{b.text}</p></div>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          <a href={telHref(ct.call)} className="btn">Call {ct.call} <Arrow /></a>
          <a href={wa} target="_blank" rel="noopener" className="btn" style={{ background: '#25d366' }}><WhatsAppIcon /> WhatsApp Us</a>
        </div>
      </div>
    </section>
  );
}

export const applyHref = (role?: string) => `/careers/${role ? `?role=${encodeURIComponent(role)}` : ''}#apply`;

export function Careers() {
  const cr = site.careers || {};
  return (
    <section className="careers layout_padding" id="careers">
      <div className="container row">
        <Reveal>
          <Heading label={cr.label} title={cr.heading} />
          <p style={{ marginTop: 16 }}>{cr.text}</p>
          {cr.warning && <p style={{ marginTop: 12, fontSize: '.92rem' }}><b style={{ color: '#c8102e' }}>Note:</b> {cr.warning}</p>}
          <a href={applyHref()} className="more">Apply Online <MoreArrow /></a>
        </Reveal>
        <Reveal className="jobs">
          {list(cr.jobs).map((j, i) => (
            <div className="job" key={i}>
              <div><b>{j.title}</b><span>{j.details}</span></div>
              <a href={applyHref(j.title)} aria-label={`Apply for ${j.title ?? 'this job'}`}>Apply →</a>
            </div>
          ))}
        </Reveal>
      </div>
    </section>
  );
}

const EMPTY_QUOTE = { name: '', email: '', phone: '', service: '', message: '', website: '' };

// "Copy location link" for visitors without Google Maps, plus sharing the link on WhatsApp
function LocationTools({ link }: { link: string }) {
  const [copied, setCopied] = useState('');
  const copy = async () => {
    try { await navigator.clipboard.writeText(link); setCopied('Location link copied'); }
    catch { window.prompt('Copy this location link:', link); }
    window.setTimeout(() => setCopied(''), 3000);
  };
  return (
    <div className="loc-tools">
      <a className="loc-btn" href={link} target="_blank" rel="noopener"><Icon name="pin" size={16} /> Open in Google Maps</a>
      <button className="loc-btn" type="button" onClick={copy}>Copy location link</button>
      <a className="loc-btn" href={`https://wa.me/?text=${encodeURIComponent(`${site.company?.full_name ?? ''} head office: ${link}`)}`} target="_blank" rel="noopener"><WhatsAppIcon /> Send location on WhatsApp</a>
      <span className="loc-msg" role="status" aria-live="polite">{copied}</span>
    </div>
  );
}

// Written contact details and directions: easy for screen readers, and for anyone without maps
function ContactDetails({ maps }: { maps: string }) {
  return (
    <div className="container contact-details">
      <div className="cd">
        <h4><Icon name="pin" size={18} /> Head office</h4>
        <p><b>{ct.address}</b>{ct.po_box && <><br />{ct.po_box}</>}</p>
        {ct.directions && <p>{ct.directions}</p>}
        {maps && <LocationTools link={maps} />}
      </div>
      <div className="cd">
        <h4><Icon name="mail" size={18} /> Email</h4>
        <p><a href={`mailto:${ct.email ?? ''}`}>{ct.email}</a></p>
        <p className="muted">For quotes, documents and general enquiries.</p>
      </div>
      <div className="cd">
        <h4><Icon name="phone" size={18} /> Call or WhatsApp</h4>
        <p>Call: <a href={telHref(ct.call)}>{ct.call}</a></p>
        <p>WhatsApp: <a href={wa} target="_blank" rel="noopener">{ct.whatsapp}</a></p>
      </div>
      <div className="cd">
        <h4><Icon name="clock" size={18} /> Office hours</h4>
        <p>{ct.office_hours}</p>
        {ct.hours_note && <p className="muted">{ct.hours_note}</p>}
      </div>
    </div>
  );
}

export function Contact() {
  const [f, setF] = useState(EMPTY_QUOTE);
  const [status, setStatus] = useState<FormStatus | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof EMPTY_QUOTE) => (v: string) => setF(x => ({ ...x, [k]: v }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const res = await sendEnquiry({ type: 'quote', ...f } as Enquiry);
    setStatus(res);
    if (res.kind === 'ok') setF(EMPTY_QUOTE);
    setBusy(false);
  };

  const services = [...list(site.services?.items).map(s => s.title || ''), 'Other'];
  const maps = extUrl(ct.google_maps_url);
  const mapSrc = `https://maps.google.com/maps?q=${encodeURIComponent(ct.map_search || 'Nairobi, Kenya')}&z=17&output=embed`;

  return (
    <section className="contact" id="contact">
      <div className="row">
        <div className="map">
          {maps && <a className="map-open" href={maps} target="_blank" rel="noopener"><Icon name="pin" size={16} /> Get directions on Google Maps</a>}
          <iframe title={`${site.company?.short_name ?? ''} office location`} loading="lazy" referrerPolicy="no-referrer-when-downgrade" src={mapSrc}></iframe>
        </div>
        <div className="form-side" style={bg(ct.form_background, ct.form_background_position)}>
          <div className="contact-box">
            <div className="heading short"><h3>Contact</h3></div>
            <h3 style={{ marginTop: 12 }}>{ct.form_heading || 'Request a Free Quote'}</h3>
            <form id="quoteForm" noValidate onSubmit={submit}>
              <input type="text" name="name" placeholder="Your Name" required maxLength={100} autoComplete="name" value={f.name} onChange={e => set('name')(e.target.value)} />
              <input type="email" name="email" placeholder="Email" maxLength={150} autoComplete="email" value={f.email} onChange={e => set('email')(e.target.value)} />
              <input type="tel" name="phone" placeholder="Phone Number" required maxLength={30} autoComplete="tel" value={f.phone} onChange={e => set('phone')(e.target.value)} />
              <select name="service" required value={f.service} onChange={e => set('service')(e.target.value)}>
                <option value="">Service Needed</option>
                {services.map((t, i) => <option key={i}>{t}</option>)}
              </select>
              <textarea name="message" placeholder="Message" maxLength={2000} value={f.message} onChange={e => set('message')(e.target.value)}></textarea>
              <Honeypot value={f.website} onChange={set('website')} />
              <button className="btn" type="submit" disabled={busy}>{busy ? 'Sending…' : 'Submit'}</button>
              <small className="consent">By submitting, you agree to our <a href="/privacy/">Privacy Policy</a>.</small>
              <small className="consent">Looking for a job? <a href={applyHref()}>Apply on our Careers page</a> instead.</small>
              <StatusMessage status={status} />
              <div className="emergency"><span>24/7 Call Line</span><a href={telHref(ct.call)}>{ct.call}</a></div>
              <a className="emergency" style={{ background: '#25d366', marginTop: 8 }} href={wa} target="_blank" rel="noopener"><span>Chat on WhatsApp</span><span>{ct.whatsapp}</span></a>
            </form>
          </div>
        </div>
      </div>
      <ContactDetails maps={maps} />
    </section>
  );
}

function Newsletter() {
  const [email, setEmail] = useState('');
  const [website, setWebsite] = useState('');
  const [status, setStatus] = useState<FormStatus | null>(null);
  const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const res = await sendEnquiry({ type: 'newsletter', email, website });
    setStatus(res);
    if (res.kind === 'ok') setEmail('');
    setBusy(false);
  };
  return (
    <form id="newsForm" noValidate onSubmit={submit}>
      <input type="email" name="email" placeholder="Enter your email" required maxLength={150} autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} />
      <Honeypot value={website} onChange={setWebsite} />
      <button className="btn" type="submit" disabled={busy}>{busy ? 'Sending…' : 'Subscribe'}</button>
      <StatusMessage status={status} />
    </form>
  );
}

const SOCIAL: Record<string, [string, string]> = {
  facebook: ['Facebook', 'f'], x: ['X', 'X'], linkedin: ['LinkedIn', 'in'], instagram: ['Instagram', 'ig'], tiktok: ['TikTok', 'tk'], youtube: ['YouTube', 'yt'],
};

export function Info({ page = 'home' }: { page?: 'home' | 'blog' | 'careers' }) {
  const c = site.company || {};
  const h = (x: string) => (page === 'home' ? x : `/${x}`);
  const maps = extUrl(ct.google_maps_url);
  const review = extUrl(ct.google_review_url);
  const socials = Object.entries(site.social || {}).filter(([, url]) => /^https?:\/\//.test(String(url || '').trim()));
  const address = <><Icon name="pin" /><span>{ct.address}{ct.po_box && <><br />{ct.po_box}</>}</span></>;
  return (
    <section className="info layout_padding">
      <div className="container row">
        <div>
          <div className="logo"><img src={img(c.logo)} alt={`${c.short_name ?? ''} logo`} /><div><b>{c.short_name}</b></div></div>
          <p>{site.footer?.about_text}</p>
        </div>
        <div>
          <h3>Quick Links</h3>
          <ul>
            <li><a href={h('#home')}>Home</a></li><li><a href={h('#about')}>About Us</a></li><li><a href={h('#services')}>Services</a></li>
            <li><a href={h('#guards')}>Our Team</a></li><li><a href="/blog/">Blog</a></li><li><a href="/careers/">Careers</a></li>
            <li><a href={h('#contact')}>Contact Us</a></li>
          </ul>
        </div>
        <div className="addr">
          <h3>Address</h3>
          {maps ? <a href={maps} target="_blank" rel="noopener">{address}</a> : <div>{address}</div>}
          <a href={telHref(ct.call)}><Icon name="phone" /><span>Call: {ct.call}</span></a>
          <a href={wa} target="_blank" rel="noopener"><WhatsAppIcon /><span>WhatsApp: {ct.whatsapp}</span></a>
          <a href={`mailto:${ct.email ?? ''}`}><Icon name="mail" /><span>Email: {ct.email}</span></a>
          {review && <a href={review} target="_blank" rel="noopener"><StarIcon /><span>Review us on Google</span></a>}
          <div><Icon name="clock" /><span>{ct.office_hours}{ct.hours_note && <><br />{ct.hours_note}</>}</span></div>
        </div>
        <div className="news">
          <h3>Newsletter</h3>
          <Newsletter />
          {socials.length > 0 && (
            <div className="social">
              {socials.map(([k, url]) => (
                <a key={k} href={String(url).trim()} target="_blank" rel="noopener" aria-label={SOCIAL[k]?.[0] || k}>{SOCIAL[k]?.[1] || k}</a>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

export function Footer() {
  const c = site.company || {};
  const [year, setYear] = useState(() => new Date().getFullYear());
  useEffect(() => setYear(new Date().getFullYear()), []);
  return (
    <>
      <div className="footer">© <span>{year}</span> {c.full_name} ({c.short_name}). All Rights Reserved. · <a href="/privacy/">Privacy Policy</a><a className="staff" href="/admin/" rel="nofollow">Staff login</a></div>
      <a className="wa" href={wa} target="_blank" rel="noopener" aria-label={`Chat with ${c.short_name ?? ''} on WhatsApp`} title="Chat with us on WhatsApp">
        <WhatsAppIcon size={30} />
      </a>
    </>
  );
}
