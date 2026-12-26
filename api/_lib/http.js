// Small helpers shared by the API functions (work on Vercel and in the local dev server).
import { timingSafeEqual, createHash } from 'node:crypto';

export function send(res, status, data) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(data));
}

export async function readJson(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') { try { return JSON.parse(req.body); } catch { return null; } }
  let raw = '';
  for await (const chunk of req) { raw += chunk; if (raw.length > 20000) return null; }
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
