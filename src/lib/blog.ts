import { Marked } from 'marked';
import type { Post } from '../types';

// Every JSON file in content/blog/ is one post (written in the editor under "Blog posts").
const files = import.meta.glob<{ default: Omit<Post, 'slug'> }>('../../content/blog/*.json', { eager: true });

const toSlug = (path: string) =>
  (path.split('/').pop() || '').replace(/\.json$/, '').toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '');

// Published posts only, newest first
export const posts: Post[] = Object.entries(files)
  .map(([path, mod]) => ({ ...mod.default, slug: toSlug(path) }))
  .filter(p => p.slug && p.title && p.published !== false)
  .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));

export const findPost = (slug?: string) => posts.find(p => p.slug === slug);

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
// "2026-12-26" -> "26 December 2026" (same result on the server and in every browser)
export function formatDate(d?: string) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(d || ''));
  return m ? `${Number(m[3])} ${MONTHS[Number(m[2]) - 1]} ${m[1]}` : '';
}

// Rough reading time at 200 words a minute
export const readingTime = (md?: string) => Math.max(1, Math.round(String(md || '').split(/\s+/).filter(Boolean).length / 200));

const escapeHtml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const SAFE_URL = /^(https?:|mailto:|tel:|\/|#)/i;

// Markdown -> HTML. Raw HTML typed into a post is shown as text, and links may only
// point to web pages, email, phone or pages on this site.
const md = new Marked({
  gfm: true,
  breaks: true,
  renderer: { html: ({ text }) => escapeHtml(text) },
  walkTokens(token) {
    if ((token.type === 'link' || token.type === 'image') && !SAFE_URL.test(token.href)) token.href = '#';
  },
});
export const renderMarkdown = (text?: string) => md.parse(String(text || ''), { async: false }) as string;
