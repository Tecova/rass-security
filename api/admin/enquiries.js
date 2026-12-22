// /api/admin/enquiries : the admin page's API. Requires the ADMIN_PASSWORD set in Vercel.
//   GET                      -> list enquiries (newest first)
//   PATCH  {id, status, note} -> update status / private note
//   DELETE ?id=...           -> delete one enquiry
import { send, readJson, clientIp, ipKey, safeEqual, clean } from '../_lib/http.js';
import { storeReady, listEnquiries, getEnquiry, saveEnquiry, deleteEnquiry, hit, redis } from '../_lib/store.js';

const STATUSES = ['new', 'contacted', 'won', 'closed'];

export default async function handler(req, res) {
  const password = process.env.ADMIN_PASSWORD || '';
  if (password.length < 8) return send(res, 503, { error: 'Admin password is not set up yet (ADMIN_PASSWORD in Vercel, at least 8 characters)' });
  if (!storeReady()) return send(res, 503, { error: 'Database is not connected yet (create the Upstash Redis database in Vercel)' });

  // Lock out a visitor for 15 minutes after 10 wrong passwords
  const failKey = `rl:fail:${ipKey(clientIp(req))}`;
  const auth = String(req.headers.authorization || '');
  const given = auth.startsWith('Bearer ') ? auth.slice(7) : '';
  try {
    const [fails] = await redis(['GET', failKey]);
    if (Number(fails || 0) >= 10) return send(res, 429, { error: 'Too many wrong passwords. Try again in 15 minutes.' });
    if (!given || !safeEqual(given, password)) {
      await hit(failKey, 900);
      return send(res, 401, { error: 'Wrong password' });
    }

    if (req.method === 'GET') {
      const items = await listEnquiries(1000);
      return send(res, 200, { items });
    }

    if (req.method === 'PATCH') {
      const body = await readJson(req);
      const id = clean(body?.id, 64);
      const rec = id && await getEnquiry(id);
      if (!rec) return send(res, 404, { error: 'Enquiry not found' });
      if (body.status !== undefined) {
        if (!STATUSES.includes(body.status)) return send(res, 400, { error: 'Invalid status' });
        rec.status = body.status;
      }
      if (body.note !== undefined) rec.note = clean(body.note, 2000);
      rec.updated_at = new Date().toISOString();
      await saveEnquiry(rec);
      return send(res, 200, { item: rec });
    }

    if (req.method === 'DELETE') {
      const id = clean(new URL(req.url, 'http://x').searchParams.get('id'), 64);
      if (!id) return send(res, 400, { error: 'Missing id' });
      await deleteEnquiry(id);
      return send(res, 200, { ok: true });
    }

    res.setHeader('Allow', 'GET, PATCH, DELETE');
    return send(res, 405, { error: 'Method not allowed' });
  } catch (err) {
    console.error('admin api failed:', err.message);
    return send(res, 500, { error: 'Server error, please try again' });
  }
}
