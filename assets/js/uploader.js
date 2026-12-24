/* Upload gambar ke API termai. Key default, jangan diganti. */
const UPLOAD_KEY = 'AIzaBj7z2z3xBjsk';
const UPLOAD_URL = 'https://c.termai.cc/api/upload?key=' + UPLOAD_KEY;

/* Mengembalikan { status, path, mimetype, size } */
async function uploadImage(file) {
  if (!file || !file.type.startsWith('image/')) throw new Error('File harus berupa gambar (JPG, PNG, WEBP, GIF).');
  if (file.size > 10 * 1024 * 1024) throw new Error('Ukuran maksimal 10 MB.');
  const ext = (file.type.split('/')[1] || 'jpg').replace('jpeg', 'jpg').replace('svg+xml', 'svg');
  const fd = new FormData();
  fd.append('file', file, 'file.' + ext);
  let res;
  try { res = await fetch(UPLOAD_URL, { method: 'POST', body: fd }); }
  catch { throw new Error('Tidak bisa terhubung ke server upload. Periksa koneksi.'); }
  const data = await res.json().catch(() => null);
  if (!res.ok || !data || !data.status || !data.path) throw new Error('Upload gagal. Coba lagi.');
  return data;
}
