(() => {
  const $ = s => document.querySelector(s);
  const API = 'https://api.github.com', KEY = 'yumzz_gh';
  const CATS = { apk: [['game', 'Game'], ['tools', 'Tools']], store: [['jasa', 'Jasa'], ['digital', 'Digital']] };
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const lines = s => s.split('\n').map(x => x.trim()).filter(Boolean);
  const isUrl = s => { if (!s) return true; try { return ['http:', 'https:'].includes(new URL(s).protocol); } catch { return false; } };
  const toSlug = s => s.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  const today = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
  const b64encode = s => { let bin = ''; new TextEncoder().encode(s).forEach(b => bin += String.fromCharCode(b)); return btoa(bin); };
  const b64decode = s => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\n/g, '')), c => c.charCodeAt(0)));
  const val = id => { const el = document.getElementById(id); return el.type === 'checkbox' ? el.checked : el.value.trim(); };
  const set = (id, v) => { const el = document.getElementById(id); if (el.type === 'checkbox') el.checked = !!v; else el.value = v ?? ''; };

  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch {}
  const st = { token: saved.token || '', user: saved.user || '', repo: saved.repo || '', branch: saved.branch || 'main', repos: [], catalog: null, sha: null, loaded: false };
  const persist = () => { try { localStorage.setItem(KEY, JSON.stringify({ token: st.token, user: st.user, repo: st.repo, branch: st.branch })); } catch {} };
  const say = (t, k = '') => { const el = $('#say'); el.className = 'small ' + k; el.textContent = t; };

  /* GitHub API */
  async function api(path, opts = {}) {
    const res = await fetch(API + path, {
      ...opts,
      headers: { Accept: 'application/vnd.github+json', Authorization: 'Bearer ' + st.token, ...(opts.body ? { 'Content-Type': 'application/json' } : {}) }
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const msg = res.status === 401 ? 'Token tidak valid atau sudah kedaluwarsa.'
        : res.status === 403 ? 'Token tidak punya izin. Pastikan akses Contents: Read and write.'
        : res.status === 404 ? 'Repo atau file tidak ditemukan.'
        : res.status === 409 || res.status === 422 ? 'Data di GitHub sudah berubah. Klik Hubungkan lalu coba lagi.'
        : data.message || 'Permintaan ke GitHub gagal.';
      throw Object.assign(new Error(msg), { status: res.status });
    }
    return data;
  }

  /* Auto-detect: akun, repo, dan branch dari token */
  async function connect() {
    st.token = $('#token').value.trim() || st.token;
    if (!st.token) return say('Isi personal access token dulu.', 'err');
    say('Memeriksa token…');
    try {
      const me = await api('/user');
      st.user = me.login;
      st.repos = await api('/user/repos?per_page=100&sort=updated');
      const found = st.repos.find(r => r.full_name === st.repo)
        || st.repos.find(r => r.name === `${me.login}.github.io`)
        || st.repos.find(r => /yumz/i.test(r.name))
        || st.repos[0];
      st.repo = found ? found.full_name : '';
      st.branch = found ? found.default_branch : 'main';
      $('#token').value = '';
      $('#token').placeholder = 'Token tersimpan di browser ini';
      $('#ghUser').value = st.user;
      $('#repo').innerHTML = st.repos.map(r => `<option value="${esc(r.full_name)}">${esc(r.full_name)}</option>`).join('');
      $('#repo').value = st.repo;
      $('#branch').value = st.branch;
      persist();
      await loadCatalog();
    } catch (e) { say(e.message, 'err'); }
  }

  async function loadCatalog() {
    st.loaded = false; st.catalog = null; st.sha = null;
    if (!st.repo) { say('Pilih repository dulu.', 'err'); return update(); }
    say('Membaca data/catalog.json…');
    try {
      const f = await api(`/repos/${st.repo}/contents/data/catalog.json?ref=${encodeURIComponent(st.branch)}`);
      st.catalog = JSON.parse(b64decode(f.content));
      st.sha = f.sha; st.loaded = true;
      say(`Terhubung ke ${st.repo}. ${st.catalog.apk.length} APK dan ${st.catalog.store.length} Store terdeteksi.`, 'ok');
    } catch (e) {
      if (e.status === 404) {
        st.catalog = { updated: '', featured: [], apk: [], store: [] }; st.loaded = true;
        say('Repo terhubung. data/catalog.json belum ada dan akan dibuat saat upload pertama.', 'ok');
      } else say(e.message, 'err');
    }
    fillExisting(); update();
  }

  async function publish() {
    const { obj, errs } = build();
    if (errs.length) return say('Perbaiki error di form dulu.', 'err');
    if (!st.loaded) return say('Hubungkan GitHub dan pilih repository dulu.', 'err');
    const t = val('type'), backup = JSON.parse(JSON.stringify(st.catalog));
    const list = st.catalog[t], i = list.findIndex(x => x.slug === obj.slug);
    if (i >= 0) list[i] = obj; else list.push(obj);
    st.catalog.updated = today();
    const body = JSON.stringify({
      message: `${i >= 0 ? 'Update' : 'Tambah'} ${t} ${obj.slug} (JSON Generator)`,
      content: b64encode(JSON.stringify(st.catalog, null, 2) + '\n'),
      branch: st.branch,
      ...(st.sha ? { sha: st.sha } : {})
    });
    $('#publish').disabled = true;
    say('Mengunggah ke GitHub…');
    try {
      const r = await api(`/repos/${st.repo}/contents/data/catalog.json`, { method: 'PUT', body });
      st.sha = r.content.sha;
      say(`${obj.name} ${i >= 0 ? 'diperbarui' : 'ditambahkan'} di data/catalog.json. Perubahan tampil setelah GitHub Pages diperbarui.`, 'ok');
      fillExisting();
    } catch (e) {
      st.catalog = backup;
      say(e.message, 'err');
    } finally { update(); }
  }

  /* Edit item yang sudah ada */
  function fillExisting() {
    const t = val('type'), list = st.catalog ? st.catalog[t] : [];
    $('#existing').innerHTML = '<option value="">— Item baru —</option>' + list.map(x => `<option value="${esc(x.slug)}">${esc(x.name)} (${esc(x.slug)})</option>`).join('');
  }
  function fillForm(t, x) {
    ['name', 'slug', 'description', 'added'].forEach(k => set(k, x[k]));
    set('cat', x.cat); set('avail', x.status); set('is_hot', x.is_hot);
    set('cover', t === 'apk' ? x.thumbnail : x.cover);
    if (t === 'apk') {
      set('version', x.version); set('size', x.size); set('download_url', x.download_url);
      set('is_paid', x.is_paid); set('price', x.price); set('pUser', x.username); set('pPass', x.password);
      set('logo', x.logo); set('tips', (x.tips || []).join('\n')); set('featApk', (x.features || []).join('\n'));
    } else {
      set('req', (x.requirements || []).join('\n')); set('featStore', (x.features || []).join('\n'));
      set('packages', (x.packages || []).map(p => `${p.name} | ${p.price} | ${(p.perks || []).join('; ')}`).join('\n'));
    }
  }

  /* Form */
  function setType() {
    const t = val('type');
    document.querySelectorAll('.only-apk').forEach(e => e.hidden = t !== 'apk');
    document.querySelectorAll('.only-store').forEach(e => e.hidden = t !== 'store');
    $('#cat').innerHTML = CATS[t].map(([v, l]) => `<option value="${v}">${l}</option>`).join('');
    $('#coverLabel').textContent = t === 'apk' ? 'Cover (thumbnail)' : 'Cover';
    fillExisting();
  }

  function build() {
    const t = val('type'), errs = [];
    const name = val('name'), slug = val('slug'), cover = val('cover'), added = val('added');
    const description = val('description'), avail = val('avail'), cat = val('cat'), is_hot = val('is_hot');
    if (!name) errs.push('Nama wajib diisi.');
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) errs.push('Slug hanya boleh huruf kecil, angka, dan tanda hubung.');
    if (!description) errs.push('Deskripsi wajib diisi.');
    if (!isUrl(cover)) errs.push('URL cover tidak valid.');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(added)) errs.push('Tanggal harus berformat YYYY-MM-DD.');
    let obj = {};
    if (t === 'apk') {
      const dl = val('download_url'), logo = val('logo'), paid = val('is_paid'), price = Number(val('price') || 0);
      if (!val('version')) errs.push('Versi wajib diisi.');
      if (!isUrl(logo)) errs.push('URL icon tidak valid.');
      if (dl && !isUrl(dl)) errs.push('Link download tidak valid.');
      if (avail === 'available' && !dl) errs.push('Link download wajib diisi untuk APK yang tersedia.');
      if (paid && !(price > 0)) errs.push('Harga wajib diisi untuk APK berbayar.');
      obj = {
        slug, cat, name, version: val('version'), description, tips: lines($('#tips').value), size: val('size'),
        features: lines($('#featApk').value), download_url: dl, is_paid: paid, price: paid ? price : 0,
        username: val('pUser'), password: val('pPass'), is_hot, status: avail, thumbnail: cover, logo, added
      };
    } else {
      const pk = lines($('#packages').value).map(l => {
        const p = l.split('|').map(s => s.trim());
        return { name: p[0] || '', priceRaw: p[1] || '', perks: (p[2] || '').split(';').map(s => s.trim()).filter(Boolean) };
      });
      if (!pk.length) errs.push('Isi minimal satu paket.');
      pk.forEach(p => {
        if (!p.name) errs.push('Nama paket tidak boleh kosong.');
        if (p.priceRaw === '' || isNaN(Number(p.priceRaw)) || Number(p.priceRaw) < 0) errs.push(`Harga paket "${p.name || '?'}" tidak valid.`);
      });
      obj = {
        slug, cat, name, description, requirements: lines($('#req').value), features: lines($('#featStore').value),
        packages: pk.map(p => ({ name: p.name, price: Number(p.priceRaw) || 0, perks: p.perks })),
        is_hot, status: avail, cover, added
      };
    }
    return { obj, errs };
  }

  function update() {
    const { obj, errs } = build();
    $('#out').textContent = JSON.stringify(obj, null, 2);
    $('#errs').innerHTML = errs.length ? errs.map(e => `<p class="err">${esc(e)}</p>`).join('') : '<p class="ok">JSON valid dan siap diunggah.</p>';
    $('#fname').textContent = (val('slug') || 'produk') + '.json';
    $('#copy').disabled = $('#download').disabled = errs.length > 0;
    $('#publish').disabled = errs.length > 0 || !st.loaded;
  }

  /* Upload foto untuk cover dan icon */
  let target = null;
  const pick = $('#pick');
  document.querySelectorAll('[data-target]').forEach(b => b.onclick = () => { target = b.dataset.target; pick.click(); });
  pick.onchange = async () => {
    const f = pick.files[0];
    if (!f || !target) return;
    const tag = $('#up-' + target);
    tag.textContent = 'Mengunggah…';
    try { const r = await uploadImage(f); set(target, r.path); tag.textContent = 'Terunggah.'; }
    catch (e) { tag.textContent = e.message; }
    finally { pick.value = ''; update(); }
  };

  /* Event */
  let slugTouched = false;
  $('#name').addEventListener('input', e => { if (!slugTouched) set('slug', toSlug(e.target.value)); });
  $('#slug').addEventListener('input', () => { slugTouched = true; });
  $('#type').addEventListener('change', () => { setType(); update(); });
  $('#existing').addEventListener('change', e => {
    const t = val('type'), x = (st.catalog?.[t] || []).find(y => y.slug === e.target.value);
    if (x) { fillForm(t, x); slugTouched = true; }
    update();
  });
  document.querySelectorAll('#form input, #form textarea, #form select').forEach(el => {
    el.addEventListener('input', update);
    el.addEventListener('change', update);
  });
  $('#connect').onclick = connect;
  $('#repo').onchange = e => {
    st.repo = e.target.value;
    const r = st.repos.find(x => x.full_name === st.repo);
    st.branch = r ? r.default_branch : 'main';
    $('#branch').value = st.branch;
    persist();
    loadCatalog();
  };
  $('#disconnect').onclick = () => {
    Object.assign(st, { token: '', user: '', repo: '', branch: 'main', repos: [], catalog: null, sha: null, loaded: false });
    try { localStorage.removeItem(KEY); } catch {}
    $('#token').value = ''; $('#token').placeholder = 'github_pat_…';
    $('#ghUser').value = ''; $('#repo').innerHTML = ''; $('#branch').value = '';
    fillExisting(); say('Token sudah dihapus dari browser ini.'); update();
  };
  $('#publish').onclick = publish;
  $('#copy').onclick = () => navigator.clipboard.writeText($('#out').textContent).then(() => say('JSON disalin.', 'ok'), () => say('Gagal menyalin.', 'err'));
  $('#download').onclick = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([$('#out').textContent], { type: 'application/json' }));
    a.download = $('#fname').textContent;
    a.click();
  };
  $('#reset').onclick = () => {
    document.querySelectorAll('#form input, #form textarea').forEach(el => { if (el.type === 'checkbox') el.checked = false; else el.value = ''; });
    set('type', 'apk'); setType();
    set('avail', 'available'); set('added', today());
    slugTouched = false; update();
  };

  /* Inisialisasi */
  set('added', today());
  set('avail', 'available');
  setType();
  $('#ghUser').value = st.user;
  $('#branch').value = st.branch;
  update();
  if (st.token) connect();
})();
