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
function memCmd([cmd, ...a]) {
  const now = Date.now();
  for (const [k, t] of mem.exp) if (t <= now) { mem.kv.delete(k); mem.exp.delete(k); }
  switch (cmd.toUpperCase()) {
    case 'SET': mem.kv.set(a[0], a[1]); return 'OK';
    case 'GET': return mem.kv.has(a[0]) ? mem.kv.get(a[0]) : null;
    case 'MGET': return a.map(k => (mem.kv.has(k) ? mem.kv.get(k) : null));
    case 'DEL': return a.reduce((n, k) => n + (mem.kv.delete(k) ? 1 : 0), 0);
    case 'INCR': { const v = Number(mem.kv.get(a[0]) || 0) + 1; mem.kv.set(a[0], String(v)); return v; }
    case 'EXPIRE': mem.exp.set(a[0], now + Number(a[1]) * 1000); return 1;
    case 'ZADD': mem.z.set(a[2], Number(a[1])); return 1;
    case 'ZREM': return mem.z.delete(a[1]) ? 1 : 0;
    case 'ZCARD': return mem.z.size;
    case 'ZREVRANGE': {
      const ids = [...mem.z.entries()].sort((x, y) => y[1] - x[1]).map(e => e[0]);
      return ids.slice(Number(a[1]), Number(a[2]) + 1);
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

export async function addEnquiry(rec) {
  await redis(['SET', KEY(rec.id), JSON.stringify(rec)], ['ZADD', INDEX, String(rec.ts), rec.id]);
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

export async function saveEnquiry(rec) {
  await redis(['SET', KEY(rec.id), JSON.stringify(rec)]);
}

export async function deleteEnquiry(id) {
  await redis(['DEL', KEY(id)], ['ZREM', INDEX, id]);
}

// Counts hits per key within a time window (used for rate limiting). Returns the new count.
export async function hit(key, windowSeconds) {
  const [n] = await redis(['INCR', key]);
  if (Number(n) === 1) await redis(['EXPIRE', key, String(windowSeconds)]);
  return Number(n);
}
