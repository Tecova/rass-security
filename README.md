# RASS – Riseup Antenna Security Services

Website for Riseup Antenna Security Services (RASS), a private security, surveillance and security technology company in Kenya.

Live site: https://rass-security.vercel.app (moving to https://www.rass.co.ke once the domain is connected in Vercel)
Contact: riseupantennas@gmail.com · Call 0706 673 220 · WhatsApp 0706 673 220

## Admin area

| Page | What it does | How to sign in |
|---|---|---|
| `/admin/` | See every quote request and newsletter sign-up, call or WhatsApp the client, set a status (New, Contacted, Won, Closed), add private notes, download a CSV | The admin password saved in Vercel as `ADMIN_PASSWORD` |
| `/admin/cms/` | Edit the website's text, contacts, services, team, photos, testimonials, FAQ and more, then **Publish**. The live site updates in about a minute | **Sign In Using Access Token** with a GitHub token for this repository |

A small **Staff login** link in the website footer opens `/admin/`.

### One-time setup in Vercel (needed for `/admin/`)
1. **Database:** Vercel dashboard → project `rass-security` → **Storage** → **Create Database** → choose **Upstash for Redis** (free plan) → connect it to `rass-security` for all environments.
2. **Admin password:** project → **Settings → Environment Variables** → add `ADMIN_PASSWORD` with a strong password (at least 12 characters) for Production, Preview and Development.
3. **Redeploy:** **Deployments** → latest → **⋯ → Redeploy** so the new settings take effect.

Until this is done the website forms still work: clients are offered WhatsApp to send their request instead.

### GitHub token for the content editor (`/admin/cms/`)
GitHub → **Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token**:
- Repository access: **Only select repositories** → `Tecova/rass-security`
- Permissions → Repository permissions → **Contents: Read and write**
- Copy the token and paste it into the editor's **Sign In Using Access Token** box. Keep it private, like a password.

## How the project works
- `content/site.json`: all website text, contacts and image paths (what the editor changes)
- `src/`: the website, built with **React + TypeScript** (Vite)
  - `App.tsx` and `components/`: the page sections (header, hero slider, services, team, contact form…)
  - `lib/format.ts`, `lib/enquiry.ts`: helpers and the enquiry form logic; `types.ts`: the shape of `site.json`
  - `Privacy.tsx`: the Privacy Policy page; `page.css`, `privacy.css`, `icons.html`: design and icons
  - `entry-server.tsx` + `scripts/prerender.mjs`: pre-render every page to full HTML at build time (good for Google)
- `npm run build` creates `dist/` (Vercel runs it on every push); `npm run check` type-checks the code; `npm run dev` runs a local copy at http://localhost:8000
- `api/enquiry.js`: saves form submissions; `api/admin/enquiries.js`: the admin page's password-protected data
- `admin/`: the enquiries page and the content editor (Sveltia CMS)
- `assets/`: photos and logo; editor uploads go to `assets/uploads/`

## Run it on your computer
```
node dev-server.mjs
```
Open http://localhost:8000. Locally, enquiries are kept in memory and the admin password is `rass-local-test` (or whatever you set in `ADMIN_PASSWORD`).

## Search engines (automatic)
Every time the live site is published (including a blog post saved in the editor), the build:
- updates `sitemap.xml` and the blog feed `blog/feed.xml`;
- sends the changed pages to Bing and other IndexNow search engines (`scripts/notify-search.mjs`);
- pings Google's WebSub hub with the blog feed so Google hears about new posts straight away.
Submit both `/sitemap.xml` and `/blog/feed.xml` (on the live address) in Google Search Console once.
