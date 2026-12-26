(function(){
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  // Same sign-in as the enquiries page (shared for this browser tab session)
  const store = { get(){ try { return sessionStorage.getItem('rassAdmin') || ''; } catch { return ''; } },
                  set(v){ try { v ? sessionStorage.setItem('rassAdmin', v) : sessionStorage.removeItem('rassAdmin'); } catch {} } };
  const STATUSES = ['new', 'shortlisted', 'interview', 'hired', 'rejected'];
  let pw = store.get(), items = [], files = { used: 0, max: 0 }, filter = 'all';

  async function api(method, body, query, raw){
    const r = await fetch('/api/admin/applications' + (query || ''), {
      method, headers: { 'Authorization': 'Bearer ' + pw, ...(body ? { 'Content-Type': 'application/json' } : {}) },
      body: body ? JSON.stringify(body) : undefined, cache: 'no-store'
    });
    if (raw && r.ok) return r;
    let data = {}; try { data = await r.json(); } catch {}
    if (!r.ok) throw Object.assign(new Error(data.error || ('Error ' + r.status)), { status: r.status });
    return data;
  }

  function showLogin(msg){
    $('dash').classList.add('hidden'); $('logout').classList.add('hidden');
    $('loginView').classList.remove('hidden'); $('loginErr').textContent = msg || '';
    $('pw').focus();
  }
  function showSetupProblem(msg){
    $('loginView').classList.add('hidden'); $('dash').classList.remove('hidden');
    $('list').innerHTML = '<div class="notice"><h3>Setup not finished</h3><p>' + esc(msg) + '</p></div>';
  }

  async function load(){
    $('updated').textContent = 'Loading…';
    try {
      const data = await api('GET');
      items = data.items || []; files = data.files || files;
      $('loginView').classList.add('hidden'); $('dash').classList.remove('hidden'); $('logout').classList.remove('hidden');
      $('updated').textContent = 'Updated ' + new Date().toLocaleTimeString() + ' · ' + items.length + ' total';
      render();
    } catch (e) {
      if (e.status === 401) { store.set(''); pw = ''; showLogin('Wrong password. Please try again.'); }
      else if (e.status === 429) showLogin(e.message);
      else if (e.status === 503) showSetupProblem(e.message);
      else { $('updated').textContent = 'Could not load: ' + e.message; if (!items.length) showLogin('Could not reach the server: ' + e.message); }
    }
  }

  const waNum = p => { const d = String(p || '').replace(/\D/g, ''); return d.startsWith('254') ? d : d.startsWith('0') ? '254' + d.slice(1) : d; };
  const fmt = iso => { const d = new Date(iso); return d.toLocaleDateString(undefined, { day:'numeric', month:'short', year:'numeric' }) + ', ' + d.toLocaleTimeString([], { hour:'2-digit', minute:'2-digit' }); };
  const kb = n => n > 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB';

  function visible(){
    const q = $('q').value.trim().toLowerCase();
    return items.filter(x => {
      if (filter !== 'all' && x.status !== filter) return false;
      if (!q) return true;
      return [x.name, x.phone, x.email, x.position, x.location, x.message, x.note].some(v => String(v || '').toLowerCase().includes(q));
    });
  }

  function render(){
    const weekAgo = Date.now() - 7 * 864e5;
    $('kNew').textContent = items.filter(x => x.status === 'new').length;
    $('kWeek').textContent = items.filter(x => x.ts >= weekAgo).length;
    $('kShort').textContent = items.filter(x => x.status === 'shortlisted' || x.status === 'interview').length;
    $('kFiles').textContent = files.used + ' / ' + files.max;
    const full = files.max && files.used >= files.max;
    $('storeNote').className = 'store-note' + (full ? ' full' : '');
    $('storeNote').textContent = full
      ? 'File storage is full: new applicants cannot attach documents. Remove files from applications you have finished reviewing.'
      : 'Room for ' + Math.max(0, files.max - files.used) + ' more attached files. Remove files once reviewed to keep space free. Applications delete themselves after 6 months.';

    const rows = visible();
    if (!rows.length) { $('list').innerHTML = '<div class="empty">' + (items.length ? 'No applications match this filter.' : 'No applications yet. They will appear here when someone applies on the Careers page.') + '</div>'; return; }

    $('list').innerHTML = rows.map(x => {
      const facts = [['Town', x.location], ['Experience', x.experience], ['PSRA registration', x.psra], ['Good conduct', x.good_conduct]]
        .filter(f => f[1]).map(f => '<span>' + esc(f[0]) + ': <b>' + esc(f[1]) + '</b></span>').join('');
      const f = x.file;
      const fileRow = !f ? '<div class="file-row"><span class="gone">No file attached</span></div>'
        : f.removed ? '<div class="file-row"><span class="gone">File removed (' + esc(f.name) + ')</span></div>'
        : '<div class="file-row">📎 ' + esc(f.name) + ' · ' + kb(f.size) + ' <span class="actions"><button data-act="file">Download</button><button class="del" data-act="rmfile">Remove file</button></span></div>';
      const waText = 'Hello ' + (x.name || '') + ', this is RASS (Riseup Antenna Security Services) about your application for ' + (x.position || 'a job') + '.';
      return '<article class="card' + (x.status === 'new' ? ' is-new' : '') + '" data-id="' + esc(x.id) + '">' +
        '<div><h3>' + esc(x.name) + ' <span class="pill ' + esc(x.status) + '">' + esc(x.status) + '</span></h3>' +
        '<div class="meta"><span>' + fmt(x.created_at) + '</span><span><b>' + esc(x.position) + '</b></span>' +
          (x.phone ? '<span>📞 ' + esc(x.phone) + '</span>' : '') + (x.email ? '<span>✉ ' + esc(x.email) + '</span>' : '') + '</div></div>' +
        '<div class="actions">' +
          (x.phone ? '<a class="call" href="tel:+' + waNum(x.phone) + '">Call</a><a class="wa" target="_blank" rel="noopener" href="https://wa.me/' + waNum(x.phone) + '?text=' + encodeURIComponent(waText) + '">WhatsApp</a>' : '') +
          (x.email ? '<a href="mailto:' + esc(x.email) + '?subject=' + encodeURIComponent('Your application with RASS') + '">Email</a>' : '') +
          '<button class="del" data-act="del">Delete</button></div>' +
        (facts ? '<div class="facts">' + facts + '</div>' : '') +
        (x.message ? '<div class="msg">' + esc(x.message) + '</div>' : '') + fileRow +
        '<div class="row2"><select aria-label="Status" data-act="status">' +
          STATUSES.map(s => '<option value="' + s + '"' + (x.status === s ? ' selected' : '') + '>' + s[0].toUpperCase() + s.slice(1) + '</option>').join('') +
          '</select><textarea aria-label="Private note" data-act="note" placeholder="Private note (e.g. interview Tuesday 10am)">' + esc(x.note || '') + '</textarea><span class="saved"></span></div>' +
      '</article>';
    }).join('');
  }

  $('list').addEventListener('change', async e => {
    const card = e.target.closest('.card'); if (!card) return;
    const id = card.dataset.id, act = e.target.dataset.act;
    if (act !== 'status' && act !== 'note') return;
    const body = { id }; body[act] = e.target.value;
    const saved = card.querySelector('.saved');
    try {
      const { item } = await api('PATCH', body);
      const i = items.findIndex(x => x.id === id); if (i > -1) items[i] = item;
      if (saved) { saved.textContent = 'Saved ✓'; setTimeout(() => saved.textContent = '', 2000); }
      if (act === 'status') render();
    } catch (err) { alert('Could not save: ' + err.message); }
  });

  $('list').addEventListener('click', async e => {
    const act = e.target.dataset.act; if (!act) return;
    const card = e.target.closest('.card'); const id = card.dataset.id;
    const x = items.find(i => i.id === id);
    if (act === 'file') {
      try {
        const r = await api('GET', null, '?file=' + encodeURIComponent(id), true);
        const blob = await r.blob();
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = (x?.name || 'applicant').replace(/[^\w -]/g, '').trim().replace(/\s+/g, '-') + '-' + (x?.file?.name || 'document').replace(/[^\w .()-]/g, '_');
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 2000);
      } catch (err) { alert('Could not download: ' + err.message); }
    }
    if (act === 'rmfile') {
      if (!confirm('Remove the attached file from ' + (x?.name || 'this application') + '? The application details stay. This cannot be undone.')) return;
      try { await api('DELETE', null, '?id=' + encodeURIComponent(id) + '&file=1'); load(); }
      catch (err) { alert('Could not remove: ' + err.message); }
    }
    if (act === 'del') {
      if (!confirm('Delete the application from ' + (x?.name || 'this applicant') + ' and any attached file? This cannot be undone.')) return;
      try { await api('DELETE', null, '?id=' + encodeURIComponent(id)); load(); }
      catch (err) { alert('Could not delete: ' + err.message); }
    }
  });

  $('tabs').addEventListener('click', e => {
    if (!e.target.dataset.f) return;
    filter = e.target.dataset.f;
    [...$('tabs').children].forEach(b => b.classList.toggle('on', b === e.target));
    render();
  });
  $('q').addEventListener('input', render);
  $('refresh').addEventListener('click', load);

  $('csv').addEventListener('click', () => {
    const cols = ['created_at','status','name','phone','email','position','location','experience','psra','good_conduct','message','note'];
    // A leading = + - @ would run as a formula in Excel, so such cells get a ' in front
    const cell = v => { let s = String(v ?? ''); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };
    const csv = [cols.join(',')].concat(visible().map(x => cols.map(c => cell(x[c])).join(','))).join('\r\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv' }));
    a.download = 'rass-applications-' + new Date().toISOString().slice(0,10) + '.csv';
    a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });

  $('loginForm').addEventListener('submit', e => {
    e.preventDefault();
    pw = $('pw').value; store.set(pw); $('loginErr').textContent = ''; load();
  });
  $('logout').addEventListener('click', () => { store.set(''); pw = ''; items = []; $('pw').value = ''; showLogin(); });

  if (pw) load(); else showLogin();
  setInterval(() => {
    const typing = document.activeElement && document.activeElement.closest && document.activeElement.closest('#list');
    if (pw && !typing && !document.hidden && !$('dash').classList.contains('hidden')) load();
  }, 60000);
})();
