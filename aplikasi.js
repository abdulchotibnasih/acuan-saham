// Acuan bisnis saham. Seluruh logika aplikasi ada di berkas ini. Cara kerjanya dijelaskan di DEVELOPMENT.md.
'use strict';

const DI_CLAUDE = false; // true hanya di halaman Claude: tanpa sinkron dan tanpa pemasangan

// Penutupan IHSG 200 hari bursa, 2 Maret sampai 29 Desember 2026.
const DASAR = {
  akhir: '2026-12-29',
  lebar: 14.1,
  lebarTgl: '2026-12-28',
  tutup: [
    8016.8, 7939.8, 7577.1, 7710.5, 7585.7, 7337.4, 7440.9, 7389.4, 7362.1, 7137.2, 7022.3, 7106.8, 7302.1, 7164.1, 7097.1, 7091.7, 7048.2, 7184.4, 7026.8, 6989.4,
    6971.0, 7279.2, 7307.6, 7458.5, 7500.2, 7676.0, 7623.6, 7621.4, 7634.0, 7594.1, 7559.4, 7541.6, 7378.6, 7129.5, 7106.5, 7072.4, 7101.2, 6956.8, 6972.0, 7057.1,
    7092.5, 7174.3, 6969.4, 6905.6, 6858.9, 6723.3, 6599.2, 6370.7, 6318.5, 6094.9, 6162.0, 6206.3, 6130.2, 6127.4, 6195.4, 5941.1, 5839.8, 5594.8, 5342.1, 5746.6,
    5902.4, 5886.0, 6007.7, 6255.0, 6220.7, 6172.3, 6177.1, 6116.7, 6101.3, 5883.9, 5999.0, 5896.1, 5820.8, 5643.2, 5695.1, 5744.6, 5875.8, 5916.1, 5986.5, 5873.4,
    5912.4, 5924.4, 6037.8, 6039.5, 6042.0, 6108.2, 6175.5, 6231.8, 6340.0, 6334.5, 6315.3, 6196.4, 6185.8, 6130.6, 6091.4, 6186.4, 6236.1, 6234.5, 6319.6, 6351.1,
    6343.7, 6409.7, 6365.4, 6267.9, 6373.8, 6301.8, 6401.9, 6449.8, 6394.1, 6501.6, 6525.7, 6501.7, 6405.7, 6521.8, 6518.1, 6525.5, 6599.9, 6595.8, 6667.9, 6636.5,
    6619.7, 6686.4, 6678.2, 6589.3, 6541.4, 6534.7, 6461.2, 6436.9, 6462.4, 6441.2, 6384.7, 6277.0, 6374.9, 6298.6, 6241.9, 6147.9, 6121.7, 6071.1, 6009.5, 6036.9,
    6118.9, 6192.9, 6146.7, 6031.3, 6093.8, 5936.1, 5926.0, 5943.0, 5863.8, 5185.1, 4996.6, 5278.9, 5328.4, 5387.9, 5439.3, 5373.1, 5266.1, 5282.3, 5098.1, 5057.1,
    5096.8, 4904.3, 4919.8, 5030.3, 5050.4, 5073.8, 5125.7, 5115.0, 5250.9, 5344.4, 5321.0, 5304.8, 5247.9, 5194.1, 5146.3, 5215.9, 5241.6, 5197.6, 5242.2, 5338.5,
    5394.3, 5476.2, 5434.6, 5413.1, 5410.7, 5358.0, 5352.6, 5262.6, 5312.4, 5194.5, 5170.5, 5120.5, 5076.0, 5061.3, 5191.5, 5191.8, 5186.4, 5189.2, 5173.9, 5120.6
  ]
};

// ---------- Hitungan inti: tanggal bursa, pasar, ukuran posisi, kunci, statistik ----------
const LIBUR = [
  '2026-12-31',
  '2027-01-01',
  '2027-01-05',
  '2027-02-05',
  '2027-03-08',
  '2027-03-09',
  '2027-03-10',
  '2027-03-11',
  '2027-03-12',
  '2027-03-15',
  '2027-03-25',
  '2027-03-26',
  '2027-05-06',
  '2027-05-17',
  '2027-05-18',
  '2027-05-19',
  '2027-05-20',
  '2027-06-01',
  '2027-08-17',
  '2027-12-24',
  '2027-12-31'
];
const AWAL = {
  v: 1,
  dibuat: null,
  aturan: {
    modal: 0,
    risiko: 1,
    porsi: 5,
    maks: 10,
    stop: 8,
    tahan: 10,
    hari: 2,
    minggu: 5,
    bulan: 10,
    total: 20,
    beli: 3,
    jeda: 10,
    rentet: 3,
    jam: true,
    pasar: true,
    feeB: 0.15,
    feeJ: 0.25
  },
  syarat: ['Tren harian sedang naik', 'Harga masih dekat area beli yang saya tulis kemarin'],
  tunda: null,
  ihsg: [],
  libur: [],
  tiket: [],
  posisi: [],
  jurnal: [],
  godaan: [],
  aktif: null,
  siap: {},
  kunci: null,
  evaluasi: {},
  janji: null,
  pantau: [],
  draf: { mode: 'buruk' },
  cadang: null,
  tahap: null,
  lebar: null,
  cap: {},
  sejak: 0,
  ubah: 0
};
let S = structuredClone(AWAL);
const isi = o => {
  o = o && typeof o === 'object' ? o : {};
  const s = { ...structuredClone(AWAL), ...o, aturan: { ...AWAL.aturan, ...(o.aturan || {}) }, draf: { mode: 'buruk', ...(o.draf || {}) } };
  for (const k of ['syarat', 'ihsg', 'libur', 'tiket', 'posisi', 'jurnal', 'godaan', 'pantau']) if (!Array.isArray(s[k])) s[k] = structuredClone(AWAL[k]);
  s.cap = s.cap && typeof s.cap === 'object' ? Object.fromEntries(Object.entries(s.cap).filter(([, t]) => Number.isFinite(t))) : {};
  return s;
};

let waktuUji = null;
const kini = () => {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Jakarta',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23'
    })
      .formatToParts(waktuUji ?? new Date())
      .map(x => [x.type, x.value])
  );
  return { d: `${p.year}-${p.month}-${p.day}`, m: +p.hour * 60 + +p.minute };
};
const jamKini = () => (waktuUji ?? new Date()).getTime();
const keT = d => Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10)),
  dariT = t => new Date(t).toISOString().slice(0, 10);
const geser = (d, n) => dariT(keT(d) + n * 864e5),
  hariKe = d => new Date(keT(d)).getUTCDay();
const bursa = d => {
  const w = hariKe(d);
  return w > 0 && w < 6 && !LIBUR.includes(d) && !S.libur.includes(d);
};
const berikut = d => {
    do d = geser(d, 1);
    while (!bursa(d));
    return d;
  },
  sebelum = d => {
    do d = geser(d, -1);
    while (!bursa(d));
    return d;
  };
const maju = (d, n) => {
  while (n-- > 0) d = berikut(d);
  return d;
};
const lama = (a, b) => {
  let n = 0;
  for (let d = a; d < b;) {
    d = geser(d, 1);
    if (bursa(d)) n++;
  }
  return n;
};
const senin = d => geser(d, -((hariKe(d) + 6) % 7));
const BUKA = 8 * 60 + 45,
  TUTUP = 16 * 60 + 15;
const fase = (k = kini()) => (!bursa(k.d) ? 'libur' : k.m < BUKA ? 'pagi' : k.m < TUTUP ? 'buka' : 'malam');
const sesi = (k = kini()) => (fase(k) === 'pagi' ? k.d : berikut(k.d)); // sesi beli berikutnya
const tutupAkhir = (k = kini()) => (fase(k) === 'malam' ? k.d : sebelum(k.d)); // hari bursa terakhir yang sudah tutup

// ---------- pasar ----------
function pasar() {
  const z = tutupAkhir(),
    t = [...S.ihsg].filter(x => x[0] > DASAR.akhir && x[1] > 0).sort((a, b) => (a[0] < b[0] ? -1 : 1)),
    a = [...DASAR.tutup],
    kurang = [];
  let akhir = DASAR.akhir;
  // hari kosong di antara dua angka ditaksir lurus supaya rata-ratanya tidak bergeser
  for (const [d, v] of t) {
    const h = [],
      v0 = a[a.length - 1];
    for (let q = berikut(akhir); q < d; q = berikut(q)) h.push(q);
    h.forEach((q, i) => {
      a.push(v0 + ((v - v0) * (i + 1)) / (h.length + 1));
      kurang.push(q);
    });
    a.push(v);
    akhir = d;
  }
  // angka yang wajib ada: hari bursa terakhir, dan titik tengah jika jedanya lebih dari 10 hari bursa
  const perlu = [],
    tahu = [DASAR.akhir, ...t.map(x => x[0])];
  if (akhir < z) {
    perlu.push(z);
    tahu.push(z);
    for (let q = berikut(akhir); q <= z; q = berikut(q)) kurang.push(q);
  }
  let awal50 = null;
  for (let k = 1; k < tahu.length; k++) {
    const n = lama(tahu[k - 1], tahu[k]),
      b = Math.ceil(n / 10) - 1;
    if (b > 0) {
      if (!awal50) {
        awal50 = z;
        for (let q = 0; q < 49; q++) awal50 = sebelum(awal50);
      }
      for (let q = 1; q <= b; q++) {
        const d = maju(tahu[k - 1], Math.round((n * q) / (b + 1)));
        if (d >= awal50) perlu.push(d);
      }
    }
  }
  const n = a.length,
    ma = k => a.slice(n - k).reduce((x, y) => x + y, 0) / k,
    i = a[n - 1],
    m50 = ma(50),
    m200 = ma(200);
  const lb = S.lebar ? S.lebar[1] : DASAR.lebar,
    lbT = S.lebar ? S.lebar[0] : DASAR.lebarTgl; // lebar: % saham likuid di atas MA200, syarat kedua pasar sehat
  return {
    a,
    akhir,
    i,
    m50,
    m200,
    lb,
    lbT,
    kurang,
    perlu,
    basi: perlu.length > 0,
    perluLebar: i > m200 && lama(lbT, akhir) >= 5,
    mode: i > m200 && lb > 50 ? 'sehat' : i > m50 ? 'buruk' : 'kas'
  };
}
// penutupan berikutnya harus di atas angka ini supaya IHSG kembali di atas rata-rata 50 harinya
const ambang = p => p.a.slice(-49).reduce((x, y) => x + y, 0) / 49;
const NAMA = { buruk: 'Mode pasar buruk', sehat: 'Mode pasar sehat', sendiri: 'Strategi sendiri', kas: 'Kas' };

// ---------- harga ----------
const fraksi = p => (p < 200 ? 1 : p < 500 ? 2 : p < 2000 ? 5 : p < 5000 ? 10 : 25);
const turun = p => {
    const f = fraksi(p);
    return Math.floor(p / f + 1e-9) * f;
  },
  naik = p => {
    const f = fraksi(p);
    return Math.ceil(p / f - 1e-9) * f;
  };
const ara = p => (p <= 10 ? p + 1 : turun(p * (1 + (p <= 200 ? 0.35 : p <= 5000 ? 0.25 : 0.2))));
const arb = p => (p <= 14 ? Math.max(1, p - 1) : naik(p * 0.93));
const stopDari = (h, pc = S.aturan.stop) => naik(h * (1 - pc / 100));
function ukuran(h, st, a = S.aturan) {
  const beli = h * (1 + a.feeB / 100),
    jual = st * (1 - a.feeJ / 100),
    rug = beli - jual;
  if (!(h > 0 && st > 0 && rug > 0 && a.modal > 0)) return null;
  const lr = (a.modal * a.risiko) / 100 / rug / 100,
    lp = (a.modal * a.porsi) / 100 / beli / 100;
  return { lot: Math.max(0, Math.floor(Math.min(lr, lp) + 1e-9)), rug, beli, batas: lr < lp ? 'risiko' : 'porsi' };
}
const nilaiBeli = (h, lot, a = S.aturan) => h * lot * 100 * (1 + a.feeB / 100),
  nilaiJual = (h, lot, a = S.aturan) => h * lot * 100 * (1 - a.feeJ / 100);
const tigaArb = h => arb(arb(arb(h)));

// ---------- kunci otomatis ----------
function rugiSejak(d) {
  return -S.jurnal.filter(j => j.jual >= d && j.jual <= kini().d).reduce((x, j) => x + j.laba, 0);
}
// penurunan dari titik tertinggi, hanya transaksi yang dicatat sejak aplikasi dipakai
function susut() {
  const m = S.aturan.modal;
  let c = 0,
    p = 0,
    akhir = null;
  for (const j of S.jurnal.filter(j => !j.lama).sort((x, y) => (x.jual < y.jual ? -1 : x.jual > y.jual ? 1 : x.w - y.w))) {
    c += j.laba;
    p = Math.max(p, c);
    if (j.laba < 0) akhir = j.jual;
  }
  return { persen: m > 0 ? ((p - c) / m) * 100 : 0, akhir };
}
function kunci() {
  const t = kini().d,
    a = S.aturan,
    o = [],
    m = a.modal,
    awalBulan = t.slice(0, 8) + '01',
    besok = berikut(t),
    polos = (n, r, b) => `Rugi ${n} sudah ${rp((r * m) / 100)}, batasnya ${rp((b * m) / 100)}.`;
  if (S.kunci && S.kunci.sampai > t)
    o.push({ sampai: S.kunci.sampai, sebab: S.kunci.sebab || 'Anda mengunci diri sendiri.', polos: 'Anda sendiri yang memilih istirahat.' });
  if (m > 0) {
    const h = (rugiSejak(t) / m) * 100,
      w = (rugiSejak(senin(t)) / m) * 100,
      b = (rugiSejak(awalBulan) / m) * 100;
    const u = susut();
    if (a.total > 0 && u.akhir && u.persen >= a.total && geser(u.akhir, 30) > t) {
      const d = geser(u.akhir, 30);
      o.push({
        sampai: bursa(d) ? d : berikut(d),
        sebab: `Rugi total sudah ${pc(u.persen)} modal, batasnya ${pc(a.total)}. Berhenti sebulan.`,
        polos: `Rugi totalnya sudah ${rp((u.persen * m) / 100)}.`
      });
    }
    if (b >= a.bulan) {
      let d = t.slice(0, 7) + '-28';
      while (d.slice(0, 7) === t.slice(0, 7)) d = geser(d, 1);
      o.push({ sampai: bursa(d) ? d : berikut(d), sebab: `Rugi bulan ini sudah ${pc(b)} modal, batasnya ${pc(a.bulan)}.`, polos: polos('bulan ini', b, a.bulan) });
    }
    if (w >= a.minggu) {
      const d = geser(senin(t), 7);
      o.push({ sampai: bursa(d) ? d : berikut(d), sebab: `Rugi minggu ini sudah ${pc(w)} modal, batasnya ${pc(a.minggu)}.`, polos: polos('minggu ini', w, a.minggu) });
    }
    if (h >= a.hari) o.push({ sampai: besok, sebab: `Rugi hari ini sudah ${pc(h)} modal, batasnya ${pc(a.hari)}.`, polos: polos('hari ini', h, a.hari) });
  }
  const u = [...S.jurnal].filter(j => !j.lama).sort((x, y) => (x.jual < y.jual ? -1 : x.jual > y.jual ? 1 : x.w - y.w));
  let r = 0;
  for (let i = u.length - 1; i >= 0 && u[i].laba < 0; i--) r++;
  if (r >= a.rentet && berikut(u[u.length - 1].jual) > t)
    o.push({ sampai: berikut(u[u.length - 1].jual), sebab: `Sudah ${r} kali rugi beruntun. Istirahat sampai besok.`, polos: `Sudah ${r} kali rugi berturut-turut.` });
  const l = S.godaan
    .filter(g => g.hasil === 'dilanggar')
    .map(g => g.d)
    .sort()
    .pop();
  if (l && berikut(l) > t)
    o.push({ sampai: berikut(l), sebab: 'Ada pembelian tanpa tiket. Tombol beli istirahat dulu.', polos: 'Ada pembelian yang tidak direncanakan.' });
  return o.sort((x, y) => (x.sampai < y.sampai ? 1 : -1));
}
const siapHari = () => S.siap[kini().d] || null;
const KONDISI = [
  ['tidur', 'Kurang tidur atau sedang lelah'],
  ['emosi', 'Sedang marah, takut, atau terlalu senang'],
  ['balas', 'Baru rugi dan ingin cepat balik modal'],
  ['buru', 'Merasa harus beli sekarang juga']
];
const beliHari = d => S.posisi.filter(p => p.tgl === d && !p.lama).length + S.jurnal.filter(j => j.beli === d && !j.lama && !j.sebagian).length;
const slot = () => S.posisi.length + S.tiket.filter(t => t.st === 'jeda' || t.st === 'setuju').length;

const kuota = z => beliHari(z) + S.tiket.filter(x => (x.st === 'jeda' || x.st === 'setuju') && x.untuk === z).length;
const halang = () => {
  const s = siapHari();
  return kunci()[0]?.sebab || (s && s.length >= 2 ? 'Kondisi diri hari ini belum siap mengambil keputusan.' : null);
};

function lampu() {
  const a = S.aturan,
    f = fase(),
    p = pasar(),
    s = siapHari(),
    t = kini().d,
    z = sesi(),
    al = [],
    kas = a.pasar && p.mode === 'kas',
    siapB = S.tiket.filter(x => x.st === 'setuju' && x.untuk === t),
    sekarang = siapB.length && (f === 'buka' || f === 'pagi');
  for (const x of kunci()) al.push(`${x.sebab} Terkunci sampai ${tgl(x.sampai)}.`);
  if (s && s.length >= 2) al.push('Kondisi diri hari ini belum siap mengambil keputusan.');
  if (kas) al.push(`IHSG ${n1(p.i)} pada ${tgl(p.akhir)} masih di bawah MA50, ${n1(p.m50)}.`);
  if (sekarang && !al.length)
    return s
      ? { w: 'hijau', j: 'Palang naik', t: `Ada ${siapB.length} tiket yang boleh dibeli hari ini. Hanya itu.`, al }
      : { w: 'kuning', j: 'Tunggu dulu', t: 'Isi cek kondisi diri sebelum membeli.', al };
  if (slot() >= a.maks) al.push(`Slot penuh, sudah ${slot()} dari ${a.maks} saham.`);
  if (kuota(z) >= a.beli) al.push(`Kuota beli ${tgl(z)} sudah terpakai, ${kuota(z)} dari ${a.beli}.`);
  if (al.length) return { w: 'merah', j: 'Palang turun', t: 'Jangan beli saham baru dulu. Menjual sesuai rencana tetap boleh.', al };
  if (!(a.modal > 0)) return { w: 'kuning', j: 'Tunggu dulu', t: 'Isi modal trading agar ukuran posisi bisa dihitung.', al };
  if (!s) return { w: 'kuning', j: 'Tunggu dulu', t: 'Isi cek kondisi diri sebelum menyusun tiket.', al };
  if (p.basi) return { w: 'kuning', j: 'Tunggu dulu', t: `Isi penutupan IHSG ${tgl(p.perlu[0])} supaya keadaan pasar terbaca.`, al };
  if (f === 'buka' && a.jam) return { w: 'kuning', j: 'Tunggu dulu', t: 'Pasar sedang buka. Rencana beli baru dibuat setelah pukul 16.15.', al };
  return { w: 'hijau', j: 'Palang naik', t: 'Boleh menyusun tiket untuk sesi berikutnya.', al };
}

// ---------- pemeriksa tiket ----------
const KATA =
  /\b(pasti|feeling|firasat|katanya|kata (?:grup|teman|orang|admin)|ketinggalan|fomo|balas|balikin|all ?in|kapan lagi|gaskeun|gas aja|cuan cepat|to the moon|sayang kalau)\b/i;
function periksa(d = S.draf) {
  const a = S.aturan,
    p = pasar(),
    k = kunci(),
    s = siapHari(),
    c = [],
    h = d.harga,
    st = d.stop ?? (h > 0 ? stopDari(h) : null),
    u = ukuran(h, st),
    t = (ok, teks, ket) => c.push({ ok, teks, ket });
  const kd = (d.kode || '').trim().toUpperCase();
  t(kd ? /^[A-Z]{4}$/.test(kd) : null, 'Kode saham terisi');
  t(!k.length, 'Tidak sedang terkunci', k[0]?.sebab);
  t(s ? s.length < 2 : null, 'Kondisi diri siap', s ? null : 'Isi dulu di halaman Hari ini');
  if (a.jam) t(fase() !== 'buka', 'Disusun saat pasar tutup', fase() === 'buka' ? 'Buka lagi setelah pukul 16.15' : null);
  if (a.pasar || d.mode !== 'sendiri') {
    const cocok = d.mode === 'buruk' ? p.mode === 'buruk' : d.mode === 'sehat' ? p.mode === 'sehat' : p.mode !== 'kas';
    t(
      p.basi && p.mode !== 'kas' ? null : cocok,
      'Keadaan pasar cocok',
      p.basi && p.mode !== 'kas'
        ? `Isi dulu penutupan IHSG ${tgl(p.perlu[0])}`
        : cocok
          ? null
          : p.mode === 'kas'
            ? `IHSG ${n1(p.i)}, MA50 ${n1(p.m50)}`
            : p.mode === 'sehat'
              ? 'Pasar sudah sehat, pakai mode pasar sehat'
              : p.i > p.m200
                ? `IHSG di atas MA200, tetapi baru ${pc(p.lb)} saham likuid di atas MA200`
                : 'IHSG belum di atas MA200, pakai mode pasar buruk'
    );
  }
  t(slot() < a.maks, 'Masih ada slot', `${slot()} dari ${a.maks} terpakai`);
  t(kuota(sesi()) < a.beli, 'Kuota beli belum habis', `${kuota(sesi())} dari ${a.beli} untuk ${tgl(sesi())}`);
  t(!S.posisi.some(x => x.kode === kd) && !S.tiket.some(x => x.kode === kd && (x.st === 'jeda' || x.st === 'setuju')), 'Bukan menambah saham yang sudah dimiliki');
  if (d.mode !== 'sendiri') t(h > 0 ? h >= 60 : null, 'Harga minimal Rp60');
  if (d.mode === 'buruk') {
    t(h > 0 && d.ma20 > 0 ? h > d.ma20 : null, 'Harga di atas MA20 saham');
    t(d.v10 > 0 ? d.v10 / 10 > 10 : null, 'Transaksi rata-rata di atas Rp10 miliar per hari', d.v10 > 0 ? `Rata-rata Rp${n1(d.v10 / 10)} miliar` : null);
    const r = d.v10 > 0 && d.net != null ? (d.net / d.v10) * 100 : null;
    t(r == null ? null : r <= -5, 'Rasio ritel −5% atau lebih rendah', r == null ? null : `Sekarang ${pt(r)}`);
  }
  if (d.mode === 'sehat') {
    t(d.vh > 0 ? d.vh > 10 : null, 'Transaksi rata-rata di atas Rp10 miliar per hari');
    const q = h > 0 && d.hi > 0 ? (h / d.hi) * 100 : null,
      r = h > 0 && d.h6 > 0 ? (h / d.h6 - 1) * 100 : null;
    t(q == null ? null : q >= 85, 'Harga minimal 85% dari puncak 52 minggu', q == null ? null : `Sekarang ${pc(q)}`);
    t(r == null ? null : r >= 20, 'Naik minimal 20% dalam 6 bulan', r == null ? null : `Sekarang ${pt(r)}`);
  }
  if (d.mode === 'sendiri') S.syarat.forEach((x, i) => t(!!(d.sy || {})[i] || null, x));
  t(h > 0 && st > 0 ? st < h && (1 - st / h) * 100 <= a.stop + 0.6 : null, `Stop loss maksimal ${n0(a.stop)}% di bawah harga beli`);
  const lot = d.lot ?? u?.lot;
  t(
    u ? lot >= 1 && lot <= u.lot : null,
    'Ukuran sesuai batas',
    u ? (u.lot < 1 ? 'Modal belum cukup untuk 1 lot dalam batas risiko' : `Maksimal ${n0(u.lot)} lot`) : a.modal > 0 ? null : 'Isi modal di Acuan, Aturan saya'
  );
  const al = (d.alasan || '').trim(),
    angka = /\d/.test(al),
    kt = al.match(KATA) || (angka ? null : al.match(/\bbandar\b/i));
  t(
    kt ? false : al.length < 20 ? null : angka,
    'Alasan berisi data, bukan perasaan',
    kt ? `Ada kata “${kt[0]}”. Tulis ulang dengan angka.` : al && al.length < 20 ? 'Tulis minimal satu kalimat' : al && !angka ? 'Belum ada angkanya' : null
  );
  t(
    d.tanya ? !(d.emosi || []).length : null,
    'Bukan karena dorongan sesaat',
    (d.emosi || []).length ? `Terpilih: ${d.emosi.join(', ').toLowerCase()}. Tunda sampai besok.` : null
  );
  t(d.etik ? true : null, 'Tidak melanggar aturan kantor atau memakai informasi orang dalam');
  return { c, h, st, u, lot, kode: kd, lulus: c.every(x => x.ok === true), gagal: c.filter(x => x.ok === false), kosong: c.filter(x => x.ok == null) };
}

// ---------- arahan per posisi ----------
const batasJual = p => (p.mode === 'sehat' ? Math.max(p.stop, naik((p.puncak || p.harga) * 0.8)) : p.stop);
const perluHarga = p => tutupAkhir() >= p.tgl && (!p.akhirTgl || p.akhirTgl < tutupAkhir());
function arahan(p) {
  const t = kini().d,
    m = pasar(),
    st = batasJual(p),
    f = fase(),
    kapan = f === 'buka' ? 'sekarang' : f === 'pagi' ? 'di pembukaan nanti' : 'di pembukaan berikutnya',
    j = (sebab, teks) => ({ jual: true, k: 'buruk', sebab, teks: `Jual ${kapan}. ${teks}` });
  if (p.akhir && p.akhir <= st) return j('Kena stop loss', st > p.stop ? 'Sudah turun 20% dari puncaknya.' : 'Harga sudah di stop loss.');
  if (!m.basi && p.mode === 'sehat' && m.mode !== 'sehat') return j('Pindah mode pasar', 'Syarat pasar sehat sudah gagal.');
  if (!m.basi && p.mode === 'buruk' && m.mode === 'sehat') return j('Pindah mode pasar', 'Pasar sudah pindah ke mode sehat.');
  if (p.batas <= t)
    return p.mode === 'sehat' || p.lama
      ? {
          cek: true,
          k: '',
          sebab: 'Tidak lolos syarat lagi',
          teks: p.lama
            ? 'Waktunya cek ulang. Kalau belum punya, apakah hari ini Anda akan membelinya? Kalau tidak, jual.'
            : 'Waktunya cek ulang. Kalau masih lolos syarat, perpanjang. Kalau tidak, jual.'
        }
      : j('Sudah hari terakhir', 'Ini hari terakhir sesuai rencana.');
  if (p.lama && !perluHarga(p)) return { k: '', teks: `Batas terakhirnya ${n0(st)}. Jangan ditambah, jangan diturunkan.` };
  return perluHarga(p)
    ? { k: 'redup', teks: `Isi harga penutupan ${tgl(tutupAkhir())} untuk melihat keputusannya.` }
    : { k: 'baik', teks: 'Tahan. Tidak ada yang perlu dilakukan.' };
}

// ---------- jurnal ----------
function tutupPosisi(p, harga, lot, jual, sebab, patuh) {
  const beli = nilaiBeli(p.harga, lot),
    hasil = nilaiJual(harga, lot),
    laba = hasil - beli,
    ris = nilaiBeli(p.harga, lot) - nilaiJual(p.stopAwal, lot);
  return {
    id: id(),
    w: jamKini(),
    kode: p.kode,
    mode: p.mode,
    beli: p.tgl,
    jual,
    hb: p.harga,
    hj: harga,
    lot,
    laba,
    biaya: p.harga * lot * S.aturan.feeB + harga * lot * S.aturan.feeJ,
    persen: (laba / beli) * 100,
    r: ris > 0 ? laba / ris : null,
    impuls: !!p.impuls || !patuh,
    pemicu: p.pemicu || (!patuh ? sebab : null),
    sebab,
    sebagian: lot < p.lot,
    ...(p.lama ? { lama: true } : {})
  };
}
const id = () => jamKini().toString(36) + Math.random().toString(36).slice(2, 6);
function statistik(J = S.jurnal) {
  const f = x => ({
    n: x.length,
    laba: x.reduce((a, j) => a + j.laba, 0),
    menang: x.length ? (x.filter(j => j.laba > 0).length / x.length) * 100 : null,
    rata: x.length ? x.reduce((a, j) => a + j.persen, 0) / x.length : null,
    biaya: x.reduce((a, j) => a + (j.biaya || 0), 0)
  });
  const im = J.filter(j => j.impuls),
    re = J.filter(j => !j.impuls),
    pm = {};
  for (const j of im) {
    const k = j.pemicu || 'Tidak dicatat';
    (pm[k] ??= []).push(j);
  }
  return {
    semua: f(J),
    rencana: f(re),
    impuls: f(im),
    patuh: J.length ? (re.length / J.length) * 100 : null,
    pemicu: Object.entries(pm)
      .map(([k, v]) => ({ k, ...f(v) }))
      .sort((a, b) => a.laba - b.laba)
  };
}
function bersih() {
  const l =
    S.godaan
      .filter(g => g.hasil === 'dilanggar')
      .map(g => g.d)
      .sort()
      .pop() || S.dibuat;
  return l ? lama(l, kini().d) : 0;
}
const LONGGAR = { modal: 1, risiko: 1, porsi: 1, maks: 1, stop: 1, hari: 1, minggu: 1, bulan: 1, total: 1, beli: 1, rentet: 1, jeda: -1, jam: -1, pasar: -1 };
function ubahAturan(b) {
  const a = S.aturan,
    l = {},
    t = kini().d;
  for (const k in b) {
    if (b[k] === a[k]) continue;
    const arah = (LONGGAR[k] || 0) * Math.sign(+b[k] - +a[k]);
    if (arah > 0 && S.dibuat && S.dibuat < t && !(k === 'modal' && !a.modal)) l[k] = b[k];
    else {
      a[k] = b[k];
      if (S.tunda) delete S.tunda.nilai[k];
    }
  }
  if (Object.keys(l).length) S.tunda = { mulai: geser(t, 1), nilai: { ...(S.tunda?.nilai || {}), ...l } };
  else if (S.tunda && !Object.keys(S.tunda.nilai).length) S.tunda = null;
  return Object.keys(l).length;
}
function segarkan() {
  const t = kini().d;
  let u = false;
  if (!S.dibuat) {
    S.dibuat = t;
    u = true;
  }
  if (S.tunda && S.tunda.mulai <= t) {
    Object.assign(S.aturan, S.tunda.nilai);
    S.tunda = null;
    u = true;
  }
  for (const x of S.tiket)
    if ((x.st === 'setuju' || x.st === 'jeda') && (x.untuk < t || (x.untuk === t && fase() === 'malam'))) {
      if (x.st === 'setuju') x.sah = true;
      x.st = 'hangus';
      u = true;
    }
  return u;
}

