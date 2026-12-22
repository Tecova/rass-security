# RASS – Riseup Antenna Security Services

Website for Riseup Antenna Security Services (RASS), a private security, surveillance and security technology company in Kenya.

Live site: https://rass-security.vercel.app
Contact: riseupantennas@gmail.com · Call 0706 673 220 · WhatsApp 0759 515 182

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
- `src/build.mjs`: turns the content into the finished page in `public/` (Vercel runs it on every push)
- `src/page.css`, `src/site.js`, `src/icons.html`: page design, behaviour and icons
- `api/enquiry.js`: saves form submissions; `api/admin/enquiries.js`: the admin page's password-protected data
- `admin/`: the enquiries page and the content editor (Sveltia CMS)
- `assets/`: photos and logo; editor uploads go to `assets/uploads/`

## Run it on your computer
```
node dev-server.mjs
```
Open http://localhost:8000. Locally, enquiries are kept in memory and the admin password is `rass-local-test` (or whatever you set in `ADMIN_PASSWORD`).
