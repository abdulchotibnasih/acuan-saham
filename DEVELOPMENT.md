# Catatan Pengembangan Acuan Bisnis Saham

Untuk melanjutkan bersama asisten AI, unggah berkas ini beserta `index.html`, `aplikasi.js`, dan `sw.js`, lalu tulis permintaannya.

## Ringkasan

- Aplikasi statis (PWA) berbahasa Indonesia, tanpa framework dan tanpa build step. Dipasang di GitHub Pages.
- Catatan hanya ada di perangkat pengguna. Sinkron opsional, terenkripsi, lewat secret gist milik pengguna.
- Semua waktu memakai WIB (`Asia/Jakarta`), dihitung oleh `kini()`.

## Urutan bagian di `aplikasi.js`

1. `DASAR`: 200 penutupan IHSG terakhir dan lebar pasar awal.
2. Hitungan inti: kalender bursa (`LIBUR`, `bursa`, `sesi`, `fase`), keadaan pasar (`pasar`), harga (`fraksi`, `ara`, `arb`, `ukuran`), kunci (`kunci`, `susut`), palang (`lampu`), pemeriksa tiket (`periksa`), arahan posisi (`arahan`), statistik, perubahan aturan (`ubahAturan`), pemeriksa cadangan (`periksaCadangan`).
3. Bahan bacaan: `PEMICU`, `SEBAB`, `PERILAKU`, `LATIHAN`, `BERHENTI`.
4. Penggabungan antar perangkat: `datar`, `capJalur`, `gabung`, `terapkan`, `pulihkanDari`.
5. Tampilan: `vHari`, `vTiket`, `vPosisi`, `vJurnal`, `vAcuan` (sub-halaman di objek `B`).
6. Tindakan: objek `T`. Tombol memakai `data-a="nama"` dengan `data-id`, `data-v`, atau `data-i`.
7. Sinkron: `nyalakanSk`, `sinkron`, `matikanSk`, `gantiSandiSk`.
8. `mulai()` dipanggil di baris terakhir.

Alamat halaman: `#hari`, `#tiket`, `#posisi`, `#jurnal[-daftar|-evaluasi|-godaan]`, `#acuan[-usaha|-aturan|-impuls|-hitung|-strategi|-bursa|-latihan|-berhenti|-data]`. `#tergoda` langsung membuka jeda godaan.

## Data

`localStorage['acuan-saham-v1']` berisi `S`:

| Bagian | Isi |
|---|---|
| `aturan` | modal, risiko, porsi, maks, stop, tahan, batas rugi (hari, minggu, bulan, total), kuota beli, jeda, biaya |
| `tunda` | pelonggaran aturan yang mulai berlaku besok |
| `ihsg`, `libur`, `lebar` | penutupan IHSG harian, libur tambahan, persentase saham likuid di atas MA200 |
| `tiket` | `st`: `jeda` → `setuju` → dibeli, atau `hangus`, `tolak` |
| `posisi` | saham yang dipegang, stop, tanggal batas, harga terakhir, puncak |
| `jurnal` | transaksi selesai. `impuls` dan `pemicu` memisahkan keputusan impulsif |
| `godaan`, `aktif`, `pantau` | godaan yang ditahan atau dilanggar, timer yang berjalan, daftar cek malam |
| `siap`, `kunci`, `evaluasi`, `janji`, `syarat`, `tahap` | kondisi diri, kunci manual, evaluasi mingguan, janji kalau–maka, syarat strategi sendiri, awal tahap ukuran |
| `cap` | waktu ubah tiap jalur, dipakai saat menggabung |
| `draf`, `latih`, `evalW`, `cadang`, `sejak`, `tanpaSk` | hanya untuk perangkat ini, tidak ikut sinkron |

Kunci lain: `acuan-saham-sinkron` (nomor gist, garam, status). Token dan kunci enkripsi ada di IndexedDB `acuan-saham`, dan kuncinya tidak bisa diekspor. Jangan mengganti nama-nama ini, karena catatan lama bergantung padanya.

## Aturan penting

- `simpan()` untuk perubahan oleh pengguna, `simpan(true)` untuk perubahan otomatis, `tulis()` untuk draf.
- Teks dari pengguna selalu lewat `e()` sebelum masuk ke HTML.
- Pengetatan aturan berlaku langsung, pelonggaran besok (`LONGGAR` menentukan arahnya).
- Kunci tidak boleh bisa dibuka lebih cepat, termasuk lewat sinkron dan pemulihan cadangan.

## Cara penggabungan

Catatan dipecah menjadi jalur seperti `aturan.modal` atau `jurnal.<id>`. Tiap jalur punya waktu ubah di `cap`, dan yang terbaru menang. Jalur yang punya cap tetapi tidak punya isi berarti sudah dihapus. Pengecualian:

- Tiket, posisi, jurnal, dan godaan yang dihapus tetap terhapus.
- `kunci` memakai tanggal buka yang paling akhir, `siap` memakai jawaban terberat.
- Posisi memakai stop tertinggi, lot terkecil, tanggal batas terjauh, dan harga dengan tanggal terbaru.
- Perubahan otomatis hanya menaikkan cap sebesar 1, jadi selalu kalah dari perubahan oleh pengguna.

Sinkron berjalan saat aplikasi dibuka, 2,5 detik setelah ada perubahan, saat kembali online, dan setiap 2 menit selama halaman terlihat.

## Merilis perubahan

Ganti penanda versi (sepuluh huruf setelah `?v=`) dengan teks baru yang sama di `index.html` dan `sw.js`, termasuk di nama `SIMPANAN`. Lalu unggah berkasnya. `sw.js` hanya boleh menghapus simpanan berawalan `acuan-saham-`, karena aplikasi lain di alamat `github.io` yang sama berbagi tempat penyimpanan.

## Cara menguji

1. Di folder repo jalankan `python3 -m http.server 8765`, lalu buka `http://localhost:8765/`.
2. Untuk mengatur waktu, isi `waktuUji = new Date('2027-01-06T17:00:00+07:00')` di konsol, lalu panggil `gambar()`.
3. Sinkron bisa diuji dengan Playwright dan API GitHub tiruan lewat `context.route('https://api.github.com/**', …)`.

## Riwayat

- 1.0 (29 Desember 2026): versi GitHub pertama. Sama dengan versi Claude, ditambah sinkron terenkripsi, pemasangan di layar utama, pemakaian tanpa internet, dan pintasan godaan.