// ---------- format ----------
const BL = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'],
  HR = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const tgl = d => (d ? `${+d.slice(8, 10)} ${BL[+d.slice(5, 7) - 1]}${d.slice(0, 4) === kini().d.slice(0, 4) ? '' : ' ' + d.slice(0, 4)}` : '');
const hari = d => HR[hariKe(d)];
const fm = (n, k) =>
  new Intl.NumberFormat('id-ID', { minimumFractionDigits: k, maximumFractionDigits: k }).format(Math.abs(n) < 0.5 * 10 ** -k ? 0 : n).replace('-', '−');
const n0 = n => fm(n, 0),
  n1 = n => fm(n, 1),
  pc = n => fm(n, Math.abs(n % 1) < 0.05 || Math.abs(n % 1) > 0.95 ? 0 : 1) + '%',
  pt = n => (n >= 0.05 ? '+' : '') + fm(n, 1) + '%';
const an = n => new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 }).format(n);
const rp = n => (n < -0.5 ? '−' : '') + 'Rp' + n0(Math.abs(n)),
  rpt = n => (n > 0.5 ? '+' : '') + rp(n);
const baca = t => {
  t = String(t ?? '')
    .trim()
    .replace(/[−–]/g, '-')
    .replace(/[^\d.,-]/g, '');
  if (!t || t === '-') return null;
  if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.');
  else if (/^-?\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '');
  const n = parseFloat(t);
  return Number.isFinite(n) ? n : null;
};
// harga, lot, dan rupiah: titik atau koma yang diikuti tepat tiga angka dianggap pemisah ribuan, jadi 6.750 dan 6,750 sama
const bacaRp = t => {
  t = String(t ?? '')
    .trim()
    .replace(/[−–]/g, '-')
    .replace(/[^\d.,-]/g, '');
  const p = t.match(/[.,]/g);
  if (p) {
    const s = p[p.length - 1],
      i = t.lastIndexOf(s),
      ribuan = new Set(p).size > 1 ? p.filter(c => c === s).length > 1 : p.length > 1 || /^-?[1-9]\d{0,2}[.,]\d{3}$/.test(t);
    t = ribuan ? t.replace(/[.,]/g, '') : t.slice(0, i).replace(/[.,]/g, '') + '.' + t.slice(i + 1);
  }
  const n = parseFloat(t);
  return Number.isFinite(n) ? n : null;
};
// ---------- tahap ukuran ----------
const TAHAP = [
  [1, 'Ukuran latihan'],
  [2.5, 'Setengah ukuran'],
  [5, 'Ukuran penuh']
];
const tahapKini = () => (S.aturan.porsi <= 1 ? 0 : S.aturan.porsi <= 2.5 ? 1 : 2);
const nilaiTahap = () => {
  const J = S.jurnal
      .filter(j => !j.lama && j.w >= (S.tahap || 0))
      .sort((a, b) => a.w - b.w)
      .slice(-20),
    ok = J.filter(j => !j.impuls).length;
  return { n: J.length, ok, boleh: J.length >= 20 && ok / J.length >= 0.9 };
};
// cadangan dari luar: buang isian yang bentuknya tidak dikenal
function periksaCadangan(o) {
  const T = /^\d{4}-\d\d-\d\d$/,
    angka = x => typeof x === 'number' && Number.isFinite(x),
    wajib = { posisi: ['tgl', 'batas'], jurnal: ['jual'], tiket: ['dibuat'], godaan: ['d'], pantau: ['d'] },
    hit = { posisi: ['harga', 'lot', 'stop'], jurnal: ['laba'], tiket: [], godaan: [], pantau: [] };
  o = isi(o);
  for (const k in wajib)
    o[k] = o[k]
      .filter(
        x =>
          x &&
          typeof x === 'object' &&
          wajib[k].every(f => T.test(x[f])) &&
          hit[k].every(f => angka(x[f])) &&
          (x.untuk == null || T.test(x.untuk)) &&
          (x.beli == null || T.test(x.beli))
      )
      .map(x => (k === 'pantau' || /^[a-z0-9]{4,30}$/.test(x.id || '') ? x : { ...x, id: id() }));
  o.pantau = o.pantau.filter((x, i, a) => /^[A-Z]{4}$/.test(x.kode || '') && a.findIndex(y => y.kode === x.kode) === i).map(x => ({ kode: x.kode, d: x.d }));
  o.ihsg = o.ihsg.filter(x => Array.isArray(x) && T.test(x[0]) && angka(x[1]));
  o.libur = o.libur.filter(x => T.test(x));
  o.syarat = o.syarat.map(String).slice(0, 12);
  o.evaluasi = Object.fromEntries(Object.entries(o.evaluasi || {}).filter(([k, v]) => T.test(k) && v && typeof v === 'object'));
  o.siap = Object.fromEntries(Object.entries(o.siap || {}).filter(([k, v]) => T.test(k) && Array.isArray(v)));
  for (const k in AWAL.aturan)
    if (typeof o.aturan[k] !== typeof AWAL.aturan[k] || (typeof o.aturan[k] === 'number' && !Number.isFinite(o.aturan[k]))) o.aturan[k] = AWAL.aturan[k];
  if (o.kunci && !T.test(o.kunci.sampai)) o.kunci = null;
  if (o.cadang && !T.test(o.cadang)) o.cadang = null;
  if (o.dibuat && !T.test(o.dibuat)) o.dibuat = null;
  if (o.tunda && (!T.test(o.tunda.mulai) || typeof o.tunda.nilai !== 'object')) o.tunda = null;
  if (o.aktif && !angka(o.aktif.selesai)) o.aktif = null;
  if (o.janji && !Array.isArray(o.janji)) o.janji = null;
  if (o.lebar && !(Array.isArray(o.lebar) && T.test(o.lebar[0]) && angka(o.lebar[1]))) o.lebar = null;
  return o;
}

// ---------- Bahan bacaan. Angka BEI: April 2020 sampai Desember 2026, setelah biaya ----------
const PEMICU = [
  {
    k: 'Takut ketinggalan',
    s: 'Sahamnya terbang tanpa saya',
    f: 'Dari 11.211 kejadian saham naik 10% atau lebih dalam sehari, yang dibeli besok paginya hanya 34% yang untung setelah 10 hari. Hasil tengahnya −7,3%.',
    j: 'Kalau saham terbang tanpa saya, maka saya tulis di daftar cek malam dan tidak membelinya hari ini.'
  },
  {
    k: 'Balas kerugian',
    s: 'Ingin cepat balik modal',
    f: 'Di bursa Chicago, trader profesional yang rugi di pagi hari sekitar 16% lebih mungkin mengambil risiko besar di siang hari.',
    j: 'Kalau baru rugi, maka saya tutup aplikasi sekuritas sampai besok.'
  },
  {
    k: 'Ikut orang atau grup',
    s: 'Ada yang bilang bagus',
    f: 'Membeli saham likuid tanpa syarat apa pun hanya untung 38% dalam 10 hari setelah biaya.',
    j: 'Kalau ada ajakan beli, maka saya isi tiketnya dulu. Tanpa tiket, tidak ada transaksi.'
  },
  {
    k: 'Merasa sudah murah',
    s: 'Jatuhnya sudah dalam, pasti mantul',
    f: 'Dari 9.047 kejadian saham turun 20% atau lebih dalam 10 hari, 20 hari berikutnya rata-rata masih rugi 5,0%.',
    j: 'Kalau saham jatuh dalam, maka saya tunggu harganya kembali di atas MA20.'
  },
  {
    k: 'Menambah yang rugi',
    s: 'Mau rata-rata ke bawah',
    f: 'Pada 10% kasus terburuk, posisi yang dipotong di sekitar −8% rugi 15%. Kalau ditahan 60 hari ruginya 43%, dan kalau ditambah ruginya 78% dari modal awal posisi itu.',
    j: 'Kalau posisi saya rugi, maka saya tidak menambah. Saya tunggu stop atau hari terakhir.'
  },
  {
    k: 'Bosan',
    s: 'Sudah lama tidak transaksi',
    f: 'Sekali beli dan jual memakan biaya sekitar 1,3%. Sepuluh transaksi seukuran 10% modal menghabiskan sekitar 1,3% modal, sebelum untung atau rugi.',
    j: 'Kalau bosan, maka saya buka jurnal, bukan aplikasi jual beli.'
  },
  {
    k: 'Terlalu yakin',
    s: 'Kali ini pasti',
    f: 'Satu saham likuid acak punya peluang 21% untuk turun 20% atau lebih dalam 60 hari bursa. Dibagi ke 10 saham, peluangnya 8%.',
    j: 'Kalau saya sangat yakin, maka ukurannya tetap sesuai batas.'
  }
];
const SEBAB = [
  ['Kena stop loss', 1],
  ['Sudah hari terakhir', 1],
  ['Pindah mode pasar', 1],
  ['Tidak lolos syarat lagi', 1],
  ['Butuh uang', 1],
  ['Panik karena turun', 0],
  ['Takut untungnya hilang', 0],
  ['Ikut orang atau grup', 0]
];
const PERILAKU = [
  ['Beli saham likuid secara acak', 38, -2.3, -1.5, '260.612'],
  ['Mengejar yang naik 10% hari ini', 34, -7.3, -2.3, '11.211'],
  ['Mengejar yang naik 20% hari ini', 33, -10.2, -2.8, '3.772'],
  ['Membeli sehari setelah ARA', 34, -10.5, -3.3, '2.218'],
  ['Menangkap yang jatuh 20% dalam 10 hari', 39, -4.4, -3.2, '9.047']
];
const LATIHAN = [
  {
    t: 'Pukul 09.40. Saham di grup Telegram sudah naik 14% dan masih jalan. Anda belum punya.',
    p: ['Beli sedikit dulu', 'Pasang antrean di harga bawah', 'Tulis di daftar cek malam'],
    b: 2,
    k: 'Saham yang naik 10% atau lebih dan dibeli besok paginya hanya 34% yang untung setelah 10 hari. Kalau memang bagus, syaratnya masih bisa dicek malam nanti.'
  },
  {
    t: 'Harga menyentuh stop loss, lalu mantul sedikit.',
    p: ['Jual sesuai rencana', 'Tunggu sampai balik modal', 'Turunkan stop sedikit'],
    b: 0,
    k: 'Hampir separuh posisi yang rugi 8% memang sempat balik modal dalam 60 hari. Tetapi 61% sempat jatuh lebih dari 20%. Karena itu stop dijalankan tanpa menunggu.'
  },
  {
    t: 'Tiga transaksi terakhir rugi semua. Tiket keempat lolos semua syarat.',
    p: ['Lewati, sedang sial', 'Gandakan supaya cepat balik', 'Istirahat sehari, lalu ukurannya tetap'],
    b: 2,
    k: 'Dengan peluang menang 43%, peluang rugi 5 kali beruntun dalam 50 transaksi adalah 76%. Rugi beruntun itu wajar, menggandakan ukuran yang berbahaya.'
  },
  {
    t: 'Posisi untung 9% di hari keempat. Anda takut untungnya hilang.',
    p: ['Jual semua sekarang', 'Tahan sampai stop atau hari terakhir', 'Tambah lagi mumpung naik'],
    b: 1,
    k: 'Pada uji mode pasar buruk, rata-rata untung 14,6% dan rata-rata rugi 6,3%. Kalau untung selalu dipotong cepat, sisanya tidak cukup menutup yang rugi.'
  },
  {
    t: 'IHSG masih di bawah MA50, tetapi satu saham memenuhi semua syarat lain.',
    p: ['Beli setengah ukuran', 'Tunggu IHSG ditutup di atas MA50', 'Beli karena sahamnya kuat'],
    b: 1,
    k: 'Di bawah MA50, saham yang sedang dilepas ritel pun rata-rata turun 1,2% dalam 10 hari pada 2025–2026.'
  },
  {
    t: 'Teman kantor memberi tahu kabar yang belum diumumkan perusahaannya.',
    p: ['Beli sebelum ramai', 'Jangan transaksi saham itu', 'Beli lewat rekening keluarga'],
    b: 1,
    k: 'Itu bisa termasuk informasi orang dalam. Bertransaksi dengannya dilarang di pasar modal, termasuk lewat rekening orang lain.'
  },
  {
    t: 'Saham Anda turun 6%. Anda masih percaya ceritanya.',
    p: ['Tambah supaya rata-ratanya turun', 'Pindahkan stop ke −15%', 'Tidak melakukan apa-apa'],
    b: 2,
    k: 'Stop belum kena dan harinya belum habis, jadi tidak ada yang perlu dilakukan. Menambah posisi rugi membuat kerugian terburuk hampir dua kali lipat.'
  },
  {
    t: 'Batas rugi minggu ini baru saja terlewati, hari masih Rabu.',
    p: ['Cari satu transaksi untuk menutupnya', 'Tutup aplikasi sampai Senin', 'Naikkan batasnya'],
    b: 1,
    k: 'Batas dibuat saat kepala dingin supaya dipakai saat kepala panas. Pelonggaran aturan di aplikasi ini pun baru berlaku besok.'
  }
];
const BERHENTI = [
  'Uang yang dipakai adalah uang kebutuhan, dana darurat, atau pinjaman.',
  'Anda menyembunyikan kerugian dari keluarga.',
  'Batas rugi sudah dilewati tiga kali dalam sebulan.',
  'Anda sulit tidur, atau terus membuka harga saat bekerja.',
  'Anda ingin menyetor uang baru hanya untuk menutup kerugian.'
];

// ---------- Cap waktu dan penggabungan antar perangkat ----------
// Isi catatan dipecah menjadi jalur, misalnya "aturan.modal" atau "jurnal.<id>".
// S.cap menyimpan kapan tiap jalur terakhir diubah. Jalur yang punya cap tetapi tidak punya isi berarti sudah dihapus.
const VERSI_DATA = 1;
const SKALAR = ['syarat', 'janji', 'tunda', 'aktif', 'tahap', 'lebar', 'kunci', 'dibuat'];
const DAFTAR = ['tiket', 'posisi', 'jurnal', 'godaan'];
const LAMA_HAPUS = 400 * 864e5; // tanda hapus dibuang setelah 400 hari

// tulisan JSON dengan urutan kunci tetap, supaya isi yang sama selalu tampak sama
const kan = x =>
  JSON.stringify(x, (k, v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1))) : v));

function datar(s = S) {
  const m = new Map(),
    p = (k, v) => {
      if (v != null) m.set(k, v);
    };
  for (const k in s.aturan) p('aturan.' + k, s.aturan[k]);
  for (const k of SKALAR) p(k, s[k]);
  for (const [d, v] of s.ihsg) p('ihsg.' + d, v);
  for (const d of s.libur) p('libur.' + d, 1);
  for (const d in s.siap) p('siap.' + d, s.siap[d]);
  for (const d in s.evaluasi) p('evaluasi.' + d, s.evaluasi[d]);
  for (const x of s.pantau) p('pantau.' + x.kode, x);
  for (const k of DAFTAR) for (const x of s[k]) p(k + '.' + x.id, x);
  return m;
}

let cermin = new Map();
const pasangCermin = () => {
  cermin = new Map([...datar()].map(([k, v]) => [k, kan(v)]));
};
// t = waktu perubahan. t = 0 untuk perubahan otomatis: capnya hanya naik 1, jadi selalu kalah dari perubahan oleh orang.
function capJalur(t) {
  const baru = new Map([...datar()].map(([k, v]) => [k, kan(v)])),
    cap = k => {
      const c = S.cap[k] || 0;
      S.cap[k] = t ? Math.max(t, c + 1) : c + 1;
    };
  for (const [k, j] of baru) if (cermin.get(k) !== j) cap(k);
  for (const k of cermin.keys()) if (!baru.has(k)) cap(k);
  cermin = baru;
}

// pilih satu dari dua dengan hasil yang sama di perangkat mana pun
const pilih = (a, b, f) => (f(a) === f(b) ? (kan(a) >= kan(b) ? a : b) : f(a) > f(b) ? a : b);
function khusus(p, l, r, v) {
  const k = p.split('.')[0];
  if (p === 'kunci') return pilih(l, r, x => x.sampai); // kunci tidak pernah jadi lebih longgar
  if (p === 'dibuat') return l < r ? l : r;
  if (k === 'siap') return pilih(l, r, x => x.length);
  if (k === 'posisi') {
    const o = { ...v, stop: Math.max(l.stop, r.stop), lot: Math.min(l.lot, r.lot), batas: l.batas > r.batas ? l.batas : r.batas };
    if ((l.akhirTgl || '') !== (r.akhirTgl || '')) {
      const h = pilih(l, r, x => x.akhirTgl || '');
      Object.assign(o, { akhir: h.akhir, akhirTgl: h.akhirTgl, puncak: Math.max(l.puncak || 0, r.puncak || 0) || null, puncakLalu: h.puncakLalu ?? null });
    }
    return o;
  }
  return v;
}

// L dan R berbentuk {cap, isi: Map}. Yang terakhir diubah menang; tiket, posisi, jurnal, dan godaan yang dihapus tetap terhapus.
function gabung(L, R, sekarang = jamKini()) {
  const isi = new Map(),
    cap = {};
  for (const p of new Set([...L.isi.keys(), ...R.isi.keys(), ...Object.keys(L.cap), ...Object.keys(R.cap)])) {
    const l = L.isi.get(p),
      r = R.isi.get(p),
      cl = L.cap[p] || 0,
      cr = R.cap[p] || 0,
      jl = kan(l),
      jr = kan(r);
    let c = Math.max(cl, cr),
      v;
    if (DAFTAR.includes(p.split('.')[0]) && ((l === undefined && cl) || (r === undefined && cr))) v = undefined;
    else if (jl === jr) v = l;
    else if (cl !== cr) v = cl > cr ? l : r;
    else v = l === undefined ? r : r === undefined ? l : jl > jr ? l : r;
    if (l !== undefined && r !== undefined && jl !== jr) {
      const m = khusus(p, l, r, v);
      if (kan(m) !== kan(v)) {
        v = m;
        c++;
      }
    }
    if (v !== undefined) isi.set(p, v);
    if (c && (v !== undefined || c > sekarang - LAMA_HAPUS)) cap[p] = c;
  }
  return { cap, isi };
}

const dok = () => ({ cap: S.cap, isi: datar() });
const bungkus = d => ({ cap: d.cap, isi: Object.fromEntries(d.isi) });
const lepas = o => ({ cap: o.cap || {}, isi: new Map(Object.entries(o.isi || {})) });
const capDok = d => kan(bungkus(d));

// hasil gabungan dikembalikan menjadi bentuk S; isian lokal seperti draf tidak disentuh
function terapkan(d) {
  const g = k => [...d.isi].filter(([p]) => p.startsWith(k + '.')).map(([p, v]) => [p.slice(k.length + 1), v]),
    urut = f => (a, b) => (f(a) < f(b) ? -1 : 1);
  const o = { ...S, cap: d.cap, aturan: { ...AWAL.aturan, ...Object.fromEntries(g('aturan')) } };
  for (const k of SKALAR) o[k] = d.isi.get(k) ?? structuredClone(AWAL[k]);
  o.ihsg = g('ihsg').sort(urut(x => x[0]));
  o.libur = g('libur')
    .map(x => x[0])
    .sort();
  o.siap = Object.fromEntries(g('siap'));
  o.evaluasi = Object.fromEntries(g('evaluasi'));
  o.pantau = g('pantau')
    .map(x => x[1])
    .sort(urut(x => x.d + x.kode));
  for (const k of DAFTAR)
    o[k] = g(k)
      .map(x => x[1])
      .sort(urut(x => x.id));
  S = periksaCadangan(o);
  pasangCermin();
}

// Memulihkan cadangan: isi cadangan menang atas isi sekarang, tetapi tidak menghapus apa pun di perangkat lain.
function pulihkanDari(o) {
  const dulu = cermin,
    capDulu = S.cap,
    t = jamKini(),
    tetap = Object.fromEntries(['draf', 'latih'].map(k => [k, S[k]]));
  const gembok = S.kunci,
    cadang = S.cadang;
  S = { ...periksaCadangan(o), ...tetap, cadang };
  if (gembok) S.kunci = S.kunci ? pilih(S.kunci, gembok, x => x.sampai) : gembok; // memulihkan cadangan tidak membuka kunci
  for (const k of DAFTAR) S[k] = S[k].map(x => (capDulu[k + '.' + x.id] && !dulu.has(k + '.' + x.id) ? { ...x, id: id() } : x)); // yang pernah dihapus diberi nomor baru
  const sekarang = datar();
  S.cap = Object.fromEntries(Object.entries(capDulu).filter(([k]) => sekarang.has(k) || !dulu.has(k)));
  for (const [k, v] of sekarang) if (dulu.get(k) !== kan(v)) S.cap[k] = Math.max(t, (capDulu[k] || 0) + 1);
  pasangCermin();
}

// ---------- Penyimpanan dan alat kecil ----------
const KUNCI = 'acuan-saham-v1',
  VERSI = '2.0',
  TERBIT = '2026-12-29';
const $ = q => document.querySelector(q),
  e = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
let bisa = true,
  unduh = null,
  kini_ = 'hari',
  sub = { jurnal: 'ringkas', acuan: '' };
