// Step 4 of the build, on the live site only: tells search engines what just changed.
//  - Google: pings Google's WebSub hub with the blog feed, so Google learns about new posts
//    straight away. (Google has no instant indexing service for blogs; this plus the
//    sitemap and feed in Search Console is the supported route.)
//  - Bing, Yandex, Seznam, Naver and others: sends the changed pages to IndexNow.
// It compares the new sitemap with the one currently live, so only new, re-dated or removed
// pages are sent (plus the home and blog pages when posts change). It never fails the build.
import { readFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

// Public by design: IndexNow checks that https://<site>/<key>.txt contains this key.
export const INDEXNOW_KEY = '3896b953058431b803f730ec36b022f3';

const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'dist');

const entries = xml => new Map([...String(xml).matchAll(/<url><loc>([^<]+)<\/loc>(?:<lastmod>([^<]+)<\/lastmod>)?/g)].map(m => [m[1], m[2] || '']));

async function get(url, opts = {}) {
  const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 15000);
  try { return await fetch(url, { ...opts, signal: ctl.signal }); } finally { clearTimeout(t); }
}

async function main() {
  if (process.env.VERCEL_ENV !== 'production') { console.log('Search notice: skipped (not the live site)'); return; }
  const sitemapFile = join(OUT, 'sitemap.xml');
  if (!existsSync(sitemapFile)) return;
  const next = entries(readFileSync(sitemapFile, 'utf8'));
  const home = [...next.keys()][0];
  if (!home) return;
  const base = home.replace(/\/$/, '');
  const host = new URL(base).host;

  // What is live right now (before this version goes out)
  let live = null;
  try { const r = await get(`${base}/sitemap.xml`); if (r.ok) live = entries(await r.text()); } catch {}

  const isPost = u => u.includes('/blog/') && !u.endsWith('/blog/');
  let changed;
  if (!live || !live.size) changed = [...next.keys()];
  else {
    changed = [home];   // every publish is a content change, which shows on the home page
    const postChanges = [];
    for (const [u, d] of next) if (isPost(u) && live.get(u) !== d) postChanges.push(u);   // new or re-dated
    for (const u of live.keys()) if (isPost(u) && !next.has(u)) postChanges.push(u);      // removed or unpublished
    if (postChanges.length) changed.push(`${base}/blog/`, ...postChanges);
  }
  changed = [...new Set(changed)];

  try {
    const r = await get('https://api.indexnow.org/indexnow', {
      method: 'POST', headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify({ host, key: INDEXNOW_KEY, keyLocation: `${base}/${INDEXNOW_KEY}.txt`, urlList: changed }),
    });
    console.log(`IndexNow: sent ${changed.length} page(s), answer ${r.status}`);
  } catch (e) { console.log(`IndexNow: not sent (${e.name})`); }

  if (existsSync(join(OUT, 'blog', 'feed.xml')) && changed.some(u => u.includes('/blog/'))) {
    try {
      const r = await get('https://pubsubhubbub.appspot.com/', {
        method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ 'hub.mode': 'publish', 'hub.url': `${base}/blog/feed.xml` }).toString(),
      });
      console.log(`Google WebSub hub: notified, answer ${r.status}`);
    } catch (e) { console.log(`Google WebSub hub: not notified (${e.name})`); }
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(e => console.log('Search notice skipped:', e?.message));
}
