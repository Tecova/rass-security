// Builds the RASS website into ./public from content/site.json.
// Run: node src/build.mjs   (Vercel runs this automatically on every push)
import { readFileSync, writeFileSync, mkdirSync, rmSync, cpSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'public');
const read = p => readFileSync(join(ROOT, p), 'utf8');

// ---------- helpers ----------
const esc = v => String(v ?? '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
// *word* in a title becomes the yellow highlighted part
const hl = v => esc(v).replace(/\*([^*]+)\*/g, '<span>$1</span>');
const plain = v => String(v ?? '').replace(/\*/g, '');
// Images may be saved by the editor as "/assets/uploads/x.jpg"; keep paths relative
const img = v => esc(String(v || '').replace(/^\/+/, ''));
const list = v => (Array.isArray(v) ? v : []);
const digits = v => String(v || '').replace(/\D/g, '');
// Kenyan numbers: 07xx / 01xx -> +2547xx / +2541xx
const intl = v => { const d = digits(v); return d.startsWith('254') ? d : d.startsWith('0') ? '254' + d.slice(1) : d; };
const telHref = v => 'tel:+' + intl(v);
const waHref = (num, msg) => `https://wa.me/${intl(num)}` + (msg ? `?text=${encodeURIComponent(msg)}` : '');
const extUrl = v => (/^https:\/\/[^\s"'<>]+$/.test(String(v || '').trim()) ? esc(String(v).trim()) : '');
const starIcon = '<svg width="18" height="18" viewBox="0 0 24 24"><path fill="currentColor" d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1L12 2Z"/></svg>';
const arrow = '<svg width="22" height="14"><use href="#i-arrow"/></svg>';
const moreArrow = '<svg height="14"><use href="#i-arrow"/></svg>';
const waIcon = (s = 18) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.4-.7-2.8-1.1-4.6-4-4.8-4.2-.1-.2-1.1-1.5-1.1-2.9s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.4 0 .5l-.4.6-.3.4c-.1.1-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.1 1 2.1 1.3 2.4 1.5.3.1.5.1.6-.1l.9-1c.2-.3.4-.2.6-.1l2 1c.3.1.4.2.5.3 0 .1 0 .7-.4 1.3Z"/></svg>`;
const heading = (label, title, cls = '') => `<div class="heading${cls ? ' ' + cls : ''}"><h3>${esc(label)}</h3><h2>${hl(title)}</h2></div>`;
const ICONS = ['guard', 'dog', 'cam', 'bell', 'vip', 'search', 'finger', 'bolt', 'gps', 'clip', 'event', 'shield'];
// Approximate map positions on the Kenya outline for common towns
const TOWN_XY = {
  nairobi: [185, 250], mombasa: [255, 360], kisumu: [85, 215], nakuru: [145, 200], eldoret: [110, 155],
  thika: [200, 230], kiambu: [190, 238], machakos: [205, 265], nyeri: [190, 205], meru: [225, 195],
  malindi: [285, 325], kitale: [95, 130], naivasha: [160, 228], kakamega: [80, 180], kericho: [115, 215],
  garissa: [295, 230], embu: [212, 215], kisii: [95, 240], nanyuki: [200, 190], kilifi: [275, 340], narok: [135, 250]
};

// ---------- sections ----------
function render(c) {
  const ct = c.contact || {};
  const wa = waHref(ct.whatsapp, ct.whatsapp_message);
  const siteUrl = String(c.seo?.site_url || '').replace(/\/+$/, '');
  const shareImg = c.seo?.share_image ? `${siteUrl}/${img(c.seo.share_image)}` : '';
  const svcTitles = list(c.services?.items).map(s => s.title);

  const slides = list(c.hero?.slides).map((s, i) => {
    const active = i === 0 ? ' active' : '';
    const body = `
    <div class="slide-detail">
      <h2>${esc(s.eyebrow)}</h2>
      <h1>${hl(s.title)}</h1>
      <p>${esc(s.text)}</p>
      ${s.button_label ? `<div><a href="${esc(s.button_link || '#contact')}" class="btn">${esc(s.button_label)} ${arrow}</a></div>` : ''}
    </div>`;
    if (s.layout === 'background') {
      return `  <div class="slide${active}" style="background-image:url('${img(s.image)}');background-position:${esc(s.image_position || 'center')}">${body}
  </div>`;
    }
    return `  <div class="slide${active} cutout" style="--slide-img:url('${img(s.image)}');--slide-pos:${esc(s.image_position || 'center')}">
    <img class="guard-cut" src="${img(s.image)}" alt="${esc(plain(s.title))}" style="object-position:${esc(s.image_position || 'center')}">${body}
  </div>`;
  }).join('\n');
  const dots = list(c.hero?.slides).map((_, i) => `<button${i === 0 ? ' class="active"' : ''} aria-label="Slide ${i + 1}"></button>`).join('');
  const vtext = [...String(c.hero?.side_text || '')].map(ch => ch === ' ' ? '<span class="gap"></span>' : `<span>${esc(ch)}</span>`).join('');

  const stats = list(c.stats).map(s => `    <div class="stat"><strong>${esc(s.value)}<em>${esc(s.suffix)}</em></strong><span>${esc(s.label)}</span></div>`).join('\n');

  const a = c.about || {};
  const checks = list(a.checks).map(x => `          <li>${esc(x)}</li>`).join('\n');

  const sv = c.services || {};
  const tiles = list(sv.tiles).map(t => `      <a href="#svc-list" class="tile ${t.size === 'narrow' ? 'w40' : 'w60'}" style="background-image:url('${img(t.image)}');background-position:${esc(t.image_position || 'center')}"><span>${esc(t.label)}</span></a>`).join('\n');
  const svcItems = list(sv.items).map((s, i) => {
    const icon = ICONS.includes(s.icon) ? s.icon : 'shield';
    return `      <div class="svc reveal"><span class="no">${String(i + 1).padStart(2, '0')}</span><div class="top"><div class="ico"><svg width="24" height="24"><use href="#i-${icon}"/></svg></div><h4>${esc(s.title)}</h4></div>
        <ul>${list(s.points).map(p => `<li>${esc(p)}</li>`).join('')}</ul></div>`;
  }).join('\n');

  const team = list(c.team?.members).map(m => `      <div class="g-item"><div class="g-box" style="background-image:url('${img(m.image)}');background-position:${esc(m.image_position || 'center')}"><div class="cap"><h4>${esc(m.title)}</h4><a href="#services">View More</a></div></div></div>`).join('\n');

  const why = list(c.why?.items).map((w, i) => `      <div class="why-item reveal"><span class="num">${String(i + 1).padStart(2, '0')}</span><h4>${esc(w.title)}</h4><p>${esc(w.text)}</p></div>`).join('\n');
  const steps = list(c.steps?.items).map(s => `      <div class="step"><h4>${esc(s.title)}</h4><p>${esc(s.text)}</p></div>`).join('\n');

  const st = c.stories || {};
  const quotes = list(st.items).map((q, i) => `        <div class="quote${i === 0 ? ' active' : ''}"><p>"${esc(q.quote)}"</p><div class="who"><b>${esc(q.name)}</b>${q.place ? ' · ' + esc(q.place) : ''}</div></div>`).join('\n');
  const qdots = list(st.items).map((_, i) => `<button${i === 0 ? ' class="active"' : ''} aria-label="Story ${i + 1}"></button>`).join('');

  const inds = list(c.industries?.items).map(x => `      <div class="ind"><span class="e">${esc(x.emoji)}</span>${esc(x.name)}</div>`).join('\n');

  const cv = c.coverage || {};
  const towns = list(cv.towns).map(t => `        <div class="town">${esc(t.name)} ${t.badge ? `<small>${esc(t.badge)}</small>` : ''}</div>`).join('\n');
  const dotsMap = list(cv.towns).map(t => {
    const key = Object.keys(TOWN_XY).find(k => String(t.name).toLowerCase().includes(k));
    if (!key) return '';
    const [x, y] = TOWN_XY[key];
    const label = String(t.name).replace(/\s*\(.*?\)\s*/g, '').split('&')[0].trim();
    return `        <circle class="map-dot" cx="${x}" cy="${y}" r="${key === 'nairobi' ? 9 : 7}"/><text class="map-label" x="${x + 10}" y="${y - 6}">${esc(label)}</text>`;
  }).join('\n');

  const cr = c.careers || {};
  const jobs = list(cr.jobs).map(j => `      <div class="job"><div><b>${esc(j.title)}</b><span>${esc(j.details)}</span></div><a href="#contact" data-apply="${esc(j.title)}">Apply →</a></div>`).join('\n');

  const faqs = list(c.faq?.items).map(f => `      <details><summary>${esc(f.question)}</summary><p>${esc(f.answer)}</p></details>`).join('\n');

  const socialNames = { facebook: ['Facebook', 'f'], x: ['X', 'X'], linkedin: ['LinkedIn', 'in'], instagram: ['Instagram', 'ig'], tiktok: ['TikTok', 'tk'], youtube: ['YouTube', 'yt'] };
  const socials = Object.entries(c.social || {}).filter(([, url]) => /^https?:\/\//.test(String(url || '').trim()))
    .map(([k, url]) => `<a href="${esc(url)}" target="_blank" rel="noopener" aria-label="${esc(socialNames[k]?.[0] || k)}">${esc(socialNames[k]?.[1] || k)}</a>`).join('');

  const options = [...svcTitles, 'Job Application', 'Other'].map(t => `<option>${esc(t)}</option>`).join('');
  const mapSrc = `https://maps.google.com/maps?q=${encodeURIComponent(ct.map_search || 'Nairobi, Kenya')}&z=17&output=embed`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(c.seo?.title)}</title>
<meta name="description" content="${esc(c.seo?.description)}">
${googleTag(c)}
<link rel="icon" href="${img(c.company?.logo)}">
${siteUrl ? `<link rel="canonical" href="${esc(siteUrl)}/">` : ''}
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(c.seo?.title)}">
<meta property="og:description" content="${esc(c.seo?.description)}">
${siteUrl ? `<meta property="og:url" content="${esc(siteUrl)}/">` : ''}
${shareImg ? `<meta property="og:image" content="${shareImg}">` : ''}
<meta name="twitter:card" content="summary_large_image">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Open+Sans:wght@300;400;600;700;800&family=Roboto:wght@300;400;500;700&display=swap" rel="stylesheet">
<style>
${read('src/page.css')}</style>
</head>
<body>

${read('src/icons.html')}
<!-- ================= HEADER ================= -->
<header>
  <div class="container nav">
    <a href="#home" class="logo">
      <img src="${img(c.company?.logo)}" alt="${esc(c.company?.short_name)} logo">
      <div><b>${esc(c.company?.short_name)}</b><small>${esc(c.company?.full_name)}</small></div>
    </a>
    <ul id="menu">
      <li><a href="#home" class="active">Home</a></li>
      <li><a href="#about">About Us</a></li>
      <li><a href="#services">Services</a></li>
      <li><a href="#guards">Our Team</a></li>
      <li><a href="#why">Why Us</a></li>
      <li><a href="#careers">Careers</a></li>
      <li><a href="#contact">Contact Us</a></li>
    </ul>
    <div class="cta">
      <a href="#contact" class="btn gold">Free Quote</a>
      <button class="burger" type="button" aria-label="Open menu" aria-controls="menu" aria-expanded="false"><span></span><span></span><span></span></button>
    </div>
  </div>
</header>

<!-- ================= HERO SLIDER ================= -->
<section class="hero" id="home" aria-roledescription="carousel" aria-label="${esc(c.company?.short_name)} highlights">
${slides}
  <div class="hero-dots" aria-label="Choose slide">${dots}</div>
  <div class="hero-vtext" aria-hidden="true">${vtext}</div>
</section>

<!-- ================= STATS ================= -->
<section class="stats">
  <div class="container grid">
${stats}
  </div>
</section>

<!-- ================= WELCOME / ABOUT ================= -->
<section class="welcome layout_padding" id="about">
  <div class="row">
    <div class="img-col reveal"><img src="${img(a.image)}" alt="${esc(a.image_alt)}" style="object-position:${esc(a.image_position || 'center')}"></div>
    <div class="text-col reveal">
      <div>
        ${heading(a.label, a.heading)}
        <p>${esc(a.text)}</p>
        <ul class="checks">
${checks}
        </ul>
        <div class="mv">
          <div><h4>Our Mission</h4><p>${esc(a.mission)}</p></div>
          <div><h4>Our Vision</h4><p>${esc(a.vision)}</p></div>
        </div>
        <a href="#contact" class="more">Read More ${moreArrow}</a>
      </div>
    </div>
  </div>
</section>

<!-- ================= SERVICES ================= -->
<section class="services" id="services">
  <div class="container">
    ${heading(sv.label, sv.heading, 'short')}
    <div class="mosaic">
${tiles}
    </div>

    <div class="svc-grid" id="svc-list">
${svcItems}
      <div class="svc reveal" style="background:var(--navy);color:#fff;display:flex;flex-direction:column;justify-content:center">
        <h4 style="color:#fff">${esc(sv.cta_title)}</h4>
        <p style="color:#c3cde6;font-size:.92rem;margin-top:8px">${esc(sv.cta_text)}</p>
        <a href="#contact" class="more light" style="margin-top:16px">Get a Free Quote ${moreArrow}</a>
      </div>
    </div>
    <div class="center-btn"><a href="#contact" class="more">Read More ${moreArrow}</a></div>
  </div>
</section>

<!-- ================= OUR TEAM (carousel) ================= -->
<section class="guards layout_padding" id="guards">
  ${heading(c.team?.label, c.team?.heading, 'center')}
  <div class="track-wrap">
    <button class="arrow prev" aria-label="Previous"><svg width="22" height="14"><use href="#i-arrow-l"/></svg></button>
    <div class="track" id="guardTrack">
${team}
    </div>
    <button class="arrow next" aria-label="Next">${arrow}</button>
  </div>
  <div class="center-btn"><a href="#careers" class="more">Join Our Team ${moreArrow}</a></div>
</section>

<!-- ================= WHY US ================= -->
<section class="why layout_padding" id="why">
  <div class="container">
    ${heading(c.why?.label, c.why?.heading, 'center')}
    <div class="why-grid">
${why}
    </div>
  </div>
</section>

<!-- ================= PROCESS ================= -->
<section class="process layout_padding">
  <div class="container">
    ${heading(c.steps?.label, c.steps?.heading, 'center')}
    <div class="steps">
${steps}
    </div>
  </div>
</section>
${list(st.items).length ? `
<!-- ================= SUCCESS STORIES ================= -->
<section class="story">
  <div class="box reveal">
    <div class="img" role="img" aria-label="${esc(c.company?.short_name)} security officer" style="background-image:url('${img(st.image)}');background-position:${esc(st.image_position || 'center')}"></div>
    <div class="txt">
      ${heading(st.label, st.heading)}
      <div class="quotes">
${quotes}
      </div>
      <div class="q-dots">${qdots}</div>
      ${st.note ? `<small class="note">${esc(st.note)}</small>` : ''}
      ${extUrl(ct.google_review_url) ? `<a class="review-btn" href="${extUrl(ct.google_review_url)}" target="_blank" rel="noopener">${starIcon} Review us on Google</a>` : ''}
      <a href="#contact" class="more">Read More ${moreArrow}</a>
    </div>
  </div>
</section>` : ''}

<!-- ================= INDUSTRIES ================= -->
<section class="industries layout_padding">
  <div class="container">
    ${heading(c.industries?.label, c.industries?.heading, 'center')}
    <div class="ind-grid">
${inds}
    </div>
  </div>
</section>

<!-- ================= COVERAGE ================= -->
<section class="coverage" id="coverage" style="padding-bottom:80px">
  <div class="container row">
    <div class="reveal">
      ${heading(cv.label, cv.heading)}
      <p style="margin-top:14px">${esc(cv.text)}</p>
      <div class="towns">
${towns}
      </div>
    </div>
    <div class="map-box reveal">
      <svg viewBox="0 0 400 420" aria-label="Map of Kenya showing branches">
        <path d="M70 40 L190 30 L230 70 L300 60 L360 40 L345 150 L330 200 L340 260 L300 300 L270 340 L245 390 L210 360 L150 320 L110 290 L80 250 L60 200 L45 150 L55 90 Z" fill="#1d4ed8" opacity=".45"/>
        <path d="M70 40 L190 30 L230 70 L300 60 L360 40 L345 150 L330 200 L340 260 L300 300 L270 340 L245 390 L210 360 L150 320 L110 290 L80 250 L60 200 L45 150 L55 90 Z" fill="none" stroke="#ffd100" stroke-width="2" stroke-dasharray="4 4"/>
${dotsMap}
      </svg>
    </div>
  </div>
</section>

<!-- ================= CTA BAND ================= -->
<section class="band">
  <div class="container">
    <div>
      <h2>${esc(c.band?.heading)}</h2>
      <p>${esc(c.band?.text)}</p>
    </div>
    <div style="display:flex;gap:12px;flex-wrap:wrap"><a href="${telHref(ct.call)}" class="btn">Call ${esc(ct.call)} ${arrow}</a><a href="${esc(wa)}" target="_blank" rel="noopener" class="btn" style="background:#25d366">${waIcon()} WhatsApp Us</a></div>
  </div>
</section>

<!-- ================= CAREERS ================= -->
<section class="careers layout_padding" id="careers">
  <div class="container row">
    <div class="reveal">
      ${heading(cr.label, cr.heading)}
      <p style="margin-top:16px">${esc(cr.text)}</p>
      ${cr.warning ? `<p style="margin-top:12px;font-size:.92rem"><b style="color:#c8102e">Note:</b> ${esc(cr.warning)}</p>` : ''}
    </div>
    <div class="jobs reveal">
${jobs}
    </div>
  </div>
</section>

<!-- ================= FAQ ================= -->
<section class="faq layout_padding">
  <div class="container">
    ${heading(c.faq?.label, c.faq?.heading, 'center')}
    <div class="faq-list">
${faqs}
    </div>
  </div>
</section>

<!-- ================= CONTACT (map + form) ================= -->
<section class="contact" id="contact">
  <div class="row">
    <div class="map">
      ${extUrl(ct.google_maps_url) ? `<a class="map-open" href="${extUrl(ct.google_maps_url)}" target="_blank" rel="noopener"><svg width="16" height="16"><use href="#i-pin"/></svg> Get directions on Google Maps</a>` : ''}
      <iframe title="${esc(c.company?.short_name)} office location" loading="lazy" referrerpolicy="no-referrer-when-downgrade" src="${esc(mapSrc)}"></iframe>
    </div>
    <div class="form-side" style="background-image:url('${img(ct.form_background)}');background-position:${esc(ct.form_background_position || 'center')}">
      <div class="contact-box">
        <div class="heading short"><h3>Contact</h3></div>
        <h3 style="margin-top:12px">${esc(ct.form_heading || 'Request a Free Quote')}</h3>
        <form id="quoteForm" data-type="quote" novalidate>
          <input type="text" name="name" placeholder="Your Name" required maxlength="100" autocomplete="name">
          <input type="email" name="email" placeholder="Email" maxlength="150" autocomplete="email">
          <input type="tel" name="phone" placeholder="Phone Number" required maxlength="30" autocomplete="tel">
          <select name="service" required>
            <option value="">Service Needed</option>
            ${options}
          </select>
          <textarea name="message" placeholder="Message" maxlength="2000"></textarea>
          <div class="hp" aria-hidden="true"><label>Leave empty <input type="text" name="website" tabindex="-1" autocomplete="off"></label></div>
          <button class="btn" type="submit">Submit</button>
          <small class="consent">By submitting, you agree to our <a href="/privacy/">Privacy Policy</a>.</small>
          <div class="form-msg" role="status" aria-live="polite"></div>
          <div class="emergency"><span>24/7 Call Line</span><a href="${telHref(ct.call)}">${esc(ct.call)}</a></div>
          <a class="emergency" style="background:#25d366;margin-top:8px" href="${esc(wa)}" target="_blank" rel="noopener"><span>Chat on WhatsApp</span><span>${esc(ct.whatsapp)}</span></a>
        </form>
      </div>
    </div>
  </div>
</section>

<!-- ================= INFO (black) ================= -->
<section class="info layout_padding">
  <div class="container row">
    <div>
      <div class="logo"><img src="${img(c.company?.logo)}" alt="${esc(c.company?.short_name)} logo"><div><b>${esc(c.company?.short_name)}</b></div></div>
      <p>${esc(c.footer?.about_text)}</p>
    </div>
    <div>
      <h3>Quick Links</h3>
      <ul><li><a href="#home">Home</a></li><li><a href="#about">About Us</a></li><li><a href="#services">Services</a></li><li><a href="#guards">Our Team</a></li><li><a href="#careers">Careers</a></li><li><a href="#contact">Contact Us</a></li></ul>
    </div>
    <div class="addr">
      <h3>Address</h3>
      ${extUrl(ct.google_maps_url) ? `<a href="${extUrl(ct.google_maps_url)}" target="_blank" rel="noopener">` : '<div>'}<svg width="18" height="18"><use href="#i-pin"/></svg><span>${esc(ct.address)}${ct.po_box ? '<br>' + esc(ct.po_box) : ''}</span>${extUrl(ct.google_maps_url) ? '</a>' : '</div>'}
      <a href="${telHref(ct.call)}"><svg width="18" height="18"><use href="#i-phone"/></svg><span>Call: ${esc(ct.call)}</span></a>
      <a href="${esc(wa)}" target="_blank" rel="noopener">${waIcon()}<span>WhatsApp: ${esc(ct.whatsapp)}</span></a>
      <a href="mailto:${esc(ct.email)}"><svg width="18" height="18"><use href="#i-mail"/></svg><span>Email: ${esc(ct.email)}</span></a>
      ${extUrl(ct.google_review_url) ? `<a href="${extUrl(ct.google_review_url)}" target="_blank" rel="noopener">${starIcon}<span>Review us on Google</span></a>` : ''}
      <div><svg width="18" height="18"><use href="#i-clock"/></svg><span>${esc(ct.office_hours)}${ct.hours_note ? '<br>' + esc(ct.hours_note) : ''}</span></div>
    </div>
    <div class="news">
      <h3>Newsletter</h3>
      <form id="newsForm" data-type="newsletter" novalidate>
        <input type="email" name="email" placeholder="Enter your email" required maxlength="150" autocomplete="email">
        <div class="hp" aria-hidden="true"><label>Leave empty <input type="text" name="website" tabindex="-1" autocomplete="off"></label></div>
        <button class="btn" type="submit">Subscribe</button>
        <div class="form-msg" role="status" aria-live="polite"></div>
      </form>
      ${socials ? `<div class="social">${socials}</div>` : ''}
    </div>
  </div>
</section>
<div class="footer">© <span id="yr"></span> ${esc(c.company?.full_name)} (${esc(c.company?.short_name)}). All Rights Reserved. · <a href="/privacy/">Privacy Policy</a><a class="staff" href="/admin/" rel="nofollow">Staff login</a></div>

<!-- Floating WhatsApp -->
<a class="wa" href="${esc(wa)}" target="_blank" rel="noopener" aria-label="Chat with ${esc(c.company?.short_name)} on WhatsApp" title="Chat with us on WhatsApp">
  ${waIcon(30)}
</a>

<script type="application/json" id="rass-config">${JSON.stringify({ whatsapp: intl(ct.whatsapp), company: c.company?.short_name || 'RASS' }).replace(/</g, '\\u003c')}</script>
<script src="/site.js"></script>
</body>
</html>
`;
}

// Google Search Console verification: accepts the bare code or the whole <meta ...> tag pasted from Google
function googleTag(c) {
  const raw = String(c.seo?.google_verification || '').trim();
  const code = (raw.match(/content=["']([^"']+)["']/) || [, raw])[1].trim();
  return /^[A-Za-z0-9_-]{10,100}$/.test(code) ? `<meta name="google-site-verification" content="${code}">` : '';
}

// ---------- Privacy Policy page ----------
function renderPrivacy(c) {
  const ct = c.contact || {};
  const name = esc(c.company?.full_name), short = esc(c.company?.short_name);
  const p = c.privacy || {};
  const months = esc(p.retention_months || '24');
  const siteUrl = String(c.seo?.site_url || '').replace(/\/+$/, '');
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Privacy Policy | ${short}</title>
<meta name="description" content="How ${name} collects, uses and protects personal data under Kenya's Data Protection Act, 2019.">
${siteUrl ? `<link rel="canonical" href="${esc(siteUrl)}/privacy/">` : ''}
<link rel="icon" href="/${img(c.company?.logo)}">
<link href="https://fonts.googleapis.com/css2?family=Open+Sans:wght@400;600;700&family=Roboto:wght@400;500;700&display=swap" rel="stylesheet">
<style>
  :root{--header:#0d1b3e;--navy:#0a1f5c;--blue:#254a93;--gold:#ffd100;--ink:#0c0b09;--text:#3d4250;--cream:#fffcf4;--line:#e7e2d4}
  *{box-sizing:border-box;margin:0;padding:0}
  body{font-family:'Open Sans',system-ui,sans-serif;color:var(--text);background:var(--cream);line-height:1.75}
  a{color:var(--blue)}
  header{background:var(--header)}
  .bar{max-width:900px;margin:0 auto;padding:14px 16px;display:flex;align-items:center;justify-content:space-between;gap:12px}
  .brand{display:flex;align-items:center;gap:10px;color:#fff;text-decoration:none;font-family:'Roboto';font-weight:700;letter-spacing:.05em}
  .brand img{width:46px;height:46px;border-radius:50%;background:#fff;padding:2px}
  .bar .back{color:#fff;text-decoration:none;font-size:.9rem;border:1px solid rgba(255,255,255,.3);padding:8px 12px}
  main{max-width:900px;margin:0 auto;padding:40px 16px 70px}
  h1{font-family:'Roboto';color:var(--ink);text-transform:uppercase;font-size:clamp(1.6rem,4vw,2.2rem);line-height:1.2}
  .updated{color:#6b7280;font-size:.9rem;margin:6px 0 26px;padding-bottom:16px;border-bottom:2px solid var(--gold);display:inline-block}
  h2{font-family:'Roboto';color:var(--ink);font-size:1.15rem;margin:30px 0 8px;text-transform:uppercase;letter-spacing:.03em}
  p,li{margin-bottom:10px}
  ul{padding-left:22px}
  .box{background:#fff;border-left:4px solid var(--blue);padding:16px 20px;margin:16px 0}
  footer{background:#000202;color:#b9bec8;text-align:center;padding:18px 16px;font-size:.88rem}
  footer a{color:#fff}
</style>
</head>
<body>
<header><div class="bar"><a class="brand" href="/"><img src="/${img(c.company?.logo)}" alt="${short} logo">${short}</a><a class="back" href="/">← Back to website</a></div></header>
<main>
  <h1>Privacy Policy</h1>
  <div class="updated">Last updated: ${esc(p.last_updated)}</div>

  <p>${name} ("${short}", "we", "us") respects your privacy. This policy explains what personal data we collect through this website, why we collect it, and your rights under Kenya's <strong>Data Protection Act, 2019</strong>.</p>

  <h2>1. Who we are</h2>
  <p>${name} is a private security, surveillance and security technology company in Kenya. We are the data controller for personal data collected through this website.</p>
  <div class="box">
    <strong>Contact for privacy questions</strong><br>
    Email: <a href="mailto:${esc(ct.email)}">${esc(ct.email)}</a><br>
    Phone: <a href="${telHref(ct.call)}">${esc(ct.call)}</a><br>
    Address: ${esc(ct.address)}${ct.po_box ? ', ' + esc(ct.po_box) : ''}
  </div>

  <h2>2. What we collect</h2>
  <ul>
    <li><strong>Quote and contact requests:</strong> your name, phone number, email address (optional), the service you need and your message.</li>
    <li><strong>Job applications</strong> sent through the form: the same details, plus anything you choose to include in your message.</li>
    <li><strong>Newsletter sign-ups:</strong> your email address.</li>
    <li><strong>WhatsApp, phone and email:</strong> if you contact us this way, we receive your number or address and what you send us.</li>
  </ul>
  <p>We do not use advertising or tracking cookies, and we do not ask for ID numbers, payment details or other sensitive data on this website.</p>

  <h2>3. Why we use it</h2>
  <ul>
    <li>To reply to your enquiry, visit your site, and prepare and send you a quote (steps you ask us to take before a contract).</li>
    <li>To consider your job application.</li>
    <li>To send our newsletter, only if you subscribed (your consent, which you can withdraw at any time).</li>
    <li>To keep the website secure and prevent spam and abuse (our legitimate interests).</li>
  </ul>
  <p>We do <strong>not</strong> sell your personal data or share it with others for their marketing.</p>

  <h2>4. Who can see it and where it is stored</h2>
  <p>Only authorised ${short} staff can see enquiries, through a password-protected admin page. Our website and its database are run by trusted service providers (Vercel and Redis) that may store data on servers outside Kenya. Where this happens we rely on their security safeguards and contractual protections, as the Data Protection Act requires.</p>
  <p>When you tap a WhatsApp, phone or email button, that conversation is handled by WhatsApp (Meta), your phone network or your email provider under their own privacy policies.</p>

  <h2>5. How long we keep it</h2>
  <p>We keep enquiries and job applications for up to <strong>${months} months</strong>, unless you become a client, in which case we keep records as long as needed for our contract and legal obligations. Newsletter emails are kept until you unsubscribe. After that, we delete the data.</p>

  <h2>6. Your rights</h2>
  <p>Under the Data Protection Act, 2019 you have the right to:</p>
  <ul>
    <li>be told how your personal data is used;</li>
    <li>access the personal data we hold about you;</li>
    <li>have wrong or misleading data corrected;</li>
    <li>have your data deleted;</li>
    <li>object to us processing your data, and withdraw your consent at any time;</li>
    <li>complain to the <strong>Office of the Data Protection Commissioner (ODPC)</strong> at <a href="https://www.odpc.go.ke" target="_blank" rel="noopener">www.odpc.go.ke</a>.</li>
  </ul>
  <p>To use any of these rights, contact us using the details above. We will respond within the time required by law.</p>

  <h2>7. Security</h2>
  <p>We protect your data with encrypted connections (HTTPS), password-protected staff access, limits on repeated sign-in attempts, and by collecting only what we need.</p>

  <h2>8. Third-party content on this website</h2>
  <p>This website shows a map from Google Maps and uses Google Fonts. When your browser loads them, Google may receive technical information such as your IP address, under <a href="https://policies.google.com/privacy" target="_blank" rel="noopener">Google's Privacy Policy</a>.</p>
${p.extra_note ? `
  <h2>9. Additional information</h2>
  <p>${esc(p.extra_note)}</p>` : ''}

  <h2>${p.extra_note ? '10' : '9'}. Changes to this policy</h2>
  <p>We may update this policy from time to time. The latest version is always on this page, with the date it was last updated.</p>
</main>
<footer>© ${new Date().getFullYear()} ${name} (${short}). · <a href="/">Home</a> · <a href="/#contact">Contact us</a></footer>
</body>
</html>
`;
}

// ---------- build ----------
const content = JSON.parse(read('content/site.json'));
rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
writeFileSync(join(OUT, 'index.html'), render(content));
writeFileSync(join(OUT, 'site.js'), read('src/site.js'));
mkdirSync(join(OUT, 'privacy'), { recursive: true });
writeFileSync(join(OUT, 'privacy', 'index.html'), renderPrivacy(content));
cpSync(join(ROOT, 'assets'), join(OUT, 'assets'), { recursive: true });
if (existsSync(join(ROOT, 'admin'))) cpSync(join(ROOT, 'admin'), join(OUT, 'admin'), { recursive: true });

const siteUrl = String(content.seo?.site_url || '').replace(/\/+$/, '');
writeFileSync(join(OUT, 'robots.txt'), `User-agent: *\nAllow: /\nDisallow: /admin/\n${siteUrl ? `Sitemap: ${siteUrl}/sitemap.xml\n` : ''}`);
if (siteUrl) {
  const day = new Date().toISOString().slice(0, 10);
  writeFileSync(join(OUT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>${siteUrl}/</loc><lastmod>${day}</lastmod><priority>1.0</priority></url>\n  <url><loc>${siteUrl}/privacy/</loc><lastmod>${day}</lastmod><priority>0.3</priority></url>\n</urlset>\n`);
}
console.log('Built public/ from content/site.json');