const tulis = () => {
  try {
    localStorage.setItem(KUNCI, JSON.stringify(S));
    bisa = true;
  } catch (x) {
    bisa = false;
  }
};
// simpan() untuk perubahan oleh pengguna, simpan(true) untuk perubahan otomatis; draf isian cukup tulis()
const simpan = oto => {
  S.ubah = jamKini();
  capJalur(oto ? 0 : S.ubah);
  if (!oto) S.sejak = (S.sejak || 0) + 1;
  tulis();
  jadwalSinkron();
};
let tr;
const roti = t => {
  const r = $('#roti');
  r.textContent = t;
  r.hidden = false;
  clearTimeout(tr);
  tr = setTimeout(() => (r.hidden = true), 3600);
};
const tb = (a, t, c = '', x = '') => `<button type="button" class="${c}" data-a="${a}" ${x}>${t}</button>`;
const isian = (i, l, v = '', x = 'inputmode="decimal"') => `<label for="${i}">${l}<input id="${i}" value="${e(v)}" autocomplete="off" ${x}></label>`;
const lembar = (j, b) => {
  const d = $('#lembar');
  d.innerHTML = `<div class="lbr"><header><h2 id="lj">${j}</h2>${tb('tutup', 'Tutup')}</header>${b}</div>`;
  if (!d.open) d.showModal();
  d.scrollTop = 0;
};
const sisa = t => {
  const s = Math.max(0, Math.ceil((t - jamKini()) / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};
const tutup = () => {
  const d = $('#lembar');
  if (d.open) d.close();
  d.innerHTML = '';
};
const ubin = (j, n, k = '', c = '') =>
  `<div class="kotak ubin"><div><b>${j}</b>${k ? `<br><span class="kecil redup">${k}</span>` : ''}</div><div class="angka ${c}">${n}</div></div>`;
const cip = (a, l, p) => `<div class="cip">${l.map(([v, t]) => tb(a, e(t), '', `data-v="${e(v)}" aria-pressed="${p.includes(v)}"`)).join('')}</div>`;
const pita = (v, b) => `<div class="pita"><i class="${v >= b ? 'bahaya' : ''}" style="width:${Math.max(0, Math.min(100, (v / b) * 100))}%"></i></div>`;
const drafAngka = () => {
  const d = S.draf,
    t = d.t || {},
    o = { mode: d.mode, emosi: d.emosi || [], tanya: !!d.tanya, etik: !!d.etik, sy: d.sy || {}, kode: t.kode || '', alasan: t.alasan || '' };
  for (const k of ['harga', 'ma20', 'hi', 'h6', 'stop', 'lot']) o[k] = bacaRp(t[k]) ?? undefined;
  for (const k of ['v10', 'net', 'vh']) o[k] = baca(t[k]) ?? undefined;
  return o;
};

// ---------- Kereta candlestick dan lengan palang ----------
{
  const c = [
    [62, 36, 1],
    [88, 58, 0],
    [54, 30, 1],
    [104, 70, 1],
    [76, 44, 0],
    [118, 80, 1],
    [70, 38, 0],
    [96, 60, 1],
    [58, 34, 0],
    [110, 66, 1],
    [82, 50, 0],
    [66, 40, 1]
  ];
  $('#kereta').innerHTML = [...c, ...c]
    .map(([w, b, u], i) => {
      const x = 232 + i * 92,
        y = 184;
      return `<g transform="translate(${x} 0)"><rect x="31" y="${y - w - 12}" width="5" height="${w}" fill="${u ? '#fff' : '#15171c'}"/><rect x="14" y="${y - b - 16 - (w - b) / 3}" width="39" height="${b}" rx="3" fill="${u ? '#fff' : '#15171c'}"/><rect x="0" y="176" width="68" height="10" rx="2" fill="#15171c"/><rect x="66" y="180" width="28" height="4" fill="#15171c"/><circle cx="16" cy="190" r="8" fill="#15171c"/><circle cx="52" cy="190" r="8" fill="#15171c"/><circle cx="16" cy="190" r="3" fill="#fff"/><circle cx="52" cy="190" r="3" fill="#fff"/></g>`;
    })
    .join('');
  $('#lengan').innerHTML =
    Array.from({ length: 26 }, (_, i) => `<rect x="${150 + i * 52}" y="168" width="52" height="16" fill="${i % 2 ? '#fff' : '#15171c'}"/>`).join('') +
    '<path d="M150 168H1502M150 184H1502" stroke="#15171c" stroke-width="2.5"/>';
}

// ---------- Hari ini ----------
function tugas() {
  const o = [],
    t = kini().d,
    f = fase(),
    p = pasar(),
    add = (j, k, a, x, b) => o.push(`<div><span><b>${j}</b><br><span class="kecil redup">${k}</span></span>${a ? tb(a, b, '', x) : ''}</div>`);
  const baru = !S.posisi.length && !S.jurnal.length && !(S.aturan.modal > 0);
  if (!bisa)
    add(
      'Catatan tidak tersimpan',
      'Penyimpanan browser penuh atau ditolak. Buka di Chrome atau Safari biasa, atau nyalakan sinkron.',
      'ke',
      'data-v="acuan/data"',
      'Lihat'
    );
  if (SK && SK.jenis && SK.jenis !== 'jaringan') add('Sinkron berhenti', e(SK.galat), 'ke', 'data-v="acuan/data"', 'Atur');
  if (!DI_CLAUDE && !SK && baru) add('Ambil catatan yang sudah ada', 'Dari versi Claude, atau dari perangkat lain.', 'ke', 'data-v="acuan/data"', 'Ambil');
  if (!(S.aturan.modal > 0)) add('Isi modal trading', 'Dipakai untuk menghitung lot dan batas rugi.', 'ke', 'data-v="acuan/aturan"', 'Isi');
  if (!siapHari()) add('Cek kondisi diri', 'Empat pertanyaan, setengah menit.', 'kondisi', '', 'Cek');
  if (!S.posisi.length && !S.jurnal.length && lama(S.dibuat || t, t) <= 5) {
    add('Catat saham yang sedang dipegang', 'Supaya ada batas rugi dan jadwal ceknya.', 'punya', '', 'Catat');
    add('Catat transaksi lama', '10 sampai 20 yang terakhir, supaya kebocorannya terlihat.', 'ke', 'data-v="jurnal"', 'Buka');
  }
  if (p.perlu.length)
    add(
      `Isi penutupan IHSG ${hari(p.perlu[0])}, ${tgl(p.perlu[0])}`,
      p.perlu.length > 1 ? `Ada ${p.perlu.length} angka yang dibutuhkan.` : 'Agar keadaan pasar terbaca.',
      'isiIhsg',
      '',
      'Isi'
    );
  if (p.perluLebar) add('Isi lebar pasar', 'Syarat kedua mode pasar sehat.', 'lebar', '', 'Isi');
  const ph = S.posisi.filter(perluHarga);
  if (ph.length) add(ph.length > 1 ? `Isi harga ${ph.length} saham` : `Isi harga ${e(ph[0].kode)}`, `Penutupan ${tgl(tutupAkhir())}.`, 'ke', 'data-v="posisi"', 'Buka');
  for (const x of S.posisi) {
    const r = arahan(x);
    if (r.jual) add(`Jual ${e(x.kode)}`, e(r.teks), 'jual', `data-id="${x.id}"`, 'Jual');
    else if (r.cek)
      add(`Cek ulang ${e(x.kode)}`, x.lama ? 'Kalau belum punya, apakah hari ini akan dibeli?' : 'Masih lolos syarat, atau dijual?', 'ke', 'data-v="posisi"', 'Buka');
    else if (!x.pasang)
      add(`Pasang stop loss ${e(x.kode)} di ${n0(x.stop)}`, 'Pasang sebagai pesanan otomatis di aplikasi sekuritas.', 'pasang', `data-id="${x.id}"`, 'Sudah');
  }
  for (const x of S.tiket) {
    if (x.st === 'jeda' && x.siap <= jamKini()) add(`Konfirmasi tiket ${e(x.kode)}`, 'Masa jeda sudah lewat.', 'konfirmasi', `data-id="${x.id}"`, 'Buka');
    if (x.st === 'setuju' && x.untuk === t) {
      const h = halang();
      h
        ? add(`Jangan beli ${e(x.kode)}`, e(h), 'batalTiket', `data-id="${x.id}"`, 'Batalkan')
        : add(
            `Beli ${e(x.kode)} ${n0(x.lot)} lot`,
            `Di pembukaan, rencana ${n0(x.harga)}. Lewati jika dibuka dekat ARA ${n0(ara(x.harga))}.`,
            'dibeli',
            `data-id="${x.id}"`,
            'Sudah'
          );
    }
  }
  for (const g of S.godaan.filter(g => g.hasil === 'ditahan' && g.harga && !g.nanti && maju(g.d, 10) <= tutupAkhir()).slice(0, 2))
    add(`Cek nasib godaan ${e(g.kode || tgl(g.d))}`, 'Sudah 10 hari bursa. Lihat hasilnya jika dulu dituruti.', 'nasib', `data-id="${g.id}"`, 'Isi');
  const w = senin(geser(t, -7)),
    ada = S.jurnal.some(j => j.jual >= w && j.jual < senin(t));
  if (ada && !S.evaluasi[w]) add('Evaluasi minggu lalu', `${tgl(w)} sampai ${tgl(geser(w, 4))}`, 'ke', 'data-v="jurnal/evaluasi"', 'Isi');
  if (!DI_CLAUDE && !SK && !baru && !S.tanpaSk)
    add('Nyalakan sinkron', 'Catatan jadi sama di HP dan laptop, dan tidak hilang bersama browser.', 'ke', 'data-v="acuan/data"', 'Atur');
  if (!SK && (DI_CLAUDE || S.tanpaSk) && (S.sejak >= 60 || (S.jurnal.length >= 3 && (!S.cadang || geser(S.cadang, 7) <= t))))
    add('Cadangkan catatan', 'Catatan hanya ada di perangkat ini.', 'ke', 'data-v="acuan/data"', 'Buka');
  return o;
}
function vHari() {
  const p = pasar(),
    a = S.aturan,
    t = kini().d,
    tg = tugas(),
    g = S.aktif,
    fokus = S.evaluasi[senin(geser(t, -7))]?.satu || S.evaluasi[senin(t)]?.satu,
    m = a.modal,
    b = [
      ['Hari ini', Math.max(0, (rugiSejak(t) / m) * 100), a.hari],
      ['Minggu ini', Math.max(0, (rugiSejak(senin(t)) / m) * 100), a.minggu],
      ['Bulan ini', Math.max(0, (rugiSejak(t.slice(0, 8) + '01') / m) * 100), a.bulan],
      ['Dari titik tertinggi', susut().persen, a.total]
    ],
    st = statistik(S.jurnal.filter(j => j.jual >= geser(t, -30) && !j.lama)),
    tahan = S.godaan.filter(x => x.hasil === 'ditahan').length;
  const jarak = (x, y) => pt((x / y - 1) * 100);
  $('#h-hari').innerHTML =
    `<section style="display:grid;gap:26px"><div>${g ? `<div class="kotak"><h2>Jeda sedang berjalan</h2><p>${e(g.k)}${g.kode ? `, ${e(g.kode)}` : ''}. Sisa <b data-sampai="${g.selesai}"></b>.</p>${tb('godaan', 'Lanjutkan', 'utama lebar')}</div>` : tb('godaan', '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 1.500h8L22.5 8v8L16 22.500H8L1.5 16V8z" fill="#c21f2c" stroke="#fff" stroke-width="1.5"/><path d="M7 12h10" stroke="#fff" stroke-width="3.5"/></svg>Saya tergoda beli sekarang', 'utama goda lebar')}
  <p class="kecil redup" style="margin-top:8px">${g ? 'Timer tetap jalan walau halaman ini ditutup.' : 'Tekan ini dulu setiap kali ingin membeli di luar tiket.'}</p></div>
  ${fokus ? `<div class="kotak"><span class="kecil redup">Fokus minggu ini</span><h3>${e(fokus)}</h3></div>` : ''}
  <div><h2>Yang perlu dikerjakan</h2><div class="tugas">${tg.length ? tg.join('') : '<p class="redup">Tidak ada. Tidak melakukan apa-apa juga keputusan.</p>'}</div></div></section>
  <section style="display:grid;gap:26px"><div><h2>Pasar</h2><svg id="g-pasar" style="display:block;width:100%;height:150px" role="img" aria-label="Garis IHSG 100 hari terakhir dibanding MA50"></svg>
  <div class="baris"><span>IHSG <span class="redup kecil">${tgl(p.akhir)}</span></span><b>${n1(p.i)}</b></div><div class="baris"><span>MA50 <span class="redup kecil">pemicu mode pasar buruk</span></span><span><b>${n1(p.m50)}</b> <span class="kecil ${p.i > p.m50 ? 'baik' : 'buruk'}">IHSG ${jarak(p.i, p.m50)}</span></span></div><div class="baris"><span>MA200 <span class="redup kecil">pemicu mode pasar sehat</span></span><span><b>${n1(p.m200)}</b> <span class="kecil ${p.i > p.m200 ? 'baik' : 'buruk'}">IHSG ${jarak(p.i, p.m200)}</span></span></div>
  <div class="baris" style="align-items:center"><span>Keadaan: <b>${NAMA[p.mode]}</b></span>${tb('isiIhsg', 'Isi IHSG', '', 'style="min-height:44px"')}</div></div>
  <div><h2>Batas rugi</h2>${m > 0 ? b.map(([n, r, x]) => `<div style="padding:9px 0"><div style="display:flex;justify-content:space-between"><span>${n}</span><span><b>${pc(r)}</b> <span class="redup">dari ${an(x)}%</span></span></div>${pita(r, x)}</div>`).join('') + `<div class="baris"><span>Kuota beli ${tgl(sesi())}</span><b>${kuota(sesi())} dari ${a.beli}</b></div><div class="baris"><span>Slot saham</span><b>${slot()} dari ${a.maks}</b></div>` : `<p class="redup">Isi modal trading dulu.</p>`}</div>
  <div><h2>Disiplin</h2><div class="kisi" style="grid-template-columns:repeat(3,1fr)"><div><div class="angka">${bersih()}</div><span class="kecil redup">hari bursa tanpa pelanggaran</span></div><div><div class="angka">${tahan}</div><span class="kecil redup">godaan ditahan</span></div><div><div class="angka">${st.patuh == null ? '–' : pc(st.patuh)}</div><span class="kecil redup">transaksi sesuai rencana, 30 hari</span></div></div></div>
  <div class="deret">${tb('kunciDiri', 'Kunci saya beberapa hari')}</div>${SK ? `<p class="kecil redup" data-sk>${e(kataSk())}</p>` : ''}</section>`;
  gPasar();
}
function gPasar() {
  const s = $('#g-pasar');
  if (!s || !s.clientWidth) return;
  const W = s.clientWidth,
    H = 150,
    a = pasar().a,
    n = 100,
    y = a.slice(-n),
    m = y.map((_, i) => {
      const k = a.length - n + i + 1;
      return a.slice(k - 50, k).reduce((p, q) => p + q, 0) / 50;
    }),
    lo = Math.min(...y, ...m),
    hi = Math.max(...y, ...m),
    R = 54,
    X = i => (i / (n - 1)) * (W - R),
    Y = v => 8 + ((hi - v) / (hi - lo)) * (H - 18),
    g = z => z.map((v, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)} ${Y(v).toFixed(1)}`).join('');
  let ya = Y(y[n - 1]),
    yb = Y(m[n - 1]);
  if (Math.abs(ya - yb) < 16) {
    const c = (ya + yb) / 2;
    if (ya < yb) {
      ya = c - 8;
      yb = c + 8;
    } else {
      ya = c + 8;
      yb = c - 8;
    }
  }
  s.setAttribute('viewBox', `0 0 ${W} ${H}`);
  s.innerHTML = `<path d="${g(m)}" fill="none" stroke="var(--redup)" stroke-width="2" stroke-dasharray="5 4"/><path d="${g(y)}" fill="none" stroke="var(--ink)" stroke-width="2.6" stroke-linejoin="round"/><text x="${W - R + 7}" y="${ya + 5}" font-size="14" font-weight="800" fill="var(--ink)">IHSG</text><text x="${W - R + 7}" y="${yb + 5}" font-size="14" fill="var(--redup)">MA50</text>`;
}
const warnaLampu = w => {
  const isi = (q, c) => document.querySelectorAll(q).forEach(x => x.setAttribute('fill', c));
  isi('.l1', w === 'merah' ? '#ff4b55' : w === 'kuning' ? '#ffd03b' : '#3b3f47');
  isi('.l2', w === 'merah' ? '#ff4b55' : w === 'hijau' ? '#4be08e' : '#3b3f47');
};
const kepalaAtas = (balik, aksi, kanan, ke, kelas = '') => {
  const b = $('#balik'),
    l = $('#lampu');
  $('#nama').hidden = !!balik;
  b.hidden = !balik;
  b.dataset.a = aksi;
  b.querySelector('span').textContent = balik;
  l.hidden = !kanan;
  l.textContent = kanan;
  l.dataset.v = ke;
  l.className = kelas;
};
function gambarLampu() {
  const L = lampu();
  $('#palang').className = 'palang w-' + L.w;
  $('#ps').textContent =
    `${hari(kini().d)}, ${tgl(kini().d)}. ${{ libur: 'Bursa libur.', pagi: 'Bursa buka pukul 09.00.', buka: 'Bursa sedang buka.', malam: 'Bursa sudah tutup.' }[fase()]}`;
  $('#pj').textContent = L.j;
  $('#pt').textContent = L.t;
  $('#pa').innerHTML = L.al.map(x => `<li>${e(x)}</li>`).join('');
  $('#pf').innerHTML = '';
  kepalaAtas('Versi ringkas', 'rTampilan', L.j, 'hari', 'w-' + L.w);
  warnaLampu(L.w);
}

// ---------- Tiket ----------
const SYM = [
  ['buruk', 'Pasar buruk'],
  ['sehat', 'Pasar sehat'],
  ['sendiri', 'Strategi sendiri']
];
function kartuTiket(x) {
  const u = `<div class="kecil redup">${NAMA[x.mode]}, dibuat ${tgl(x.dibuat)}</div><div class="baris"><span>Beli</span><b>${n0(x.lot)} lot di sekitar ${n0(x.harga)}</b></div><div class="baris"><span>Stop loss</span><b>${n0(x.stop)}</b></div><div class="baris"><span>Rugi maksimal</span><b>${rp(x.rugi)}</b></div>`;
  if (x.st === 'jeda') {
    const s = x.siap <= jamKini();
    return `<div class="kotak"><h3>${e(x.kode)}: masa jeda</h3>${u}<p>${s ? 'Jeda selesai. Baca ulang alasannya, lalu putuskan.' : `Bisa dikonfirmasi dalam <b data-sampai="${x.siap}"></b>.`}</p><p class="kecil">“${e(x.alasan)}”</p><div class="deret">${tb('konfirmasi', 'Konfirmasi', 'jadi', `data-id="${x.id}" ${s ? '' : 'disabled'}`)}${tb('batalTiket', 'Batalkan', '', `data-id="${x.id}"`)}</div></div>`;
  }
  if (x.st === 'setuju' && x.untuk === kini().d && halang())
    return `<div class="kotak"><h3 class="buruk">${e(x.kode)}: jangan dibeli</h3>${u}<p>${e(halang())} Tiket ini hangus nanti sore.</p><div class="deret">${tb('batalTiket', 'Batalkan tiket', 'utama', `data-id="${x.id}"`)}${tb('dibeli', 'Sudah dibeli tadi', '', `data-id="${x.id}"`)}</div></div>`;
  if (x.st === 'setuju')
    return `<div class="kotak"><h3>${e(x.kode)}: boleh dibeli ${hari(x.untuk)}, ${tgl(x.untuk)}</h3>${u}<p class="kecil">Beli di pembukaan. Lewati jika dibuka dekat ARA ${n0(ara(x.harga))}. Tiket hangus setelah hari itu.</p><div class="deret">${tb('dibeli', 'Sudah dibeli', 'jadi', `data-id="${x.id}" ${x.untuk > kini().d ? 'disabled' : ''}`)}${tb('batalTiket', 'Batalkan', '', `data-id="${x.id}"`)}</div></div>`;
  return `<div class="kotak"><h3>${e(x.kode)}: hangus</h3><p class="kecil">Tidak dicatat sebagai pembelian pada ${tgl(x.untuk)}. Buat tiket baru jika syaratnya masih terpenuhi.</p><div class="deret">${tb('hapusTiket', 'Hapus', '', `data-id="${x.id}"`)}${x.sah ? tb('dibeli', 'Ternyata dibeli', '', `data-id="${x.id}"`) : ''}</div></div>`;
}
function vTiket() {
  const d = S.draf,
    t = d.t || {},
    L = S.tiket.filter(x => x.st !== 'tolak'),
    tolak = S.tiket.length - L.length,
    f = (k, l, x) => isian('d-' + k, l, t[k], (x || 'inputmode="decimal"') + ` data-d="${k}"`);
  const khusus =
    d.mode === 'buruk'
      ? f('ma20', 'MA20 saham') + f('v10', 'Nilai transaksi 10 hari, Rp miliar') + f('net', 'Net XL + YP 10 hari, Rp miliar (minus jika jual)', 'inputmode="text"')
      : d.mode === 'sehat'
        ? f('vh', 'Transaksi rata-rata per hari, Rp miliar') + f('hi', 'Harga tertinggi 52 minggu') + f('h6', 'Harga 6 bulan lalu')
        : '';
  $('#h-tiket').innerHTML =
    `<section style="display:grid;gap:22px"><div><h2 style="font-size:30px">Tidak ada pembelian tanpa tiket</h2><p class="redup">Isi saat pasar tutup. Tiket yang lolos menunggu ${n0(S.aturan.jeda)} menit, lalu berlaku untuk sesi berikutnya.${tolak ? ` Sejauh ini ${tolak} tiket ditolak.` : ''}</p></div>
  ${L.map(kartuTiket).join('')}
  ${S.pantau.length ? `<div><h3>Daftar cek malam</h3><div class="cip">${S.pantau.map((x, i) => tb('pakaiPantau', e(x.kode), '', `data-i="${i}"`)).join('')}</div></div>` : ''}
  <div><h2>Tiket baru</h2>${cip('mode', SYM, [d.mode])}</div>
  <div class="kisi medan">${f('kode', 'Kode saham', 'maxlength="4" autocapitalize="characters" spellcheck="false"')}${f('harga', 'Harga rencana')}${khusus}${f('stop', `Stop loss (kosong = ${n0(S.aturan.stop)}%)`)}${f('lot', 'Lot (kosong = otomatis)')}</div>
  ${d.mode === 'sendiri' ? '' : `<details><summary>Angkanya dilihat di mana?</summary>${d.mode === 'buruk' ? '<p>MA20 ada di grafik harian saham. Nilai transaksi dan net XL + YP ada di broker summary saham itu, pilih rentang 10 hari bursa terakhir.</p><p>XL dan YP adalah kode dua broker yang banyak dipakai investor ritel. Net berarti nilai beli dikurangi nilai jual.</p>' : '<p>Semuanya bisa dibaca dari grafik harian. Pakai harga penutupan yang sudah disesuaikan jika sahamnya pernah stock split atau rights issue.</p>'}</details>`}
  ${d.mode === 'sendiri' ? `<div><h3>Syarat strategi saya</h3>${S.syarat.map((x, i) => `<label class="baris" style="align-items:center;font-size:16px;font-weight:400"><span>${e(x)}</span><input type="checkbox" id="sy-${i}" data-sy="${i}" ${(d.sy || {})[i] ? 'checked' : ''}></label>`).join('')}</div>` : ''}
  <label for="d-alasan">Alasan beli, satu kalimat berisi angka<textarea id="d-alasan" data-d="alasan" maxlength="280" placeholder="Contoh: ritel net jual 6% dari transaksi, harga 6% di atas MA20.">${e(t.alasan)}</textarea></label>
  <div><h3>Apa yang mendorong Anda sekarang?</h3><p class="kecil redup">Jawab jujur. Tidak ada yang melihat selain Anda.</p>${cip('emosi', [['-', 'Tidak ada, ini rencana'], ...PEMICU.map(x => [x.k, x.k])], d.tanya ? (d.emosi?.length ? d.emosi : ['-']) : [])}</div>
  <label class="baris" style="align-items:center;font-size:16px;font-weight:400"><span>Tidak melanggar aturan kantor dan tidak memakai informasi orang dalam</span><input type="checkbox" id="etik" data-etik ${d.etik ? 'checked' : ''}></label></section>
  <section id="t-hasil" style="display:grid;gap:18px"></section>`;
  hidupTiket();
}
function hidupTiket() {
  const el = $('#t-hasil');
  if (!el) return;
  const d = drafAngka(),
    r = periksa(d),
    lot = r.lot,
    h = r.h,
    st = r.st,
    ok = h > 0 && st > 0 && lot > 0,
    rug = ok ? nilaiBeli(h, lot) - nilaiJual(st, lot) : null,
    a3 = ok ? nilaiBeli(h, lot) - nilaiJual(tigaArb(h), lot) : null,
    m = S.aturan.modal;
  const bk = $('#lolos')?.open,
    li = x =>
      `<li><i class="${x.ok === true ? 'ya' : x.ok === false ? '' : 'nol'}">${x.ok === true ? '✓' : x.ok === false ? '✕' : '·'}</i><span>${e(x.teks)}${x.ket ? `<br><span class="kecil ${x.ok === false ? 'buruk' : 'redup'}">${e(x.ket)}</span>` : ''}</span></li>`,
    ya = r.c.filter(x => x.ok === true);
  el.innerHTML = `<div class="kotak"><h2>Hitungannya</h2>${
    ok
      ? `<div class="angka">${n0(lot)} lot</div><p class="kecil redup">${r.u?.batas === 'risiko' ? 'Dibatasi risiko' : 'Dibatasi porsi'} per saham${d.lot ? ', lot diisi sendiri' : ''}</p>
  <div class="baris"><span>Uang yang dipakai</span><b>${rp(nilaiBeli(h, lot))}</b></div><div class="baris"><span>Stop loss</span><b>${n0(st)}</b></div><div class="baris"><span>Rugi jika kena stop</span><span><b>${rp(rug)}</b>${m ? ` <span class="kecil redup">${pc((rug / m) * 100)} modal</span>` : ''}</span></div><div class="baris"><span>Rugi jika ARB tiga hari</span><span><b>${rp(a3)}</b>${m ? ` <span class="kecil redup">${pc((a3 / m) * 100)} modal</span>` : ''}</span></div><div class="baris"><span>Jual paling lambat</span><b>${tgl(maju(sesi(), S.aturan.tahan))}</b></div>`
      : `<p class="redup">${m > 0 ? 'Isi harga rencana untuk melihat lot dan kerugian maksimal.' : 'Isi modal trading di Acuan, Aturan saya, supaya lot bisa dihitung.'}</p>`
  }</div>
  <div><h2>${r.lulus ? 'Semua syarat terpenuhi' : `${ya.length} dari ${r.c.length} syarat terpenuhi`}</h2><ul class="cek">${[...r.gagal, ...r.kosong].map(li).join('')}</ul><details id="lolos" ${bk ? 'open' : ''}><summary>${ya.length} syarat lolos</summary><ul class="cek">${ya.map(li).join('')}</ul></details></div>
  <div>${tb('ajukan', r.gagal.length ? `Ditolak, ${r.gagal.length} syarat gagal` : r.kosong.length ? `Lengkapi ${r.kosong.length} syarat lagi` : 'Ajukan tiket', `lebar ${r.lulus ? 'jadi' : r.gagal.length ? 'aksen' : 'utama'}`)}<p style="text-align:center;margin-top:10px">${tb('langgar', 'Saya sudah telanjur beli tanpa tiket', '', 'style="background:none;font-weight:600;text-decoration:underline"')}</p></div>`;
}

// ---------- Posisi ----------
function vPosisi() {
  const P = S.posisi,
    t = kini().d,
    m = S.aturan.modal,
    nilai = P.reduce((x, p) => x + nilaiBeli(p.harga, p.lot), 0),
    arb3 = P.reduce((x, p) => x + nilaiBeli(p.akhir || p.harga, p.lot) - nilaiJual(tigaArb(p.akhir || p.harga), p.lot), 0);
  $('#h-posisi').innerHTML =
    `<section><h2 style="font-size:30px">${P.length ? `${P.length} saham dipegang` : 'Belum ada saham dipegang'}</h2><p class="redup">${P.length ? 'Isi harga terakhir cukup sekali sehari, setelah pasar tutup.' : 'Saham masuk ke sini setelah tiketnya dibeli. Kalau sekarang sudah punya saham, catat dulu supaya ada batas ruginya.'}</p>
  ${P.length ? `<div class="ubinan">${ubin('Uang yang dipakai', rp(nilai), m ? `${pc((nilai / m) * 100)} dari modal` : '')}${ubin('Rugi jika semua ARB tiga hari', rp(arb3), m ? `${pc((arb3 / m) * 100)} dari modal` : '', 'buruk')}</div>` : ''}</section>
  <section class="kisi" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,330px),1fr))">${P.map(p => {
    const mu = p.catat || p.tgl,
      ke = lama(mu, t),
      r = arahan(p),
      n = lama(mu, p.batas),
      ak = p.akhir,
      un = ak ? (nilaiJual(ak, p.lot) / nilaiBeli(p.harga, p.lot) - 1) * 100 : null;
    return `<div class="kotak"><div style="display:flex;justify-content:space-between;gap:10px"><h2>${e(p.kode)}</h2>${p.impuls && !p.lama ? '<span class="buruk kecil"><b>Tanpa tiket</b></span>' : `<span class="kecil redup">${p.lama ? 'Dipegang sejak lama' : NAMA[p.mode]}</span>`}</div><p class="${r.k}"><b>${r.teks}</b></p><div class="baris"><span>Beli ${tgl(p.tgl)}</span><b>${n0(p.lot)} lot di ${n0(p.harga)}</b></div><div class="baris"><span>${batasJual(p) > p.stop ? 'Stop loss, 20% dari puncak' : 'Stop loss'}</span><b>${n0(batasJual(p))}</b></div>${un == null ? '' : `<div class="baris"><span>Hasil bersih jika dijual</span><b class="${un >= 0 ? 'baik' : 'buruk'}">${pt(un)}</b></div>`}<div style="padding:10px 0;border-top:1px solid var(--garis)"><div style="display:flex;justify-content:space-between"><span>Sudah ${ke} dari ${n} hari bursa</span><span class="redup kecil" style="flex:none">${p.mode === 'sehat' || p.lama ? 'cek ulang' : 'jual'} ${tgl(p.batas)}</span></div>${pita(ke, n + 0.01)}</div>${isian('h-' + p.id, p.akhirTgl ? `Harga terakhir, ${tgl(p.akhirTgl)}` : 'Harga terakhir', ak ? n0(ak) : '', `inputmode="decimal" data-harga="${p.id}"`)}<div class="deret" style="margin-top:12px">${r.cek ? tb('perpanjang', `Perpanjang ${S.aturan.tahan} hari`, 'jadi', `data-id="${p.id}"`) : ''}${tb('jual', 'Jual', 'utama', `data-id="${p.id}"`)}${tb('stopNaik', 'Naikkan stop', '', `data-id="${p.id}"`)}</div></div>`;
  }).join('')}</section>
  <section class="deret">${tb('ke', 'Buat tiket', 'utama', 'data-v="tiket"')}${tb('punya', 'Catat saham yang sudah dipegang')}${tb('langgar', 'Catat pembelian tanpa tiket')}</section>`;
}

// ---------- Jurnal ----------
const JT = [
  ['ringkas', 'Ringkasan'],
  ['daftar', 'Transaksi'],
  ['evaluasi', 'Evaluasi'],
  ['godaan', 'Godaan']
];
function vJurnal() {
  const s = sub.jurnal,
    J = S.jurnal,
    q = statistik();
  let b = '';
  if (s === 'ringkas') {
    const im = q.impuls,
      re = q.rencana,
      bl = {};
    for (const j of J) (bl[j.jual.slice(0, 7)] ??= []).push(j);
    b = J.length
      ? `<section><h2 style="font-size:30px">${im.n ? `Keputusan impulsif: <span class="${im.laba < 0 ? 'buruk' : 'baik'}">${rpt(im.laba)}</span>` : 'Belum ada keputusan impulsif tercatat'}</h2><p class="redup">Dari ${J.length} transaksi yang tercatat, setelah biaya.</p><div class="ubinan">${ubin('Sesuai rencana', rpt(re.laba), `${re.n} transaksi${re.n ? `, ${pc(re.menang)} untung` : ''}`, re.laba < 0 ? 'buruk' : 'baik')}${ubin('Impulsif', rpt(im.laba), `${im.n} transaksi${im.n ? `, ${pc(im.menang)} untung` : ''}`, im.laba < 0 ? 'buruk' : 'baik')}</div></section>
    <section><h2>Hasil kumulatif</h2><svg id="g-kum" style="display:block;width:100%;height:210px" role="img" aria-label="Garis hasil kumulatif transaksi sesuai rencana dan impulsif"></svg></section>
    ${q.pemicu.length ? `<section><h2>Pemicu yang paling mahal</h2><table><thead><tr><th>Pemicu</th><th>Kali</th><th>Hasil</th></tr></thead><tbody>${q.pemicu.map(x => `<tr><td>${e(x.k)}</td><td>${x.n}</td><td class="${x.laba < 0 ? 'buruk' : 'baik'}">${rpt(x.laba)}</td></tr>`).join('')}</tbody></table>${PEMICU.find(x => x.k === q.pemicu[0].k) ? `<p class="kotak" style="margin-top:12px">${e(PEMICU.find(x => x.k === q.pemicu[0].k).j)}</p>` : ''}</section>` : ''}
    <section><h2>Laporan usaha per bulan</h2><div class="gulir"><table><thead><tr><th>Bulan</th><th>Bersih</th><th>Sesuai rencana</th><th>Untung</th><th>Rugi</th><th>Biaya</th></tr></thead><tbody>${Object.entries(
      bl
    )
      .sort((x, y) => (x[0] < y[0] ? 1 : -1))
      .map(([k, v]) => {
        const z = statistik(v),
          u = v.filter(j => j.laba > 0).reduce((p, j) => p + j.laba, 0);
        return `<tr><td>${BL[+k.slice(5) - 1]} ${k.slice(0, 4)}</td><td class="${z.semua.laba < 0 ? 'buruk' : 'baik'}"><b>${rpt(z.semua.laba)}</b></td><td>${pc(z.patuh)}</td><td>${rp(u)}</td><td>${rp(z.semua.laba - u)}</td><td>${rp(z.semua.biaya)}</td></tr>`;
      })
      .join(
        ''
      )}</tbody></table></div><p class="kecil redup" style="margin-top:8px">Untung dan rugi sudah dikurangi biaya beli dan jual.</p></section><section class="deret">${tb('lama', 'Catat transaksi lama')}${tb('tempel', 'Tempel dari Excel')}</section>`
      : `<section><h2 style="font-size:30px">Mulai dari transaksi rugi yang lama</h2><p>Catat 10 sampai 20 transaksi terakhir, lalu pilih pemicunya. Dari situ terlihat kebiasaan mana yang paling banyak memakan uang.</p><div class="deret">${tb('lama', 'Catat transaksi lama', 'utama')}${tb('tempel', 'Tempel dari Excel')}</div></section>`;
  }
  if (s === 'daftar')
    b = `<section><h2>${J.length} transaksi</h2>${
      J.length
        ? `<table><thead><tr><th>Saham</th><th>Dijual</th><th>Hasil</th><th></th></tr></thead><tbody>${[...J]
            .sort((x, y) => (x.jual < y.jual ? 1 : x.jual > y.jual ? -1 : y.w - x.w))
            .map(
              j =>
                `<tr><td><b>${e(j.kode)}</b>${j.impuls ? `<br><span class="kecil buruk">${e(j.pemicu || 'Impulsif')}</span>` : '<br><span class="kecil redup">Sesuai rencana</span>'}</td><td>${tgl(j.jual)}</td><td class="${j.laba < 0 ? 'buruk' : 'baik'}">${rpt(j.laba)}${j.persen == null ? '' : `<br><span class="kecil">${pt(j.persen)}</span>`}</td><td>${tb('hapusJurnal', 'Hapus', '', `data-id="${j.id}" style="min-height:44px;padding:6px 10px;font-size:14px" aria-label="Hapus transaksi ${e(j.kode)}"`)}</td></tr>`
            )
            .join('')}</tbody></table>`
        : '<p class="redup">Belum ada transaksi.</p>'
    }</section><section class="deret">${tb('lama', 'Catat transaksi lama')}${tb('tempel', 'Tempel dari Excel')}${J.length ? tb('unduhCsv', 'Simpan CSV') + tb('salinCsv', 'Salin untuk Excel') : ''}</section>`;
  if (s === 'evaluasi') {
    const t = kini().d,
      w = fase() === 'libur' || hariKe(t) === 5 ? senin(t) : senin(geser(t, -7)),
      pilih = S.evalW || w,
      z = S.evaluasi[pilih] || {},
      G = J.filter(j => j.jual >= pilih && j.jual < geser(pilih, 7)),
      k = statistik(G),
      lalu = Object.entries(S.evaluasi).sort((x, y) => (x[0] < y[0] ? 1 : -1));
    b = `<section><h2 style="font-size:30px">Evaluasi ${tgl(pilih)} sampai ${tgl(geser(pilih, 4))}</h2><div class="cip" style="margin-bottom:12px">${tb('evalW', 'Minggu lalu', '', `data-v="${senin(geser(t, -7))}" aria-pressed="${pilih === senin(geser(t, -7))}"`)}${tb('evalW', 'Minggu ini', '', `data-v="${senin(t)}" aria-pressed="${pilih === senin(t)}"`)}</div><div class="ubinan">${ubin('Hasil bersih', rpt(k.semua.laba), `${G.length} transaksi`)}${ubin('Sesuai rencana', k.patuh == null ? '–' : pc(k.patuh), 'target 90%')}${ubin('Akibat impulsif', rpt(k.impuls.laba), `${k.impuls.n} transaksi`, k.impuls.laba < 0 ? 'buruk' : '')}</div></section>
    <section style="display:grid;gap:14px"><label for="ev-baik">Keputusan mana yang benar, terlepas dari hasilnya?<textarea id="ev-baik">${e(z.baik)}</textarea></label><label for="ev-bocor">Kebocoran paling mahal minggu ini?<textarea id="ev-bocor">${e(z.bocor)}</textarea></label>${isian('ev-satu', 'Satu perbaikan untuk minggu depan', z.satu, 'maxlength="120"')}${tb('simpanEval', 'Simpan evaluasi', 'utama', `data-v="${pilih}"`)}</section>
    ${lalu.length ? `<section><h2>Evaluasi sebelumnya</h2>${lalu.map(([d, x]) => `<details><summary>${tgl(d)}: ${e(x.satu || 'tanpa catatan')}</summary><p><b>Yang benar.</b> ${e(x.baik || '–')}</p><p><b>Kebocoran.</b> ${e(x.bocor || '–')}</p></details>`).join('')}</section>` : ''}`;
  }
  if (s === 'godaan') {
    const G = [...S.godaan].reverse(),
      c = G.filter(g => g.hasil === 'ditahan' && g.harga && g.nanti),
      hit = g => (nilaiJual(g.nanti, 1) / nilaiBeli(g.harga, 1) - 1) * 100,
      rug = c.filter(g => hit(g) < 0).length,
      uang = c.reduce((x, g) => x + ((hit(g) / 100) * S.aturan.modal * S.aturan.porsi) / 100, 0);
    b = `<section><h2 style="font-size:30px">${G.filter(g => g.hasil === 'ditahan').length} godaan ditahan, ${G.filter(g => g.hasil === 'dilanggar').length} dilanggar</h2><p class="redup">${c.length ? `Dari ${c.length} godaan yang sudah dicek, ${rug} akan berakhir rugi jika dituruti.${S.aturan.modal > 0 ? ` Dengan ukuran ${an(S.aturan.porsi)}% modal, hasil semuanya ${rpt(uang)}.` : ''}` : 'Setelah 10 hari bursa, isi harganya untuk melihat nasib godaan itu jika dituruti.'}</p>${G.length ? G.map(g => `<div class="baris"><span><b>${e(g.kode || 'Tanpa kode')}</b> <span class="kecil redup">${tgl(g.d)}, ${e(g.k)}</span><br><span class="kecil ${g.hasil === 'ditahan' ? 'baik' : 'buruk'}">${g.hasil === 'ditahan' ? 'Ditahan' : 'Dilanggar'}</span></span><span>${g.hasil === 'ditahan' && g.harga ? (g.nanti ? `<b class="${hit(g) < 0 ? 'buruk' : 'baik'}">${pt(hit(g))}</b><br><span class="kecil redup">jika dituruti</span>` : maju(g.d, 10) <= tutupAkhir() ? tb('nasib', 'Isi harga', '', `data-id="${g.id}" style="min-height:44px"`) : `<span class="kecil redup">cek ${tgl(maju(g.d, 10))}</span>`) : ''}</span></div>`).join('') : '<p class="redup">Belum ada catatan. Tombolnya ada di halaman Hari ini.</p>'}</section>`;
  }
  $('#h-jurnal').innerHTML =
    `<div class="tab" role="group" aria-label="Bagian jurnal">${JT.map(([k, l]) => tb('ke', l, '', `data-v="jurnal/${k}" aria-pressed="${s === k}"`)).join('')}</div>${b}`;
  gKum();
}
function gKum() {
  const s = $('#g-kum');
  if (!s || !s.clientWidth) return;
  const W = s.clientWidth,
    H = 210,
    J = [...S.jurnal].sort((x, y) => (x.jual < y.jual ? -1 : x.jual > y.jual ? 1 : x.w - y.w));
  let a = 0,
    b = 0;
  const R = [
      [0, 0],
      ...J.map(j => {
        j.impuls ? (b += j.laba) : (a += j.laba);
        return [a, b];
      })
    ],
    v = R.flat(),
    lo = Math.min(0, ...v),
    hi = Math.max(0, ...v, lo + 1),
    K = 114,
    X = i => (i / (R.length - 1)) * (W - K),
    Y = z => 12 + ((hi - z) / (hi - lo)) * (H - 26),
    g = k => R.map((r, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)} ${Y(r[k]).toFixed(1)}`).join('');
  let ya = Y(a),
    yb = Y(b);
  if (Math.abs(ya - yb) < 18) {
    const c = (ya + yb) / 2;
    [ya, yb] = ya <= yb ? [c - 9, c + 9] : [c + 9, c - 9];
  }
  s.setAttribute('viewBox', `0 0 ${W} ${H}`);
  s.innerHTML = `<path d="M0 ${Y(0)}H${W - K}" stroke="var(--garis)" stroke-width="2"/><path d="${g(0)}" fill="none" stroke="var(--tekshijau)" stroke-width="3" stroke-linejoin="round"/><path d="${g(1)}" fill="none" stroke="var(--teksmerah)" stroke-width="3" stroke-linejoin="round"/><text x="${W - K + 8}" y="${ya + 5}" font-size="14" font-weight="600" fill="var(--tekshijau)">Sesuai rencana</text><text x="${W - K + 8}" y="${yb + 5}" font-size="14" font-weight="600" fill="var(--teksmerah)">Impulsif</text>`;
}

