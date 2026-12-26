// Storage for enquiries. Works with whichever free database is connected in the Vercel dashboard:
//  - "Redis" (Redis Cloud) from Vercel Marketplace: provides REDIS_URL (redis:// or rediss://)
//  - "Upstash for Redis": provides KV_REST_API_URL / KV_REST_API_TOKEN
//    (older setups: UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN)
// For local testing only, RASS_DEV_MEMORY=1 keeps data in memory instead.

const REDIS_URL = process.env.REDIS_URL || process.env.KV_URL || '';
const URL_ = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || '';
const TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || '';
const DEV_MEMORY = process.env.RASS_DEV_MEMORY === '1';

export const storeReady = () => DEV_MEMORY || Boolean(REDIS_URL) || Boolean(URL_ && TOKEN);

// One shared connection per server instance, reused between requests
async function tcpClient() {
  if (!globalThis.__rassRedis) {
    globalThis.__rassRedis = (async () => {
      const { createClient } = await import('redis');
      const client = createClient({ url: REDIS_URL, socket: { connectTimeout: 8000, reconnectStrategy: n => (n > 3 ? false : 500) } });
      client.on('error', err => console.error('redis error:', err.message));
      await client.connect();
      return client;
    })().catch(err => { globalThis.__rassRedis = null; throw err; });
  }
  return globalThis.__rassRedis;
}

// ---------- in-memory store (local development only) ----------
const mem = globalThis.__rassMem || (globalThis.__rassMem = { kv: new Map(), z: new Map(), exp: new Map() });
const zset = key => { if (!mem.z.has(key)) mem.z.set(key, new Map()); return mem.z.get(key); };
function memCmd([cmd, ...a]) {
  const now = Date.now();
  for (const [k, t] of mem.exp) if (t <= now) { mem.kv.delete(k); mem.exp.delete(k); }
  switch (cmd.toUpperCase()) {
    case 'SET': {
      mem.kv.set(a[0], a[1]); mem.exp.delete(a[0]);
      const ex = a.findIndex(x => String(x).toUpperCase() === 'EX');
      if (ex > -1) mem.exp.set(a[0], now + Number(a[ex + 1]) * 1000);
      return 'OK';
    }
    case 'GET': return mem.kv.has(a[0]) ? mem.kv.get(a[0]) : null;
    case 'MGET': return a.map(k => (mem.kv.has(k) ? mem.kv.get(k) : null));
    case 'DEL': return a.reduce((n, k) => n + (mem.kv.delete(k) ? 1 : 0), 0);
    case 'INCR': { const v = Number(mem.kv.get(a[0]) || 0) + 1; mem.kv.set(a[0], String(v)); return v; }
    case 'EXPIRE': mem.exp.set(a[0], now + Number(a[1]) * 1000); return 1;
    case 'TTL': return !mem.kv.has(a[0]) ? -2 : mem.exp.has(a[0]) ? Math.ceil((mem.exp.get(a[0]) - now) / 1000) : -1;
    case 'ZADD': zset(a[0]).set(a[2], Number(a[1])); return 1;
    case 'ZREM': return a.slice(1).reduce((n, id) => n + (zset(a[0]).delete(id) ? 1 : 0), 0);
    case 'ZCARD': return zset(a[0]).size;
    case 'ZRANGE': case 'ZREVRANGE': {
      const ids = [...zset(a[0]).entries()].sort((x, y) => cmd.toUpperCase() === 'ZRANGE' ? x[1] - y[1] : y[1] - x[1]).map(e => e[0]);
      const end = Number(a[2]) < 0 ? ids.length + Number(a[2]) : Number(a[2]);
      return ids.slice(Number(a[1]), end + 1);
    }
    case 'ZREMRANGEBYSCORE': {
      const max = Number(a[2]); let n = 0; const z = zset(a[0]);
      for (const [id, sc] of z) if (sc <= max) { z.delete(id); n++; }
      return n;
    }
    default: throw new Error('Unsupported dev command ' + cmd);
  }
}

