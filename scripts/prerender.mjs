// Step 3 of the build: fills dist/index.html with the rendered page, writes the privacy page,
// robots.txt and sitemap.xml, and copies the photos and the admin area into dist/.
import { readFileSync, writeFileSync, mkdirSync, rmSync, cpSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'dist');
const SSR = join(ROOT, 'dist-ssr');
const { renderApp, homeHead, renderPrivacyPage, sitemapUrl, renderBlogIndex, renderBlogPost, blogPosts, blogHead } = await import(pathToFileURL(join(SSR, 'entry-server.js')).href);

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
    `<url><loc>${url}/privacy/</loc><lastmod>${day}</lastmod><priority>0.3</priority></url>`,
  ];
  writeFileSync(join(OUT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  ${urls.join('\n  ')}\n</urlset>\n`);
}
rmSync(SSR, { recursive: true, force: true });
console.log(`Built dist/ from content/site.json and ${posts.length} blog post(s)`);
