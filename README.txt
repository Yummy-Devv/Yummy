YUMMY PORTFOLIO — CLEAN URL BUILD
==================================
Struktur folder untuk URL tanpa .html:
- index.html                 -> /
- about/index.html           -> /about/
- skills/index.html          -> /skills/
- projects/index.html        -> /projects/
- services/index.html        -> /services/
- contact/index.html         -> /contact/
- 404.html                   -> halaman 404
- assets/css/style.css
- assets/js/main.js
- assets/icons/icon.svg
- manifest.webmanifest
- sw.js
- robots.txt
- sitemap.xml

DEPLOY KE GITHUB PAGES
1. Extract ZIP.
2. Upload seluruh isi folder ini ke root repository GitHub Pages.
3. Aktifkan GitHub Pages pada branch/folder yang digunakan.
4. Hubungkan custom domain yumz.my.id di pengaturan Pages dan pastikan DNS domain sudah diarahkan dengan benar.
5. Aktifkan Enforce HTTPS setelah sertifikat tersedia.

URL:
https://yumz.my.id/
https://yumz.my.id/about/
https://yumz.my.id/skills/
https://yumz.my.id/projects/
https://yumz.my.id/services/
https://yumz.my.id/contact/

Catatan:
- Link dan aset memakai root-absolute path agar tetap bekerja pada halaman bertingkat di custom domain.
- URL clean menggunakan trailing slash; browser umumnya juga akan menyelesaikan /about ke /about/.
- Cek domain/DNS dan perilaku GitHub Pages setelah deploy.
- Avatar dan preview screenshot project masih placeholder CSS.
- Music player UI belum terhubung ke audio source.
