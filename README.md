# Acuan Bisnis Saham

Alat disiplin pribadi untuk transaksi saham Indonesia. Tugasnya menahan keputusan yang terburu-buru sebelum jadi transaksi.

Layar depannya hanya menjawab satu hal: hari ini boleh beli saham atau tidak. Di bawahnya ada tiga tombol:

- **Mau beli saham:** lima pertanyaan singkat. Jawabannya "jangan dulu" beserta alasannya, atau "boleh" beserta jumlah lot, batas jual, dan tanggal jual paling lambat. Belinya selalu di hari bursa berikutnya.
- **Saham saya:** tiap saham diberi satu tanda, yaitu biarkan, cek harganya, putuskan lagi, atau jual.
- **Hasil saya:** hasil yang direncanakan dibandingkan dengan yang terburu-buru, dalam rupiah.

Aplikasi menyuruh istirahat sendiri setelah rugi melewati batas, setelah tiga kali rugi berturut-turut, atau setelah membeli di luar rencana.

**Versi lengkap** ada di bagian bawah layar depan: tiket beli dengan semua syaratnya, jurnal dan laporan bulanan, evaluasi mingguan, kalkulator, dua strategi yang sudah diuji, aturan bursa, dan latihan. Catatannya sama, hanya tampilannya yang berbeda.

Aplikasi ini untuk pemakaian pribadi. Isinya riset, bukan rekomendasi beli atau jual.

## Pasang di GitHub Pages

1. Buat repo baru bernama `acuan-saham`: https://github.com/new?name=acuan-saham&visibility=public
2. Di halaman repo, pilih **Add file → Upload files**. Masukkan semua berkas di folder ini, lalu **Commit changes**.
3. Buka **Settings → Pages**. Di **Source** pilih **Deploy from a branch**, lalu `main` dan `/ (root)`, kemudian **Save**.
4. Tunggu 1–2 menit, lalu buka https://abdulchotibnasih.github.io/acuan-saham/

GitHub Pages gratis untuk repo publik. Repo ini hanya berisi kode. Catatan transaksi Anda tidak pernah masuk ke repo, tetapi isi aplikasinya (aturan strategi dan angka riset) bisa dibaca siapa pun yang tahu alamatnya.

## Pasang di layar utama

- **Android:** Chrome → menu titik tiga → **Tambahkan ke layar utama**. Tekan lama ikonnya untuk pintasan **Mau beli saham**.
- **iPhone:** Safari → **Bagikan** → **Tambah ke Layar Utama**. Pasang dulu, baru isi catatan, karena aplikasi di layar utama menyimpan catatannya terpisah dari Safari.
- **Laptop:** ikon pasang di ujung kolom alamat Chrome atau Edge.

Setelah dibuka sekali, aplikasi tetap jalan tanpa internet.

## Pindahkan catatan dari versi Claude

1. Di versi Claude: **Pengaturan → Simpan salinan catatan → Simpan berkas**, atau **Salin teksnya**.
2. Di versi ini: **Pengaturan → Ambil catatan dari salinan atau versi Claude**, lalu pilih berkasnya atau tempel teksnya.

Setelah pindah, pakai satu versi saja supaya catatannya tidak terbelah.

## Sinkron HP dan laptop

Buka **Pengaturan → Samakan HP dan laptop**.

1. Buat token di https://github.com/settings/tokens/new?scopes=gist&description=Acuan%20Saham dengan izin **gist** saja. Token Disipling Arto juga bisa dipakai.
2. Tempel tokennya, lalu buat kata sandi sinkron (minimal 10 karakter).
3. Di perangkat kedua, isi token dan **kata sandi yang sama**.

Cara kerjanya:

- Catatan dikunci di perangkat (AES-256-GCM, kunci dari kata sandi lewat PBKDF2-SHA256 600.000 putaran), lalu disimpan di satu secret gist, `acuan-saham-sinkron.json`. GitHub hanya melihat teks acak.
- Perubahan dari beberapa perangkat digabung per catatan. Kunci, jawaban kondisi diri, dan stop loss yang lebih ketat selalu menang.
- Kata sandi tidak bisa dipulihkan. Kalau lupa, salinan di GitHub tidak bisa dibuka, tetapi catatan di perangkat tetap aman.
- Kalau masa berlaku token habis, tempel token baru. Kalau HP hilang, hapus tokennya di GitHub (Settings → Developer settings → Personal access tokens).

## Privasi

- Catatan tersimpan di browser perangkat Anda. Tidak ada server, analitik, atau iklan.
- Aplikasi tidak memuat apa pun dari luar. Koneksi keluar dibatasi ke `api.github.com` dan `gist.githubusercontent.com`, hanya untuk sinkron.
- Mesin pencari diminta tidak menampilkan halaman ini.

## Yang perlu diperbarui

- Penutupan IHSG bawaan sampai 29 Desember 2026. Hari berikutnya diisi di aplikasi, cukup angka terakhirnya. Kalau aplikasi lama tidak dibuka, beberapa angka di tengahnya ikut diminta.
- Angka "dari 100 pembelian" dihitung dari data Februari 2025 sampai 23 Desember 2026.
- Hari libur bursa sampai akhir 2027.
- Batas ARB 7% berlaku sampai 30 Juni 2027.

## Berkas

| Berkas | Isi |
|---|---|
| `index.html` | Kerangka halaman dan tampilan |
| `aplikasi.js` | Seluruh logika aplikasi |
| `sw.js` | Supaya bisa dibuka tanpa internet |
| `manifest.webmanifest`, `icon*` | Supaya bisa dipasang seperti aplikasi |
| `font.woff2`, `font-LICENSE.txt` | Huruf Overpass (lisensi SIL OFL) |
| `DEVELOPMENT.md` | Catatan untuk melanjutkan pengembangan |
