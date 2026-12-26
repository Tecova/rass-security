// POST /api/apply : saves a job application from the /careers/ page, with an optional CV or certificate.
// The file arrives as base64 and is checked by its content (PDF, JPG or PNG only), never by its name.
import { randomBytes } from 'node:crypto';
import { send, readJson, clientIp, ipKey, clean } from './_lib/http.js';
import { storeReady, addApplication, countAppFiles, MAX_APP_FILES, hit } from './_lib/store.js';

const PHONE = /^[+0-9 ()-]{9,20}$/;
const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const MAX_FILE_BYTES = 1024 * 1024;   // 1 MB
const CHOICES = {
  experience: ['None', 'Less than 1 year', '1–3 years', '3–5 years', 'Over 5 years'],
  psra: ['Yes', 'No', 'Applied'],
  good_conduct: ['Yes', 'No', 'Applied'],
};

// Works out the real file type from its first bytes
function sniff(buf) {
  if (buf.subarray(0, 5).toString('latin1') === '%PDF-') return { type: 'application/pdf', ext: 'pdf' };
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return { type: 'image/jpeg', ext: 'jpg' };
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return { type: 'image/png', ext: 'png' };
  return null;
}

export default async function handler(req, res) {
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return send(res, 405, { error: 'Method not allowed' }); }
  if (!storeReady()) return send(res, 503, { error: 'Applications are not set up yet' });

  const body = await readJson(req, 1_600_000);
  if (!body || typeof body !== 'object') return send(res, 400, { error: 'The application is too large or invalid. Attach a file under 1 MB.' });
  if (clean(body.website, 200)) return send(res, 200, { ok: true });   // spam trap

  const rec = {
    name: clean(body.name, 100),
    phone: clean(body.phone, 30),
    email: clean(body.email, 150).toLowerCase(),
    position: clean(body.position, 120),
    location: clean(body.location, 100),
    experience: clean(body.experience, 40),
    psra: clean(body.psra, 20),
    good_conduct: clean(body.good_conduct, 20),
    message: clean(body.message, 2000),
  };
  if (!rec.name) return send(res, 400, { error: 'Please enter your full name' });
  if (!PHONE.test(rec.phone)) return send(res, 400, { error: 'Please enter a valid phone number' });
  if (rec.email && !EMAIL.test(rec.email)) return send(res, 400, { error: 'Please enter a valid email, or leave it empty' });
  if (!rec.position) return send(res, 400, { error: 'Please choose the position you are applying for' });
  for (const [k, opts] of Object.entries(CHOICES)) if (rec[k] && !opts.includes(rec[k])) return send(res, 400, { error: 'Invalid choice' });
  if (body.consent !== true) return send(res, 400, { error: 'Please agree to the Privacy Policy to apply' });

  let file = null;
  if (body.file && typeof body.file === 'object' && body.file.data) {
    const data = String(body.file.data);
    if (!/^[A-Za-z0-9+/=]+$/.test(data)) return send(res, 400, { error: 'The attached file could not be read' });
    const buf = Buffer.from(data, 'base64');
    if (!buf.length) return send(res, 400, { error: 'The attached file is empty' });
    if (buf.length > MAX_FILE_BYTES) return send(res, 400, { error: 'The attached file is larger than 1 MB' });
    const kind = sniff(buf);
    if (!kind) return send(res, 400, { error: 'Please attach a PDF, JPG or PNG file' });
    file = { ...kind, size: buf.length, name: clean(body.file.name, 120).replace(/[^\w .()-]/g, '_') || `document.${kind.ext}`, data: buf.toString('base64') };
  }

  try {
    if (await hit(`rl:app:${ipKey(clientIp(req))}`, 3600) > 5) return send(res, 429, { error: 'Too many applications from this connection. Please try again later.' });
    if (await hit('rl:app:all', 3600) > 100) return send(res, 429, { error: 'We are receiving too many applications right now. Please try again later.' });
    let fileNote = '';
    if (file && await countAppFiles() >= MAX_APP_FILES) { file = null; fileNote = 'full'; }

    const ts = Date.now();
    const id = ts.toString(36) + randomBytes(4).toString('hex');
    await addApplication({
      id, ts, created_at: new Date(ts).toISOString(), status: 'new', ...rec,
      file: file ? { name: file.name, type: file.type, size: file.size } : null,
    }, file);
    return send(res, 200, { ok: true, file_skipped: fileNote === 'full' });
  } catch (err) {
    console.error('application save failed:', err.message);
    return send(res, 500, { error: 'Could not save your application' });
  }
}
