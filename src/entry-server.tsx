// Used only at build time: turns the React pages into finished HTML, so Google
// and visitors get the full page straight away (then React takes over in the browser).
import { renderToString, renderToStaticMarkup } from 'react-dom/server';
import App from './App';
import { BlogIndex, BlogPost } from './Blog';
import CareersPage from './CareersPage';
import { posts, findPost } from './lib/blog';
import Privacy from './Privacy';
import privacyCss from './privacy.css?raw';
import { site, img, googleCode, siteUrl } from './lib/format';

const esc = (v?: string) => String(v ?? '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

export const renderApp = () => renderToString(<App />);
export const renderBlogIndex = () => renderToString(<BlogIndex />);
export const renderBlogPost = (slug: string) => renderToString(<BlogPost slug={slug} />);
export const renderCareers = () => renderToString(<CareersPage />);
// Published posts, for the build script and sitemap
export const blogPosts = () => posts.map(p => ({ slug: p.slug, date: p.date || '', title: p.title || '', summary: p.summary || '', author: p.author || '' }));
export const siteName = () => site.company?.full_name || '';

// Lets feed readers and search engines find the blog's RSS feed
const feedLink = () => posts.length ? `<link rel="alternate" type="application/rss+xml" title="${esc(site.company?.short_name)} Blog" href="/blog/feed.xml">` : '';

// Article details Google reads for blog posts (structured data, never executed)
function articleData(url: string, post: NonNullable<ReturnType<typeof findPost>>, image: string) {
  const data = {
    '@context': 'https://schema.org', '@type': 'BlogPosting',
    headline: post.title, description: post.summary || undefined,
    datePublished: post.date || undefined, dateModified: post.date || undefined,
    author: { '@type': 'Organization', name: post.author || site.company?.full_name },
    publisher: { '@type': 'Organization', name: site.company?.full_name, logo: { '@type': 'ImageObject', url: `${url}${img(site.company?.logo)}` } },
    mainEntityOfPage: `${url}/blog/${post.slug}/`,
    image: image || undefined,
  };
  return `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`;
}

// <head> tags for blog pages
export function blogHead(slug?: string) {
  const url = siteUrl(site);
  const post = slug ? findPost(slug) : undefined;
  const title = post ? `${post.title} | ${site.company?.short_name ?? ''} Blog` : `Blog | ${site.company?.full_name ?? ''}`;
  const desc = post ? (post.summary || site.seo?.description) : `Security tips and news from ${site.company?.full_name ?? ''}.`;
  const path = post ? `/blog/${post.slug}/` : '/blog/';
  const image = post?.cover ? `${url}${img(post.cover)}` : site.seo?.share_image ? `${url}${img(site.seo.share_image)}` : '';
  return [
    `<title>${esc(title)}</title>`,
    `<meta name="description" content="${esc(desc)}">`,
    `<link rel="icon" href="${esc(img(site.company?.logo))}">`,
    url && `<link rel="canonical" href="${esc(url + path)}">`,
    `<meta property="og:type" content="${post ? 'article' : 'website'}">`,
    `<meta property="og:title" content="${esc(title)}">`,
    `<meta property="og:description" content="${esc(desc)}">`,
    url && `<meta property="og:url" content="${esc(url + path)}">`,
    image && `<meta property="og:image" content="${esc(image)}">`,
    post?.date && `<meta property="article:published_time" content="${esc(post.date)}">`,
    `<meta name="twitter:card" content="summary_large_image">`,
    feedLink(),
    post && url && articleData(url, post, image),
  ].filter(Boolean).join('\n');
}

// <head> tags for the home page: title, description, Google verification, sharing previews
export function homeHead() {
  const url = siteUrl(site);
  const share = site.seo?.share_image ? `${url}${img(site.seo.share_image)}` : '';
  const g = googleCode(site);
  return [
    `<title>${esc(site.seo?.title)}</title>`,
    `<meta name="description" content="${esc(site.seo?.description)}">`,
    g && `<meta name="google-site-verification" content="${g}">`,
    `<link rel="icon" href="${esc(img(site.company?.logo))}">`,
    url && `<link rel="canonical" href="${esc(url)}/">`,
    `<meta property="og:type" content="website">`,
    `<meta property="og:title" content="${esc(site.seo?.title)}">`,
    `<meta property="og:description" content="${esc(site.seo?.description)}">`,
    url && `<meta property="og:url" content="${esc(url)}/">`,
    share && `<meta property="og:image" content="${esc(share)}">`,
    `<meta name="twitter:card" content="summary_large_image">`,
    feedLink(),
  ].filter(Boolean).join('\n');
}

// <head> tags for the careers page
export function careersHead() {
  const url = siteUrl(site);
  const title = `Careers | ${site.company?.full_name ?? ''}`;
  const desc = `Security jobs at ${site.company?.full_name ?? ''}. See open positions and apply online.`;
  return [
    `<title>${esc(title)}</title>`,
    `<meta name="description" content="${esc(desc)}">`,
    `<link rel="icon" href="${esc(img(site.company?.logo))}">`,
    url && `<link rel="canonical" href="${esc(url)}/careers/">`,
    `<meta property="og:type" content="website">`,
    `<meta property="og:title" content="${esc(title)}">`,
    `<meta property="og:description" content="${esc(desc)}">`,
    url && `<meta property="og:url" content="${esc(url)}/careers/">`,
  ].filter(Boolean).join('\n');
}

export function renderPrivacyPage() {
  const name = esc(site.company?.full_name), short = esc(site.company?.short_name);
  const url = siteUrl(site);
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Privacy Policy | ${short}</title>
<meta name="description" content="How ${name} collects, uses and protects personal data under Kenya's Data Protection Act, 2019.">
${url ? `<link rel="canonical" href="${esc(url)}/privacy/">` : ''}
<link rel="icon" href="${esc(img(site.company?.logo))}">
<link href="https://fonts.googleapis.com/css2?family=Open+Sans:wght@400;600;700&family=Roboto:wght@400;500;700&display=swap" rel="stylesheet">
<style>
${privacyCss}</style>
</head>
<body>
${renderToStaticMarkup(<Privacy />)}
</body>
</html>
`;
}

export const sitemapUrl = () => siteUrl(site);
