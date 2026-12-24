(() => {
  const $ = s => document.querySelector(s);
  const app = $('#app'), $drawer = $('#drawer'), $scrim = $('#scrim'), $toast = $('#toast'), $menu = $('#menuBtn'), $theme = $('#themeBtn');
  const WA = '6283137236898', HOUR = 36e5, METHODS = ['QRIS', 'DANA', 'GoPay', 'OVO'];
  const CAT = { game: 'Game', tools: 'Tools', jasa: 'Jasa', digital: 'Digital' };
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let C = null, mem = null, cur = null, pay = { pkg: 0, method: 'QRIS' };

  const restore = new URLSearchParams(location.search).get('r');
  if (restore) history.replaceState(null, '', restore);

  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const rp = n => 'Rp ' + Number(n || 0).toLocaleString('id-ID');
  const catL = c => CAT[c] || esc(c);
  const minPrice = x => x.packages ? Math.min(...x.packages.map(p => p.price)) : (x.is_paid ? x.price : 0);
  const byNew = (a, b) => b.added.localeCompare(a.added);
  const newSet = l => new Set([...l].sort(byNew).slice(0, 3).map(x => x.slug));
  const SORT = { new: byNew, cheap: (a, b) => minPrice(a) - minPrice(b), pricey: (a, b) => minPrice(b) - minPrice(a), az: (a, b) => a.name.localeCompare(b.name, 'id') };
  const img = src => src ? `<img src="${esc(src)}" alt="" loading="lazy" onerror="this.remove()">` : '';
  const pathFor = (t, x) => `/${t}/${x.cat}/${x.slug}`;
  const retry = `<button class="btn solid" data-act="retry">Coba lagi</button>`;
  const state = (title, text, extra = '') => `<section class="nf view"><h1>${title}</h1><p class="muted">${text}</p>${extra}</section>`;
  const skel = () => `<div class="skel" style="height:300px"></div><div class="stats" style="margin-top:24px"><div class="skel" style="height:100px"></div><div class="skel" style="height:100px"></div></div><div class="grid" style="margin-top:48px">${'<div class="skel" style="aspect-ratio:3/4"></div>'.repeat(4)}</div>`;

  function setMeta(title, desc = 'Yumzz: katalog APK dan produk digital Store. Share Apps. Discover More.') {
    document.title = title ? `${title} — Yumzz` : 'Yumzz — Share Apps. Discover More.';
    document.querySelector('meta[name="description"]').content = desc;
  }
  function mark(sec = '') {
    document.querySelectorAll('[data-sec]').forEach(a => a.classList.toggle('active', a.dataset.sec === sec));
  }

  /* Welcome screen: tampil sekali per sesi tab */
  function intro() {
    const el = $('#intro');
    let seen = false;
    try { seen = sessionStorage.getItem('yumzz_intro') === '1'; } catch {}
    if (seen || reduce) return el.remove();
    $('#introWord').innerHTML = [...'YUMZZ'].map((c, i) => `<span style="--i:${i}">${c}</span>`).join('');
    const close = () => {
      if (el.classList.contains('out')) return;
      el.classList.add('out');
      try { sessionStorage.setItem('yumzz_intro', '1'); } catch {}
      setTimeout(() => el.remove(), 1000);
    };
    setTimeout(close, 3800);
    $('#introSkip').onclick = close;
    el.addEventListener('click', close);
  }

  /* Reveal saat di-scroll */
  const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }), { threshold: 0.1 }) : null;
  function reveal() {
    document.querySelectorAll('.rv:not(.in)').forEach((el, i) => {
      el.style.setProperty('--d', (i % 6) * 80 + 'ms');
      if (io) io.observe(el); else el.classList.add('in');
    });
  }

  /* Katalog: RAM + LocalStorage, berlaku 1 jam */
  async function getCatalog() {
    if (mem && Date.now() - mem.ts < HOUR) return mem.data;
    try {
      const s = JSON.parse(localStorage.getItem('yumzz_catalog') || 'null');
      if (s && Date.now() - s.ts < HOUR) { mem = s; return s.data; }
    } catch {}
    const res = await fetch('/data/catalog.json', { cache: 'no-cache' });
    if (!res.ok) throw new Error('catalog ' + res.status);
    const data = await res.json();
    mem = { ts: Date.now(), data };
    try { localStorage.setItem('yumzz_catalog', JSON.stringify(mem)); } catch {}
    return data;
  }

  /* Navigasi dan aksi */
  const go = p => { if (p !== location.pathname) history.pushState(null, '', p); render(); };
  addEventListener('popstate', render);
  addEventListener('online', render);
  document.addEventListener('click', e => {
    const a = e.target.closest('a[data-link]');
    if (a && !e.metaKey && !e.ctrlKey) { e.preventDefault(); toggleNav(false); go(a.getAttribute('href')); return; }
    const b = e.target.closest('[data-act]');
    if (!b || b.disabled) return;
    const v = b.dataset.v;
    ({
      retry: render,
      method: () => { pay.method = v; paintBuy(); },
      pkg: () => { pay.pkg = +v; paintBuy(); },
      order,
      copy: () => copyText(b.dataset.url)
    })[b.dataset.act]?.();
  });

  async function render() {
    const p = location.pathname.split('/').filter(Boolean);
    const [s, , slug] = p;
    if (!navigator.onLine) {
      app.innerHTML = state('Kamu sedang offline', 'Sambungkan internet untuk membuka katalog Yumzz.', retry);
      return mark();
    }
    if (!C) {
      app.innerHTML = skel();
      try { C = await getCatalog(); }
      catch {
        app.innerHTML = state('Katalog belum bisa dimuat', 'Periksa koneksi lalu coba lagi.', retry);
        return mark();
      }
    }
    let view = '404', item = null;
    if (!p.length || (p.length === 1 && s === 'home')) view = 'home';
    else if (p.length === 1 && ['apk', 'store', 'about'].includes(s)) view = s;
    else if (p.length === 3 && (s === 'apk' || s === 'store')) { item = C[s].find(x => x.slug === slug); if (item) view = 'detail'; }

    if (view === 'home') home();
    else if (view === 'apk' || view === 'store') list(view);
    else if (view === 'about') about();
    else if (view === 'detail') detail(s, item);
    else notFound();
    mark(view === 'detail' ? s : view);
    reveal();
    scrollTo(0, 0);
  }

  /* Tampilan */
  function card(t, x, isNew) {
    const tags = [isNew && '<span class="tag tag-new">NEW</span>', x.status !== 'available' && '<span class="tag tag-off">UNAVAILABLE</span>', x.is_hot && '<span class="tag">HOT</span>'].filter(Boolean).join('');
    const price = t === 'apk' ? (x.is_paid ? rp(x.price) : 'Gratis') : 'Mulai ' + rp(minPrice(x));
    return `<a class="card rv" href="${pathFor(t, x)}" data-link>
      <div class="media"><span class="initial">${esc(x.name[0])}</span>${img(t === 'apk' ? x.thumbnail : x.cover)}<div class="tags">${tags}</div></div>
      <div class="body"><span class="title">${esc(x.name)}</span><span class="meta">${catL(x.cat)}${t === 'apk' ? ' · v' + esc(x.version) : ''}</span><span class="price">${price}</span></div></a>`;
  }

  function home() {
    setMeta('');
    const nA = newSet(C.apk), nS = newSet(C.store);
    const feat = C.featured.map(f => ({ t: f.type, x: C[f.type].find(y => y.slug === f.slug) })).filter(f => f.x);
    app.innerHTML = `<div class="view">
      <section class="hero">
        <span class="eyebrow rv">Share Apps. Discover More.</span>
        <h1 class="rv"><span class="line">Katalog APK dan</span><span class="line">layanan digital.</span></h1>
        <p class="rv">Temukan aplikasi pilihan, pesan produk Store, dan lihat detailnya dengan cepat.</p>
        <div class="actions rv"><a class="btn solid" href="/apk" data-link>Jelajahi APK</a><a class="btn" href="/store" data-link>Lihat Store</a></div>
      </section>
      <div class="stats rv"><div class="stat"><b>${C.apk.length}</b><span>Total APK</span></div><div class="stat"><b>${C.store.length}</b><span>Produk Store</span></div></div>
      <div class="sec rv"><h2>Featured</h2></div>
      <div class="grid">${feat.map(f => card(f.t, f.x, (f.t === 'apk' ? nA : nS).has(f.x.slug))).join('') || '<p class="empty">Belum ada produk featured.</p>'}</div>
      <div class="sec rv"><h2>Produk Store terbaru</h2><a href="/store" data-link>Lihat semua</a></div>
      <div class="grid">${[...C.store].sort(byNew).slice(0, 6).map(x => card('store', x, nS.has(x.slug))).join('')}</div>
    </div>`;
  }

  function list(t) {
    const title = t === 'apk' ? 'APK' : 'Store';
    setMeta(title, `Katalog ${title} Yumzz.`);
    const st = { q: '', s: 'new' };
    app.innerHTML = `<div class="view">
      <div class="page-head"><span class="eyebrow">Katalog</span><h1>${title}</h1>
        <p class="muted">${t === 'apk' ? 'Aplikasi Android pilihan, siap diunduh.' : 'Layanan dan produk digital, dipesan lewat WhatsApp.'}</p></div>
      <div class="toolbar">
        <label class="search"><input id="q" type="search" placeholder="Cari ${title}…" aria-label="Cari ${title}"></label>
        <select id="sort" aria-label="Urutkan">
          <option value="new">Terbaru</option><option value="cheap">Harga termurah</option><option value="pricey">Harga termahal</option><option value="az">Nama A–Z</option>
        </select>
      </div>
      <p class="count" id="count"></p>
      <div class="grid" id="grid"></div>
    </div>`;
    const draw = () => {
      const ns = newSet(C[t]);
      const L = C[t].filter(x => `${x.name} ${x.description} ${CAT[x.cat] || x.cat}`.toLowerCase().includes(st.q)).sort(SORT[st.s]);
      $('#count').textContent = `Menampilkan ${L.length} dari ${C[t].length} item`;
      $('#grid').innerHTML = L.length ? L.map(x => card(t, x, ns.has(x.slug))).join('') : '<p class="empty">Tidak ada hasil untuk pencarian ini.</p>';
      reveal();
    };
    $('#q').oninput = e => { st.q = e.target.value.trim().toLowerCase(); draw(); };
    $('#sort').onchange = e => { st.s = e.target.value; draw(); };
    draw();
  }

  function detail(t, x) {
    const isApk = t === 'apk', off = x.status !== 'available', isNew = newSet(C[t]).has(x.slug);
    cur = { t, x };
    pay = { pkg: 0, method: 'QRIS' };
    setMeta(x.name, x.description);
    const tags = [isNew && '<span class="tag tag-new">NEW</span>', x.is_hot && '<span class="tag">HOT</span>', off && '<span class="tag tag-off">UNAVAILABLE</span>'].filter(Boolean).join('');
    const ul = arr => arr && arr.length ? `<ul class="list">${arr.map(v => `<li>${esc(v)}</li>`).join('')}</ul>` : '<p class="muted small">Belum ada data.</p>';
    const facts = isApk ? `<div class="facts">
      <div class="fact"><small>Versi</small><b>${esc(x.version)}</b></div>
      <div class="fact"><small>Ukuran</small><b>${esc(x.size)}</b></div>
      ${x.username ? `<div class="fact"><small>Username</small><b>${esc(x.username)}</b></div>` : ''}
      ${x.password ? `<div class="fact"><small>Password</small><b>${esc(x.password)}</b></div>` : ''}
      <div class="fact"><small>Credit</small><b>Reshare by Yummy</b></div></div>` : '';
    app.innerHTML = `<div class="view">
      <nav class="crumbs" aria-label="Breadcrumb"><a href="/home" data-link>Home</a><span>/</span><a href="/${t}" data-link>${isApk ? 'APK' : 'Store'}</a><span>/</span><span>${catL(x.cat)}</span><span>/</span><span>${esc(x.name)}</span></nav>
      <div class="cover">${img(isApk ? x.thumbnail : x.cover)}</div>
      <div class="head">
        <div class="logo"><span>${esc(x.name[0])}</span>${img(isApk ? x.logo : '')}</div>
        <div><h1>${esc(x.name)}</h1><div class="tagrow">${tags}</div></div>
      </div>
      <div class="layout">
        <div>
          <p class="lead">${esc(x.description)}</p>
          ${facts}
          ${isApk
            ? `<h2 class="block-title">Tips</h2>${ul(x.tips)}<h2 class="block-title">Fitur</h2>${ul(x.features)}`
            : `<h2 class="block-title">Persyaratan</h2>${ul(x.requirements)}<h2 class="block-title">Fitur</h2>${ul(x.features)}`}
        </div>
        <aside class="panel sticky" id="buy" aria-label="Pembelian"></aside>
      </div>
    </div>`;
    paintBuy();
  }

  function paintBuy() {
    const { t, x } = cur, off = x.status !== 'available', store = t === 'store';
    const copyBtn = `<button class="btn block" data-act="copy" data-url="${esc(location.origin + pathFor(t, x))}">Salin link produk</button>`;
    let html;
    if (!store && !x.is_paid) {
      html = `<h3>Download</h3>
        <p class="muted small">${off ? 'Produk ini sedang tidak tersedia.' : 'Gratis. Unduh langsung dari tautan resmi.'}</p>
        ${off ? '<button class="btn solid block" disabled>Tidak tersedia</button>' : `<a class="btn solid block" href="${esc(x.download_url)}" target="_blank" rel="noopener">Download</a>`}`;
    } else {
      const p = store ? x.packages[pay.pkg] : { name: 'Standar', price: x.price };
      html = `<h3>${store ? 'Pilih paket' : 'Checkout'}</h3>
        ${store ? `<div class="pkgs">${x.packages.map((k, i) => `<button class="pkg ${i === pay.pkg ? 'on' : ''}" data-act="pkg" data-v="${i}" aria-pressed="${i === pay.pkg}"><span>${esc(k.name)}</span><span class="pp">${rp(k.price)}</span>${k.perks.map(v => `<em>${esc(v)}</em>`).join('')}</button>`).join('')}</div>` : ''}
        <h3>Metode pembayaran</h3>
        <div class="chips">${METHODS.map(m => `<button class="chip ${m === pay.method ? 'on' : ''}" data-act="method" data-v="${m}" aria-pressed="${m === pay.method}">${m}</button>`).join('')}</div>
        <div class="total"><span class="muted">Total</span><b>${rp(p.price)}</b></div>
        <button class="btn solid block" data-act="order" ${off ? 'disabled' : ''}>${off ? 'Tidak tersedia' : 'Order via WhatsApp'}</button>
        <p class="muted small">Admin akan mengirimkan informasi pembayaran setelah pesanan diterima.</p>`;
    }
    $('#buy').innerHTML = html + copyBtn;
  }

  function order() {
    const { t, x } = cur, p = t === 'store' ? x.packages[pay.pkg] : { name: 'Standar', price: x.price };
    const id = 'YMZ-' + Date.now().toString(36).toUpperCase() + '-' + Math.random().toString(36).slice(2, 5).toUpperCase();
    const date = new Date().toLocaleString('id-ID', { dateStyle: 'long', timeStyle: 'short', timeZone: 'Asia/Jakarta' });
    const text = ['YUMZZ STORE', 'DIGITAL ORDER INVOICE', '', 'INFORMASI PESANAN', `Order ID: ${id}`, `Tanggal: ${date}`, 'Status: Menunggu Konfirmasi', '',
      'DETAIL PRODUK', `Produk: ${x.name}`, `Paket: ${p.name}`, `Metode Pembayaran: ${pay.method}`, `Harga: ${rp(p.price)}`, '',
      'LINK PRODUK', location.origin + pathFor(t, x), '', `TOTAL PEMBAYARAN: ${rp(p.price)}`, '',
      'Halo Admin Yumzz, saya ingin melakukan pemesanan sesuai detail invoice di atas.', '', 'Mohon konfirmasi pesanan saya. Terima kasih.'].join('\n');
    window.open(`https://wa.me/${WA}?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
  }

  function about() {
    setMeta('About', 'Tentang Yumzz dan YumzzArchive.');
    const links = arr => arr.map(([n, u]) => `<a class="link" href="${esc(u)}" target="_blank" rel="noopener">${esc(n)}</a>`).join('');
    app.innerHTML = `<div class="view">
      <div class="page-head"><span class="eyebrow">About</span></div>
      <div class="about-hero">
        <div class="avatar"><span>Y</span>${'<img src="/avatar.png" alt="" onerror="this.remove()">'}</div>
        <div><h1>Yumzz <span class="muted" style="font-weight:500">(Yummy)</span></h1>
          <p class="lead">Yumzz adalah seorang UI/UX Designer website dan developer YumzzArchive.</p></div>
      </div>
      <div class="sec rv"><h2>Kontak</h2></div>
      <div class="links rv">${links([['WhatsApp', 'https://wa.me/6283137236898'], ['Telegram', 'https://t.me/YumzzDev'], ['GitHub', 'https://github.com/Yummy-Devv'], ['TikTok', 'https://www.tiktok.com/@Abxx202']])}</div>
      <div class="sec rv"><h2>My Project</h2></div>
      <div class="panel rv"><h3>YumzzArchive</h3><p class="muted">YumzzArchive adalah aplikasi APK.</p></div>
      <div class="sec rv"><h2>Komunitas</h2></div>
      <div class="links rv">${links([['ᴏꜰꜰɪᴄɪᴀʟ 「 YUMZZARCHIVE 」', 'https://whatsapp.com/channel/0029Vb9YhtWBA1f2l'], ['YUMMY MOD ALL GAME', 'https://whatsapp.com/channel/0029VbAACnuGzzKSPNTFLw2X'], ['YumzzArchive Community', 'https://chat.whatsapp.com/DmVBO4gEgby4Zf1B89LkqT?s=cl&p=a&iam=2']])}</div>
      <div class="sec rv"><h2>Visi &amp; Misi</h2></div>
      <div class="slot rv">Area ini disediakan untuk diisi nanti.</div>
    </div>`;
  }

  function notFound() {
    setMeta('Halaman tidak ditemukan');
    app.innerHTML = `<section class="nf view"><div class="code">404</div><h1>Halaman tidak ditemukan</h1>
      <p class="muted">Halaman yang kamu cari tidak tersedia atau sudah dipindahkan.</p>
      <a class="btn solid" href="/home" data-link>Kembali ke Home</a></section>`;
  }

  async function copyText(text) {
    try { await navigator.clipboard.writeText(text); toast('Link berhasil disalin'); }
    catch { toast('Gagal menyalin. Salin link dari address bar.'); }
  }
  function toast(msg) {
    $toast.textContent = msg;
    $toast.classList.add('show');
    clearTimeout(toast.t);
    toast.t = setTimeout(() => $toast.classList.remove('show'), 2200);
  }

  /* Tema hitam-putih: gelap default, pilihan disimpan */
  const ICON_MOON = '<svg viewBox="0 0 24 24"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>';
  const ICON_SUN = '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
  function setTheme(t) {
    document.documentElement.dataset.theme = t;
    $theme.innerHTML = t === 'light' ? ICON_MOON : ICON_SUN;
    $theme.setAttribute('aria-label', t === 'light' ? 'Aktifkan tema gelap' : 'Aktifkan tema terang');
    try { localStorage.setItem('yumzz_theme', t); } catch {}
  }
  let saved = null;
  try { saved = localStorage.getItem('yumzz_theme'); } catch {}
  setTheme(saved || 'dark');
  $theme.onclick = () => setTheme(document.documentElement.dataset.theme === 'light' ? 'dark' : 'light');

  /* Sidebar */
  function toggleNav(open = !$drawer.classList.contains('open')) {
    $drawer.classList.toggle('open', open);
    $scrim.classList.toggle('show', open);
    $menu.setAttribute('aria-expanded', String(open));
  }
  $menu.onclick = () => toggleNav();
  $scrim.onclick = () => toggleNav(false);
  document.addEventListener('keydown', e => { if (e.key === 'Escape') toggleNav(false); });

  intro();
  render();
})();