// ---------- Acuan ----------
const AT = [
  ['usaha', 'Rencana usaha', 'Target yang masuk akal, tahap ukuran, dan jadwal kerja'],
  ['aturan', 'Aturan saya', 'Batas rugi, ukuran posisi, dan janji kalau–maka'],
  ['impuls', 'Harga impuls', 'Akibat mengejar, menahan rugi, dan menambah, dalam angka BEI'],
  ['hitung', 'Kalkulator', 'Lot, ARA dan ARB, hasil bersih, balik modal, biaya setahun'],
  ['strategi', 'Strategi', 'Dua mode yang sudah diuji, dan kapan pegang kas'],
  ['bursa', 'Aturan bursa', 'Batas harga, fraksi, jam, dan hari libur'],
  ['latihan', 'Latihan', 'Delapan situasi yang sering memancing keputusan cepat'],
  ['berhenti', 'Kapan berhenti', 'Tanda bahaya dan cara mengeremnya'],
  ['data', DI_CLAUDE ? 'Data' : 'Sinkron', DI_CLAUDE ? 'Cadangkan, pulihkan, atau hapus catatan' : 'Samakan HP dan laptop, cadangkan, pulihkan']
];
const FA = [
  ['modal', 'Modal trading, Rp', 'Uang yang boleh hilang tanpa mengganggu kebutuhan'],
  ['risiko', 'Risiko per saham, % modal', 'Rugi maksimal jika kena stop'],
  ['porsi', 'Porsi per saham, % modal', 'Uang maksimal di satu saham'],
  ['maks', 'Jumlah saham maksimal', ''],
  ['stop', 'Stop loss, %', 'Jarak dari harga beli'],
  ['tahan', 'Lama memegang, hari bursa', ''],
  ['hari', 'Batas rugi harian, % modal', 'Dari saham yang sudah dijual. Lewat batas, dikunci sampai besok'],
  ['minggu', 'Batas rugi mingguan, % modal', 'Dikunci sampai Senin'],
  ['bulan', 'Batas rugi bulanan, % modal', 'Dikunci sampai bulan depan'],
  ['total', 'Batas rugi total, % modal', 'Dihitung dari titik tertinggi. Lewat batas, berhenti sebulan'],
  ['beli', 'Pembelian maksimal per hari', ''],
  ['rentet', 'Istirahat setelah rugi beruntun, kali', ''],
  ['jeda', 'Masa jeda tiket, menit', ''],
  ['feeB', 'Biaya beli, %', ''],
  ['feeJ', 'Biaya jual, %', '']
];
// ---------- Bagian catatan: dipakai versi ringkas dan versi lengkap ----------
const RHS = 'type="password" autocomplete="off" spellcheck="false"';
function bagianSinkron() {
  const daftarToken = `<a href="${TOKEN_BARU}" target="_blank" rel="noopener">Buat token di GitHub</a>`;
  return SK
    ? `<div class="baris"><span>Keadaan</span><b data-sk>${e(kataSk())}</b></div><div class="baris"><span>Akun GitHub</span><b>${e(SK.akun)}</b></div>
  ${SK.jenis === 'token' ? `<div class="kotak" style="display:grid;gap:12px"><p style="margin:0">${daftarToken}, lalu tempel di sini. Catatan Anda tetap aman.</p>${isian('sk-token', 'Token baru', '', RHS)}${tb('gantiToken', 'Pakai token ini', 'utama')}</div>` : ''}
  ${SK.jenis === 'sandi' ? `<div class="kotak" style="display:grid;gap:12px">${isian('sk-sandi', 'Kata sandi sinkron yang baru', '', RHS)}${tb('sandiBaru', 'Buka dengan kata sandi ini', 'utama')}</div>` : ''}
  ${SK.jenis === 'hilang' ? `<div class="kotak" style="display:grid;gap:12px"><p style="margin:0">Salinannya mungkin dihapus dari perangkat lain. Catatan di perangkat ini masih lengkap.</p>${tb('gistBaru', 'Buat salinan baru dari sini', 'utama')}</div>` : ''}
  <p style="margin:0">Di perangkat lain, buka alamat yang sama, lalu isi token dan kata sandi yang sama.</p>
  <div class="deret">${tb('skSekarang', 'Sinkronkan sekarang', SK.jenis ? '' : 'utama')}${tb('gantiSandi', 'Ganti kata sandi')}${tb('matikan', 'Matikan sinkron')}</div>`
    : `<p style="margin:0">Catatan dikunci dengan kata sandi Anda, lalu dititipkan di akun GitHub Anda. Orang lain, termasuk GitHub, hanya melihat teks acak.</p>
  <ol style="margin:0;padding-left:1.3em;display:grid;gap:8px"><li>${daftarToken}. Di halaman itu, tekan <b>Generate token</b> di paling bawah, lalu salin.</li><li>Tempel tokennya di bawah ini.</li><li>Buat kata sandi. Di perangkat kedua, pakai token dan kata sandi yang sama.</li></ol>
  ${isian('sk-token', 'Token GitHub', '', RHS + ' placeholder="ghp_"')}${tokenArto() ? `<div>${tb('tokenArto', 'Pakai token Disipling Arto di perangkat ini')}</div>` : ''}
  ${isian('sk-sandi', 'Kata sandi sinkron, minimal 10 karakter', '', RHS)}
  <p class="kecil redup" style="margin:0">Kata sandi tidak bisa dipulihkan. Kalau lupa, salinan di GitHub tidak bisa dibuka, tetapi catatan di perangkat tetap aman.</p>
  <div class="deret">${tb('nyalakan', 'Nyalakan sinkron', 'utama')}${S.tanpaSk ? '' : tb('tanpaSk', 'Tidak perlu sinkron')}</div>`;
}
const bagianPasang = () =>
  ajakan
    ? `<p>Dibuka seperti aplikasi biasa, juga saat tidak ada internet.</p>${tb('pasangApp', 'Pasang aplikasi', 'utama')}`
    : `<p><b>Android:</b> menu titik tiga di Chrome, lalu Tambahkan ke layar utama.</p><p><b>iPhone:</b> tombol Bagikan di Safari, lalu Tambah ke Layar Utama. Pasang dulu, baru isi catatan, karena aplikasi di layar utama menyimpan catatannya terpisah dari Safari.</p><p><b>Laptop:</b> ikon pasang di ujung kolom alamat Chrome atau Edge.</p>`;
const bagianCadang = () =>
  `<div class="baris"><span>Terakhir disimpan</span><b>${S.cadang ? tgl(S.cadang) : 'Belum pernah'}</b></div>${isian('sandi', 'Kata sandi (boleh kosong)', '', 'type="password" autocomplete="off"')}<p class="kecil redup" style="margin:0">Dengan kata sandi, isinya terkunci. Kalau lupa, salinannya tidak bisa dibuka.</p><div class="deret">${tb('unduhCadang', 'Simpan berkas', 'utama')}${tb('salinCadang', 'Salin teksnya')}</div>`;
const bagianPulih = () =>
  `${DI_CLAUDE ? '' : '<p style="margin:0">Dari versi Claude: buka Pengaturan, Simpan salinan catatan, lalu Simpan berkas. Pilih berkasnya di sini.</p>'}<label for="berkas">Pilih berkas salinan<input id="berkas" type="file" accept=".json,.txt,application/json,text/plain"></label><label for="teksCadang">Atau tempel teksnya<textarea id="teksCadang"></textarea></label>${tb('pulihkan', 'Ambil catatan')}`;
const bagianHapus = () =>
  `<p style="margin:0">${SK ? 'Menghapus di perangkat ini juga mematikan sinkronnya. Salinan di GitHub dan perangkat lain tetap ada.' : 'Semua catatan di perangkat ini akan hilang.'}</p><div class="deret">${tb('hapusSemua', 'Hapus catatan di perangkat ini')}${SK ? tb('hapusGist', 'Hapus salinan di GitHub') : ''}</div>`;
const B = {
  usaha() {
    const a = S.aturan,
      k = tahapKini(),
      n = nilaiTahap(),
      u = susut();
    return `<section style="display:grid;gap:14px;max-width:760px"><div><h2 style="font-size:30px">Target yang masuk akal</h2><p>Target terlalu tinggi memaksa transaksi yang tidak perlu. Uji dulu angkanya.</p></div>${isian('k-tg', 'Target untung per bulan, Rp', (S.draf.k || {}).tg, 'inputmode="decimal" data-k="tg"')}<div id="o-tg"></div></section>
  <section><h2>Ukuran naik setelah disiplin terbukti</h2><p>Naik satu tahap jika minimal 90% dari 20 transaksi terakhir sesuai rencana. Kalau batas rugi bulanan kena, turun satu tahap.</p>
  <div class="baris"><span>Sesuai rencana di tahap ini</span><b>${n.ok} dari ${n.n} transaksi</b></div><div style="padding-bottom:12px">${pita(n.ok, 20.01)}</div>
  <div class="daftar">${TAHAP.map(([p, l], i) => `<div class="kotak" style="display:grid;gap:8px;align-content:space-between;${i === k ? 'box-shadow:inset 0 0 0 2.5px var(--ink)' : ''}"><div><h3>${l}</h3><div class="angka">${an(i === k ? a.porsi : p)}%</div><span class="kecil redup">modal per saham${a.modal > 0 ? `, ${rp((a.modal * (i === k ? a.porsi : p)) / 100)}` : ''}</span></div>${i === k ? '<b>Dipakai sekarang</b>' : i < k ? tb('tahap', 'Mulai dari sini', 'utama', `data-i="${i}"`) : tb('tahap', 'Naik ke sini', 'jadi', `data-i="${i}" ${i === k + 1 && n.boleh ? '' : 'disabled'}`)}</div>`).join('')}</div>${S.tunda?.nilai.porsi ? `<p style="margin-top:10px"><b>Mulai ${tgl(S.tunda.mulai)}, maksimal ${an(S.tunda.nilai.porsi)}% modal per saham.</b></p>` : ''}<p class="kecil redup" style="margin-top:10px">Patokan 20 transaksi dan 90% adalah aturan praktis, bukan hasil uji.</p></section>
  <section><h2>Jadwal kerja</h2>${[
    ['Setelah 16.15', 'Isi penutupan IHSG dan harga saham yang dipegang. Kalau palang naik, susun tiket. Cukup 20 menit.'],
    ['08.45 sampai 09.00', 'Pasang pesanan sesuai tiket dan stop loss otomatis, lalu tutup aplikasi sekuritas.'],
    ['Selama bursa buka', 'Tidak ada pekerjaan. Stop loss sudah berjaga.'],
    ['Akhir pekan', 'Isi evaluasi, pilih satu perbaikan, cadangkan catatan.'],
    ['Akhir bulan', 'Baca laporan usaha per bulan di Jurnal, lalu putuskan tahap ukurannya.']
  ]
    .map(
      ([w, t]) =>
        `<div style="padding:12px 0;border-top:1px solid var(--garis);display:grid;grid-template-columns:minmax(0,8.5em) minmax(0,1fr);gap:14px"><b>${w}</b><span>${t}</span></div>`
    )
    .join('')}</section>
  <section style="max-width:760px"><h2>Batas tutup usaha</h2><p>Kalau rugi dari titik tertinggi mencapai ${an(a.total)}% modal, palang turun selama sebulan.</p><div style="display:flex;justify-content:space-between"><span>Sekarang</span><b>${pc(u.persen)} dari ${an(a.total)}%</b></div>${pita(u.persen, a.total)}<div class="deret" style="margin-top:14px">${tb('ke', 'Lihat laporan per bulan', '', 'data-v="jurnal/ringkas"')}${tb('ke', 'Ubah batas', '', 'data-v="acuan/aturan"')}</div></section>`;
  },
  aturan() {
    const a = S.aturan,
      J = S.janji || PEMICU.map(x => x.j);
    return `<section><h2 style="font-size:30px">Aturan dibuat saat kepala dingin</h2><p>Pengetatan berlaku langsung. Pelonggaran baru berlaku besok.</p>${
      S.tunda
        ? `<p class="kotak"><b>Berlaku ${tgl(S.tunda.mulai)}:</b> ${Object.entries(S.tunda.nilai)
            .map(
              ([k, v]) =>
                `${e((FA.find(x => x[0] === k) || [0, k === 'jam' ? 'Tiket hanya saat pasar tutup' : 'Wajib ikut keadaan pasar'])[1])} menjadi ${v === true ? 'ya' : v === false ? 'tidak' : e(an(v))}`
            )
            .join('; ')}. ${tb('batalTunda', 'Batalkan', '', 'style="min-height:44px"')}</p>`
        : ''
    }</section>
  <section style="display:grid;gap:16px"><div class="kisi" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));gap:16px">${FA.map(([k, l, h]) => `<div>${isian('a-' + k, l, a[k] ? an(a[k]) : '', `inputmode="decimal" data-atur="${k}"`)}${h ? `<span class="kecil redup">${h}</span>` : ''}</div>`).join('')}</div>
  <label class="baris" style="align-items:center;font-size:16px;font-weight:400"><span>Tiket hanya boleh dibuat saat pasar tutup</span><input type="checkbox" id="a-jam" ${a.jam ? 'checked' : ''}></label><label class="baris" style="align-items:center;font-size:16px;font-weight:400"><span>Semua strategi wajib menunggu IHSG di atas MA50</span><input type="checkbox" id="a-pasar" ${a.pasar ? 'checked' : ''}></label>${tb('simpanAturan', 'Simpan aturan', 'utama')}</section>
  <section><h2>Janji kalau–maka</h2><p class="redup">Kalimat ini muncul saat Anda menekan tombol godaan.</p><div style="display:grid;gap:10px">${PEMICU.map((x, i) => `<label for="j-${i}">${e(x.k)}<textarea id="j-${i}" style="min-height:70px">${e(J[i])}</textarea></label>`).join('')}${tb('simpanJanji', 'Simpan janji')}</div></section>
  <section><h2>Syarat strategi sendiri</h2><p class="redup">Satu syarat per baris. Semua harus dicentang sebelum tiket diajukan.</p><textarea id="syarat" aria-label="Syarat strategi sendiri">${e(S.syarat.join('\n'))}</textarea><div style="margin-top:10px">${tb('simpanSyarat', 'Simpan syarat')}</div></section>`;
  },
  impuls() {
    const mx = 11;
    return `<section><h2 style="font-size:30px">Mengejar saham terbang untung hanya 1 dari 3 kali</h2><p>Hasil tengah 10 hari bursa setelah membeli, menurut perilakunya. Dibeli di pembukaan besok, setelah biaya.</p>
  ${PERILAKU.map(([n, u, md, av, c], i) => `<div style="padding:11px 0;border-top:1px solid var(--garis)"><div style="display:flex;justify-content:space-between;gap:12px"><b>${n}</b><b class="buruk">${pt(md)}</b></div><div class="pita" style="height:16px;margin:6px 0"><i class="${i ? 'bahaya' : ''}" style="width:${(-md / mx) * 100}%"></i></div><span class="kecil redup">${u}% untung, rata-rata ${pt(av)}, dari ${c} kejadian</span></div>`).join('')}</section>
  <section><h2>Menahan rugi terasa benar, sampai tidak</h2><p>Saham likuid yang menyentuh rugi 8% diikuti 60 hari bursa. 48% sempat balik modal, dan itu sebabnya menahan terasa masuk akal. Tetapi 61% sempat jatuh lebih dari 20%.</p><h3>Rugi pada 10% kasus terburuk, dari modal awal posisi</h3>${[
    ['Dipotong sesuai stop', 15],
    ['Ditahan 60 hari', 43],
    ['Ditambah lagi, lalu ditahan', 78]
  ]
    .map(
      ([n, v], i) =>
        `<div style="padding:9px 0"><div style="display:flex;justify-content:space-between"><span>${n}</span><b>−${v}%</b></div><div class="pita" style="height:16px;margin-top:5px"><i class="${i ? 'bahaya' : ''}" style="width:${(v / 78) * 100}%"></i></div></div>`
    )
    .join('')}</section>
  <section><div class="daftar"><div class="kotak"><div class="angka">21% lawan 8%</div>Peluang rugi 20% atau lebih dalam 60 hari bursa, jika semua uang di 1 saham dibanding dibagi ke 10 saham.</div><div class="kotak"><div class="angka">1,3%</div>Biaya tengah sekali beli dan jual, dari fee 0,4% dan satu fraksi harga di tiap sisi.</div><div class="kotak"><div class="angka">76%</div>Peluang bertemu 5 kali rugi beruntun dalam 50 transaksi, walau strateginya menang 43%.</div></div></section>
  <section><h2>Kenapa aturan di sini dibuat begini</h2>
  <div class="baris" style="display:block"><b>Masa jeda.</b> Percobaan Imas, Kuhn, dan Mironova menemukan jeda sebelum memilih membuat keputusan lebih tidak terburu-buru. <a href="https://www.aeaweb.org/doi/10.1257/mic.20180233">AEJ Microeconomics, 2022</a></div>
  <div class="baris" style="display:block"><b>Stop loss otomatis.</b> Fischbacher, Hoffmann, dan Schudy menemukan pesanan jual otomatis mengurangi kebiasaan menahan saham rugi, sedangkan pengingat saja tidak. <a href="https://econpapers.repec.org/RePEc:oup:rfinst:v:30:y:2017:i:6:p:2110-2129.">Review of Financial Studies, 2017</a></div>
  <div class="baris" style="display:block"><b>Kunci setelah rugi.</b> Coval dan Shumway menemukan trader yang rugi di pagi hari lebih sering mengambil risiko besar di siang hari. <a href="https://scholarsarchive.byu.edu/facpub/9284">Journal of Finance, 2005</a></div>
  <div class="baris" style="display:block"><b>Batas jumlah transaksi.</b> Barber dan Odean mencatat rumah tangga yang paling sering bertransaksi mendapat 11,4% per tahun, sedangkan pasar 17,9%. <a href="https://faculty.haas.berkeley.edu/odean/Papers%20current%20versions/Individual_Investor_Performance_Final.pdf">Journal of Finance, 2000</a></div>
  <p class="kecil redup" style="margin-top:12px">Angka perilaku dihitung dari data harian BEI April 2020 sampai 23 Desember 2026, termasuk saham delisting, untuk saham dengan transaksi minimal Rp5 miliar pada hari itu.</p></section>`;
  },
  hitung() {
    const k = S.draf.k || {},
      f = (i, l) => isian('k-' + i, l, k[i], `inputmode="decimal" data-k="${i}"`);
    return `<section><h2 style="font-size:30px">Kalkulator</h2></section><section class="kisi" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,310px),1fr));align-items:start">
  <div class="kotak" style="display:grid;gap:10px"><h2>Lot dari risiko</h2>${f('h', 'Harga beli')}${f('st', `Stop loss (kosong = ${n0(S.aturan.stop)}%)`)}<div id="o-lot"></div></div>
  <div class="kotak" style="display:grid;gap:10px"><h2>ARA dan ARB</h2>${f('ac', 'Harga penutupan kemarin')}<div id="o-ar"></div></div>
  <div class="kotak" style="display:grid;gap:10px"><h2>Hasil bersih</h2>${f('b', 'Harga beli')}${f('j', 'Harga jual')}${f('l', 'Lot')}<div id="o-ber"></div></div>
  <div class="kotak" style="display:grid;gap:10px"><h2>Balik modal</h2>${f('r', 'Sudah rugi berapa %')}<div id="o-bal"></div></div>
  <div class="kotak" style="display:grid;gap:10px"><h2>Biaya setahun</h2>${f('n', 'Berapa kali beli lalu jual per bulan')}${f('p', 'Ukuran per transaksi, % modal')}<div id="o-bia"></div></div></section>`;
  },
  strategi() {
    const p = pasar(),
      L = l => `<ul style="padding-left:1.1em;margin:0 0 10px">${l.map(x => `<li style="margin-bottom:4px">${x}</li>`).join('')}</ul>`;
    return `<section><h2 style="font-size:30px">Sekarang: ${NAMA[p.mode]}</h2><p>IHSG ${n1(p.i)}, MA50 ${n1(p.m50)}, MA200 ${n1(p.m200)}, penutupan ${tgl(p.akhir)}. Saham likuid di atas MA200: ${pc(p.lb)}, ${tgl(p.lbT)}.</p></section>
  <section class="kisi" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,310px),1fr));align-items:start"><div class="kotak"><h2>Mode pasar buruk</h2>${L(['IHSG ditutup di atas MA50, sedangkan syarat pasar sehat belum terpenuhi.', 'Harga di atas MA20 dan minimal Rp60, transaksi di atas Rp10 miliar per hari.', 'Net XL + YP 10 hari dibagi nilai transaksi 10 hari, −5% atau lebih rendah. Pilih yang paling rendah.', 'Maksimal 10 saham, masing-masing 5% modal.', 'Jual saat rugi 8%, atau di pembukaan setelah 10 hari bursa.', 'Hentikan mode ini jika dananya turun 12% dari puncak, setara 6% seluruh modal.'])}<p class="kecil">Uji Februari 2025 sampai Desember 2026: dana mode ini +37,2%, IHSG −26,2%, 43% transaksi untung. Baru teruji di dua pantulan, dan tanpa empat saham terbaik hasilnya tinggal +2,4%.</p></div>
  <div class="kotak"><h2>Mode pasar sehat</h2>${L(['IHSG di atas MA200, dan lebih dari separuh saham likuid di atas MA200 masing-masing. Jika salah satu gagal, jual semua esok pagi.', 'Harga minimal 85% dari puncak 52 minggu, naik minimal 20% dalam 6 bulan.', 'Transaksi di atas Rp10 miliar per hari, harga minimal Rp60.', 'Uji memakai 15 saham yang naiknya paling besar, bobot sama. Porsi di aplikasi ini mengikuti Aturan saya.', 'Cek ulang tiap 10 hari bursa. Jual yang tidak lagi lolos.', 'Jual esok pagi jika penutupan turun 8% dari harga beli, atau 20% dari penutupan tertinggi sejak dibeli.'])}<p class="kecil">Uji 2005–2026: 23,5% per tahun, IHSG 7,8%. Harapan yang lebih wajar sekitar 17% per tahun. Penurunan terdalamnya 26,6%.</p></div></section>
  <section><h2>Kas juga posisi</h2><p>Di bawah MA50, semua kelompok saham yang diuji rata-rata turun 1,2% sampai 2,1% dalam 10 hari. Tidak membeli adalah keputusan yang sah.</p></section>`;
  },
  bursa() {
    return `<section><h2 style="font-size:30px">Aturan bursa</h2><p class="redup">Diperiksa 29 Desember 2026. Aturan bisa berubah, cek pengumuman BEI.</p></section>
  <section class="kisi" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,310px),1fr));align-items:start;gap:28px"><div><h2>Batas harga harian</h2><table><thead><tr><th>Harga kemarin</th><th>ARA</th><th>ARB</th></tr></thead><tbody><tr><td>Rp1–10</td><td>Rp1</td><td>Rp1</td></tr><tr><td>Rp11–14</td><td>35%</td><td>Rp1</td></tr><tr><td>Rp15–200</td><td>35%</td><td>7%</td></tr><tr><td>Rp201–5.000</td><td>25%</td><td>7%</td></tr><tr><td>Di atas Rp5.000</td><td>20%</td><td>7%</td></tr></tbody></table><p class="kecil" style="margin-top:8px">Berlaku sampai 30 Juni 2027 untuk Papan Utama, Pengembangan, dan Ekonomi Baru. Papan Akselerasi dan Pemantauan Khusus punya batas sendiri. <a href="https://www.idntimes.com/business/economy/bei-perpanjang-batas-arb-saham-hingga-juni-2027-ini-rinciannya-01-3p3q3-ygwy92">IDN Times</a></p><p class="kotak"><b>Artinya untuk stop loss:</b> saham bisa terkunci di ARB 7% sebelum stop 8% sempat jalan. Tiga hari ARB beruntun berarti rugi sekitar 20%.</p></div>
  <div><h2>Fraksi harga</h2><table><thead><tr><th>Harga</th><th>Kelipatan</th></tr></thead><tbody><tr><td>Di bawah Rp200</td><td>Rp1</td></tr><tr><td>Rp200 sampai di bawah Rp500</td><td>Rp2</td></tr><tr><td>Rp500 sampai di bawah Rp2.000</td><td>Rp5</td></tr><tr><td>Rp2.000 sampai di bawah Rp5.000</td><td>Rp10</td></tr><tr><td>Rp5.000 ke atas</td><td>Rp25</td></tr></tbody></table></div>
  <div><h2>Jam bursa, WIB</h2><table><thead><tr><th>Sesi</th><th>Senin–Kamis</th><th>Jumat</th></tr></thead><tbody><tr><td>Sesi I</td><td>09.00–12.00</td><td>09.00–11.30</td></tr><tr><td>Sesi II</td><td>13.30–15.49</td><td>14.00–15.49</td></tr><tr><td>Pra-penutupan</td><td>15.50–16.01</td><td>15.50–16.01</td></tr><tr><td>Pascapenutupan</td><td>16.02–16.15</td><td>16.02–16.15</td></tr></tbody></table><p class="kecil" style="margin-top:8px">Dana dan saham diselesaikan dua hari bursa setelah transaksi (T+2).</p></div>
  <div><h2>Libur bursa berikutnya</h2><div class="cip">${[...LIBUR, ...S.libur]
    .sort()
    .filter(d => d >= kini().d)
    .slice(0, 12)
    .map(d => `<span class="kotak" style="padding:8px 12px;border-radius:9px">${hari(d)}, ${tgl(d)}</span>`)
    .join(
      ''
    )}</div>${S.libur.length ? `<p style="margin:12px 0 6px">Libur yang Anda tandai sendiri, tekan untuk menghapus:</p><div class="cip">${S.libur.map(d => tb('hapusLibur', tgl(d), '', `data-d="${d}"`)).join('')}</div>` : ''}<p class="kecil" style="margin-top:8px"><a href="https://market.bisnis.com/read/20260917/7/2004918/kalender-libur-bursa-efek-indonesia-bei-terbaru-2027-cek-jadwal-perdagangan-saham">Kalender BEI 2027, Bisnis.com</a></p></div></section>`;
  },
  latihan() {
    const L = S.latih || { i: 0, b: 0 },
      x = LATIHAN[L.i],
      j = L.j;
    return x
      ? `<section style="display:grid;gap:14px;max-width:680px"><span class="redup">Situasi ${L.i + 1} dari ${LATIHAN.length}, ${L.b} benar</span><h2 style="font-size:26px">${e(x.t)}</h2>${x.p.map((t, i) => tb('jawab', e(t), j == null ? '' : i === x.b ? 'jadi' : i === j ? 'aksen' : '', `data-i="${i}" ${j == null ? '' : 'disabled style="opacity:1;text-align:left"'} `)).join('')}${j == null ? '' : `<div class="kotak"><h3>${j === x.b ? 'Benar' : 'Belum tepat'}</h3><p>${e(x.k)}</p>${tb('lanjutLatih', L.i + 1 < LATIHAN.length ? 'Situasi berikutnya' : 'Lihat hasil', 'utama')}</div>`}</section>`
      : `<section style="display:grid;gap:14px;max-width:680px"><h2 style="font-size:30px">${L.b} dari ${LATIHAN.length} keputusan benar</h2><p>Ulangi seminggu sekali. Tujuannya supaya jawabannya keluar sebelum dorongannya.</p>${tb('ulangLatih', 'Ulangi latihan', 'utama')}</section>`;
  },
  berhenti() {
    return `<section style="max-width:720px"><h2 style="font-size:30px">Berhenti sebulan jika salah satu ini terjadi</h2><ul class="cek" style="margin-top:12px">${BERHENTI.map(x => `<li><i>!</i><span>${e(x)}</span></li>`).join('')}</ul></section>
  <section style="max-width:720px"><h2>Cara berhenti yang lebih kuat dari niat</h2><p>Aplikasi ini tidak bisa menutup aplikasi sekuritas Anda. Yang bisa:</p><ul style="padding-left:1.1em"><li>Sisakan di RDN hanya uang sebesar modal trading. Sisanya di rekening lain.</li><li>Hapus aplikasi sekuritas dari HP, pakai hanya di laptop.</li><li>Matikan notifikasi harga dan keluar dari grup saham.</li><li>Minta satu orang yang dipercaya melihat jurnal Anda tiap bulan.</li></ul><p>Kalau dorongan bertransaksi tetap sulit dikendalikan atau mulai mengganggu tidur, pekerjaan, atau keluarga, bicarakan dengan psikolog. Itu masalah yang umum dan bisa ditangani.</p><div class="deret">${tb('kunciDiri', 'Kunci saya sekarang', 'aksen')}</div></section>`;
  },
  data() {
    const n = S.jurnal.length + S.posisi.length + S.godaan.length + S.tiket.length,
      bg = (j, isi, b = false) =>
        `<section style="display:grid;gap:${b ? 14 : 12}px;max-width:720px"><h2 style="margin:0${b ? ';font-size:30px' : ''}">${j}</h2>${isi}</section>`,
      rusak = bisa ? '' : '<p class="kotak buruk"><b>Browser ini tidak mengizinkan penyimpanan. Catatan hilang saat halaman ditutup.</b></p>';
    return `${DI_CLAUDE ? rusak : bg('Catatan yang sama di HP dan laptop', rusak + bagianSinkron(), true)}
  ${DI_CLAUDE || dipasang() ? '' : bg('Pasang di layar utama', `<div>${bagianPasang()}</div>`)}
  ${bg('Simpan salinan catatan', `<div class="baris"><span>Catatan tersimpan</span><b>${n}</b></div>` + bagianCadang(), DI_CLAUDE)}
  ${bg(DI_CLAUDE ? 'Ambil catatan dari salinan' : 'Ambil catatan dari salinan atau versi Claude', bagianPulih())}
  ${bg('Hapus', bagianHapus())}
  <p class="kecil redup">Versi ${VERSI}, ${tgl(TERBIT)}. Riset pribadi, bukan rekomendasi beli atau jual.</p>`;
  }
};
function vAcuan() {
  const k = sub.acuan,
    a = S.aturan,
    ket = {
      aturan: a.modal > 0 ? `Porsi ${an(a.porsi)}% per saham, stop ${an(a.stop)}%, batas rugi ${an(a.hari)}/${an(a.minggu)}/${an(a.bulan)}%` : 'Modal belum diisi',
      data: SK ? kataSk() : 'Sinkron belum dinyalakan'
    };
  $('#h-acuan').innerHTML = k
    ? `<div class="hanya-lebar"><div class="tab" role="group" aria-label="Bagian acuan">${AT.map(([v, l]) => tb('ke', l, '', `data-v="acuan/${v}" aria-pressed="${k === v}"`)).join('')}</div></div><div class="balik">${tb('ke', '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-4px;margin-right:6px" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>Semua acuan', '', 'data-v="acuan/"')}</div>${B[k]()}`
    : `<section><h2 style="font-size:30px">Acuan</h2><div class="daftar" style="margin-top:12px">${AT.map(([v, l, d]) => tb('ke', `<b>${l}</b>${ket[v] || d}`, '', `data-v="acuan/${v}"`)).join('')}</div></section>`;
  if (k === 'hitung' || k === 'usaha') hidupHitung();
}
function hidupHitung() {
  const k = Object.fromEntries(Object.entries(S.draf.k || {}).map(([a, b]) => [a, (['r', 'n', 'p'].includes(a) ? baca : bacaRp)(b)])),
    o = (i, h) => {
      const x = $('#o-' + i);
      if (x) x.innerHTML = h;
    },
    br = (l, v) => `<div class="baris"><span>${l}</span><b>${v}</b></div>`,
    a = S.aturan;
  if (sub.acuan === 'usaha') {
    const m = a.modal,
      y = m > 0 && k.tg > 0 ? ((k.tg * 12) / m) * 100 : 0,
      mx = Math.max(23.5, Math.min(y, 60)),
      L = [['IHSG, 2005–2026', 7.8, 0], ['Harapan wajar mode pasar sehat', 17, 0], ['Hasil uji terbaik di sini', 23.5, 0], ...(y ? [['Target Anda', y, 1]] : [])];
    o(
      'tg',
      !(m > 0)
        ? `<p class="kotak">Isi modal dulu di Aturan saya. ${tb('ke', 'Buka Aturan saya', 'utama', 'data-v="acuan/aturan"')}</p>`
        : `${y ? `<p><b>${rp(k.tg)} per bulan dari modal ${rp(m)} berarti ${pc(y)} per tahun.</b> ${y > 23.5 ? 'Itu di atas hasil uji terbaik di aplikasi ini. Turunkan targetnya, jangan naikkan risikonya.' : y > 17 ? 'Mungkin tercapai di tahun yang bagus, tetapi jangan dijadikan patokan tiap bulan.' : 'Masuk akal untuk dicoba, tetapi hasilnya tidak datang rata setiap bulan.'}</p>` : ''}${L.map(([n, v, x]) => `<div style="padding:7px 0"><div style="display:flex;justify-content:space-between;gap:12px"><span>${x ? `<b>${n}</b>` : n}</span><b>${pc(v)} per tahun</b></div><div class="pita" style="height:16px;margin-top:5px"><i class="${x && v > 23.5 ? 'bahaya' : ''}" style="width:${Math.min(100, (v / mx) * 100)}%"></i></div></div>`).join('')}<p class="kecil redup" style="margin-top:8px">Dengan modal ini, 17% per tahun berarti rata-rata ${rp((m * 0.17) / 12)} per bulan. Tahun buruk tetap ada: pada 2026, gabungan dua mode itu rugi 4,2%, sementara IHSG turun 40,0%.</p>`
    );
    return;
  }
  const st = k.st || (k.h ? stopDari(k.h) : 0),
    u = k.h ? ukuran(k.h, st) : null;
  o(
    'lot',
    !a.modal
      ? '<p class="kecil redup">Isi modal di Aturan saya.</p>'
      : u
        ? br('Lot', n0(u.lot)) + br('Uang dipakai', rp(nilaiBeli(k.h, u.lot))) + br('Stop loss', n0(st)) + br('Rugi jika kena stop', rp(u.lot * 100 * u.rug))
        : ''
  );
  o('ar', k.ac > 0 ? br('ARA', n0(ara(k.ac))) + br('ARB', n0(arb(k.ac))) + br('ARB tiga hari', n0(tigaArb(k.ac))) : '');
  if (k.b && k.j && k.l) {
    const b = nilaiBeli(k.b, k.l),
      l = nilaiJual(k.j, k.l) - b;
    o('ber', br('Hasil bersih', rpt(l)) + br('Persen', pt((l / b) * 100)) + br('Biaya', rp(k.b * k.l * a.feeB + k.j * k.l * a.feeJ)));
  } else o('ber', '');
  o('bal', k.r > 0 && k.r < 100 ? br('Perlu naik', pt((100 / (100 - k.r) - 1) * 100)) : '');
  o('bia', k.n > 0 && k.p > 0 ? br('Biaya per tahun', pc(((k.n * 12 * k.p) / 100) * 1.33) + ' modal') : '');
}

