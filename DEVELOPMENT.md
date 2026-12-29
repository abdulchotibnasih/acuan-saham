# Catatan Pengembangan Acuan Bisnis Saham

Untuk melanjutkan bersama asisten AI, unggah berkas ini beserta `index.html`, `aplikasi.js`, dan `sw.js`, lalu tulis permintaannya.

## Ringkasan

- Aplikasi statis (PWA) berbahasa Indonesia, tanpa framework dan tanpa build step. Dipasang di GitHub Pages.
- Catatan hanya ada di perangkat pengguna. Sinkron opsional, terenkripsi, lewat secret gist milik pengguna.
- Semua waktu memakai WIB (`Asia/Jakarta`), dihitung oleh `kini()`.
- Ada dua tampilan di atas catatan dan hitungan yang sama: versi ringkas (bawaan) dan versi lengkap. Variabel `lengkap` menentukan yang dipakai, dan pilihannya disimpan per perangkat.
- Versi ringkas dibuat untuk orang awam. Jangan memakai istilah seperti MA50, tiket, stop loss, impulsif, atau modal di sana.

## Urutan bagian di `aplikasi.js`

1. `DI_CLAUDE` (selalu `false` di repo ini) dan `DASAR`: 200 penutupan IHSG terakhir dan lebar pasar awal.
2. Hitungan inti: kalender bursa (`LIBUR`, `bursa`, `sesi`, `fase`), keadaan pasar (`pasar`), harga (`fraksi`, `ara`, `arb`, `ukuran`), kunci (`kunci`, `susut`), palang (`lampu`), pemeriksa tiket (`periksa`), arahan posisi (`arahan`), statistik, perubahan aturan (`ubahAturan`), pemeriksa cadangan (`periksaCadangan`).
3. Bahan bacaan: `PEMICU`, `SEBAB`, `PERILAKU`, `LATIHAN`, `BERHENTI`.
4. Penggabungan antar perangkat: `datar`, `capJalur`, `gabung`, `terapkan`, `pulihkanDari`.
5. Tampilan lengkap: `vHari`, `vTiket`, `vPosisi`, `vJurnal`, `vAcuan` (sub-halaman di objek `B`, bagian catatan di `bagianSinkron` dan seterusnya).
6. Tindakan: objek `T`. Tombol memakai `data-a="nama"` dengan `data-id`, `data-v`, atau `data-i`.
7. Tampilan ringkas: `utama` (satu hal terpenting saat ini), `rHari`, `rBeli`, `rSaham`, `rHasil`, `rAtur`. Pertanyaannya di `ALASAN` dan `TANYA`, jawabannya di `jawaban`, lembar isiannya di `LEMBAR`, angkanya di `PELUANG`.
8. Sinkron: `nyalakanSk`, `sinkron`, `matikanSk`, `gantiSandiSk`.
9. `mulai()` dipanggil di baris terakhir.

Alamat versi ringkas: `#hari`, `#beli[-2 sampai -6]`, `#saham`, `#hasil`, `#atur`.

Alamat versi lengkap: `#hari`, `#tiket`, `#posisi`, `#jurnal[-daftar|-evaluasi|-godaan]`, `#acuan[-usaha|-aturan|-impuls|-hitung|-strategi|-bursa|-latihan|-berhenti|-data]`. `#tergoda` langsung membuka jeda godaan. Alamat dari tampilan yang lain diarahkan ke padanannya (`KE_RINGKAS`, `KE_LENGKAP`).

## Data

`localStorage['acuan-saham-v1']` berisi `S`:

| Bagian | Isi |
|---|---|
| `aturan` | modal, risiko, porsi, maks, stop, tahan, batas rugi (hari, minggu, bulan, total), kuota beli, jeda, biaya |
| `tunda` | pelonggaran aturan yang mulai berlaku besok |
| `ihsg`, `libur`, `lebar` | penutupan IHSG harian, libur tambahan, persentase saham likuid di atas MA200. Hari yang kosong ditaksir lurus oleh `pasar()`, dan `perlu` berisi tanggal yang wajib diisi |
| `tiket` | `st`: `jeda` → `setuju` → dibeli, atau `hangus`, `tolak` |
| `posisi` | saham yang dipegang, stop, tanggal batas, harga terakhir, puncak |
| `jurnal` | transaksi selesai. `impuls` dan `pemicu` memisahkan keputusan impulsif |
| `godaan`, `aktif`, `pantau` | godaan yang ditahan atau dilanggar, timer yang berjalan, daftar cek malam |
| `siap`, `kunci`, `evaluasi`, `janji`, `syarat`, `tahap` | kondisi diri, kunci manual, evaluasi mingguan, janji kalau–maka, syarat strategi sendiri, awal tahap ukuran |
| `cap` | waktu ubah tiap jalur, dipakai saat menggabung |
| `draf`, `latih`, `evalW`, `cadang`, `sejak`, `tanpaSk` | hanya untuk perangkat ini, tidak ikut sinkron. `draf.r` berisi jawaban sementara di Mau beli saham |

Kunci lain: `acuan-saham-sinkron` (nomor gist, garam, status) dan `acuan-saham-tampilan` (`ringkas` atau `lengkap`). Token dan kunci enkripsi ada di IndexedDB `acuan-saham`, dan kuncinya tidak bisa diekspor. Jangan mengganti nama-nama ini, karena catatan lama bergantung padanya.

## Aturan penting

- `simpan()` untuk perubahan oleh pengguna, `simpan(true)` untuk perubahan otomatis, `tulis()` untuk draf.
- Teks dari pengguna selalu lewat `e()` sebelum masuk ke HTML.
- Harga, lot, dan rupiah dibaca dengan `bacaRp()` supaya 6.750 dan 6,750 dianggap sama. Persen dan miliar dibaca dengan `baca()`.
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

## Angka di versi ringkas

Angka "dari 100 pembelian" memakai semua saham BEI dengan rata-rata transaksi di atas Rp10 miliar sehari dan harga minimal Rp60, Februari 2025 sampai 23 Desember 2026. Dibeli di pembukaan hari berikutnya, dijual saat turun 8% atau di pembukaan setelah 10 hari bursa, sudah dipotong biaya 0,15% dan 0,25% serta satu fraksi harga di tiap sisi.

| Keadaan | Untung |
|---|---|
| Lolos semua pertanyaan | 37,3% dari 10.866, rata-rata +0,5% |
| XL dan YP sedang membeli, IHSG di atas MA50 | 32,0% |
| Asal pilih | 30,6% |
| IHSG di bawah MA50 | 27,7% |
| Baru jatuh 20% dalam 10 hari | 24,3% |
| Baru naik 10% dalam sehari | 21,4% |

Syarat "sebulan ini harganya naik" membandingkan harga dengan 20 hari bursa sebelumnya. Syarat XL dan YP memakai selisih beli dan jual keduanya selama 10 hari bursa.

## Riwayat

- 2.0 (29 Desember 2026): versi ringkas menjadi tampilan bawaan. Penutupan IHSG yang kosong ditaksir, dan hanya angka yang diperlukan yang diminta. Harga boleh ditulis dengan titik atau koma ribuan. Kata sandi salinan ditanyakan saat dibutuhkan.
- 1.0 (29 Desember 2026): versi GitHub pertama. Sama dengan versi Claude, ditambah sinkron terenkripsi, pemasangan di layar utama, pemakaian tanpa internet, dan pintasan godaan.
