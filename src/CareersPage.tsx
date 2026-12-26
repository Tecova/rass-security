// /careers/ : open positions and the online job application form.
// Applications go to the admin page (/admin/applications/), not to the business phone or WhatsApp.
import { useEffect, useState, type FormEvent } from 'react';
import Header from './components/Header';
import { Info, Footer } from './components/Contact';
import { Arrow, IconSprite } from './components/ui';
import { site, list } from './lib/format';

const MAX_BYTES = 1024 * 1024;   // 1 MB, same limit as the server
const EXPERIENCE = ['None', 'Less than 1 year', '1–3 years', '3–5 years', 'Over 5 years'];
const YES_NO = ['Yes', 'No', 'Applied'];
const EMPTY = { name: '', phone: '', email: '', position: '', location: '', experience: '', psra: '', good_conduct: '', message: '', website: '' };

interface Attached { name: string; data: string; size: number }

const readAsDataUrl = (f: Blob) => new Promise<string>((ok, fail) => {
  const r = new FileReader();
  r.onload = () => ok(String(r.result));
  r.onerror = () => fail(r.error);
  r.readAsDataURL(f);
});
const base64Of = (dataUrl: string) => dataUrl.slice(dataUrl.indexOf(',') + 1);
const bytesOf = (b64: string) => Math.floor(b64.length * 3 / 4);
const sizeText = (n: number) => (n > 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);

// Phone photos are usually several MB: shrink them to a clear JPG under the 1 MB limit
async function shrinkPhoto(file: File): Promise<string> {
  const src = await readAsDataUrl(file);
  const im = new Image();
  await new Promise((ok, fail) => { im.onload = ok; im.onerror = fail; im.src = src; });
  for (const [side, quality] of [[1800, 0.8], [1400, 0.7], [1100, 0.6]] as const) {
    const scale = Math.min(1, side / Math.max(im.naturalWidth, im.naturalHeight));
    const c = document.createElement('canvas');
    c.width = Math.round(im.naturalWidth * scale); c.height = Math.round(im.naturalHeight * scale);
    const ctx = c.getContext('2d');
    if (!ctx) break;
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(im, 0, 0, c.width, c.height);
    const b64 = base64Of(c.toDataURL('image/jpeg', quality));
    if (bytesOf(b64) <= MAX_BYTES) return b64;
  }
  throw new Error('too big');
}

async function prepare(file: File): Promise<Attached> {
  const name = file.name || 'document';
  if (file.type === 'application/pdf' || /\.pdf$/i.test(name)) {
    if (file.size > MAX_BYTES) throw new Error(`This PDF is ${sizeText(file.size)}. The limit is 1 MB: please send a smaller PDF, or attach a photo of your CV instead.`);
    const data = base64Of(await readAsDataUrl(file));
    return { name, data, size: bytesOf(data) };
  }
  if (/^image\/(jpeg|png|webp)$/.test(file.type)) {
    if (file.size <= MAX_BYTES && file.type !== 'image/webp') {
      const data = base64Of(await readAsDataUrl(file));
      return { name, data, size: bytesOf(data) };
    }
    const data = await shrinkPhoto(file);   // WebP and large photos become a JPG
    return { name: name.replace(/\.\w+$/, '') + '.jpg', data, size: bytesOf(data) };
  }
  throw new Error('Please attach a PDF, JPG or PNG file. (iPhone HEIC photos: take a screenshot of the photo and attach that.)');
}

