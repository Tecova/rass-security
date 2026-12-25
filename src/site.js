  // Settings written into the page by the build (WhatsApp number, company name)
  window.RASS = JSON.parse(document.getElementById('rass-config').textContent);
  document.getElementById('yr').textContent = new Date().getFullYear();

  // ---------- Forms: save the enquiry to the admin page, with WhatsApp as a backup ----------
  (function(){
    const waLink = text => 'https://wa.me/' + window.RASS.whatsapp + '?text=' + encodeURIComponent(text);
    const waBtn = (text, label) => '<a href="' + waLink(text) + '" target="_blank" rel="noopener">' + label + '</a>';
    const esc = s => String(s).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));

    function summary(d){
      if (d.type === 'newsletter') return 'Hello ' + window.RASS.company + ', please add ' + d.email + ' to your newsletter.';
      return 'Hello ' + window.RASS.company + ', I would like a quote.\n' +
        'Name: ' + d.name + '\nPhone: ' + d.phone + (d.email ? '\nEmail: ' + d.email : '') +
        '\nService: ' + d.service + (d.message ? '\nMessage: ' + d.message : '');
    }

    document.querySelectorAll('form[data-type]').forEach(form => {
      const msg = form.querySelector('.form-msg');
      const btn = form.querySelector('button[type=submit]');
      const show = (cls, html) => { msg.className = 'form-msg ' + cls; msg.innerHTML = html; };

      form.addEventListener('submit', async e => {
        e.preventDefault();
        const d = Object.fromEntries(new FormData(form).entries());
        d.type = form.dataset.type;
        Object.keys(d).forEach(k => d[k] = String(d[k]).trim());

        // Validation
        if (d.type === 'quote') {
          if (!d.name) return show('err', 'Please enter your name.');
          if (!/^[+0-9 ()-]{9,20}$/.test(d.phone)) return show('err', 'Please enter a valid phone number, e.g. 0712 345 678.');
          if (!d.service) return show('err', 'Please choose the service you need.');
        }
        if ((d.type === 'newsletter' || d.email) && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.email)) return show('err', 'Please enter a valid email address.');

        btn.disabled = true; const label = btn.textContent; btn.textContent = 'Sending…';
        try {
          const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), 20000);
          const r = await fetch('/api/enquiry', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(d), signal: ctrl.signal });
          clearTimeout(t);
          if (!r.ok) throw new Error('status ' + r.status);
          if (d.type === 'newsletter') show('ok', 'Subscribed! Thank you.');
          else show('ok', 'Thank you, ' + esc(d.name) + '! We have received your request and will call you shortly.<br>' + waBtn(summary(d), 'Also send on WhatsApp'));
          form.reset();
        } catch (err) {
          show('err', 'Sorry, we could not send your request online. Please send it to us on WhatsApp instead:<br>' + waBtn(summary(d), 'Send on WhatsApp'));
        } finally {
          btn.disabled = false; btn.textContent = label;
        }
      });
    });

    // "Apply" buttons in Careers pre-fill the quote form as a job application
    document.querySelectorAll('[data-apply]').forEach(a => a.addEventListener('click', () => {
      const f = document.getElementById('quoteForm');
      f.service.value = 'Job Application';
      f.message.value = 'I would like to apply for the position: ' + a.dataset.apply;
    }));
  })();

  // Mobile menu
  (function(){
    const btn = document.querySelector('.burger'), menu = document.getElementById('menu');
    btn.addEventListener('click', () => btn.setAttribute('aria-expanded', menu.classList.toggle('open')));
  })();
  document.querySelectorAll('#menu a').forEach(a => a.addEventListener('click', () => document.getElementById('menu').classList.remove('open')));

  // Active menu link while scrolling
  const links = [...document.querySelectorAll('#menu a')];
  const targets = links.map(l => document.querySelector(l.getAttribute('href')));
  window.addEventListener('scroll', () => {
    const y = window.scrollY + 140; let idx = 0;
    targets.forEach((s, i) => { if (s && s.offsetTop <= y) idx = i; });
    links.forEach((l, i) => l.classList.toggle('active', i === idx));
  });

  // Hero slider: vertical slide like the template, autoplay every 6s, pause on hover
  (function(){
    const hero = document.querySelector('.hero');
    const slides = [...hero.querySelectorAll('.slide')], dots = [...hero.querySelectorAll('.hero-dots button')];
    if (slides.length < 2) return;
    let i = 0, timer;
    function go(n){
      if (n === i) return;
      const old = slides[i];
      old.classList.remove('active'); old.classList.add('prev');
      setTimeout(() => old.classList.remove('prev'), 950);
      dots[i].classList.remove('active');
      i = (n + slides.length) % slides.length;
      slides[i].classList.add('active'); dots[i].classList.add('active');
    }
    const start = () => { clearInterval(timer); timer = setInterval(() => go(i + 1), 6000); };
    dots.forEach((d, k) => d.addEventListener('click', () => { go(k); start(); }));
    hero.addEventListener('mouseenter', () => clearInterval(timer));
    hero.addEventListener('mouseleave', start);
    start();
  })();

  // "Our Team" carousel with arrows, loops and autoplays
  (function(){
    const track = document.getElementById('guardTrack');
    if (!track || !track.querySelector('.g-item')) return;
    const step = () => track.querySelector('.g-item').offsetWidth + 20;
    const move = dir => {
      const max = track.scrollWidth - track.clientWidth - 5;
      if (dir > 0 && track.scrollLeft >= max) track.scrollTo({left:0});
      else if (dir < 0 && track.scrollLeft <= 5) track.scrollTo({left:track.scrollWidth});
      else track.scrollBy({left:dir * step()});
    };
    document.querySelector('.arrow.next').addEventListener('click', () => move(1));
    document.querySelector('.arrow.prev').addEventListener('click', () => move(-1));
    let t = setInterval(() => move(1), 4000);
    track.parentElement.addEventListener('mouseenter', () => clearInterval(t));
    track.parentElement.addEventListener('mouseleave', () => { clearInterval(t); t = setInterval(() => move(1), 4000); });
  })();

  // Success stories rotator
  (function(){
    const qs = [...document.querySelectorAll('.quote')], ds = [...document.querySelectorAll('.q-dots button')];
    if (qs.length < 2) return;
    let i = 0;
    const show = n => { qs[i].classList.remove('active'); ds[i].classList.remove('active'); i = n % qs.length; qs[i].classList.add('active'); ds[i].classList.add('active'); };
    ds.forEach((d, k) => d.addEventListener('click', () => show(k)));
    setInterval(() => show(i + 1), 7000);
  })();

  // Reveal on scroll
  const io = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting){ en.target.classList.add('in'); io.unobserve(en.target); } }), {threshold:.12});
  document.querySelectorAll('.reveal').forEach(el => io.observe(el));