// ---------- Tindakan ----------
function isiHarga(p, v) {
  const h = tutupAkhir() < p.tgl ? p.tgl : tutupAkhir();
  if (!(v > 0)) {
    p.akhir = p.akhirTgl = null;
    return;
  }
  if (p.akhirTgl !== h) p.puncakLalu = p.puncak || p.harga; // harga di hari yang sama boleh diperbaiki tanpa merusak puncak
  p.akhir = v;
  p.akhirTgl = h;
  p.puncak = Math.max(p.puncakLalu || p.harga, v);
}
// mengembalikan [tanggal, angka] pembanding kalau v terlalu jauh, atau null kalau wajar
const ihsgBeda = (d, v, peta = new Map(S.ihsg)) => {
  const sb = [...peta].filter(q => q[0] < d && q[0] > DASAR.akhir).sort((a, b) => (a[0] < b[0] ? 1 : -1))[0] || [DASAR.akhir, DASAR.tutup[DASAR.tutup.length - 1]],
    n = Math.max(1, lama(sb[0], d));
  return Math.abs(v / sb[1] - 1) > Math.min(0.4, 0.1 + 0.03 * n) ? sb : null;
};
const cari = (l, i) => S[l].find(x => x.id === i),
  gb = () => {
    simpan();
    gambar();
  };
