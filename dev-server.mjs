// Local test server: builds the React site, serves ./dist and runs the /api functions.
// Enquiries are kept in memory (lost on restart). Local admin password: ADMIN_PASSWORD env or "rass-local-test".
// Run: node dev-server.mjs   then open http://localhost:8000
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { join, extname, normalize, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

// Uses an in-memory store unless a real database URL is given (REDIS_URL=...)
if (!process.env.REDIS_URL) process.env.RASS_DEV_MEMORY = '1';
process.env.ADMIN_PASSWORD ||= 'rass-local-test';
const ROOT = dirname(fileURLToPath(import.meta.url));
const PUBLIC = join(ROOT, 'dist');
const PORT = Number(process.env.PORT || 8000);
// Apply the same response headers as vercel.json, so security headers are tested locally too
const VERCEL_HEADERS = JSON.parse(await readFile(join(ROOT, 'vercel.json'), 'utf8')).headers || [];
const applyHeaders = (res, path) => {
  for (const rule of VERCEL_HEADERS) if (new RegExp('^' + rule.source + '$').test(path)) for (const h of rule.headers) res.setHeader(h.key, h.value);
};
const build = () => execFileSync('npm', ['run', 'build'], { cwd: ROOT, stdio: 'inherit', shell: true });
build();

const routes = {
  '/api/enquiry': () => import('./api/enquiry.js'),
  '/api/admin/enquiries': () => import('./api/admin/enquiries.js'),
  '/api/apply': () => import('./api/apply.js'),
  '/api/admin/applications': () => import('./api/admin/applications.js'),
};
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.yml': 'text/yaml',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.txt': 'text/plain', '.xml': 'application/xml' };

createServer(async (req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  console.log(req.method, path);
  try {
    applyHeaders(res, path);
    if (routes[path]) return (await routes[path]()).default(req, res);
    let file = normalize(join(PUBLIC, path));
    if (!file.startsWith(PUBLIC)) { res.statusCode = 403; return res.end('Forbidden'); }
    // Like Vercel: a folder address is served with or without the trailing slash, no redirect
    if ((await stat(file).catch(() => null))?.isDirectory()) file = join(file, 'index.html');
    const data = await readFile(file);
    res.setHeader('Content-Type', TYPES[extname(file).toLowerCase()] || 'application/octet-stream');
    res.end(data);
  } catch (err) {
    res.statusCode = err.code === 'ENOENT' ? 404 : 500;
    res.end(err.code === 'ENOENT' ? 'Not found' : 'Server error');
    if (err.code !== 'ENOENT') console.error(err);
  }
}).listen(PORT, '127.0.0.1', () => console.log(`RASS dev server: http://localhost:${PORT}  (admin password: ${process.env.ADMIN_PASSWORD})`));
