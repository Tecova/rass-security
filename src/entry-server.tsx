// Used only at build time: turns the React pages into finished HTML, so Google
// and visitors get the full page straight away (then React takes over in the browser).
import { renderToString, renderToStaticMarkup } from 'react-dom/server';
import App from './App';
import Privacy from './Privacy';
import privacyCss from './privacy.css?raw';
import { site, img, googleCode, siteUrl } from './lib/format';

const esc = (v?: string) => String(v ?? '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

export const renderApp = () => renderToString(<App />);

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
