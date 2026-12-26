// Step 3 of the build: fills dist/index.html with the rendered page, writes the privacy page,
// robots.txt and sitemap.xml, and copies the photos and the admin area into dist/.
import { readFileSync, writeFileSync, mkdirSync, rmSync, cpSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { INDEXNOW_KEY } from './notify-search.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'dist');
const SSR = join(ROOT, 'dist-ssr');
const { renderApp, homeHead, renderPrivacyPage, sitemapUrl, renderBlogIndex, renderBlogPost, blogPosts, blogHead, siteName, renderCareers, careersHead } = await import(pathToFileURL(join(SSR, 'entry-server.js')).href);

const template = readFileSync(join(OUT, 'index.html'), 'utf8');
const page = (head, html, data = '') =>
  template.replace('<!--app-head-->', head).replace('<div id="root"><!--app-html-->', `<div id="root"${data}>${html}`);
writeFileSync(join(OUT, 'index.html'), page(homeHead(), renderApp()));

// Blog: /blog/ and one folder per published post
const posts = blogPosts();
mkdirSync(join(OUT, 'blog'), { recursive: true });
writeFileSync(join(OUT, 'blog', 'index.html'), page(blogHead(), renderBlogIndex(), ' data-page="blog"'));
for (const p of posts) {
  mkdirSync(join(OUT, 'blog', p.slug), { recursive: true });
  writeFileSync(join(OUT, 'blog', p.slug, 'index.html'), page(blogHead(p.slug), renderBlogPost(p.slug), ` data-page="post" data-slug="${p.slug}"`));
}
mkdirSync(join(OUT, 'careers'), { recursive: true });
writeFileSync(join(OUT, 'careers', 'index.html'), page(careersHead(), renderCareers(), ' data-page="careers"'));
mkdirSync(join(OUT, 'privacy'), { recursive: true });
writeFileSync(join(OUT, 'privacy', 'index.html'), renderPrivacyPage());

cpSync(join(ROOT, 'assets'), join(OUT, 'assets'), { recursive: true });
if (existsSync(join(ROOT, 'admin'))) cpSync(join(ROOT, 'admin'), join(OUT, 'admin'), { recursive: true });

const url = sitemapUrl();
writeFileSync(join(OUT, 'robots.txt'), `User-agent: *\nAllow: /\nDisallow: /admin/\n${url ? `Sitemap: ${url}/sitemap.xml\n` : ''}`);
if (url) {
  const day = new Date().toISOString().slice(0, 10);
  const urls = [
    `<url><loc>${url}/</loc><lastmod>${day}</lastmod><priority>1.0</priority></url>`,
    `<url><loc>${url}/blog/</loc><lastmod>${posts[0]?.date || day}</lastmod><priority>0.7</priority></url>`,
    ...posts.map(p => `<url><loc>${url}/blog/${p.slug}/</loc>${/^\d{4}-\d{2}-\d{2}$/.test(p.date) ? `<lastmod>${p.date}</lastmod>` : ''}<priority>0.6</priority></url>`),
    `<url><loc>${url}/careers/</loc><lastmod>${day}</lastmod><priority>0.6</priority></url>`,
    `<url><loc>${url}/privacy/</loc><lastmod>${day}</lastmod><priority>0.3</priority></url>`,
  ];
  writeFileSync(join(OUT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  ${urls.join('\n  ')}\n</urlset>\n`);

  // Blog RSS feed: Google, Bing and feed readers check it for new posts. The "hub" line lets
  // the build tell Google's WebSub hub about new posts the moment they are published.
  if (posts.length) {
    const x = v => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    const rfc = d => (/^\d{4}-\d{2}-\d{2}$/.test(d) ? new Date(d + 'T08:00:00Z') : new Date()).toUTCString();
    const items = posts.map(p => `    <item>
      <title>${x(p.title)}</title>
      <link>${url}/blog/${p.slug}/</link>
      <guid isPermaLink="true">${url}/blog/${p.slug}/</guid>
      <pubDate>${rfc(p.date)}</pubDate>
      ${p.author ? `<dc:creator>${x(p.author)}</dc:creator>` : ''}
      <description>${x(p.summary)}</description>
    </item>`).join('\n');
    writeFileSync(join(OUT, 'blog', 'feed.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://purl.org/dc/elements/1.1/">
  <channel>
    <title>${x(siteName())} Blog</title>
    <link>${url}/blog/</link>
    <description>Security tips and news from ${x(siteName())}.</description>
    <language>en-ke</language>
    <lastBuildDate>${rfc(posts[0].date)}</lastBuildDate>
    <atom:link href="${url}/blog/feed.xml" rel="self" type="application/rss+xml"/>
    <atom:link href="https://pubsubhubbub.appspot.com/" rel="hub"/>
${items}
  </channel>
</rss>
`);
  }
  // Key file that proves to Bing and other IndexNow search engines that the notices are from us
  writeFileSync(join(OUT, `${INDEXNOW_KEY}.txt`), INDEXNOW_KEY);
}
rmSync(SSR, { recursive: true, force: true });
console.log(`Built dist/ from content/site.json and ${posts.length} blog post(s)`);
