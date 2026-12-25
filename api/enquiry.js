// POST /api/enquiry : saves a quote request or newsletter sign-up from the website forms.
import { randomBytes } from 'node:crypto';
import { send, readJson, clientIp, ipKey, clean } from './_lib/http.js';
import { storeReady, addEnquiry, hit } from './_lib/store.js';

const PHONE = /^[+0-9 ()-]{9,20}$/;
const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export default async function handler(req, res) {
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return send(res, 405, { error: 'Method not allowed' }); }
  if (!storeReady()) return send(res, 503, { error: 'Enquiry storage is not set up yet' });

  const body = await readJson(req);
  if (!body || typeof body !== 'object') return send(res, 400, { error: 'Invalid request' });

  // Spam trap: real visitors never fill the hidden "website" field
  if (clean(body.website, 200)) return send(res, 200, { ok: true });

  const type = body.type === 'newsletter' ? 'newsletter' : 'quote';
  const rec = {
    type,
    name: clean(body.name, 100),
    phone: clean(body.phone, 30),
    email: clean(body.email, 150).toLowerCase(),
    service: clean(body.service, 120),
    message: clean(body.message, 2000),
  };

  if (type === 'quote') {
    if (!rec.name) return send(res, 400, { error: 'Name is required' });
    if (!PHONE.test(rec.phone)) return send(res, 400, { error: 'A valid phone number is required' });
    if (!rec.service) return send(res, 400, { error: 'Please choose a service' });
  }
  if ((type === 'newsletter' || rec.email) && !EMAIL.test(rec.email)) return send(res, 400, { error: 'A valid email is required' });

  try {
    // At most 20 submissions per visitor per hour
    if (await hit(`rl:enq:${ipKey(clientIp(req))}`, 3600) > 20) return send(res, 429, { error: 'Too many requests, please try again later' });
    // Site-wide cap: at most 300 submissions per hour from everyone together (stops floods from many addresses)
    if (await hit('rl:enq:all', 3600) > 300) return send(res, 429, { error: 'We are receiving too many requests right now. Please call or WhatsApp us instead.' });

    const ts = Date.now();
    await addEnquiry({ id: ts.toString(36) + randomBytes(4).toString('hex'), ts, created_at: new Date(ts).toISOString(), status: 'new', ...rec });
    return send(res, 200, { ok: true });
  } catch (err) {
    console.error('enquiry save failed:', err.message);
    return send(res, 500, { error: 'Could not save your request' });
  }
}
