// constants/changelog.ts — riwayat versi yang ditampilkan di dalam aplikasi.
// Label versi produk naik tiap rilis fitur; appVersion native tetap 1.6.0
// agar update OTA (runtimeVersion policy appVersion) sampai ke build terpasang.
export const APP_VERSION_LABEL = 'v2.2.0';

export interface ChangelogEntry {
  version: string;
  date: string;
  title: string;
  changes: string[];
}

export const CHANGELOG: ChangelogEntry[] = [
  {
    version: 'v2.2.0',
    date: '30 Desember 2026',
    title: 'Pencarian & filter kategori di Lemari',
    changes: [
      'Tab Lemari kini punya kolom pencarian — ketik nama pakaian, kategori, atau merk untuk langsung menemukan item tanpa scroll panjang.',
      'Filter chip kategori dari Master Data (Semua, Kaos, Celana, dan seterusnya) lengkap dengan jumlah item per kategori di tahap aktif.',
      'Pencarian dan filter berlaku di semua tahap (Lemari, Kotor, Dicuci, Dijemur, Kering, Dilipat) dan bisa digabung, jadi memindah pakaian Lemari ke Kotor maupun sebaliknya sama mudahnya. Mode Pilih dan Pilih semua mengikuti hasil filter.',
    ],
  },
  {
    version: 'v2.1.0',
    date: '13 Desember 2026',
    title: 'Loading screen pembuka',
    changes: [
      'Aplikasi kini dibuka dengan loading screen "Laundry Tracker by Eternal Sugarz" — logo tile teal berikon kaos, tagline, dan copyright di bagian bawah, mengikuti tema terang/gelapmu.',
      'Layar pembuka tampil sekitar 2 detik sambil aplikasi menyiapkan database dan data, lalu memudar halus ke Lemari tanpa kedip.',
    ],
  },
  {
    version: 'v2.0.1',
    date: '12 Desember 2026',
    title: 'Perbaikan bilah pilih pakaian',
    changes: [
      'Bilah "Pilih pakaian dulu" untuk pindah batch tidak lagi mengintip di atas tab bar saat mode Pilih tidak aktif — bilah itu kini hanya muncul saat mode Pilih (tekan lama pakaian atau tombol Pilih).',
    ],
  },
  {
    version: 'v2.0.0',
    date: '12 Desember 2026',
    title: 'Tab Master Data kembali, tampilan baru di semua tab',
    changes: [
      'Tab Master Data kembali terlihat di navigasi bawah — kategori, merk, dan tempat laundry kini mudah ditemukan, tidak lagi tersembunyi di Pengaturan.',
      'Tombol tambah kini lingkaran + di tengah tab bar, menempel rapi dan tidak lagi melayang tinggi menutupi isi layar. Ketuk untuk menambah pakaian baru atau order laundry kiloan.',
      'Tampilan baru di semua tab: palet segar kehijauan dengan aksen teal, kartu beradius lebih besar, dan tab Pakaian kini grid kartu foto dua kolom.',
    ],
  },
  {
    version: 'v1.9.1',
    date: '12 Desember 2026',
    title: 'Tombol tambah bulat di semua layar',
    changes: [
      'Tombol biru besar "Tambah Baju Baru" di tab Pakaian diganti tombol bulat kecil di pojok kanan bawah, sama seperti di Lemari — daftar pakaian tidak lagi tertutupi.',
      'Tombol tambah besar sejenis di layar Kategori, Tempat, dan Pilih Tempat disamakan jadi tombol bulat minimalis yang sama.',
    ],
  },
  {
    version: 'v1.9.0',
    date: '12 Desember 2026',
    title: 'Lemari jadi halaman utama',
    changes: [
      'Halaman utama kini Lemari — keadaan normal pakaian. Tab tahap berurutan Lemari, Kotor, Dicuci, Dijemur, Kering, Dilipat dalam grid rapi yang semua terlihat.',
      'Tab Stok dihapus; aplikasi fokus ke pakaian dan siklus cucinya.',
      'Tombol tambah bulat minimalis di pojok, tidak menghalangi isi layar.',
      'Form tambah pakaian baru: foto besar di atas, field minimalis, tombol simpan selalu terlihat di bawah.',
      'Perbaikan elemen terpotong/tertumpuk dan transisi antar tab yang lebih halus.',
    ],
  },
  {
    version: 'v1.8.0',
    date: '12 Desember 2026',
    title: 'Tab tahap, pindah batch, tampilan baru',
    changes: [
      'Tahap siklus cuci kini tab sendiri-sendiri: Kotor, Dicuci, Dijemur, Kering, Dilipat, Lemari — masing-masing dengan jumlah pakaian.',
      'Pindah batch: tekan lama pakaian atau tombol Pilih, tandai banyak pakaian sekaligus, lalu pindahkan bersama ke tahap mana pun dalam satu aksi.',
      'Tampilan dirombak total: grid foto besar, tipografi tegas, tab bar datar minimalis, tanpa tombol tambah melayang di tengah.',
      'Halaman changelog ini: riwayat versi dan isi update terakhir.',
      'Pengingat jemuran tetap akurat untuk pindahan batch.',
    ],
  },
  {
    version: 'v1.7.0',
    date: '12 Desember 2026',
    title: 'Siklus cuci di rumah',
    changes: [
      'Siklus cuci rumah per pakaian: keranjang kotor → dicuci → dijemur → kering → dilipat → lemari.',
      'Pengingat jemuran: cek kering setelah ±3 jam dan angkat jemuran pukul 16.30.',
      'Tab Stok perlengkapan (deterjen, pewangi, pelembut) dengan peringatan stok menipis.',
      'Desain ulang anti-slop dan impor backup JSON; laundry kiloan menjadi menu sekunder.',
    ],
  },
  {
    version: 'v1.6.0',
    date: '2026',
    title: 'Expo SDK 58',
    changes: [
      'Migrasi Expo SDK 57 ke 58 (React Native 0.88).',
      'Perbaikan foto pakaian yang hilang setelah direktori data aplikasi berpindah.',
    ],
  },
  {
    version: 'v1.5.0',
    date: '2026',
    title: 'Master data merk',
    changes: [
      'Master data merk/brand (CRUD penuh) dan dropdown picker di form pakaian.',
      'Histori order lengkap dengan filter tempat, waktu, dan pencarian.',
    ],
  },
];