const janji = k => {
  const i = PEMICU.findIndex(x => x.k === k);
  return i < 0 ? '' : (S.janji || [])[i] || PEMICU[i].j;
};
const T = {
  ke(d) {
    pergi(d.v);
  },
  tutup,
  mode(d) {
    S.draf.mode = d.v;
    gb();
  },
  emosi(d) {
    const x = S.draf;
    x.tanya = true;
    x.emosi = d.v === '-' ? [] : (x.emosi || []).includes(d.v) ? x.emosi.filter(k => k !== d.v) : [...(x.emosi || []), d.v];
    tulis();
    document
      .querySelectorAll('#h-tiket [data-a=emosi]')
      .forEach(b => b.setAttribute('aria-pressed', b.dataset.v === '-' ? !x.emosi.length : x.emosi.includes(b.dataset.v)));
    hidupTiket();
  },
  pakaiPantau(d) {
    const x = S.pantau.splice(+d.i, 1)[0];
    S.draf.t = { ...(S.draf.t || {}), kode: x.kode };
    gb();
  },
  kondisi() {
    const s = siapHari() || [];
    lembar(
      'Kondisi diri hari ini',
      `<p>Centang yang sedang Anda rasakan. Dua atau lebih, palang turun sampai besok.</p>${KONDISI.map(([k, l]) => `<label class="baris" style="align-items:center;font-size:16px;font-weight:400"><span>${l}</span><input type="checkbox" id="kd-${k}" ${s.includes(k) ? 'checked' : ''}></label>`).join('')}${tb('simpanKondisi', 'Simpan', 'utama lebar')}`
    );
  },
  simpanKondisi() {
    const l = siapHari(),
      b = KONDISI.map(x => x[0]).filter(k => $('#kd-' + k).checked);
    if (l && l.length >= 2 && b.length < 2) return roti('Jawaban hari ini tidak bisa dilonggarkan. Coba lagi besok.');
    S.siap = { [kini().d]: b };
    tutup();
    gb();
    roti(b.length >= 2 ? 'Tidak ada pembelian hari ini. Besok pasar masih ada.' : 'Tersimpan.');
  },
  isiIhsg() {
    const p = pasar(),
      W = p.perlu,
      K = [...p.kurang]
        .reverse()
        .filter(d => !W.includes(d))
        .slice(0, 20),
      x = T._ih || {};
    if (!W.length && !K.length && p.akhir <= DASAR.akhir)
      return lembar(
        'Penutupan IHSG',
        `<p>Data sampai ${tgl(p.akhir)} sudah lengkap. Isi lagi setelah bursa tutup pukul 16.15.</p>${tb('tutup', 'Mengerti', 'utama lebar')}`
      );
    const baris = L =>
      `<div style="display:grid;gap:12px">${L.map(d => `<div style="display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px;align-items:end">${isian('ih-' + d, `${hari(d)}, ${tgl(d)}`, x[d] ?? (d === p.akhir ? n1(p.i) : ''), `inputmode="decimal" data-ih="${d}" placeholder="5.120,6"`)}${tb('liburkan', 'Libur', '', `data-d="${d}" aria-label="Bursa libur ${tgl(d)}"`)}</div>`).join('')}</div>`;
    lembar(
      'Penutupan IHSG',
      `<p>${W.length > 1 ? `Isi ${W.length} angka ini supaya keadaan pasar terbaca.` : W.length ? 'Isi angka penutupannya saja.' : K.length ? 'Keadaan pasar sudah terbaca. Hari yang kosong ditaksir, dan boleh diisi supaya lebih tepat.' : 'Angka terakhir bisa diperbaiki di sini.'}</p>${baris(W.length ? W : K.length ? K : [p.akhir])}${W.length && K.length ? `<details><summary>Hari lain yang kosong, boleh menyusul</summary>${baris(K)}</details>` : ''}${tb('simpanIhsg', 'Simpan', 'utama lebar')}`
    );
  },
  _bacaIh() {
    return Object.fromEntries([...document.querySelectorAll('[data-ih]')].map(x => [x.dataset.ih, x.value.trim()]));
  },
  simpanIhsg() {
    const x = T._bacaIh(),
      p = pasar(),
      w = p.perlu.find(d => !(bacaRp(x[d]) > 0)),
      semua = new Map(S.ihsg);
    if (w) return roti(`Isi penutupan ${tgl(w)}.`);
    if (!Object.values(x).some(v => bacaRp(v) > 0)) return roti('Isi minimal satu angka.');
    for (const d of Object.keys(x).sort()) {
      const v = bacaRp(x[d]);
      if (!(v > 0)) continue;
      const b = ihsgBeda(d, v, semua);
      if (b) return roti(`Angka ${tgl(d)} jauh dari ${n1(b[1])} pada ${tgl(b[0])}. Periksa lagi.`);
      semua.set(d, v);
    }
    S.ihsg = [...semua].sort((a, b) => (a[0] < b[0] ? -1 : 1));
    T._ih = null;
    tutup();
    gb();
    const q = pasar();
    roti(q.mode === p.mode ? `IHSG tersimpan. Keadaan: ${NAMA[q.mode]}.` : `Keadaan berubah menjadi ${NAMA[q.mode]}.`);
  },
  liburkan(d) {
    T._ih = T._bacaIh();
    S.ihsg = S.ihsg.filter(x => x[0] !== d.d);
    if (!S.libur.includes(d.d)) S.libur.push(d.d);
    gb();
    if (pasar().kurang.length) T.isiIhsg();
    else {
      T._ih = null;
      tutup();
      roti(`${tgl(d.d)} dicatat sebagai hari libur.`);
    }
  },
  hapusLibur(d) {
    S.libur = S.libur.filter(x => x !== d.d);
    gb();
  },
  lebar() {
    const p = pasar();
    lembar(
      'Lebar pasar',
      `<p>Pasar disebut sehat jika lebih dari separuh saham likuid berada di atas MA200 masing-masing. Hitung di screener aplikasi sekuritas:</p><p class="kotak">Saring saham dengan rata-rata nilai transaksi 20 hari di atas Rp10 miliar, catat jumlahnya. Lalu tambah syarat harga di atas MA200, catat lagi jumlahnya.</p><div class="kisi medan">${isian('lb-a', 'Jumlah saham likuid')}${isian('lb-b', 'Yang di atas MA200')}</div>${tb('simpanLebar', 'Simpan', 'utama lebar')}<p class="kecil redup">Terakhir ${pc(p.lb)}, ${tgl(p.lbT)}.</p>`
    );
  },
  simpanLebar() {
    const a = bacaRp($('#lb-a').value),
      b = bacaRp($('#lb-b').value);
    if (!(a > 0) || b == null || b < 0 || b > a) return roti('Isi kedua jumlahnya.');
    S.lebar = [pasar().akhir, (b / a) * 100];
    tutup();
    gb();
    roti(`Lebar pasar ${pc((b / a) * 100)}. Keadaan: ${NAMA[pasar().mode]}.`);
  },
  // godaan
  godaan() {
    const g = S.aktif;
    if (!g)
      return lembar(
        'Berhenti sebentar',
        `<p>Tutup dulu aplikasi sekuritasnya. Apa yang mendorong Anda?</p><div style="display:grid;gap:8px">${PEMICU.map(x => tb('pilihGoda', `${e(x.k)}<br><span class="kecil" style="font-weight:400">${e(x.s)}</span>`, '', `data-v="${e(x.k)}" style="text-align:left"`)).join('')}</div>`
      );
    const x = PEMICU.find(q => q.k === g.k),
      s = g.selesai <= jamKini();
    lembar(
      s ? 'Jeda selesai' : `Tunggu <span data-sampai="${g.selesai}">${sisa(g.selesai)}</span>`,
      `<p style="font-size:19px"><b>${e(janji(g.k))}</b></p><div class="kotak"><p>${e(x?.f)}</p></div><div class="kisi">${isian('g-kode', 'Kode saham', g.kode, 'maxlength="4" autocapitalize="characters" spellcheck="false" data-g="kode"')}${isian('g-harga', 'Harga sekarang', g.harga ? n0(g.harga) : '', 'inputmode="decimal" data-g="harga"')}</div>${tb('tahan', 'Saya tahan', 'jadi lebar', 'style="min-height:60px;font-size:19px"')}<p style="text-align:center;margin:0">${s ? tb('langgar', 'Saya tetap membeli', '', 'style="background:none;text-decoration:underline;font-weight:600"') : '<span class="kecil redup">Pilihan lain baru muncul setelah jeda selesai.</span>'}</p>`
    );
  },
  pilihGoda(d) {
    S.aktif = { k: d.v, mulai: jamKini(), selesai: jamKini() + S.aturan.jeda * 6e4, kode: '', harga: null };
    gb();
    T.godaan();
  },
  tahan() {
    const g = S.aktif;
    if (!g) return tutup();
    S.godaan.push({ id: id(), d: kini().d, k: g.k, kode: g.kode, harga: g.harga, hasil: 'ditahan' });
    if (/^[A-Z]{4}$/.test(g.kode) && !S.pantau.some(x => x.kode === g.kode)) S.pantau.push({ kode: g.kode, d: kini().d });
    S.aktif = null;
    tutup();
    gb();
    const n = S.godaan.filter(x => x.hasil === 'ditahan').length;
    roti(`Godaan ke-${n} berhasil ditahan.${g.kode ? ` ${g.kode} masuk daftar cek malam.` : ''}`);
  },
  nasib(d) {
    const g = cari('godaan', d.id),
      h = maju(g.d, 10);
    lembar(
      `Nasib ${e(g.kode || 'godaan')}`,
      `<p>Tergoda di ${n0(g.harga)} pada ${tgl(g.d)}. Berapa harga penutupan ${tgl(h)}, atau harga terakhir jika tanggal itu tidak ketemu?</p>${isian('nasibH', 'Harga')}${tb('simpanNasib', 'Simpan', 'utama lebar', `data-id="${g.id}"`)}`
    );
  },
  simpanNasib(d) {
    const v = bacaRp($('#nasibH').value);
    if (!(v > 0)) return roti('Isi harganya.');
    cari('godaan', d.id).nanti = v;
    tutup();
    gb();
  },
  langgar(d) {
    const g = S.aktif || (d?.id && cari('tiket', d.id)) || (!lengkap && S.draf.r) || {};
    if (!lengkap) return LEMBAR.langgar(g);
    lembar(
      'Catat pembelian tanpa tiket',
      `<p>Dicatat supaya biayanya terlihat. Yang penting sekarang, amankan posisinya.</p><div class="kisi">${isian('l-kode', 'Kode saham', g.kode || '', 'maxlength="4" autocapitalize="characters" spellcheck="false"')}${isian('l-harga', 'Harga beli', g.harga ? n0(g.harga) : '')}${isian('l-lot', 'Lot')}</div><label for="l-k">Pemicunya<select id="l-k">${PEMICU.map(x => `<option ${x.k === g.k ? 'selected' : ''}>${e(x.k)}</option>`).join('')}</select></label>${tb('simpanLanggar', 'Catat dan pasang stop', 'utama lebar')}`
    );
  },
  simpanLanggar() {
    const k = $('#l-kode').value.trim().toUpperCase(),
      h = bacaRp($('#l-harga').value),
      l = bacaRp($('#l-lot').value),
      t = kini().d;
    if (!/^[A-Z]{4}$/.test(k) || !(h > 0) || !(l >= 1)) return roti('Isi kode, harga, dan lot.');
    const pm = $('#l-k').value,
      b = bursa(t) ? t : sebelum(t);
    S.posisi.push({
      id: id(),
      kode: k,
      mode: 'sendiri',
      tgl: b,
      harga: h,
      lot: Math.floor(l),
      stop: stopDari(h),
      stopAwal: stopDari(h),
      batas: maju(b, S.aturan.tahan),
      impuls: true,
      pemicu: pm,
      pasang: false
    });
    S.godaan.push({ id: id(), d: t, k: pm, kode: k, harga: h, hasil: 'dilanggar' });
    S.aktif = null;
    delete S.draf.r;
    S.tiket = S.tiket.filter(x => !(x.kode === k && x.untuk === t));
    tutup();
    gb();
    pergi('posisi');
    roti(
      lengkap
        ? `Pasang stop loss ${k} di ${n0(stopDari(h))}. Pembelian baru dikunci sampai ${tgl(berikut(t))}.`
        : `Tercatat. Jual ${k} kalau turun ke ${n0(stopDari(h))}.`
    );
  },
  // tiket
  ajukan() {
    const r = periksa(drafAngka());
    if (r.gagal.length) {
      S.tiket.push({ id: id(), st: 'tolak', kode: r.kode, dibuat: kini().d, sebab: r.gagal.map(x => x.teks) });
      gb();
      return lembar(
        'Tiket ditolak',
        `<p>${r.gagal.length} syarat tidak terpenuhi:</p><ul class="cek">${r.gagal.map(x => `<li><i>✕</i><span>${e(x.teks)}${x.ket ? `<br><span class="kecil redup">${e(x.ket)}</span>` : ''}</span></li>`).join('')}</ul><p>Tidak jadi membeli hari ini tidak merugikan apa pun. Isiannya tetap tersimpan.</p>`
      );
    }
    if (r.kosong.length) return roti(`Belum lengkap: ${r.kosong[0].teks.toLowerCase()}.`);
    const rug = nilaiBeli(r.h, r.lot) - nilaiJual(r.st, r.lot);
    S.tiket.push({
      id: id(),
      st: 'jeda',
      kode: r.kode,
      mode: S.draf.mode,
      harga: r.h,
      stop: r.st,
      lot: Math.floor(r.lot),
      rugi: rug,
      alasan: S.draf.t.alasan.trim(),
      dibuat: kini().d,
      siap: jamKini() + S.aturan.jeda * 6e4,
      untuk: sesi()
    });
    S.draf = { mode: S.draf.mode, k: S.draf.k };
    gb();
    scrollTo(0, 0);
    roti(`Lolos semua syarat. Tunggu ${n0(S.aturan.jeda)} menit.`);
  },
  konfirmasi(d) {
    const x = cari('tiket', d.id);
    if (!x || x.siap > jamKini()) return;
    lembar(
      `Masih mau beli ${e(x.kode)}?`,
      `<p>“${e(x.alasan)}”</p><div class="baris"><span>Beli ${tgl(x.untuk)}</span><b>${n0(x.lot)} lot di sekitar ${n0(x.harga)}</b></div><div class="baris"><span>Rugi jika kena stop ${n0(x.stop)}</span><b>${rp(x.rugi)}</b></div>${isian('yakin', 'Ketik angka rugi maksimalnya untuk mengonfirmasi', '')}${tb('setuju', 'Setuju dengan risikonya', 'jadi lebar', `data-id="${x.id}"`)}${tb('batalTiket', 'Tidak jadi', 'lebar', `data-id="${x.id}"`)}`
    );
  },
  setuju(d) {
    const x = cari('tiket', d.id),
      v = bacaRp($('#yakin').value);
    if (!(v > 0) || Math.abs(v - x.rugi) > Math.max(1000, x.rugi * 0.02)) return roti(`Ketik ${rp(x.rugi)} tanpa Rp juga boleh.`);
    x.st = 'setuju';
    tutup();
    gb();
    roti(`${x.kode} boleh dibeli ${hari(x.untuk)}, ${tgl(x.untuk)}.`);
  },
  batalTiket(d) {
    S.tiket = S.tiket.filter(x => x.id !== d.id);
    tutup();
    gb();
    roti(lengkap ? 'Tiket dibatalkan.' : 'Rencananya dibatalkan.');
  },
  hapusTiket(d) {
    S.tiket = S.tiket.filter(x => x.id !== d.id);
    gb();
  },
  dibeli(d) {
    const x = cari('tiket', d.id);
    if (x.untuk > kini().d || !(x.st === 'setuju' || x.sah))
      return roti(`${lengkap ? 'Tiket ini baru berlaku' : 'Rencananya baru untuk'} ${hari(x.untuk)}, ${tgl(x.untuk)}.`);
    if (!lengkap) return LEMBAR.dibeli(x);
    lembar(
      `${e(x.kode)} sudah dibeli`,
      `<div class="kisi">${isian('b-harga', 'Harga beli sebenarnya', n0(x.harga))}${isian('b-lot', 'Lot', n0(x.lot))}</div><label class="baris" style="align-items:center;font-size:16px;font-weight:400"><span>Stop loss otomatis sudah dipasang di aplikasi sekuritas</span><input type="checkbox" id="b-pasang"></label>${tb('simpanBeli', 'Simpan posisi', 'utama lebar', `data-id="${x.id}"`)}`
    );
  },
  simpanBeli(d) {
    const x = cari('tiket', d.id),
      h = bacaRp($('#b-harga').value),
      l = Math.floor(bacaRp($('#b-lot').value) || 0),
      t = x.untuk;
    if (!(h > 0) || l < 1) return roti('Isi harga dan lot.');
    const lebih = l > x.lot;
    if (lebih && lengkap) return roti(`Tiketnya hanya untuk ${n0(x.lot)} lot.`);
    const st = stopDari(h, Math.max(0.5, (1 - x.stop / x.harga) * 100));
    S.posisi.push({
      id: id(),
      kode: x.kode,
      mode: x.mode,
      tgl: t,
      harga: h,
      lot: l,
      stop: st,
      stopAwal: st,
      batas: maju(t, S.aturan.tahan),
      alasan: x.alasan,
      impuls: lebih,
      ...(lebih ? { pemicu: 'Terlalu yakin' } : {}),
      pasang: $('#b-pasang').checked
    });
    S.tiket = S.tiket.filter(q => q.id !== x.id);
    tutup();
    gb();
    if (!lengkap) pergi('saham');
    roti(
      lengkap
        ? `${x.kode} tercatat. Stop ${n0(st)}, jual paling lambat ${tgl(maju(t, S.aturan.tahan))}.`
        : lebih
          ? 'Tercatat. Lotnya lebih dari rencana, jadi dihitung terburu-buru.'
          : 'Tercatat. Sekarang tinggal tunggu.'
    );
  },
  punya() {
    if (!lengkap) return LEMBAR.punya();
    lembar(
      'Saham yang sudah dipegang',
      `<p>Tujuannya memberi batas rugi yang jelas mulai hari ini, dan tidak dihitung sebagai pelanggaran.</p><p class="kotak">Tanya dulu: kalau belum punya, apakah hari ini saham ini akan dibeli? Kalau tidak, menunggu balik modal bukan alasan untuk menahannya.</p><div class="kisi medan">${isian('p-kode', 'Kode saham', '', 'maxlength="4" autocapitalize="characters" spellcheck="false"')}${isian('p-lot', 'Lot')}${isian('p-harga', 'Harga beli rata-rata')}${isian('p-kini', 'Harga sekarang')}<label for="p-tgl">Tanggal beli<input id="p-tgl" type="date" max="${kini().d}"></label>${isian('p-stop', `Stop loss (kosong = ${an(S.aturan.stop)}% di bawah harga sekarang)`)}</div><label for="p-k">Kenapa dulu dibeli?<select id="p-k"><option value="">Sesuai rencana</option>${PEMICU.map(x => `<option>${e(x.k)}</option>`).join('')}</select></label>${tb('simpanPunya', 'Simpan dan catat lagi', 'utama lebar')}`
    );
  },
  simpanPunya() {
    const k = $('#p-kode').value.trim().toUpperCase(),
      h = bacaRp($('#p-harga').value),
      n = bacaRp($('#p-kini').value),
      l = Math.floor(bacaRp($('#p-lot').value) || 0),
      t = kini().d,
      g = $('#p-tgl').value || t,
      m = $('#p-k').value,
      s0 = bacaRp($('#p-stop').value);
    if (!/^[A-Z]{4}$/.test(k) || !(h > 0) || !(n > 0) || l < 1 || g > t) return roti('Isi kode, lot, harga beli, dan harga sekarang.');
    if (S.posisi.some(x => x.kode === k)) return roti(`${k} sudah tercatat.`);
    if (s0 != null && !(s0 > 0 && s0 < n)) return roti('Stop loss harus di bawah harga sekarang.');
    const st = s0 ? naik(s0) : stopDari(n);
    S.posisi.push({
      id: id(),
      kode: k,
      mode: 'sendiri',
      tgl: g,
      harga: h,
      lot: l,
      stop: st,
      stopAwal: st,
      batas: maju(t, S.aturan.tahan),
      impuls: !!m,
      pemicu: m || null,
      pasang: false,
      lama: true,
      catat: t,
      akhir: n,
      akhirTgl: tutupAkhir() < g ? g : tutupAkhir(),
      puncak: Math.max(h, n)
    });
    gb();
    if (!lengkap) {
      tutup();
      return roti(`${k} tercatat. Jual kalau turun ke ${n0(st)}.`);
    }
    T.punya();
    roti(`${k} tercatat. Stop ${n0(st)}, cek ulang ${tgl(maju(t, S.aturan.tahan))}.`);
  },
  // posisi
  pasang(d) {
    cari('posisi', d.id).pasang = true;
    gb();
    if (!lengkap) roti('Bagus. Harganya tidak perlu dicek tiap hari.');
  },
  perpanjang(d) {
    const p = cari('posisi', d.id);
    while (p.batas <= kini().d) p.batas = maju(p.batas, S.aturan.tahan);
    p.catat = kini().d;
    gb();
    roti(`${p.kode} diperpanjang sampai ${tgl(p.batas)}.`);
  },
  stopNaik(d) {
    const p = cari('posisi', d.id);
    lembar(
      `Naikkan stop ${e(p.kode)}`,
      `<p>Stop sekarang ${n0(p.stop)}. Stop hanya bisa naik, tidak bisa turun.</p>${isian('st-baru', 'Stop baru')}${tb('simpanStop', 'Simpan', 'utama lebar', `data-id="${p.id}"`)}`
    );
  },
  simpanStop(d) {
    const p = cari('posisi', d.id),
      v = bacaRp($('#st-baru').value);
    if (!(v > 0)) return roti('Isi harganya.');
    if (v <= p.stop) return roti('Stop tidak boleh diturunkan.');
    if (p.akhir && v >= p.akhir) return roti('Stop harus di bawah harga terakhir.');
    p.stop = naik(v);
    p.pasang = false;
    tutup();
    gb();
    roti('Tersimpan. Ubah juga di aplikasi sekuritas.');
  },
  jual(d) {
    const p = cari('posisi', d.id),
      sb = arahan(p).sebab;
    if (!lengkap) return LEMBAR.jual(p);
    lembar(
      `Jual ${e(p.kode)}`,
      `<div class="kisi">${isian('s-harga', 'Harga jual', p.akhir ? n0(p.akhir) : '')}${isian('s-lot', 'Lot', n0(p.lot))}</div><label for="s-sebab">Alasan menjual<select id="s-sebab">${SEBAB.map(([k]) => `<option ${k === sb ? 'selected' : ''}>${k}</option>`).join('')}</select></label><p class="kecil redup" id="s-info"></p>${tb('simpanJual', 'Simpan penjualan', 'utama lebar', `data-id="${p.id}"`)}`
    );
    T._sebab();
  },
  _sebab() {
    const s = $('#s-sebab');
    if (!s || !$('#s-info')) return;
    const pt_ = SEBAB.find(x => x[0] === s.value)?.[1];
    $('#s-info').textContent = pt_
      ? 'Sesuai rencana.'
      : 'Ini di luar rencana dan akan dicatat sebagai keputusan impulsif. Rencananya: jual saat kena stop atau hari terakhir.';
  },
  simpanJual(d) {
    const p = cari('posisi', d.id),
      h = bacaRp($('#s-harga').value),
      l = Math.floor(bacaRp($('#s-lot').value) || 0),
      s = $('#s-sebab').value;
    if (!(h > 0) || l < 1 || l > p.lot) return roti(`Isi harga dan lot, maksimal ${n0(p.lot)} lot.`);
    const t = kini().d,
      j = tutupPosisi(p, h, l, bursa(t) ? t : sebelum(t), s, !!SEBAB.find(x => x[0] === s)?.[1]);
    S.jurnal.push(j);
    if (l === p.lot) S.posisi = S.posisi.filter(x => x.id !== p.id);
    else p.lot -= l;
    tutup();
    gb();
    const k = kunci();
    roti(`${p.kode} ${rpt(j.laba)}.${k.length ? ' ' + (lengkap ? k[0].sebab : 'Istirahat dulu.') : ''}`);
  },
  // jurnal
  lama() {
    if (!lengkap) return LEMBAR.lama();
    lembar(
      'Catat transaksi lama',
      `<div class="kisi">${isian('o-kode', 'Kode saham', '', 'maxlength="4" autocapitalize="characters" spellcheck="false"')}<label for="o-tgl">Tanggal jual<input id="o-tgl" type="date" max="${kini().d}" value="${geser(kini().d, -1)}"></label>${isian('o-laba', 'Hasil bersih, Rp (minus jika rugi)', '', '')}</div><label for="o-k">Kenapa dulu dibeli?<select id="o-k"><option value="">Sesuai rencana</option>${PEMICU.map(x => `<option>${e(x.k)}</option>`).join('')}</select></label>${tb('simpanLama', 'Simpan dan catat lagi', 'utama lebar')}`
    );
  },
  simpanLama() {
    const k = $('#o-kode').value.trim().toUpperCase(),
      v = bacaRp($('#o-laba').value),
      g = $('#o-tgl').value,
      m = $('#o-k').value;
    if (!/^[A-Z]{4}$/.test(k) || v == null || !g || g > kini().d) return roti('Isi kode, tanggal, dan hasilnya.');
    S.jurnal.push({ id: id(), w: jamKini(), kode: k, mode: 'sendiri', beli: g, jual: g, laba: v, persen: null, biaya: 0, impuls: !!m, pemicu: m || null, lama: true });
    gb();
    T.lama();
    roti(`${k} ${rpt(v)} tercatat. Total ${S.jurnal.length}.`);
  },
  tempel() {
    lembar(
      'Tempel dari Excel',
      `<p>Satu transaksi per baris, urutannya:</p><p class="kotak kecil">kode; tanggal beli; harga beli; tanggal jual; harga jual; lot; pemicu<br>GULA; 2026-11-02; 820; 2026-11-10; 760; 20; Takut ketinggalan</p><p class="kecil redup">Pemicu dikosongkan jika sesuai rencana. Pemisah boleh titik koma atau tab.</p><label for="tpl">Data<textarea id="tpl" style="min-height:150px"></textarea></label>${tb('simpanTempel', 'Masukkan', 'utama lebar')}`
    );
  },
  simpanTempel() {
    const tg = x => {
      x = x.trim();
      let m;
      if (/^\d{4}-\d\d-\d\d$/.test(x)) return x;
      if ((m = x.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})$/))) return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
      return null;
    };
    let ok = 0,
      no = 0;
    for (const b of $('#tpl').value.split('\n')) {
      if (!b.trim()) continue;
      const c = b.split(/\t|;/).map(x => x.trim()),
        k = (c[0] || '').toUpperCase(),
        b1 = tg(c[1] || ''),
        b2 = tg(c[3] || ''),
        h1 = bacaRp(c[2]),
        h2 = bacaRp(c[4]),
        l = Math.floor(bacaRp(c[5]) || 0);
      if (!/^[A-Z]{4}$/.test(k) || !b1 || !b2 || b2 < b1 || b2 > kini().d || !(h1 > 0) || !(h2 > 0) || l < 1) {
        no++;
        continue;
      }
      const pm = (c[6] || '').trim(),
        j = tutupPosisi({ kode: k, mode: 'sendiri', tgl: b1, harga: h1, lot: l, stopAwal: stopDari(h1), impuls: !!pm, pemicu: pm || null }, h2, l, b2, '', true);
      S.jurnal.push({ ...j, lama: true });
      ok++;
    }
    if (!ok) return roti('Belum ada baris yang terbaca. Cek urutannya.');
    tutup();
    gb();
    roti(`${ok} transaksi masuk${no ? `, ${no} baris dilewati` : ''}.`);
  },
  hapusJurnal(d) {
    const j = cari('jurnal', d.id);
    lembar(`Hapus ${e(j.kode)} ${rpt(j.laba)}?`, `<p>Catatan ini hilang dari semua hitungan.</p>${tb('yaHapus', 'Hapus catatan', 'aksen lebar', `data-id="${j.id}"`)}`);
  },
  yaHapus(d) {
    S.jurnal = S.jurnal.filter(x => x.id !== d.id);
    tutup();
    gb();
  },
  _tabel(p, r) {
    const q = v => {
        v = String(v ?? '');
        return /^[=+@-]/.test(v) && !/^-?[\d.,]+$/.test(v) ? "'" + v : v;
      },
      a = v => (v == null || !Number.isFinite(v) ? '' : String(Math.round(v * 100) / 100).replace('.', ','));
    return [
      ['Kode', 'Tanggal beli', 'Harga beli', 'Tanggal jual', 'Harga jual', 'Lot', 'Biaya', 'Hasil bersih', 'Persen', 'Sesuai rencana', 'Pemicu'],
      ...[...S.jurnal]
        .sort((x, y) => (x.jual < y.jual ? -1 : 1))
        .map(j => [q(j.kode), j.beli, a(j.hb), j.jual, a(j.hj), a(j.lot), a(j.biaya), a(j.laba), a(j.persen), j.impuls ? 'tidak' : 'ya', q(j.pemicu)])
    ]
      .map(b => b.map(v => String(v).replace(/[\t\r\n;]+/g, ' ')).join(p))
      .join(r);
  },
  async unduhCsv() {
    if (await simpanBerkas(`jurnal-saham-${kini().d}.csv`, '\ufeff' + T._tabel(';', '\r\n'), 'text/csv')) roti('Berkas CSV tersimpan.');
  },
  async salinCsv() {
    const t = T._tabel('\t', '\n');
    try {
      await navigator.clipboard.writeText(t);
      roti(`${S.jurnal.length} transaksi disalin. Tempel di Excel.`);
    } catch (x) {
      lembar('Salin teks ini', `<textarea readonly style="min-height:200px" id="salinan" aria-label="Teks jurnal">${e(t)}</textarea>`);
      $('#salinan').select();
    }
  },
  tahap(d) {
    const i = +d.i,
      p = TAHAP[i][0],
      k = tahapKini();
    if (i > k && !(i === k + 1 && nilaiTahap().boleh)) return;
    const n = ubahAturan({ porsi: p });
    S.tahap = jamKini();
    gb();
    roti(n ? `Mulai besok, maksimal ${an(p)}% modal per saham.` : `Sekarang maksimal ${an(p)}% modal per saham.`);
  },
  evalW(d) {
    S.evalW = d.v;
    gb();
  },
  simpanEval(d) {
    S.evaluasi[d.v] = { baik: $('#ev-baik').value.trim(), bocor: $('#ev-bocor').value.trim(), satu: $('#ev-satu').value.trim() };
    gb();
    roti('Evaluasi tersimpan. Perbaikannya muncul di Hari ini.');
  },
  // aturan
  simpanAturan() {
    const b = {};
    for (const [k] of FA) {
      const v = (k === 'modal' ? bacaRp : baca)($('#a-' + k).value);
      if (v == null) {
        if (k !== 'modal') return roti('Masih ada aturan yang kosong.');
        continue;
      }
      if (
        v < 0 ||
        (['porsi', 'risiko', 'stop', 'hari', 'minggu', 'bulan', 'total'].includes(k) && (v <= 0 || v > 100)) ||
        (['maks', 'tahan', 'beli', 'rentet', 'jeda'].includes(k) && (v < 1 || v % 1))
      )
        return roti(`Periksa ${FA.find(x => x[0] === k)[1].toLowerCase()}.`);
      b[k] = v;
    }
    b.jam = $('#a-jam').checked;
    b.pasar = $('#a-pasar').checked;
    const n = ubahAturan(b);
    gb();
    roti(n ? `Tersimpan. ${n} pelonggaran baru berlaku besok.` : 'Aturan tersimpan.');
  },
  batalTunda() {
    S.tunda = null;
    gb();
  },
  simpanJanji() {
    S.janji = PEMICU.map((x, i) => $('#j-' + i).value.trim() || x.j);
    gb();
    roti('Janji tersimpan.');
  },
  simpanSyarat() {
    S.syarat = $('#syarat')
      .value.split('\n')
      .map(x => x.trim())
      .filter(Boolean)
      .slice(0, 12);
    S.draf.sy = {};
    gb();
    roti('Syarat tersimpan.');
  },
  kunciDiri() {
    if (!lengkap) return LEMBAR.kunciDiri();
    lembar(
      'Kunci saya',
      `<p>Selama terkunci, semua tiket ditolak dan kunci tidak bisa dibuka lebih cepat. Menjual tetap boleh.</p><div style="display:grid;gap:8px">${[
        [1, 'Sampai hari bursa berikutnya'],
        [7, 'Satu minggu'],
        [30, 'Satu bulan']
      ]
        .map(([n, l]) => tb('pasangKunci', l, '', `data-n="${n}"`))
        .join('')}</div>`
    );
  },
  pasangKunci(d) {
    const t = kini().d,
      s = +d.n === 1 ? berikut(t) : geser(t, +d.n);
    if (!S.kunci || S.kunci.sampai < s) S.kunci = { sampai: s, sebab: 'Anda mengunci diri sendiri.' };
    tutup();
    gb();
    pergi('hari');
    roti(`${lengkap ? 'Terkunci' : 'Istirahat'} sampai ${tgl(S.kunci.sampai)}. Keputusan bagus.`);
  },
  jawab(d) {
    const L = S.latih || (S.latih = { i: 0, b: 0 });
    if (L.j != null) return;
    L.j = +d.i;
    if (L.j === LATIHAN[L.i].b) L.b++;
    gb();
  },
  lanjutLatih() {
    const L = S.latih;
    L.i++;
    L.j = null;
    gb();
  },
  ulangLatih() {
    S.latih = { i: 0, b: 0 };
    gb();
  },
  // cadangan
  async unduhCadang() {
    if (await simpanBerkas(`acuan-saham-${kini().d}.json`, await cadangan($('#sandi').value), 'application/json')) tandai();
  },
  async salinCadang() {
    const t = await cadangan($('#sandi').value);
    try {
      await navigator.clipboard.writeText(t);
      tandai('Teksnya disalin. Simpan di tempat yang aman.');
    } catch (x) {
      lembar('Salin teks ini', `<p>Tekan lama pada teksnya, pilih semua, lalu salin.</p><textarea readonly style="min-height:200px" id="salinan">${e(t)}</textarea>`);
      $('#salinan').select();
    }
  },
  async pulihkan() {
    const f = $('#berkas').files[0],
      t = (f ? await f.text() : $('#teksCadang').value).trim();
    if (!t) return roti('Pilih berkas atau tempel teksnya.');
    let o;
    try {
      o = JSON.parse(t);
    } catch (x) {
      return roti('Isinya tidak terbaca. Pastikan berkasnya dari aplikasi ini.');
    }
    if (!o?.c) return T._cekPulih(o);
    T._gembok = o;
    lembar('Salinan ini berkata sandi', `${isian('sandiPulih', 'Kata sandinya', '', RHS)}${tb('bukaPulih', 'Buka', 'utama lebar')}`);
  },
  async bukaPulih() {
    let o;
    try {
      o = JSON.parse(await buka(T._gembok, $('#sandiPulih').value));
    } catch (x) {
      return roti('Kata sandinya belum cocok.');
    }
    T._gembok = null;
    T._cekPulih(o);
  },
  _cekPulih(o) {
    if (!o?.aturan || !Array.isArray(o.jurnal)) return roti('Isinya tidak terbaca. Pastikan berkasnya dari aplikasi ini.');
    T._pulih = o;
    lembar(
      'Pakai salinan ini?',
      `<p>Isinya ${o.jurnal.length} transaksi dan ${(o.posisi || []).length} saham yang dipegang. ${SK ? 'Digabung dengan catatan yang tersinkron.' : 'Catatan di perangkat ini diganti.'}</p>${tb('yaPulih', 'Pakai salinan ini', 'utama lebar')}`
    );
  },
  yaPulih() {
    pulihkanDari(T._pulih);
    T._pulih = null;
    tulis();
    if (segarkan()) simpan(true);
    jadwalSinkron(300);
    tutup();
    gambar();
    pergi('hari');
    roti('Catatannya sudah masuk.');
  },
  hapusSemua() {
    lembar(
      'Hapus catatan di perangkat ini?',
      `<p>${SK ? 'Sinkron di perangkat ini ikut dimatikan. Salinan di GitHub tetap ada.' : 'Tidak bisa dikembalikan tanpa salinan.'} Ketik HAPUS untuk melanjutkan.</p>${isian('ketikHapus', 'Ketik HAPUS', '', '')}${tb('yaHapusSemua', 'Hapus', 'aksen lebar')}`
    );
  },
  async yaHapusSemua() {
    if ($('#ketikHapus').value.trim().toUpperCase() !== 'HAPUS') return roti('Ketik HAPUS dulu.');
    await matikanSk();
    S = isi({ kunci: S.kunci });
    segarkan();
    pasangCermin();
    tulis();
    tutup();
    gambar();
    pergi('hari');
    roti('Catatan di perangkat ini dihapus.');
  },
  // sinkron
  tokenArto() {
    $('#sk-token').value = tokenArto() || '';
    roti('Token terisi. Lanjutkan dengan kata sandi.');
  },
  tanpaSk() {
    S.tanpaSk = true;
    tulis();
    gambar();
    roti('Baik. Simpan salinan catatan sesekali.');
  },
  async nyalakan() {
    const t = $('#sk-token').value.trim(),
      p = $('#sk-sandi').value;
    if (!/^(ghp_|github_pat_|gho_)\w{20,}$/.test(t)) return roti('Token belum benar. Salin ulang dari GitHub.');
    if (p.length < 10) return roti('Kata sandi minimal 10 karakter.');
    roti('Menyambung ke GitHub');
    T._sk = { t, p };
    await T._nyala(false);
  },
  async _nyala(yakin) {
    if (T._jalan) return;
    T._jalan = true;
    const { t, p } = T._sk;
    try {
      if (await nyalakanSk(t, p, yakin)) {
        T._sk = null;
        tutup();
        gambar();
        roti(SK.jenis ? SK.galat : 'Sinkron menyala. Catatan perangkat lain sudah digabung.');
      } else
        lembar(
          'Ulangi kata sandinya',
          `<p>Ini perangkat pertama. Ketik sekali lagi supaya tidak salah tulis.</p>${isian('sk-ulang', 'Kata sandi sinkron', '', 'type="password" autocomplete="off"')}${tb('ulangSandi', 'Nyalakan sinkron', 'utama lebar')}`
        );
    } catch (x) {
      T._sk = null;
      tutup();
      roti(x.message);
    } finally {
      T._jalan = false;
    }
  },
  async ulangSandi() {
    if ($('#sk-ulang').value !== T._sk?.p) return roti('Kata sandinya belum sama.');
    roti('Mengunci catatan');
    await T._nyala(true);
  },
  async skSekarang() {
    await sinkron();
    gambar();
    roti(kataSk() + '.');
  },
  async gantiToken() {
    const t = $('#sk-token').value.trim();
    if (!/^(ghp_|github_pat_|gho_)\w{20,}$/.test(t)) return roti('Token belum benar. Salin ulang dari GitHub.');
    try {
      await api('/user', { token: t });
    } catch (x) {
      return roti(x.message);
    }
    rahasia = { ...rahasia, token: t };
    await brankas(rahasia);
    await T.skSekarang();
  },
  async sandiBaru() {
    const p = $('#sk-sandi').value;
    if (!p) return roti('Isi kata sandinya.');
    roti('Membuka catatan');
    try {
      const a = await isiGist(SK.id),
        k = await turunkan(p, ub(a.garam), a.putaran);
      await bukaAmplop(a, k);
      rahasia = { ...rahasia, kunci: k };
      SK.garam = a.garam;
      SK.putaran = a.putaran;
      await brankas(rahasia);
    } catch (x) {
      return roti(x.message);
    }
    await T.skSekarang();
  },
  async gistBaru() {
    if (T._jalan) return;
    T._jalan = true;
    try {
      SK.id = (await kirim('POST', '/gists', dok())).id;
    } catch (x) {
      return roti(x.message);
    } finally {
      T._jalan = false;
    }
    await T.skSekarang();
  },
  gantiSandi() {
    lembar(
      'Ganti kata sandi sinkron',
      `<p>Perangkat lain akan meminta kata sandi yang baru ini.</p>${isian('sk-baru', 'Kata sandi baru, minimal 10 karakter', '', 'type="password" autocomplete="off"')}${isian('sk-baru2', 'Ulangi', '', 'type="password" autocomplete="off"')}${tb('yaGantiSandi', 'Ganti kata sandi', 'utama lebar')}`
    );
  },
  async yaGantiSandi() {
    const p = $('#sk-baru').value;
    if (p.length < 10) return roti('Kata sandi minimal 10 karakter.');
    if (p !== $('#sk-baru2').value) return roti('Kata sandinya belum sama.');
    roti('Mengunci ulang catatan');
    try {
      await gantiSandiSk(p);
    } catch (x) {
      return roti(x.message);
    }
    tutup();
    gambar();
    roti('Kata sandi sinkron diganti.');
  },
  matikan() {
    lembar(
      'Matikan sinkron di perangkat ini?',
      `<p>Catatan di perangkat ini dan salinan di GitHub tetap ada. Token di perangkat ini dihapus.</p>${tb('yaMatikan', 'Matikan sinkron', 'utama lebar')}`
    );
  },
  async yaMatikan() {
    await matikanSk();
    tutup();
    gambar();
    roti('Sinkron dimatikan.');
  },
  hapusGist() {
    lembar(
      'Hapus salinan di GitHub?',
      `<p>Catatan di setiap perangkat tetap ada, tetapi tidak lagi saling tersambung. Tidak bisa dibatalkan. Ketik HAPUS untuk melanjutkan.</p>${isian('ketikGist', 'Ketik HAPUS', '', '')}${tb('yaHapusGist', 'Hapus salinan', 'aksen lebar')}`
    );
  },
  async yaHapusGist() {
    if ($('#ketikGist').value.trim().toUpperCase() !== 'HAPUS') return roti('Ketik HAPUS dulu.');
    try {
      await api('/gists/' + SK.id, { method: 'DELETE' });
    } catch (x) {
      if (x.jenis !== 'hilang') return roti(x.message);
    }
    await matikanSk();
    tutup();
    gambar();
    roti('Salinan di GitHub dihapus.');
  },
  async pasangApp() {
    const a = ajakan;
    ajakan = null;
    if (a) {
      a.prompt();
      await a.userChoice.catch(() => {});
    }
    gambar();
  }
};
const tandai = (p = 'Salinan tersimpan.') => {
  S.cadang = kini().d;
  S.sejak = 0;
  tulis();
  gambar();
  roti(p);
};
const tokenArto = () => {
  try {
    return JSON.parse(localStorage.getItem('cu_sync') || 'null')?.token || null;
  } catch {
    return null;
  }
};
const dipasang = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
let ajakan = null;
addEventListener('beforeinstallprompt', x => {
  x.preventDefault();
  ajakan = x;
  if ((kini_ === 'atur' || (kini_ === 'acuan' && sub.acuan === 'data')) && !mengetik()) gambar();
});
async function simpanBerkas(nama, isi, tipe) {
  if (DI_CLAUDE && unduh)
    try {
      await unduh.save({ filename: nama, data: isi });
      return true;
    } catch (x) {
      roti(x?.code === 'declined' ? 'Tidak jadi disimpan.' : 'Berkas tidak bisa disimpan di sini. Pakai tombol salin.');
      return false;
    }
  const f = new File([isi], nama, { type: tipe });
  if (/iP(hone|ad|od)/.test(navigator.userAgent) && navigator.canShare?.({ files: [f] }))
    try {
      await navigator.share({ files: [f] });
      return true;
    } catch (x) {
      if (x.name === 'AbortError') return false;
    }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(f);
  a.download = nama;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 6e4);
  return true;
}
const b64 = u => {
    let s = '';
    for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192));
    return btoa(s);
  },
  ub = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
async function cadangan(p) {
  const t = JSON.stringify(S);
  if (!p) return t;
  const s = crypto.getRandomValues(new Uint8Array(16)),
    v = crypto.getRandomValues(new Uint8Array(12));
  return JSON.stringify({
    acuan: 1,
    n: PUTARAN,
    s: b64(s),
    v: b64(v),
    c: b64(new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: v }, await turunkan(p, s, PUTARAN), new TextEncoder().encode(t))))
  });
}
async function buka(o, p) {
  return new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: ub(o.v) }, await turunkan(p, ub(o.s), o.n || 250000), ub(o.c)));
}

// ---------- Jalan ----------
const V = { hari: vHari, tiket: vTiket, posisi: vPosisi, jurnal: vJurnal, acuan: vAcuan };
const laman = () => (lengkap ? V : VR),
  lukisUtama = () => (lengkap ? gambarLampu() : rUtama());
function gambar() {
  const f = document.activeElement,
    q =
      f && f.id
        ? '#' + CSS.escape(f.id)
        : f?.dataset?.a
          ? `[data-a="${f.dataset.a}"]` +
            ['v', 'i', 'id']
              .filter(k => f.dataset[k] != null)
              .map(k => `[data-${k}="${CSS.escape(f.dataset[k])}"]`)
              .join('')
          : null,
    d = f && $('#lembar').contains(f);
  lukisUtama();
  laman()[kini_]();
  detik();
  if (q && !d && !f.isConnected)
    $('#v-' + kini_)
      .querySelector(q)
      ?.focus({ preventScroll: true });
}
const alamat = v => {
  let [a, b] = v.split(/[/-]/);
  if (!laman()[a]) [a, b] = ((lengkap ? KE_LENGKAP : KE_RINGKAS)[a] || 'hari').split('-');
  return '#' + a + (b && b !== { jurnal: 'ringkas', beli: '1' }[a] ? '-' + b : '');
};
let hashKini = '';
const gantiHash = h => {
  history.replaceState(null, '', h);
  hashKini = location.hash;
};
let jedaKlik = 0; // ketukan ganda tidak boleh ikut menekan tombol di layar berikutnya
function pergi(v) {
  const h = alamat(v);
  if (!lengkap) jedaKlik = performance.now() + 300;
  if (location.hash !== h) location.hash = h;
  tampil();
}
function tampil() {
  if (lengkap && location.hash === '#tergoda') {
    gantiHash('#hari');
    tampil();
    return T.godaan();
  }
  const h = alamat(location.hash.slice(1) || 'hari');
  if (location.hash && location.hash !== h) gantiHash(h);
  hashKini = location.hash;
  const [v, b] = h.slice(1).split('-');
  if (v === 'jurnal') sub.jurnal = JT.some(x => x[0] === b) ? b : 'ringkas';
  if (v === 'acuan') sub.acuan = AT.some(x => x[0] === b) ? b : '';
  if (v === 'beli') sub.beli = +b || 1;
  kini_ = v;
  document.body.classList.toggle('ringkas', !lengkap);
  document.body.dataset.h = v;
  document.querySelectorAll('.v').forEach(x => {
    x.hidden = x.id !== 'v-' + v;
    if (x.hidden) x.querySelector('.isi').innerHTML = '';
  }); // isi halaman lain dibuang supaya tidak ada id kembar
  document.querySelectorAll('.menu a').forEach(x => (x.getAttribute('href') === '#' + v ? x.setAttribute('aria-current', 'page') : x.removeAttribute('aria-current')));
  gambar();
  scrollTo(0, 0);
}
let menit = '';
function detik() {
  let hbs = false;
  const ketik = () => document.activeElement?.matches('input,textarea,select');
  document.querySelectorAll('[data-sampai]').forEach(x => {
    x.textContent = sisa(+x.dataset.sampai);
    if (+x.dataset.sampai <= jamKini() && !x.dataset.habis) {
      x.dataset.habis = 1;
      hbs = true;
      x.closest('.kotak')?.querySelector('[data-a=konfirmasi]')?.removeAttribute('disabled');
    }
  });
  if (hbs) {
    if ($('#g-kode') && S.aktif && S.aktif.selesai <= jamKini()) T.godaan();
    if (!ketik()) laman()[kini_]();
  }
  const k = kini(),
    m = k.d + fase(k);
  if (m !== menit && (lengkap || !ketik())) {
    menit = m;
    if (segarkan()) simpan(true);
    lukisUtama();
    if (!ketik()) laman()[kini_]();
  }
}
const gagal = x => {
  console.error(x);
  tutup();
  gambar();
  roti('Ada yang berubah di perangkat lain. Coba ulangi.');
};
document.addEventListener('click', x => {
  const b = x.target.closest('[data-a]');
  if (!b || b.disabled || performance.now() < jedaKlik) return;
  try {
    T[b.dataset.a]?.(b.dataset, b)?.catch?.(gagal);
  } catch (y) {
    gagal(y);
  }
});
document.addEventListener('focusout', () =>
  setTimeout(() => {
    if (tertunda && !mengetik()) {
      tertunda = false;
      gambar();
    }
  })
);
document.addEventListener('input', x => {
  const t = x.target,
    d = t.dataset;
  if (d.d) {
    (S.draf.t ??= {})[d.d] = t.value;
    tulis();
    hidupTiket();
  } else if (d.k) {
    (S.draf.k ??= {})[d.k] = t.value;
    tulis();
    hidupHitung();
  } else if (d.r) {
    (S.draf.r ??= {})[d.r] = t.value;
    tulis();
  } else if (d.g && S.aktif) {
    S.aktif[d.g] = d.g === 'kode' ? t.value.trim().toUpperCase() : bacaRp(t.value);
    simpan();
  }
});
document.addEventListener('change', x => {
  const t = x.target,
    d = t.dataset;
  if (d.sy != null) {
    (S.draf.sy ??= {})[d.sy] = t.checked;
    tulis();
    hidupTiket();
  } else if ('etik' in d) {
    S.draf.etik = t.checked;
    tulis();
    hidupTiket();
  } else if (d.harga) {
    isiHarga(cari('posisi', d.harga), bacaRp(t.value));
    gb();
  } else if (t.id === 's-sebab') T._sebab();
});
document.addEventListener('keydown', x => {
  if (x.key === 'Enter' && x.target.matches('main [data-isian] input')) {
    x.preventDefault();
    x.target.closest('[data-isian]').querySelector('[data-a]')?.click();
  } else if (x.key === 'Enter' && x.target.matches('#lembar input:not([type=checkbox])')) {
    x.preventDefault();
    $('#lembar .utama')?.click();
  }
});
$('#lembar').addEventListener('click', x => {
  if (x.target === x.currentTarget) tutup();
});
$('#lembar').addEventListener('close', x => {
  if (!x.target.open) x.target.innerHTML = '';
});
addEventListener('hashchange', () => {
  if (location.hash !== hashKini) tampil();
});
let lb = 0;
addEventListener('resize', () => {
  if (innerWidth !== lb) {
    lb = innerWidth;
    gPasar();
    gKum();
  }
});
addEventListener('storage', x => {
  if (x.key === KUNCI && x.newValue)
    try {
      S = periksaCadangan(JSON.parse(x.newValue));
      pasangCermin();
      gambarNanti();
    } catch {}
  if (x.key === KUNCI_SK && !x.newValue) {
    SK = rahasia = null;
    gambarNanti();
  }
});

