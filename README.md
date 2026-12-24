# Yumzz Website v2

Website katalog APK dan Store, statis, berjalan di GitHub Pages.

## Struktur

```
/
├── index.html              Halaman utama (SPA) dengan welcome screen
├── 404.html                Pengarah URL bersih di GitHub Pages
├── CNAME                   Domain kustom (yumz.my.id)
├── banner.png              Banner Home (opsional)
├── avatar.png              Avatar About (opsional)
├── assets/
│   ├── css/style.css       Tema hitam-putih
│   └── js/
│       ├── app.js          Routing, katalog, checkout WhatsApp
│       ├── network.js      Latar garis jaringan
│       ├── uploader.js     Upload gambar
│       ├── tools.js        Tema dan halaman upload
│       └── json.js         JSON Generator dan koneksi GitHub
├── data/
│   └── catalog.json        Semua data APK, Store, dan Featured
└── tools/
    ├── upload/             Tool upload foto
    └── json-generator/     Tool pembuat JSON dan upload ke GitHub
```

## Deploy

1. Ekstrak zip, lalu upload seluruh isinya ke repository GitHub.
2. Buka Settings → Pages, pilih branch `main` dan folder `/ (root)`.
3. Isi custom domain `yumz.my.id`, lalu aktifkan Enforce HTTPS.

## JSON Generator

1. Buka `/tools/json-generator/`.
2. Masukkan personal access token GitHub. Akun, daftar repo, dan branch akan terdeteksi otomatis.
3. Pilih repo, lalu isi data produk. Gunakan "Edit item yang sudah ada" untuk mengubah item.
4. Klik "Upload ke GitHub". Item akan ditambahkan atau diperbarui di `data/catalog.json`.

Token dibuat di GitHub → Settings → Developer settings → Fine-grained tokens. Berikan akses Contents: Read and write hanya pada repo website. Token disimpan di LocalStorage browser, jadi gunakan token ini hanya di perangkat pribadi, dan hapus lewat tombol "Hapus token dari browser" jika tidak dipakai lagi.

## Catatan

- Halaman detail APK belum memiliki HTML statis, jadi preview WhatsApp (cover, judul, deskripsi) belum tampil per APK.
- Tes lokal: jalankan `python3 -m http.server`, lalu buka `http://localhost:8000/home`.
