(function(){
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const store = { get(){ try { return sessionStorage.getItem('rassAdmin') || ''; } catch { return ''; } },
                  set(v){ try { v ? sessionStorage.setItem('rassAdmin', v) : sessionStorage.removeItem('rassAdmin'); } catch {} } };
  let pw = store.get(), items = [], filter = 'all';

  async function api(method, body, query){
    const r = await fetch('/api/admin/enquiries' + (query || ''), {
      method, headers: { 'Authorization': 'Bearer ' + pw, ...(body ? { 'Content-Type': 'application/json' } : {}) },
      body: body ? JSON.stringify(body) : undefined, cache: 'no-store'
    });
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
      items = data.items || [];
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

  function visible(){
    const q = $('q').value.trim().toLowerCase();
    return items.filter(x => {
      if (filter === 'newsletter' && x.type !== 'newsletter') return false;
      if (!['all','newsletter'].includes(filter) && (x.type === 'newsletter' || x.status !== filter)) return false;
      if (!q) return true;
      return [x.name, x.phone, x.email, x.service, x.message, x.note].some(v => String(v || '').toLowerCase().includes(q));
    });
  }

  function render(){
    const weekAgo = Date.now() - 7 * 864e5;
    $('kNew').textContent = items.filter(x => x.type !== 'newsletter' && x.status === 'new').length;
    $('kWeek').textContent = items.filter(x => x.ts >= weekAgo).length;
    $('kQuotes').textContent = items.filter(x => x.type !== 'newsletter').length;
    $('kNews').textContent = items.filter(x => x.type === 'newsletter').length;

    const rows = visible();
    if (!rows.length) { $('list').innerHTML = '<div class="empty">' + (items.length ? 'No enquiries match this filter.' : 'No enquiries yet. They will appear here as soon as a client submits the form on the website.') + '</div>'; return; }

    $('list').innerHTML = rows.map(x => {
      const news = x.type === 'newsletter';
      const waText = 'Hello ' + (x.name || '') + ', this is RASS (Riseup Antenna Security Services) following up on your request' + (x.service ? ' for ' + x.service : '') + '.';
      return '<article class="card' + (!news && x.status === 'new' ? ' is-new' : '') + '" data-id="' + esc(x.id) + '">' +
        '<div><h3>' + (news ? esc(x.email) : esc(x.name)) + ' <span class="pill ' + (news ? 'newsletter' : esc(x.status)) + '">' + (news ? 'Newsletter' : esc(x.status)) + '</span></h3>' +
        '<div class="meta"><span>' + fmt(x.created_at) + '</span>' +
          (x.service ? '<span><b>' + esc(x.service) + '</b></span>' : '') +
          (x.phone ? '<span>📞 ' + esc(x.phone) + '</span>' : '') +
          (x.email && !news ? '<span>✉ ' + esc(x.email) + '</span>' : '') + '</div></div>' +
        '<div class="actions">' +
          (x.phone ? '<a class="call" href="tel:+' + waNum(x.phone) + '">Call</a><a class="wa" target="_blank" rel="noopener" href="https://wa.me/' + waNum(x.phone) + '?text=' + encodeURIComponent(waText) + '">WhatsApp</a>' : '') +
          (x.email ? '<a href="mailto:' + esc(x.email) + '?subject=' + encodeURIComponent('Your enquiry with RASS') + '">Email</a>' : '') +
          '<button class="del" data-act="del">Delete</button></div>' +
        (x.message ? '<div class="msg">' + esc(x.message) + '</div>' : '') +
        (news ? '' : '<div class="row2"><select aria-label="Status" data-act="status">' +
          ['new','contacted','won','closed'].map(s => '<option value="' + s + '"' + (x.status === s ? ' selected' : '') + '>' + s[0].toUpperCase() + s.slice(1) + '</option>').join('') +
          '</select><textarea aria-label="Private note" data-act="note" placeholder="Private note (e.g. site visit booked for Monday)">' + esc(x.note || '') + '</textarea><span class="saved"></span></div>') +
      '</article>';
    }).join('');
  }

  // Status / note / delete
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
    if (e.target.dataset.act !== 'del') return;
    const card = e.target.closest('.card'); const id = card.dataset.id;
    const x = items.find(i => i.id === id);
    if (!confirm('Delete the enquiry from ' + (x?.name || x?.email || 'this client') + '? This cannot be undone.')) return;
    try { await api('DELETE', null, '?id=' + encodeURIComponent(id)); items = items.filter(i => i.id !== id); render(); }
    catch (err) { alert('Could not delete: ' + err.message); }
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
    const cols = ['created_at','type','status','name','phone','email','service','message','note'];
    const cell = v => '"' + String(v ?? '').replace(/"/g, '""') + '"';
    const csv = [cols.join(',')].concat(visible().map(x => cols.map(c => cell(x[c])).join(','))).join('\r\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv' }));
    a.download = 'rass-enquiries-' + new Date().toISOString().slice(0,10) + '.csv';
    a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });

  $('loginForm').addEventListener('submit', e => {
    e.preventDefault();
    pw = $('pw').value; store.set(pw); $('loginErr').textContent = ''; load();
  });
  $('logout').addEventListener('click', () => { store.set(''); pw = ''; items = []; $('pw').value = ''; showLogin(); });

  if (pw) load(); else showLogin();
  // Auto-refresh every minute, but never while the admin is typing a note or choosing a status
  setInterval(() => {
    const typing = document.activeElement && document.activeElement.closest && document.activeElement.closest('#list');
    if (pw && !typing && !document.hidden && !$('dash').classList.contains('hidden')) load();
  }, 60000);
})();