// Run several Redis commands in one request; returns their results in order.
export async function redis(...commands) {
  if (DEV_MEMORY) return commands.map(memCmd);
  if (REDIS_URL) {
    const client = await tcpClient();
    // Commands sent together are pipelined automatically by the client
    return Promise.all(commands.map(c => client.sendCommand(c.map(String))));
  }
  if (!URL_ || !TOKEN) throw Object.assign(new Error('Database not connected'), { code: 'NO_DB' });
  const r = await fetch(URL_.replace(/\/+$/, '') + '/pipeline', {
    method: 'POST',
    headers: { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(commands),
  });
  if (!r.ok) throw new Error('Database error ' + r.status);
  const out = await r.json();
  return out.map(x => { if (x.error) throw new Error(x.error); return x.result; });
}

// ---------- enquiry helpers ----------
const KEY = id => `enq:${id}`;
const INDEX = 'enquiries';
// Enquiries delete themselves after this many months (matches the Privacy Policy). Override with RETENTION_MONTHS in Vercel.
const RETENTION_MONTHS = Math.max(1, Number(process.env.RETENTION_MONTHS) || 24);
const RETENTION_MS = RETENTION_MONTHS * 30.44 * 24 * 3600 * 1000;
// Never keep more than this many enquiries, so a spam flood can't fill the free database
export const MAX_ENQUIRIES = Math.max(100, Number(process.env.MAX_ENQUIRIES) || 3000);

// Seconds left until a record must be deleted (at least 60 so a save never fails)
const secondsLeft = rec => String(Math.max(60, Math.ceil((Number(rec.ts) + RETENTION_MS - Date.now()) / 1000)));

export async function addEnquiry(rec) {
  const cutoff = Date.now() - RETENTION_MS;
  const [, , , count] = await redis(
    ['SET', KEY(rec.id), JSON.stringify(rec), 'EX', secondsLeft(rec)],
    ['ZADD', INDEX, String(rec.ts), rec.id],
    ['ZREMRANGEBYSCORE', INDEX, '-inf', String(cutoff)],   // drop index entries older than the retention period
    ['ZCARD', INDEX],
  );
  const extra = Number(count) - MAX_ENQUIRIES;
  if (extra > 0) {                                         // over the cap: remove the oldest ones
    const [old] = await redis(['ZRANGE', INDEX, '0', String(extra - 1)]);
    if (old && old.length) await redis(['DEL', ...old.map(KEY)], ['ZREM', INDEX, ...old]);
  }
}

export async function listEnquiries(limit = 500) {
  const [ids] = await redis(['ZREVRANGE', INDEX, '0', String(limit - 1)]);
  if (!ids || !ids.length) return [];
  const [vals] = await redis(['MGET', ...ids.map(KEY)]);
  return vals.map(v => { try { return v ? JSON.parse(v) : null; } catch { return null; } }).filter(Boolean);
}

export async function getEnquiry(id) {
  const [v] = await redis(['GET', KEY(id)]);
  return v ? JSON.parse(v) : null;
}

// Saving a status change or note keeps the original deletion date
export async function saveEnquiry(rec) {
  await redis(['SET', KEY(rec.id), JSON.stringify(rec), 'EX', secondsLeft(rec)]);
}

export async function deleteEnquiry(id) {
  await redis(['DEL', KEY(id)], ['ZREM', INDEX, id]);
}

// Counts hits per key within a time window (used for rate limiting). Returns the new count.
// The window always gets an expiry, even if an earlier request failed half-way.
export async function hit(key, windowSeconds) {
  const [n, ttl] = await redis(['INCR', key], ['TTL', key]);
  if (Number(ttl) < 0) await redis(['EXPIRE', key, String(windowSeconds)]);
  return Number(n);
}

// ---------- job applications (from /careers/) ----------
// Each application is one record; an attached CV or certificate is stored separately so lists stay small.
const APP = id => `app:${id}`;
const APP_FILE = id => `appfile:${id}`;
const APP_INDEX = 'applications';
const FILE_INDEX = 'appfiles';
// Applications delete themselves after this many months (Privacy Policy). Override with APP_RETENTION_MONTHS in Vercel.
const APP_RETENTION_MS = Math.max(1, Number(process.env.APP_RETENTION_MONTHS) || 6) * 30.44 * 24 * 3600 * 1000;
export const MAX_APPLICATIONS = Math.max(50, Number(process.env.MAX_APPLICATIONS) || 1000);
// Attached files are the big items; keep at most this many so the free database never fills up
export const MAX_APP_FILES = Math.max(5, Number(process.env.MAX_APP_FILES) || 20);
const appSecondsLeft = rec => String(Math.max(60, Math.ceil((Number(rec.ts) + APP_RETENTION_MS - Date.now()) / 1000)));

// How many attached files are stored right now (old entries are pruned first)
export async function countAppFiles() {
  const [, n] = await redis(['ZREMRANGEBYSCORE', FILE_INDEX, '-inf', String(Date.now() - APP_RETENTION_MS)], ['ZCARD', FILE_INDEX]);
  return Number(n);
}

export async function addApplication(rec, file) {
  const ttl = appSecondsLeft(rec);
  const cmds = [
    ['SET', APP(rec.id), JSON.stringify(rec), 'EX', ttl],
    ['ZADD', APP_INDEX, String(rec.ts), rec.id],
    ['ZREMRANGEBYSCORE', APP_INDEX, '-inf', String(Date.now() - APP_RETENTION_MS)],
  ];
  if (file) cmds.push(['SET', APP_FILE(rec.id), JSON.stringify(file), 'EX', ttl], ['ZADD', FILE_INDEX, String(rec.ts), rec.id]);
  cmds.push(['ZCARD', APP_INDEX]);
  const out = await redis(...cmds);
  const extra = Number(out[out.length - 1]) - MAX_APPLICATIONS;
  if (extra > 0) {
    const [old] = await redis(['ZRANGE', APP_INDEX, '0', String(extra - 1)]);
    if (old && old.length) await redis(['DEL', ...old.map(APP), ...old.map(APP_FILE)], ['ZREM', APP_INDEX, ...old], ['ZREM', FILE_INDEX, ...old]);
  }
}

export async function listApplications(limit = 1000) {
  const [ids] = await redis(['ZREVRANGE', APP_INDEX, '0', String(limit - 1)]);
  if (!ids || !ids.length) return [];
  const [vals] = await redis(['MGET', ...ids.map(APP)]);
  return vals.map(v => { try { return v ? JSON.parse(v) : null; } catch { return null; } }).filter(Boolean);
}

export async function getApplication(id) {
  const [v] = await redis(['GET', APP(id)]);
  return v ? JSON.parse(v) : null;
}

export async function getApplicationFile(id) {
  const [v] = await redis(['GET', APP_FILE(id)]);
  return v ? JSON.parse(v) : null;
}

export async function saveApplication(rec) {
  await redis(['SET', APP(rec.id), JSON.stringify(rec), 'EX', appSecondsLeft(rec)]);
}

// Deleting only the file frees space but keeps the application details
export async function deleteApplicationFile(id) {
  await redis(['DEL', APP_FILE(id)], ['ZREM', FILE_INDEX, id]);
}

export async function deleteApplication(id) {
  await redis(['DEL', APP(id), APP_FILE(id)], ['ZREM', APP_INDEX, id], ['ZREM', FILE_INDEX, id]);
}
