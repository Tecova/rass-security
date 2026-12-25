import type { CSSProperties } from 'react';
import type { SiteContent } from '../types';
import siteJson from '../../content/site.json';

// The website text, photos and contacts, bundled at build time.
export const site = siteJson as unknown as SiteContent;

export const list = <T,>(v: T[] | undefined | null): T[] => (Array.isArray(v) ? v : []);
export const plain = (v?: string) => String(v ?? '').replace(/\*/g, '');
// Image paths from the editor ("assets/x.jpg" or "/assets/x.jpg") always become "/assets/x.jpg",
// so they also work inside the stylesheet (which lives in /static/)
export const img = (v?: string) => (v ? '/' + String(v).replace(/^\/+/, '') : '');
export const bg = (image?: string, position?: string): CSSProperties => ({
  backgroundImage: `url('${img(image)}')`,
  backgroundPosition: position || 'center',
});
const digits = (v?: string) => String(v || '').replace(/\D/g, '');
// Kenyan numbers: 07xx / 01xx -> 2547xx / 2541xx
export const intl = (v?: string) => {
  const d = digits(v);
  return d.startsWith('254') ? d : d.startsWith('0') ? '254' + d.slice(1) : d;
};
export const telHref = (v?: string) => 'tel:+' + intl(v);
export const waHref = (num?: string, msg?: string) =>
  `https://wa.me/${intl(num)}` + (msg ? `?text=${encodeURIComponent(msg)}` : '');
// Only allow plain https links from the editor
export const extUrl = (v?: string) => {
  const s = String(v || '').trim();
  return /^https:\/\/[^\s"'<>]+$/.test(s) ? s : '';
};
export const pad2 = (n: number) => String(n).padStart(2, '0');
export const siteUrl = (c: SiteContent) => String(c.seo?.site_url || '').replace(/\/+$/, '');

// Google Search Console verification: accepts the bare code or the whole <meta ...> tag pasted from Google
export const googleCode = (c: SiteContent) => {
  const raw = String(c.seo?.google_verification || '').trim();
  const code = (raw.match(/content=["']([^"']+)["']/)?.[1] ?? raw).trim();
  return /^[A-Za-z0-9_-]{10,100}$/.test(code) ? code : '';
};