// ---------- Versi ringkas: satu layar, satu hal, tanpa istilah ----------
// Memakai catatan dan hitungan yang sama dengan versi lengkap. Pilihan tampilannya disimpan per perangkat.
const KUNCI_TAMPIL = 'acuan-saham-tampilan';
let lengkap = false;
try {
  lengkap = localStorage.getItem(KUNCI_TAMPIL) === 'lengkap';
} catch {}
const KE_RINGKAS = { tiket: 'beli', posisi: 'saham', jurnal: 'hasil', acuan: 'atur', tergoda: 'beli' };
const KE_LENGKAP = { beli: 'tiket', saham: 'posisi', hasil: 'jurnal', atur: 'acuan-data' };

// Angka "dari 100": saham dengan transaksi di atas Rp10 miliar sehari, Februari 2025 sampai 23 Desember 2026.
// Dibeli besok paginya, dijual saat turun 8% atau setelah 10 hari bursa, setelah biaya.
const PELUANG = { lolos: 37, asal: 31, ritelBeli: 32, pasarTurun: 28, jatuh: 24, terbang: 21 };
const ALASAN = [
  ['Takut ketinggalan', 'Harganya lagi naik'],
  ['Ikut orang atau grup', 'Ada yang bilang bagus'],
  ['Merasa sudah murah', 'Harganya sudah jatuh, jadi murah'],
  ['Balas kerugian', 'Mau menutup kerugian'],
  ['Menambah yang rugi', 'Menambah saham yang lagi rugi'],
  ['Bosan', 'Cuma ingin transaksi'],
  ['', 'Sudah saya rencanakan dari kemarin']
];
const dari100 = (n, apa) => ({ n, teks: `Dari 100 pembelian ${apa}, hanya ${n} yang untung.` });
const TOLAK = {
  'Takut ketinggalan': ['Yang sudah terbang biasanya sudah terlambat.', dari100(PELUANG.terbang, 'saham yang baru naik 10%')],
  'Ikut orang atau grup': ['Kalau rugi, yang menanggung Anda, bukan yang bilang.', dari100(PELUANG.asal, 'asal pilih')],
  'Merasa sudah murah': ['Yang sudah jatuh masih bisa jatuh lagi.', dari100(PELUANG.jatuh, 'saham yang baru jatuh 20%')],
  'Balas kerugian': ['Kerugian tadi tidak bisa ditutup dengan buru-buru.', { teks: 'Habis rugi, trader profesional pun cenderung mengambil risiko lebih besar.' }],
  'Menambah yang rugi': [
    'Kalau turun lagi, ruginya ikut membesar.',
    { teks: 'Di 10% kasus terburuk, yang dijual sesuai batas rugi 15%. Yang ditambah lalu ditahan rugi 78% dari uang awalnya.' }
  ],
  Bosan: ['Tidak membeli juga keputusan.', { teks: 'Sekali beli lalu jual sudah makan biaya sekitar 1,3%, untung ataupun rugi.' }]
};
const YA = [
  ['ya', 'Ya'],
  ['tidak', 'Tidak'],
  ['tt', 'Tidak tahu']
];
const TANYA = [
  {
    f: 'ramai',
    j: 'Sahamnya ramai?',
    t: 'Ramai kalau nilai transaksinya di atas Rp10 miliar sehari. Di aplikasi sekuritas biasanya ditulis “value”.',
    p: YA,
    tidak: ['Sahamnya sepi.', { teks: 'Saham sepi susah dijual saat harganya turun.' }]
  },
  {
    f: 'naik',
    j: 'Sebulan ini harganya naik?',
    t: 'Buka grafiknya, pilih 1 bulan.',
    p: YA,
    tidak: ['Harganya sedang turun.', { teks: 'Saham yang lebih murah dari sebulan lalu rata-rata rugi 1% dalam 2 minggu, walau pasarnya sedang naik.' }]
  },
  {
    f: 'ritel',
    j: 'XL dan YP sedang menjual?',
    t: 'Dua kode broker ini banyak dipakai investor kecil. Buka Broker Summary, atur ke 2 minggu terakhir.',
    c: 'Kalau keduanya beda sisi, ikuti yang angkanya lebih besar.',
    p: [
      ['ya', 'Ya, ada di sisi jual'],
      ['tidak', 'Tidak, ada di sisi beli'],
      ['tt', 'Tidak tahu']
    ],
    tidak: ['Investor kecil sedang ramai membeli.', dari100(PELUANG.ritelBeli, 'saat mereka ramai membeli')]
  }
];
const AKHIR = TANYA.length + 3; // langkah terakhir: jawabannya

const masa = () => (S.aturan.tahan === 10 ? '2 minggu' : `${S.aturan.tahan} hari bursa`);
const batasUang = () => (S.aturan.modal * S.aturan.porsi) / 100;
const harinya = d => {
  const t = kini().d;
  return d === t ? 'hari ini' : d === geser(t, 1) ? 'besok' : d === geser(t, -1) ? 'kemarin' : `${hari(d)}, ${tgl(d)}`;
};
const paginya = d => {
  const t = kini().d;
  return d === t ? 'pagi ini' : d === geser(t, 1) ? 'besok pagi' : `${hari(d)} pagi, ${tgl(d)}`;
};
const saatJual = () => ({ buka: 'sekarang', pagi: 'pagi ini' })[fase()] || paginya(berikut(kini().d));
const untukBeli = () => berikut(kini().d); // pikir hari ini, beli di hari bursa berikutnya
const basiLama = p => p.basi && lama(p.akhir, tutupAkhir()) > 5; // angka terakhirnya sudah lebih dari seminggu
const pasarTurun = p => S.aturan.pasar && p.mode === 'kas' && !basiLama(p);
const SEBAB_JUAL = {
  'Kena stop loss': 'Harganya sudah menyentuh batas jual.',
  'Sudah hari terakhir': 'Waktunya sudah habis, sesuai rencana.',
  'Pindah mode pasar': 'Keadaan pasarnya sudah berubah.'
};
const tungguIhsg = p => `Tunggu IHSG ditutup di atas ${n0(Math.ceil(ambang(p)))}. Terakhir ${n0(p.i)}, ${harinya(p.akhir)}.`;

// ---------- Potongan tampilan ----------
const satu = (aksi, label, i, x = '', tombol = 'Simpan') =>
  `<div class="satu" data-isian>${label ? `<label for="${i}">${label}</label>` : ''}<div><input id="${i}" autocomplete="off" ${x}>${tb(aksi, tombol, 'utama')}</div></div>`;
const formModal = () =>
  satu('rModal', 'Uang khusus saham, Rp', 'r-modal', `inputmode="numeric" placeholder="10.000.000" value="${S.aturan.modal > 0 ? n0(S.aturan.modal) : ''}"`);
function formIhsg(p = pasar()) {
  const d = p.perlu[0],
    cari_ = `https://www.google.com/search?q=${encodeURIComponent(`IHSG ditutup ${+d.slice(8)} ${BULAN[+d.slice(5, 7) - 1]} ${d.slice(0, 4)}`)}`;
  return `<div class="satu" data-isian><label for="r-ihsg">IHSG ${harinya(d)} ditutup di berapa?</label><div><input id="r-ihsg" data-hari="${d}" inputmode="decimal" autocomplete="off" placeholder="${n1(p.i)}">${tb('rIhsg', 'Simpan', 'utama')}</div><p><a href="${cari_}" target="_blank" rel="noopener">Cari angkanya</a>${tb('rLibur', 'Bursa libur hari itu', 'tautan', `data-d="${d}"`)}</p></div>`;
}
const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
// 100 pembelian: bulatan penuh untung, lingkaran kosong rugi
const titik = n =>
  `<svg class="titik" viewBox="0 0 400 100" role="img" aria-label="${n} untung, ${100 - n} rugi">${Array.from({ length: 100 }, (_, i) => `<circle cx="${(i % 20) * 20 + 10}" cy="${Math.floor(i / 20) * 20 + 10}" r="${i < n ? 7 : 5.8}" class="${i < n ? 'u' : 'r'}"/>`).join('')}</svg>`;
const faktanya = f => (f ? `<div class="fakta">${f.n ? titik(f.n) : ''}<p>${e(f.teks)}</p></div>` : '');

// ---------- Satu hal yang paling penting saat ini ----------
function utama() {
  const a = S.aturan,
    t = kini().d,
    p = pasar(),
    k = kunci()[0],
    angka = p.perlu.length > 1 ? `Isi ${p.perlu.length} angka dulu` : 'Isi satu angka dulu';
  if (!(a.modal > 0)) return { w: 'kuning', j: 'Berapa uang Anda untuk saham?', t: 'Pakai uang yang kalau berkurang tidak mengganggu kebutuhan.', isi: formModal() };
  const jual = S.posisi.find(x => arahan(x).jual);
  if (jual)
    return {
      w: 'merah',
      j: `Jual ${jual.kode} ${saatJual()}`,
      t: SEBAB_JUAL[arahan(jual).sebab] || '',
      isi: tb('jual', 'Sudah saya jual', 'utama', `data-id="${jual.id}"`)
    };
  if (k) return { w: 'merah', j: 'Istirahat dulu', t: `${k.polos} Boleh beli lagi ${harinya(k.sampai)}.` };
  if (siapHari()?.length >= 2) return { w: 'merah', j: 'Istirahat dulu', t: 'Hari ini Anda sedang tidak siap mengambil keputusan. Boleh beli lagi besok.' };
  const R = S.tiket.filter(x => x.st === 'setuju').sort((x, y) => (x.untuk < y.untuk ? -1 : 1)),
    ini = R.find(x => x.untuk === t),
    nanti = R.find(x => x.untuk > t);
  if (ini) {
    const id_ = `data-id="${ini.id}"`;
    if (pasarTurun(p))
      return {
        w: 'merah',
        j: `Jangan jadi beli ${ini.kode}`,
        t: 'Sejak rencananya dibuat, pasarnya turun.',
        isi: tb('batalTiket', 'Oke, batalkan', 'utama', id_) + tb('dibeli', 'Sudah telanjur dibeli', 'samar', id_)
      };
    if (a.pasar && p.basi) return { w: 'kuning', j: angka, t: `Supaya tahu ${ini.kode} masih boleh dibeli hari ini.`, isi: formIhsg(p) };
    return {
      w: 'hijau',
      j: `Hari ini beli ${ini.kode}`,
      t: `Paling banyak ${n0(ini.lot)} lot, di harga sekitar ${n0(ini.harga)}. Kalau sudah melonjak, lewati saja.`,
      isi: tb('dibeli', 'Sudah saya beli', 'utama', id_) + tb('batalTiket', 'Tidak jadi', 'samar', id_)
    };
  }
  if (nanti)
    return {
      w: 'hijau',
      j: `Beli ${nanti.kode} ${paginya(nanti.untuk)}`,
      t: `Paling banyak ${n0(nanti.lot)} lot. Sekarang tidak perlu melakukan apa-apa.`,
      isi: tb('batalTiket', 'Tidak jadi', 'samar', `data-id="${nanti.id}"`)
    };
  if (pasarTurun(p))
    return {
      w: 'merah',
      j: 'Jangan beli dulu',
      t: `Pasar saham sedang turun. Dari 100 pembelian di saat seperti ini, hanya ${PELUANG.pasarTurun} yang untung.`,
      al: tungguIhsg(p),
      isi: p.basi ? tb('rBukaIhsg', `Isi IHSG ${harinya(p.perlu[0])}`, 'samar') : ''
    };
  if (a.pasar && p.basi) return { w: 'kuning', j: angka, t: 'Supaya kelihatan pasarnya sedang naik atau turun.', isi: formIhsg(p) };
  if (slot() >= a.maks) return { w: 'merah', j: 'Saham Anda sudah cukup', t: `Sudah ${slot()} saham. Jual satu dulu sebelum membeli yang baru.` };
  return { w: 'hijau', j: 'Boleh beli', t: `${p.mode === 'kas' ? '' : 'Pasar sedang membaik. '}Pilih sahamnya hari ini, belinya besok.` };
}
function rUtama() {
  const L = utama(),
    di = kini_ === 'hari';
  $('#palang').className = 'palang w-' + L.w;
  $('#ps').textContent = `${hari(kini().d)}, ${tgl(kini().d)}`;
  $('#pj').textContent = L.j;
  $('#pt').textContent = L.t;
  $('#pa').innerHTML = L.al ? `<li>${e(L.al)}</li>` : '';
  $('#pf').innerHTML = di ? L.isi || '' : '';
  kepalaAtas(di ? '' : 'Kembali', 'rKembali', di ? 'Pengaturan' : '', 'atur');
  warnaLampu(L.w);
}

// ---------- Halaman depan ----------
const IKON = {
  beli: '<path d="M2 4h3l2.600 11.500h10.600L20.500 8H6"/><circle cx="9" cy="20" r="1.600"/><circle cx="17" cy="20" r="1.600"/>',
  saham: '<path d="M7 3v4M7 15v6M5 7h4v8H5zM17 3v7M17 17v4M15 10h4v7h-4z"/>',
  hasil: '<path d="M5 20v-8M12 20V4M19 20v-6M2.500 20h19"/>'
};
const rpBulat = n => rp(n >= 10000 ? Math.round(n / 1000) * 1000 : n);
const besar = (v, judul, ket, c = '') =>
  `<button type="button" class="besar ${c}" data-a="ke" data-v="${v}"><svg viewBox="0 0 24 24" aria-hidden="true">${IKON[v]}</svg><span><b>${judul}</b>${ket}</span></button>`;
function rHari() {
  const P = S.posisi,
    perlu = P.filter(p => arahan(p).jual || arahan(p).cek).length,
    cek = P.filter(p => perluHarga(p) && !p.pasang).length,
    im = S.jurnal.filter(j => j.impuls),
    rugi = im.reduce((x, j) => x + j.laba, 0),
    baru = !(S.aturan.modal > 0),
    kartu = [],
    susulan = [];
  for (const x of S.tiket.filter(x => x.st === 'hangus' && x.sah))
    kartu.push(
      `<div class="kotak"><h2>Jadi beli ${e(x.kode)}?</h2><p>Rencananya ${harinya(x.untuk)}.</p><div class="deret">${tb('dibeli', 'Ya, sudah dibeli', 'utama', `data-id="${x.id}"`)}${tb('hapusTiket', 'Tidak jadi', '', `data-id="${x.id}"`)}</div></div>`
    );
  for (const x of S.tiket.filter(x => x.st === 'jeda'))
    kartu.push(
      `<div class="kotak"><h2>Tiket ${e(x.kode)} belum dikonfirmasi</h2><p>Dibuat di versi lengkap. Lanjutkan di sana.</p>${tb('rTampilan', 'Buka versi lengkap', 'utama')}</div>`
    );
  const g = S.godaan.find(g => g.hasil === 'ditahan' && g.harga && !g.nanti && maju(g.d, 10) <= tutupAkhir());
  if (g)
    susulan.push(
      `<div class="kotak"><h2>Harga ${e(g.kode || 'saham itu')} sekarang berapa?</h2><p>${tgl(g.d)} Anda menahan diri di harga ${n0(g.harga)}. Lihat hasilnya kalau dulu jadi beli.</p>${satu('rNasib', '', 'r-nasib', `data-id="${g.id}" inputmode="decimal" aria-label="Harga sekarang"`, 'Lihat')}</div>`
    );
  if (SK?.jenis && SK.jenis !== 'jaringan')
    kartu.push(`<div class="kotak"><h2>HP dan laptop tidak tersambung</h2><p>${e(SK.galat)}</p>${tb('ke', 'Perbaiki', 'utama', 'data-v="atur"')}</div>`);
  if (!bisa) kartu.push('<div class="kotak"><h2>Catatan tidak tersimpan</h2><p>Browser ini menolak menyimpan. Buka di Chrome atau Safari biasa.</p></div>');
  $('#h-hari').innerHTML = `${kartu.join('')}
  ${baru ? '' : `<div class="tiga">${besar('beli', 'Mau beli saham', 'Tanya dulu di sini', 'utama')}${besar('saham', 'Saham saya', !P.length ? 'Belum ada' : perlu ? `${perlu} saham perlu diputuskan` : cek ? `Cek harga ${cek} saham` : `${P.length} saham, biarkan saja`)}${besar('hasil', 'Hasil saya', im.length ? `${rugi < 0 ? 'Rugi' : 'Untung'} ${rp(Math.abs(rugi))} ${rugi < 0 ? 'karena' : 'walau'} <span class="utuh">terburu-buru</span>` : S.jurnal.length ? `${S.jurnal.length} transaksi` : 'Belum ada catatan')}</div>`}
  ${susulan.join('')}
  <section><h2>${baru ? 'Cara kerjanya' : 'Tiga aturannya'}</h2><ol class="aturan3"><li><span><b>Pikir hari ini, beli besok.</b> Kalau besok masih yakin, baru beli.</span></li><li><span><b>Sedikit-sedikit.</b> ${baru ? 'Uangnya dibagi, tidak ditaruh di satu saham.' : `Paling banyak ${rp(batasUang())} untuk satu saham.`}</span></li><li><span><b>Ada batas jualnya.</b> Jual kalau turun ${an(S.aturan.stop)}%, atau setelah ${masa()}.</span></li></ol></section>
  ${!baru && !SK && !S.tanpaSk && !S.cadang && S.jurnal.length + P.length >= 3 ? `<div class="kotak"><h2>Catatan ini hanya ada di sini</h2><p>Simpan salinannya supaya tidak hilang.</p>${tb('ke', 'Amankan catatan', '', 'data-v="atur"')}</div>` : ''}
  <p class="kaki">${baru ? tb('ke', DI_CLAUDE ? 'Saya punya salinan catatan' : 'Ambil catatan yang sudah ada', 'tautan', 'data-v="atur"') : ''}${tb('rTampilan', 'Buka versi lengkap', 'tautan')}</p>`;
}

// ---------- Mau beli ----------
// Jawaban untuk satu calon pembelian, atau langkah berikutnya kalau pertanyaannya belum selesai
function jawaban(r) {
  const a = S.aturan,
    k = kunci()[0],
    p = pasar(),
    jangan = (teks, fakta) => ({ w: 'merah', j: 'Jangan dulu', teks, fakta }),
    f = teks => ({ teks });
  if (r.k) return { ...jangan(...TOLAK[r.k]), lagi: true };
  if (k) return jangan(k.polos, f(`Boleh beli lagi ${harinya(k.sampai)}.`));
  if (S.posisi.some(x => x.kode === r.kode)) return jangan(`${r.kode} sudah Anda punya.`, f('Jangan ditambah, supaya uangnya tidak bertumpu di satu saham.'));
  if (S.tiket.some(x => x.kode === r.kode && x.st === 'setuju')) return jangan(`Rencana beli ${r.kode} sudah ada.`);
  if (slot() >= a.maks) return jangan(`Saham Anda sudah ${slot()}.`, f('Jual satu dulu sebelum membeli yang baru.'));
  if (kuota(untukBeli()) >= a.beli)
    return jangan(`Sudah ada ${kuota(untukBeli())} rencana beli untuk ${harinya(untukBeli())}.`, f('Kalau terlalu banyak sekaligus, susah diawasi.'));
  if (pasarTurun(p)) return { ...jangan('Pasar saham sedang turun.', dari100(PELUANG.pasarTurun, 'di saat seperti ini')), tunggu: tungguIhsg(p) };
  if (r.harga < 60) return jangan('Harganya terlalu rendah.', f('Di bawah Rp60, naik turun satu dua rupiah saja sudah besar persennya.'));
  const i = TANYA.findIndex(q => r[q.f] !== 'ya'),
    q = TANYA[i];
  if (q) return !r[q.f] ? { langkah: i + 3 } : r[q.f] === 'tidak' ? jangan(...q.tidak) : { w: 'kuning', j: 'Cek dulu', teks: q.t, lagiKe: i + 3 };
  if (a.pasar && p.basi) return { isiIhsg: true };
  const st = stopDari(r.harga),
    u = ukuran(r.harga, st),
    untuk = untukBeli();
  if (!u || u.lot < 1)
    return jangan(`Satu lot ${r.kode} butuh ${rp(nilaiBeli(r.harga, 1))}.`, f(`Batas Anda ${rp(batasUang())} untuk satu saham. Cari yang harganya lebih murah.`));
  return { ok: true, st, lot: u.lot, uang: nilaiBeli(r.harga, u.lot), rugi: nilaiBeli(r.harga, u.lot) - nilaiJual(st, u.lot), untuk, batas: maju(untuk, a.tahan) };
}
const langkah = r => (!r.kode ? 1 : r.k == null ? 2 : jawaban(r).langkah || AKHIR);
const asalnya = r => {
  const i = TANYA.findIndex(q => r[q.f] !== 'ya');
  return r.k || !r.ramai ? 2 : i < 0 ? AKHIR - 1 : i + 3;
}; // pertanyaan terakhir sebelum jawabannya
const jawab_ = w => `<div class="jawab w-${w.w}"><h2>${w.j}</h2>${w.teks ? `<p>${e(w.teks)}</p>` : ''}</div>`;
function rBeli() {
  if (S.draf.r?.d && S.draf.r.d !== kini().d) {
    delete S.draf.r;
    tulis();
  } // draf kemarin tidak dipakai lagi
  const r = S.draf.r || {},
    n = Math.min(sub.beli || 1, langkah(r)),
    el = $('#h-beli'),
    nomor = `<p class="nomor">Pertanyaan ${n} dari ${AKHIR - 1}</p>`;
  if (n !== sub.beli) {
    sub.beli = n;
    gantiHash(n > 1 ? '#beli-' + n : '#beli');
  }
  if (n === 1) {
    el.innerHTML = `<section class="tanya" data-isian>${nomor}<h2>Saham apa yang mau dibeli?</h2>${isian('r-kode', 'Kode saham', r.tk ?? r.kode ?? '', 'data-r="tk" maxlength="4" autocapitalize="characters" spellcheck="false" placeholder="BBCA"')}${isian('r-harga', 'Harganya sekarang, Rp', r.th ?? (r.harga ? n0(r.harga) : ''), 'data-r="th" inputmode="decimal" placeholder="6.750"')}${tb('rSaham', 'Lanjut', 'utama')}</section>`;
    return;
  }
  if (n === 2) {
    el.innerHTML = `<section class="tanya">${nomor}<h2>Kenapa mau beli ${e(r.kode)}?</h2><p>Pilih yang paling jujur. Tidak ada yang melihat selain Anda.</p><div class="pilihan">${ALASAN.map(([v, t]) => tb('rKenapa', t, '', `data-v="${e(v)}" aria-pressed="${r.k === v}"`)).join('')}</div></section>`;
    return;
  }
  if (n < AKHIR) {
    const q = TANYA[n - 3];
    el.innerHTML = `<section class="tanya">${nomor}<h2>${q.j}</h2><p>${q.t}</p><div class="pilihan">${q.p.map(([v, t]) => tb('rJawab', t, '', `data-i="${q.f}" data-v="${v}" aria-pressed="${r[q.f] === v}"`)).join('')}</div>${q.c ? `<p class="redup">${q.c}</p>` : ''}</section>`;
    return;
  }
  const j = jawaban(r);
  if (j.isiIhsg) el.innerHTML = `<section class="tanya"><h2>Satu lagi</h2><p>Supaya kelihatan pasarnya sedang naik atau turun.</p>${formIhsg()}</section>`;
  else if (j.ok)
    el.innerHTML = `<section class="tanya">${jawab_({ w: 'hijau', j: `Boleh, tapi belinya ${paginya(j.untuk)}` })}
    <div><div class="baris"><span>Beli paling banyak</span><b>${n0(j.lot)} lot, ${rpBulat(j.uang)}</b></div><div class="baris"><span>Jual kalau turun ke</span><b>${n0(j.st)}</b></div><div class="baris"><span>Jual paling lambat</span><b>${hari(j.batas)}, ${tgl(j.batas)}</b></div><div class="baris"><span>Kalau salah, rugi sekitar</span><b>${rpBulat(j.rugi)}</b></div></div>
    <div class="deret">${tb('rSimpan', 'Simpan rencana', 'jadi')}${tb('rUlang', 'Tidak jadi')}</div>
    ${faktanya({ n: PELUANG.lolos, teks: `Boleh bukan berarti pasti untung. Dari 100 pembelian seperti ini, ${PELUANG.lolos} untung rata-rata 13% dan ${100 - PELUANG.lolos} rugi rata-rata 7%. Hasil akhirnya tipis, jadi batas jualnya harus dipatuhi.` })}
    <p class="kecil redup">Jangan dibeli kalau alasannya kabar yang belum diumumkan perusahaan, atau kalau dilarang aturan kantor.</p></section>`;
  else
    el.innerHTML = `<section class="tanya">${jawab_(j)}${faktanya(j.fakta)}${j.tunggu ? `<p>${e(j.tunggu)}</p>` : ''}${j.lagi ? '<p>Kalau besok masih yakin, tanya lagi di sini.</p>' : ''}
    ${j.lagiKe ? tb('ke', 'Sudah saya cek', 'utama lebar', `data-v="beli/${j.lagiKe}"`) + tb('rUlang', 'Tidak jadi beli', 'lebar') : tb('rTahan', 'Oke, tidak jadi beli', 'jadi lebar')}
    <p class="kaki">${tb('langgar', 'Saya sudah telanjur beli', 'tautan')}</p></section>`;
}

// ---------- Saham saya ----------
function rSaham() {
  const nilai = p => {
      const r = arahan(p);
      return r.jual ? 0 : r.cek ? 1 : perluHarga(p) && !p.pasang ? 2 : 3;
    },
    P = [...S.posisi].sort((a, b) => nilai(a) - nilai(b) || (a.batas < b.batas ? -1 : 1));
  $('#h-saham').innerHTML =
    `<div><h2 class="judul">${P.length ? 'Saham saya' : 'Belum ada saham'}</h2>${P.length ? '' : '<p>Kalau sekarang sudah punya saham, catat dulu supaya ada batas jualnya.</p>'}</div>
  ${P.map(p => {
    const r = arahan(p),
      b = batasJual(p),
      v = nilai(p),
      i = `data-id="${p.id}"`,
      un = p.akhir ? (nilaiJual(p.akhir, p.lot) / nilaiBeli(p.harga, p.lot) - 1) * 100 : null;
    return `<div class="kotak saham"><div class="atasnya"><h2>${e(p.kode)}</h2><span class="tanda w-${['merah', 'kuning', 'kuning', 'hijau'][v]}">${[`Jual ${saatJual()}`, 'Putuskan lagi', 'Cek harganya', 'Biarkan'][v]}</span></div>
    <p>${v === 0 ? SEBAB_JUAL[r.sebab] || '' : v === 1 ? 'Waktunya sudah habis. Kalau belum punya, apakah hari ini Anda akan membelinya? Kalau tidak, jual.' : `Jual kalau turun ke <b>${n0(b)}</b>. ${p.mode === 'sehat' || p.lama ? 'Putuskan lagi' : 'Paling lambat dijual'} <b>${hari(p.batas)}, ${tgl(p.batas)}</b>.`}</p>
    <p class="redup">${n0(p.lot)} lot, beli di ${n0(p.harga)}.${un == null ? '' : ` Terakhir ${n0(p.akhir)}, <span class="${un < 0 ? 'buruk' : 'baik'}">${un < 0 ? 'rugi' : 'untung'} ${pc(Math.abs(un))}</span>.`}</p>
    <div class="deret">${v === 0 ? '' : v === 1 ? tb('perpanjang', `Tahan ${masa()} lagi`, '', i) : tb('rCek', 'Cek harga', v === 2 ? 'utama' : '', i)}${tb('jual', 'Sudah saya jual', v < 2 ? 'utama' : '', i)}</div>
    ${p.pasang || v < 2 ? '' : `<details><summary>Biar terjual sendiri kalau turun</summary><p>Di aplikasi sekuritas, cari pesanan otomatis. Namanya biasanya stop loss atau auto order. Isi: jual ${n0(p.lot)} lot kalau harganya turun ke ${n0(b)}.</p>${tb('pasang', 'Sudah saya pasang', '', i)}</details>`}</div>`;
  }).join('')}
  <div class="deret">${tb('punya', 'Catat saham yang sudah saya punya', P.length ? '' : 'utama')}</div>`;
}