function ApplyForm() {
  const cr = site.careers || {};
  const jobs = list(cr.jobs).map(j => j.title || '').filter(Boolean);
  const [f, setF] = useState(EMPTY);
  const [file, setFile] = useState<Attached | null>(null);
  const [fileMsg, setFileMsg] = useState('');
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const set = (k: keyof typeof EMPTY) => (v: string) => setF(x => ({ ...x, [k]: v }));

  // /careers/?role=Security%20Guard picks that position
  useEffect(() => {
    const role = new URLSearchParams(window.location.search).get('role') || '';
    if (role) setF(x => ({ ...x, position: jobs.includes(role) ? role : 'Other' }));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const pick = async (input: HTMLInputElement) => {
    const chosen = input.files?.[0];
    setFile(null); setFileMsg('');
    if (!chosen) return;
    setFileMsg('Preparing file…');
    try { const a = await prepare(chosen); setFile(a); setFileMsg(`Attached: ${a.name} (${sizeText(a.size)})`); }
    catch (e) { input.value = ''; setFileMsg(e instanceof Error && e.message !== 'too big' ? e.message : 'This photo is too large. Please attach a smaller photo or a PDF under 1 MB.'); }
  };

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const d = Object.fromEntries(Object.entries(f).map(([k, v]) => [k, v.trim()])) as typeof EMPTY;
    const problem = !d.name ? 'Please enter your full name.'
      : !/^[+0-9 ()-]{9,20}$/.test(d.phone) ? 'Please enter a valid phone number, e.g. 0712 345 678.'
      : d.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.email) ? 'Please enter a valid email, or leave it empty.'
      : !d.position ? 'Please choose the position you are applying for.'
      : !consent ? 'Please tick the box to agree to our Privacy Policy.' : '';
    if (problem) return setStatus({ kind: 'err', text: problem });
    setBusy(true); setStatus(null);
    try {
      const r = await fetch('/api/apply', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...d, consent: true, file: file ? { name: file.name, data: file.data } : null }),
      });
      const out = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(out.error || 'We could not send your application.');
      setStatus({
        kind: 'ok',
        text: `Thank you, ${d.name}! Your application has been received. Our team reviews every application and will call you if you are shortlisted.` +
          (out.file_skipped ? ' (Our document inbox is full right now, so please bring your CV and certificates to the interview.)' : ''),
      });
      setF(EMPTY); setFile(null); setFileMsg(''); setConsent(false);
      form.reset();
    } catch (err) {
      setStatus({ kind: 'err', text: `${err instanceof Error ? err.message : 'We could not send your application.'} Please try again in a few minutes.` });
    }
    setBusy(false);
  };

  return (
    <form className="apply-form" noValidate onSubmit={submit}>
      <div className="grid2">
        <label>Full name *<input type="text" required maxLength={100} autoComplete="name" value={f.name} onChange={e => set('name')(e.target.value)} /></label>
        <label>Phone number *<input type="tel" required maxLength={30} autoComplete="tel" placeholder="e.g. 0712 345 678" value={f.phone} onChange={e => set('phone')(e.target.value)} /></label>
        <label>Email (optional)<input type="email" maxLength={150} autoComplete="email" value={f.email} onChange={e => set('email')(e.target.value)} /></label>
        <label>Position *
          <select required value={f.position} onChange={e => set('position')(e.target.value)}>
            <option value="">Choose a position</option>
            {jobs.map(j => <option key={j}>{j}</option>)}
            <option>Other</option>
          </select>
        </label>
        <label>Where do you live? (town)<input type="text" maxLength={100} autoComplete="address-level2" value={f.location} onChange={e => set('location')(e.target.value)} /></label>
        <label>Security work experience
          <select value={f.experience} onChange={e => set('experience')(e.target.value)}>
            <option value="">Choose</option>{EXPERIENCE.map(x => <option key={x}>{x}</option>)}
          </select>
        </label>
        <label>Do you have a PSRA guard registration?
          <select value={f.psra} onChange={e => set('psra')(e.target.value)}>
            <option value="">Choose</option>{YES_NO.map(x => <option key={x}>{x}</option>)}
          </select>
        </label>
        <label>Do you have a Certificate of Good Conduct?
          <select value={f.good_conduct} onChange={e => set('good_conduct')(e.target.value)}>
            <option value="">Choose</option>{YES_NO.map(x => <option key={x}>{x}</option>)}
          </select>
        </label>
      </div>
      <label>Tell us about yourself (optional)<textarea maxLength={2000} rows={4} value={f.message} onChange={e => set('message')(e.target.value)} /></label>
      <label>CV or certificates (optional, one PDF, JPG or PNG, up to 1 MB)
        <input type="file" accept=".pdf,application/pdf,image/jpeg,image/png,image/webp" onChange={e => pick(e.currentTarget)} />
      </label>
      <small className="hint" role="status" aria-live="polite">{fileMsg || 'Photos taken with your phone are made smaller automatically. Do not send your ID card: we will check it at the interview.'}</small>
      <div className="hp" aria-hidden="true"><label>Leave empty <input type="text" tabIndex={-1} autoComplete="off" value={f.website} onChange={e => set('website')(e.target.value)} /></label></div>
      <label className="check"><input type="checkbox" checked={consent} onChange={e => setConsent(e.target.checked)} /> I agree that {site.company?.short_name || 'RASS'} may use these details to consider my application, as explained in the <a href="/privacy/">Privacy Policy</a>.</label>
      <button className="btn" type="submit" disabled={busy}>{busy ? 'Sending…' : 'Submit Application'} <Arrow /></button>
      <div className={status ? `form-msg ${status.kind}` : 'form-msg'} role="status" aria-live="polite">{status?.text}</div>
    </form>
  );
}

export default function CareersPage() {
  const cr = site.careers || {};
  return (
    <>
      <IconSprite />
      <Header page="careers" />
      <section className="page-hero">
        <div className="container">
          <nav className="crumbs" aria-label="Breadcrumb"><a href="/">Home</a><span>/</span><b>Careers</b></nav>
          <h3>{cr.label || 'Careers'}</h3>
          <h1>{cr.heading || 'Join Our Team'}</h1>
        </div>
      </section>
      <section className="careers-page layout_padding">
        <div className="container careers-grid">
          <aside>
            <h2>Open positions</h2>
            <p>{cr.text}</p>
            <ul className="open-jobs">
              {list(cr.jobs).map((j, i) => <li key={i}><b>{j.title}</b><span>{j.details}</span></li>)}
            </ul>
            {cr.warning && <p className="warn"><b>Note:</b> {cr.warning}</p>}
          </aside>
          <div id="apply" className="apply-box">
            <h2>{cr.apply_heading || 'Apply Online'}</h2>
            <p>{cr.apply_text}</p>
            <ApplyForm />
          </div>
        </div>
      </section>
      <Info page="careers" />
      <Footer />
    </>
  );
}
