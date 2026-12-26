// Small helpers shared by the API functions (work on Vercel and in the local dev server).
import { timingSafeEqual, createHash } from 'node:crypto';

export function send(res, status, data) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(data));
}

export async function readJson(req, maxChars = 20000) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') { try { return req.body.length > maxChars ? null : JSON.parse(req.body); } catch { return null; } }
  let raw = '';
  for await (const chunk of req) { raw += chunk; if (raw.length > maxChars) return null; }
  try { return raw ? JSON.parse(raw) : {}; } catch { return null; }
}

// Vercel sets x-vercel-forwarded-for / x-real-ip itself (visitors can't fake them), so prefer those
export function clientIp(req) {
  const h = req.headers;
  const ip = h['x-vercel-forwarded-for'] || h['x-real-ip'] || (process.env.VERCEL ? h['x-forwarded-for'] : '');
  return String(ip || '').split(',')[0].trim() || req.socket?.remoteAddress || 'unknown';
}

// Hash the IP so rate-limit keys never store a visitor's raw IP address
export const ipKey = ip => createHash('sha256').update('rass:' + ip).digest('hex').slice(0, 24);

export function safeEqual(a, b) {
  const x = createHash('sha256').update(String(a)).digest();
  const y = createHash('sha256').update(String(b)).digest();
  return timingSafeEqual(x, y);
}

export const clean = (v, max) => String(v ?? '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim().slice(0, max);

// Checks the admin password (Authorization: Bearer ...). Sends the error itself and returns false when not allowed.
// Locks a visitor out for 15 minutes after 10 wrong passwords.
export async function requireAdmin(req, res, { storeReady, redis, hit }) {
  const password = process.env.ADMIN_PASSWORD || '';
  if (password.length < 8) { send(res, 503, { error: 'Admin password is not set up yet (ADMIN_PASSWORD in Vercel, at least 8 characters)' }); return false; }
  if (!storeReady()) { send(res, 503, { error: 'Database is not connected yet (connect the Redis database in Vercel)' }); return false; }
  const failKey = `rl:fail:${ipKey(clientIp(req))}`;
  const auth = String(req.headers.authorization || '');
  const given = auth.startsWith('Bearer ') ? auth.slice(7) : '';
  const [fails] = await redis(['GET', failKey]);
  if (Number(fails || 0) >= 10) { send(res, 429, { error: 'Too many wrong passwords. Try again in 15 minutes.' }); return false; }
  if (!given || !safeEqual(given, password)) { await hit(failKey, 900); send(res, 401, { error: 'Wrong password' }); return false; }
  return true;
}