// ---------- Hasil saya ----------
const namaAlasan = k => (k && ALASAN.find(x => x[0] === k)?.[1]) || k || 'Terburu-buru';
function rHasil() {
  const J = S.jurnal,
    q = statistik(),
    im = q.impuls,
    re = q.rencana,
    mx = Math.max(1, Math.abs(im.laba), Math.abs(re.laba)),
    T_ = S.godaan.filter(g => g.hasil === 'ditahan'),
    dicek = T_.filter(g => g.harga && g.nanti),
    selamat = dicek.filter(g => nilaiJual(g.nanti, 1) < nilaiBeli(g.harga, 1)).length;
  const kali = x => {
      const r = x.n - Math.round((x.menang / 100) * x.n);
      return `${x.n} kali, ${!r ? 'semuanya untung' : r === x.n ? 'semuanya rugi' : `${r} rugi`}`;
    },
    warna = v => (v < 0 ? 'buruk' : 'baik');
  const batang = (n, x, c) =>
    !x.n
      ? `<div class="batang"><div><span>${n}</span><span class="redup">Belum ada</span></div></div>`
      : `<div class="batang"><div><span>${n}</span><b class="${warna(x.laba)}">${rpt(x.laba)}</b></div><i class="${c}" style="width:${Math.max(1.5, (Math.abs(x.laba) / mx) * 100)}%"></i><span class="kecil redup">${kali(x)}</span></div>`;
  $('#h-hasil').innerHTML =
    `${J.length ? `<div><h2 class="judul">${im.n ? `<span class="${warna(im.laba)}">${im.laba < 0 ? 'Rugi' : 'Untung'} ${rp(Math.abs(im.laba))}</span> ${im.laba < 0 ? 'karena' : 'walau'} <span class="utuh">terburu-buru</span>` : 'Belum ada yang <span class="utuh">terburu-buru</span>'}</h2></div><div class="grafik">${batang('Yang terburu-buru', im, 'buru')}${batang('Yang direncanakan', re, 'rencana')}</div>${q.pemicu.length && q.pemicu[0].laba < 0 ? `<p>Alasan paling mahal: <b>${e(namaAlasan(q.pemicu[0].k).toLowerCase())}</b>, ${rpt(q.pemicu[0].laba)}.</p>` : ''}` : '<div><h2 class="judul">Belum ada catatan</h2><p>Mulai dari 5 sampai 10 transaksi terakhir, terutama yang rugi. Dari situ kelihatan kebiasaan mana yang paling mahal.</p></div>'}
  ${T_.length ? `<div class="kotak"><h2>${T_.length} kali menahan diri</h2><p>${dicek.length ? `Dari ${dicek.length} yang sudah dicek, ${selamat} akan rugi kalau dulu jadi beli.` : 'Dua minggu setelahnya, Anda akan ditanya harganya. Dari situ kelihatan apakah menahan diri itu tepat.'}</p></div>` : ''}
  <div class="deret">${tb('lama', 'Catat transaksi yang sudah selesai', J.length ? '' : 'utama')}</div>
  ${
    J.length
      ? `<section><h2>Transaksi terakhir</h2>${[...J]
          .sort((x, y) => (x.jual < y.jual ? 1 : x.jual > y.jual ? -1 : y.w - x.w))
          .slice(0, 15)
          .map(j =>
            tb(
              'rRinci',
              `<span><b>${e(j.kode)}</b> <span class="redup">${tgl(j.jual)}</span><br><span class="kecil ${j.impuls ? 'buruk' : 'redup'}">${j.impuls ? e(namaAlasan(j.pemicu)) : 'Direncanakan'}</span></span><b class="${warna(j.laba)}">${rpt(j.laba)}</b>`,
              'baris',
              `data-id="${j.id}"`
            )
          )
          .join('')}</section>`
      : ''
  }`;
}

// ---------- Pengaturan ----------
function rAtur() {
  const a = S.aturan,
    m = a.modal,
    el = $('#h-atur'),
    buka = new Set([...el.querySelectorAll('details[open]')].map(x => x.id)),
    dt = (i, j, isi, b) => `<details id="${i}" ${b || buka.has(i) ? 'open' : ''}><summary>${j}</summary><div class="dalam">${isi}</div></details>`,
    br = (l, v) => `<div class="baris"><span>${l}</span><b>${v}</b></div>`;
  el.innerHTML = `<h2 class="judul">Pengaturan</h2>
  <div>${formModal()}${S.tunda?.nilai.modal ? `<p style="margin-top:8px">Mulai besok menjadi <b>${rp(S.tunda.nilai.modal)}</b>.</p>` : ''}</div>
  ${m > 0 ? `<div>${br('Paling banyak untuk satu saham', rp(batasUang()))}${br('Istirahat kalau rugi sehari', rp((m * a.hari) / 100))}${br('Istirahat kalau rugi seminggu', rp((m * a.minggu) / 100))}${br('Istirahat kalau rugi sebulan', rp((m * a.bulan) / 100))}</div>` : ''}
  <div class="lipat">${DI_CLAUDE ? '' : dt('dt-sk', 'Samakan HP dan laptop', bagianSinkron(), !!SK?.jenis && SK.jenis !== 'jaringan')}${DI_CLAUDE || dipasang() ? '' : dt('dt-pasang', 'Pasang di layar utama', `<div>${bagianPasang()}</div>`)}${dt('dt-simpan', 'Simpan salinan catatan', bagianCadang())}${dt('dt-ambil', DI_CLAUDE ? 'Ambil catatan dari salinan' : 'Ambil catatan dari salinan atau versi Claude', bagianPulih())}${dt('dt-henti', 'Istirahat dari beli saham', `<p>Selama istirahat, jawaban di sini selalu jangan beli, dan tidak bisa dibatalkan. Menjual tetap boleh.</p><div>${tb('kunciDiri', 'Pilih lamanya')}</div>`)}${dt('dt-angka', 'Angkanya dari mana?', '<p>Angka “dari 100 pembelian” dihitung dari semua saham BEI yang transaksinya di atas Rp10 miliar sehari, Februari 2025 sampai 23 Desember 2026. Dibeli besok paginya, dijual saat turun 8% atau setelah 10 hari bursa, sudah dipotong biaya.</p><p>Angka menambah saham rugi memakai data sejak April 2020. Soal trader profesional, dari penelitian Coval dan Shumway di bursa Chicago (2005).</p><p>Hasil dulu tidak menjamin hasil berikutnya.</p>')}${dt('dt-hapus', 'Hapus catatan', bagianHapus())}</div>
  <div class="deret">${tb('rTampilan', 'Buka versi lengkap')}</div><p class="kecil redup">Versi ${VERSI}. Riset pribadi, bukan rekomendasi beli atau jual.</p>`;
}
const VR = { hari: rHari, beli: rBeli, saham: rSaham, hasil: rHasil, atur: rAtur };

// ---------- Lembar isian dengan kata-kata sederhana ----------
const KODE = 'maxlength="4" autocapitalize="characters" spellcheck="false"';
const pilihAlasan = (i, l, kini__, teks = 'Kenapa dulu dibeli?') =>
  `<label for="${i}">${teks}<select id="${i}"><option value="-">Pilih satu</option>${l.map(([v, t]) => `<option value="${e(v)}" ${v === kini__ ? 'selected' : ''}>${t}</option>`).join('')}</select></label>`;
const LEMBAR = {
  dibeli: x =>
    lembar(
      `${e(x.kode)} dibeli di harga berapa?`,
      `<div class="kisi">${isian('b-harga', 'Harga beli', n0(x.harga))}${isian('b-lot', 'Berapa lot', n0(x.lot))}</div><input type="checkbox" id="b-pasang" hidden>${tb('simpanBeli', 'Simpan', 'utama lebar', `data-id="${x.id}"`)}`
    ),
  jual(p) {
    const r = arahan(p);
    lembar(
      `${e(p.kode)} dijual di harga berapa?`,
      `<div class="kisi">${isian('s-harga', 'Harga jual', p.akhir ? n0(p.akhir) : '')}${isian('s-lot', 'Berapa lot', n0(p.lot))}</div>${
        r.jual || r.cek
          ? `<input type="hidden" id="s-sebab" value="${e(r.sebab)}">`
          : `<label for="s-sebab">Belum waktunya dijual. Kenapa dijual?<select id="s-sebab"><option value="-">Pilih satu</option>${[
              ['Kena stop loss', 'Harganya sudah kena batas jual'],
              ['Butuh uang', 'Butuh uangnya'],
              ['Takut untungnya hilang', 'Takut untungnya hilang'],
              ['Panik karena turun', 'Takut turun lebih dalam'],
              ['Ikut orang atau grup', 'Ada yang menyuruh jual']
            ]
              .map(([v, t]) => `<option value="${v}">${t}</option>`)
              .join('')}</select></label>`
      }${tb('rSimpanJual', 'Simpan', 'utama lebar', `data-id="${p.id}"`)}`
    );
  },
  langgar: g =>
    lembar(
      'Catat pembeliannya',
      `<p>Tidak apa-apa. Yang penting sekarang ada batas jualnya.</p><div class="kisi">${isian('l-kode', 'Kode saham', g.kode || '', KODE)}${isian('l-harga', 'Harga beli', g.harga ? n0(g.harga) : '')}${isian('l-lot', 'Berapa lot')}</div>${pilihAlasan(
        'l-k',
        ALASAN.filter(x => x[0]),
        g.k,
        'Kenapa dibeli?'
      )}${tb('rSimpanLanggar', 'Simpan', 'utama lebar')}`
    ),
  punya: () =>
    lembar(
      'Saham yang sudah saya punya',
      `<div class="kisi medan">${isian('p-kode', 'Kode saham', '', KODE)}${isian('p-lot', 'Berapa lot')}${isian('p-harga', 'Dulu beli di harga')}${isian('p-kini', 'Harganya sekarang')}</div><input type="hidden" id="p-tgl"><input type="hidden" id="p-stop">${pilihAlasan('p-k', ALASAN)}${tb('rSimpanPunya', 'Simpan', 'utama lebar')}`
    ),
  lama: () =>
    lembar(
      'Transaksi yang sudah selesai',
      `<div class="kisi">${isian('o-kode', 'Kode saham', '', KODE)}<label for="o-tgl">Kapan dijual<input id="o-tgl" type="date" max="${kini().d}" value="${T._tglLama || geser(kini().d, -1)}"></label></div><fieldset><legend>Hasilnya</legend><div class="deret dua">${[
        ['-', 'Rugi'],
        ['+', 'Untung']
      ]
        .map(([v, t]) => `<button type="button" class="pilih" data-a="rTanda" data-v="${v}" aria-pressed="${v === (T._tanda || '-')}">${t}</button>`)
        .join(
          ''
        )}</div></fieldset>${isian('o-angka', 'Berapa rupiah')}<input type="hidden" id="o-laba">${pilihAlasan('o-k', ALASAN)}${tb('rSimpanLama', 'Simpan, lalu catat lagi', 'utama lebar')}`
    ),
  kunciDiri: () =>
    lembar(
      'Istirahat berapa lama?',
      `<p>Tidak bisa dibatalkan. Menjual tetap boleh.</p><div class="pilihan">${[
        [1, 'Sampai hari bursa berikutnya'],
        [7, 'Satu minggu'],
        [30, 'Satu bulan']
      ]
        .map(([n, l]) => tb('pasangKunci', l, '', `data-n="${n}"`))
        .join('')}</div>`
    )
};

// ---------- Tindakan ----------
const dipilih = i => {
  const v = $('#' + i).value;
  if (v !== '-') return true;
  roti('Pilih alasannya dulu.');
  return false;
};
Object.assign(T, {
  rTampilan() {
    lengkap = !lengkap;
    try {
      localStorage.setItem(KUNCI_TAMPIL, lengkap ? 'lengkap' : 'ringkas');
    } catch {}
    pergi(kini_);
  },
  rKembali() {
    pergi(kini_ === 'beli' && sub.beli > 1 ? `beli/${sub.beli < AKHIR ? sub.beli - 1 : asalnya(S.draf.r || {})}` : 'hari');
  },
  rModal() {
    const v = bacaRp($('#r-modal').value);
    if (!(v >= 100000)) return roti('Isi jumlah uangnya, minimal Rp100.000.');
    const nanti = ubahAturan({ modal: v });
    gb();
    roti(nanti ? 'Tersimpan. Berlaku mulai besok.' : 'Tersimpan.');
  },
  rBukaIhsg() {
    lembar('Angka IHSG', formIhsg());
  },
  rIhsg() {
    const x = $('#r-ihsg'),
      d = x.dataset.hari,
      v = bacaRp(x.value);
    if (!(v > 0)) return roti('Isi angkanya dulu.');
    const b = ihsgBeda(d, v);
    if (b) return roti(`Angkanya jauh dari ${n0(b[1])} pada ${tgl(b[0])}. Periksa lagi.`);
    S.ihsg = [...S.ihsg.filter(q => q[0] !== d), [d, v]].sort((a, c) => (a[0] < c[0] ? -1 : 1));
    tutup();
    gb();
    const n = pasar().perlu.length;
    roti(n ? `Tersimpan. Tinggal ${n} angka lagi.` : 'Tersimpan.');
  },
  rLibur(d) {
    if (!S.libur.includes(d.d)) S.libur.push(d.d);
    tutup();
    gb();
    roti(`${tgl(d.d)} dicatat libur.`);
  },
  rSaham() {
    const kode = $('#r-kode').value.trim().toUpperCase(),
      harga = bacaRp($('#r-harga').value);
    if (!/^[A-Z]{4}$/.test(kode)) return roti('Kode saham terdiri dari 4 huruf, misalnya BBCA.');
    if (!(harga > 0)) return roti('Isi harganya.');
    S.draf.r = { d: kini().d, kode, harga };
    tulis();
    pergi('beli/2');
  },
  rKenapa(d) {
    if (!S.draf.r) return pergi('beli');
    S.draf.r.k = d.v;
    tulis();
    pergi('beli/' + langkah(S.draf.r));
  },
  rJawab(d) {
    if (!S.draf.r) return pergi('beli');
    S.draf.r[d.i] = d.v;
    tulis();
    pergi('beli/' + langkah(S.draf.r));
  },
  rUlang() {
    delete S.draf.r;
    tulis();
    pergi('hari');
  },
  rTahan() {
    const r = S.draf.r,
      t = kini().d;
    if (!r?.kode) return pergi('hari');
    if (!S.godaan.some(g => g.kode === r.kode && g.d === t && g.hasil === 'ditahan'))
      S.godaan.push({ id: id(), d: t, k: r.k || 'Belum waktunya', kode: r.kode, harga: r.harga, hasil: 'ditahan' });
    delete S.draf.r;
    simpan();
    pergi('hari');
    roti(`Bagus. Sudah ${S.godaan.filter(x => x.hasil === 'ditahan').length} kali Anda menahan diri.`);
  },
  rSimpan() {
    const r = S.draf.r;
    if (!r?.kode) return pergi('hari');
    const j = jawaban(r);
    if (!j.ok) return gambar();
    S.tiket.push({
      id: id(),
      st: 'setuju',
      kode: r.kode,
      mode: 'sendiri',
      harga: r.harga,
      stop: j.st,
      lot: j.lot,
      rugi: j.rugi,
      alasan: 'Lolos semua pertanyaan di versi ringkas.',
      dibuat: kini().d,
      siap: jamKini(),
      untuk: j.untuk
    });
    delete S.draf.r;
    simpan();
    pergi('hari');
    roti('Rencananya tersimpan.');
  },
  rNasib() {
    const x = $('#r-nasib'),
      v = bacaRp(x.value),
      g = cari('godaan', x.dataset.id);
    if (!(v > 0)) return roti('Isi harganya.');
    g.nanti = v;
    const h = (nilaiJual(v, 1) / nilaiBeli(g.harga, 1) - 1) * 100;
    gb();
    roti(h < 0 ? `Kalau jadi beli, sekarang rugi ${pc(-h)}. Untung ditahan.` : `Kalau jadi beli, sekarang untung ${pc(h)}. Tidak apa-apa, yang dijaga kebiasaannya.`);
  },
  rCek(d) {
    const p = cari('posisi', d.id);
    lembar(
      `Harga ${e(p.kode)} sekarang berapa?`,
      `<div class="satu"><div><input id="c-harga" inputmode="decimal" autocomplete="off" aria-label="Harga sekarang" value="${p.akhir ? n0(p.akhir) : ''}">${tb('rSimpanCek', 'Cek', 'utama', `data-id="${p.id}"`)}</div></div>`
    );
  },
  rSimpanCek(d) {
    const p = cari('posisi', d.id),
      v = bacaRp($('#c-harga').value);
    if (!(v > 0)) return roti('Isi harganya.');
    isiHarga(p, v);
    tutup();
    gb();
    const r = arahan(p);
    roti(r.jual ? `Jual ${p.kode} ${saatJual()}.` : 'Biarkan. Belum perlu dijual.');
  },
  rSimpanJual(d) {
    const p = cari('posisi', d.id),
      h = bacaRp($('#s-harga').value);
    if (!dipilih('s-sebab')) return;
    if ($('#s-sebab').tagName === 'SELECT' && $('#s-sebab').value === 'Kena stop loss' && h > batasJual(p) * 1.03)
      return roti(`Harganya masih di atas batas jual ${n0(batasJual(p))}. Pilih alasan lain.`);
    T.simpanJual(d);
  },
  rSimpanLanggar() {
    if (dipilih('l-k')) T.simpanLanggar();
  },
  rSimpanPunya() {
    if (dipilih('p-k')) T.simpanPunya();
  },
  rRinci(d) {
    const j = cari('jurnal', d.id);
    lembar(
      `${e(j.kode)} ${rpt(j.laba)}`,
      `<p>${j.lot ? `${n0(j.lot)} lot, beli di ${n0(j.hb)}, jual di ${n0(j.hj)}. ` : ''}Dijual ${harinya(j.jual)}. ${j.impuls ? `Alasannya: ${e(namaAlasan(j.pemicu).toLowerCase())}.` : 'Sesuai rencana.'}</p>${tb('hapusJurnal', 'Hapus catatan ini', 'lebar', `data-id="${j.id}"`)}`
    );
  },
  rTanda(d) {
    T._tanda = d.v;
    document.querySelectorAll('[data-a=rTanda]').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === d.v));
  },
  rSimpanLama() {
    const v = bacaRp($('#o-angka').value);
    if (v == null) return roti('Isi jumlah rupiahnya.');
    if (!dipilih('o-k')) return;
    T._tglLama = $('#o-tgl').value;
    $('#o-laba').value = String((T._tanda || '-') === '-' ? -Math.abs(v) : Math.abs(v));
    T.simpanLama();
  }
});

// ---------- Sinkron terenkripsi lewat secret gist di GitHub milik pengguna ----------
const GIST = 'acuan-saham-sinkron.json',
  API = 'https://api.github.com',
  KUNCI_SK = 'acuan-saham-sinkron',
  PUTARAN = 600000;
const TOKEN_BARU = 'https://github.com/settings/tokens/new?scopes=gist&description=Acuan%20Saham';
let SK = null; // {id, garam, putaran, akun, waktu, galat, jenis}
let rahasia = null; // {token, kunci}, disimpan di IndexedDB; kuncinya tidak bisa dibaca keluar
let sibuk = false,
  ulang = false,
  tSk = null,
  tertunda = false;

class Galat extends Error {
  constructor(jenis, teks) {
    super(teks);
    this.jenis = jenis;
  }
}
const tulisSk = () => {
  try {
    SK ? localStorage.setItem(KUNCI_SK, JSON.stringify(SK)) : localStorage.removeItem(KUNCI_SK);
  } catch {}
};

// kotak penyimpanan kecil untuk token dan kunci: brankas() membaca, brankas(isi) menyimpan, brankas(null) menghapus
const brankas = isi =>
  new Promise((ok, no) => {
    const q = indexedDB.open('acuan-saham', 1);
    q.onupgradeneeded = () => q.result.createObjectStore('rahasia');
    q.onerror = () => no(q.error);
    q.onsuccess = () => {
      const db = q.result,
        t = db.transaction('rahasia', isi === undefined ? 'readonly' : 'readwrite'),
        s = t.objectStore('rahasia');
      const h = isi === undefined ? s.get('sinkron') : isi === null ? s.delete('sinkron') : s.put(isi, 'sinkron');
      t.oncomplete = () => {
        db.close();
        ok(h.result);
      };
      t.onerror = t.onabort = () => {
        db.close();
        no(t.error);
      };
    };
  });

async function api(jalur, { token = rahasia?.token, ...o } = {}) {
  let r;
  try {
    r = await fetch(API + jalur, {
      ...o,
      cache: 'no-store',
      headers: { Authorization: 'Bearer ' + token, Accept: 'application/vnd.github+json', ...(o.body ? { 'Content-Type': 'application/json' } : {}) }
    });
  } catch {
    throw new Galat('jaringan', 'Belum ada internet. Disinkronkan nanti.');
  }
  if (r.ok) return r.status === 204 ? null : r.json();
  if (r.status === 401) throw new Galat('token', 'Token ditolak atau sudah kedaluwarsa.');
  if (r.status === 429 || (r.status === 403 && r.headers.get('x-ratelimit-remaining') === '0'))
    throw new Galat('jaringan', 'GitHub membatasi sementara. Dicoba lagi nanti.');
  if (r.status === 404 && /^\/gists\/./.test(jalur) && o.method !== 'PATCH') throw new Galat('hilang', 'Salinan di GitHub tidak ditemukan.');
  if (r.status === 403 || r.status === 404) throw new Galat('token', 'Token ini belum punya izin gist.');
  throw new Galat('jaringan', `GitHub sedang bermasalah (${r.status}). Dicoba lagi nanti.`);
}
async function cariGist(token) {
  for (let h = 1; h <= 10; h++) {
    const L = await api(`/gists?per_page=100&page=${h}`, { token }),
      g = L.filter(x => x.files && x.files[GIST]).sort((a, b) => (a.created_at < b.created_at ? -1 : 1))[0];
    if (g) return g.id;
    if (L.length < 100) return null;
  }
  return null;
}
async function isiGist(id, token) {
  const f = (await api('/gists/' + id, { token })).files?.[GIST];
  if (!f) throw new Galat('hilang', 'Salinan di GitHub tidak ditemukan.');
  if (!f.truncated) return JSON.parse(f.content);
  try {
    return await (await fetch(f.raw_url, { cache: 'no-store' })).json();
  } catch {
    throw new Galat('jaringan', 'Salinan di GitHub belum bisa dibaca. Dicoba lagi nanti.');
  }
}

const turunkan = async (sandi, garam, putaran) =>
  crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: garam, iterations: putaran, hash: 'SHA-256' },
    await crypto.subtle.importKey('raw', new TextEncoder().encode(sandi), 'PBKDF2', false, ['deriveKey']),
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
const TANDA = new TextEncoder().encode('acuan-saham/1');
async function amplop(d, kunci, garam, putaran) {
  const iv = crypto.getRandomValues(new Uint8Array(12)),
    isi = new TextEncoder().encode(JSON.stringify({ v: VERSI_DATA, ...bungkus(d) }));
  return JSON.stringify({
    app: 'acuan-saham',
    v: 1,
    putaran,
    garam,
    iv: b64(iv),
    isi: b64(new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: TANDA }, kunci, isi)))
  });
}
async function bukaAmplop(a, kunci) {
  let t;
  try {
    t = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: ub(a.iv), additionalData: TANDA }, kunci, ub(a.isi));
  } catch {
    throw new Galat('sandi', 'Kata sandinya tidak cocok dengan salinan di GitHub.');
  }
  const o = JSON.parse(new TextDecoder().decode(t));
  if (o.v > VERSI_DATA) throw new Galat('versi', 'Perangkat lain memakai versi yang lebih baru. Muat ulang aplikasi ini.');
  return lepas(o);
}
const kirim = async (metode, jalur, d, token) =>
  api(jalur, {
    token,
    method: metode,
    body: JSON.stringify({
      ...(metode === 'POST' ? { description: 'Acuan bisnis saham, catatan terenkripsi', public: false } : {}),
      files: { [GIST]: { content: await amplop(d, rahasia.kunci, SK.garam, SK.putaran) } }
    })
  });

async function sinkron() {
  if (!SK || !rahasia) return;
  if (sibuk) {
    ulang = true;
    return;
  }
  const dulu = SK.jenis;
  sibuk = true;
  clearTimeout(tSk);
  tSk = null;
  gambarSk();
  try {
    let a;
    try {
      a = await isiGist(SK.id);
    } catch (x) {
      if (x.jenis !== 'hilang') throw x;
      const lain = await cariGist(); // mungkin salinannya dibuat ulang dari perangkat lain
      if (!lain || lain === SK.id) throw x;
      SK.id = lain;
      a = await isiGist(lain);
    }
    if (a.garam !== SK.garam) throw new Galat('sandi', 'Kata sandi sinkron sudah diganti di perangkat lain.');
    const R = await bukaAmplop(a, rahasia.kunci),
      L = dok(),
      H = gabung(L, R),
      h = capDok(H);
    if (h !== capDok(L)) {
      terapkan(H);
      tulis();
      if (segarkan()) simpan(true);
      gambarNanti();
    }
    if (h !== capDok(R)) await kirim('PATCH', '/gists/' + SK.id, H);
    if (SK) {
      SK.waktu = jamKini();
      SK.galat = SK.jenis = null;
    }
  } catch (x) {
    if (SK) {
      SK.galat = x.jenis ? x.message : 'Sinkron gagal. Dicoba lagi nanti.';
      SK.jenis = x.jenis || 'lain';
    }
    if (!x.jenis) console.error(x);
  }
  tulisSk();
  sibuk = false;
  gambarSk();
  if (SK && SK.jenis !== dulu) gambarNanti(); // tugas dan formulir mengikuti keadaan sinkron
  if (ulang) {
    ulang = false;
    sinkron();
  }
}
const jadwalSinkron = (ms = 2500) => {
  if (SK && rahasia) {
    clearTimeout(tSk);
    tSk = setTimeout(sinkron, ms);
  }
};

// Menyalakan sinkron. Mengembalikan false jika ini perangkat pertama dan kata sandinya belum diulang.
async function nyalakanSk(token, sandi, yakin) {
  const akun = (await api('/user', { token })).login,
    ada = await cariGist(token);
  if (!ada && !yakin) return false;
  let garam,
    putaran,
    kunci,
    id = ada;
  if (ada) {
    const a = await isiGist(ada, token);
    garam = a.garam;
    putaran = a.putaran;
    kunci = await turunkan(sandi, ub(garam), putaran);
    await bukaAmplop(a, kunci);
  } else {
    garam = b64(crypto.getRandomValues(new Uint8Array(16)));
    putaran = PUTARAN;
    kunci = await turunkan(sandi, ub(garam), putaran);
  }
  rahasia = { token, kunci };
  SK = { id, garam, putaran, akun, waktu: 0, galat: null, jenis: null };
  try {
    if (!ada) SK.id = (await kirim('POST', '/gists', dok())).id;
    await brankas(rahasia);
  } catch (x) {
    SK = rahasia = null;
    throw x.jenis ? x : new Galat('lain', 'Browser ini tidak bisa menyimpan kunci sinkron.');
  }
  tulisSk();
  await sinkron();
  return true;
}
async function gantiSandiSk(sandi) {
  const garam = b64(crypto.getRandomValues(new Uint8Array(16))),
    kunci = await turunkan(sandi, ub(garam), PUTARAN);
  await sinkron();
  if (SK.jenis) throw new Galat(SK.jenis, SK.galat);
  const dulu = { r: rahasia, g: SK.garam, p: SK.putaran };
  rahasia = { ...rahasia, kunci };
  SK.garam = garam;
  SK.putaran = PUTARAN;
  try {
    await kirim('PATCH', '/gists/' + SK.id, dok());
  } catch (x) {
    rahasia = dulu.r;
    SK.garam = dulu.g;
    SK.putaran = dulu.p;
    throw x;
  }
  await brankas(rahasia);
  tulisSk();
}
async function matikanSk() {
  clearTimeout(tSk);
  SK = rahasia = null;
  tulisSk();
  try {
    await brankas(null);
  } catch {}
}

const jamSk = t => new Intl.DateTimeFormat('id-ID', { timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit' }).format(t).replace(':', '.');
const kataSk = () =>
  !SK
    ? 'Sinkron belum dinyalakan'
    : sibuk
      ? 'Menyinkronkan'
      : SK.galat
        ? SK.galat
        : SK.waktu
          ? `Tersinkron ${jamKini() - SK.waktu < 864e5 ? 'pukul ' + jamSk(SK.waktu) : tgl(new Date(SK.waktu + 7 * 36e5).toISOString().slice(0, 10))}`
          : 'Menunggu sinkron pertama';
const gambarSk = () => document.querySelectorAll('[data-sk]').forEach(x => (x.textContent = kataSk()));
// hasil dari perangkat lain digambar setelah pengguna selesai mengetik
const mengetik = () => !!document.activeElement?.matches('main input:not([type=checkbox]),main textarea,main select');
const gambarNanti = () => {
  if (mengetik()) tertunda = true;
  else gambar();
};

async function mulaiSinkron() {
  addEventListener('online', () => jadwalSinkron(300));
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      if (tSk) sinkron();
    } else if (SK && jamKini() - SK.waktu > 20000) sinkron();
  });
  setInterval(() => {
    if (SK && document.visibilityState === 'visible') sinkron();
  }, 120000);
  try {
    SK = JSON.parse(localStorage.getItem(KUNCI_SK) || 'null');
  } catch {}
  if (!SK) return;
  try {
    rahasia = (await brankas()) || null;
  } catch {}
  if (!rahasia) {
    await matikanSk();
    gambarNanti();
    return;
  } // kuncinya hilang: minta token dan kata sandi lagi
  gambarNanti();
  await sinkron();
}

// ---------- Mulai ----------
function mulai(d) {
  let o = null,
    teks = null;
  try {
    teks = localStorage.getItem(KUNCI);
  } catch {
    bisa = false;
  }
  try {
    o = JSON.parse(teks || 'null');
  } catch {
    try {
      localStorage.setItem(KUNCI + '-rusak', teks);
    } catch {}
  }
  if (d?.S && (!o || (d.S.ubah || 0) > (o.ubah || 0))) o = d.S;
  S = periksaCadangan(o);
  pasangCermin();
  if (segarkan()) simpan(true);
  tampil();
  setInterval(detik, 1000);
  navigator.storage?.persist?.().catch(() => {});
  if (DI_CLAUDE)
    self.claude
      ?.use?.('downloads')
      .then(x => {
        unduh = x;
      })
      .catch(() => {});
  else mulaiSinkron();
}
if (DI_CLAUDE) {
  self.claude?.hot?.snapshot?.(() => ({ S }));
  if (self.claude?.hot?.ready) self.claude.hot.ready(mulai);
  else mulai(self.claude?.hot?.data);
} else {
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
  mulai();
}
