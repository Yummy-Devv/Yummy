(() => {
  const $ = s => document.querySelector(s);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* Tema, disimpan bersama situs utama */
  const ICON_MOON = '<svg viewBox="0 0 24 24"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>';
  const ICON_SUN = '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
  const setTheme = t => {
    document.documentElement.dataset.theme = t;
    const b = $('#themeBtn');
    if (b) b.innerHTML = t === 'light' ? ICON_MOON : ICON_SUN;
    try { localStorage.setItem('yumzz_theme', t); } catch {}
  };
  let saved = null;
  try { saved = localStorage.getItem('yumzz_theme'); } catch {}
  setTheme(saved || 'dark');
  if ($('#themeBtn')) $('#themeBtn').onclick = () => setTheme(document.documentElement.dataset.theme === 'light' ? 'dark' : 'light');

  /* Halaman upload foto */
  const file = $('#file');
  if (!file) return;
  const drop = $('#drop'), send = $('#send'), hist = [];
  let picked = null;

  const msg = (t, k = 'ok') => { $('#msg').innerHTML = t ? `<p class="${k}">${esc(t)}</p>` : ''; };
  function pick(f) {
    if (!f) return;
    picked = f;
    $('#dropText').textContent = f.name;
    $('#pv').innerHTML = `<img class="preview" src="${URL.createObjectURL(f)}" alt="Pratinjau">`;
    send.disabled = false;
    msg('');
  }
  file.onchange = () => pick(file.files[0]);
  ['dragenter', 'dragover'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.add('over'); }));
  ['dragleave', 'drop'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.remove('over'); }));
  drop.addEventListener('drop', e => pick(e.dataTransfer.files[0]));

  function renderHist() {
    $('#history').innerHTML = hist.map((h, i) => `<div class="panel">
      <div class="row"><b>${esc(h.name)}</b><span class="muted small">${esc(h.mimetype)} · ${(h.size / 1024).toFixed(1)} KB</span></div>
      <code class="linkbox">${esc(h.path)}</code>
      <div class="row"><button class="btn" data-copy="${esc(h.path)}">Salin link</button></div></div>`).join('');
  }
  $('#history').onclick = e => {
    const b = e.target.closest('[data-copy]');
    if (b) navigator.clipboard.writeText(b.dataset.copy).then(() => msg('Link disalin.'), () => msg('Gagal menyalin.', 'err'));
  };

  send.onclick = async () => {
    send.disabled = true;
    send.textContent = 'Mengunggah…';
    try {
      const r = await uploadImage(picked);
      hist.unshift({ name: picked.name, ...r });
      renderHist();
      msg('Upload berhasil. Link siap disalin.');
    } catch (e) { msg(e.message, 'err'); }
    finally { send.disabled = false; send.textContent = 'Upload'; }
  };
})();
