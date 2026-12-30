<div align="center">
  <img src="assets/images/icon.png" alt="Logo Laundry Tracker" width="180"/>

  # 🧺 Laundry Tracker
  **Aplikasi Pencatat Laundry Pribadi — Order, Lemari Pakaian, Tempat Laundry, Foto Struk, & Pengingat Pengambilan dalam Satu Aplikasi iOS**

  [![Expo SDK](https://img.shields.io/badge/Expo_SDK-58-000020?style=for-the-badge&logo=expo&logoColor=white)](https://expo.dev)
  [![React Native](https://img.shields.io/badge/React_Native-0.88-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](https://reactnative.dev)
  [![TypeScript](https://img.shields.io/badge/TypeScript-6-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org)
  [![SQLite](https://img.shields.io/badge/SQLite-Offline-003B57?style=for-the-badge&logo=sqlite&logoColor=white)](https://www.sqlite.org)
  [![iOS](https://img.shields.io/badge/iOS-Expo_Go-000000?style=for-the-badge&logo=apple&logoColor=white)](https://expo.dev/go)
</div>

<br/>

*Laundry Tracker* adalah aplikasi mobile pribadi untuk mencatat seluruh aktivitas laundry: order cucian beserta status dan foto struknya, koleksi pakaian lengkap dengan foto, kategori, dan merk, hingga daftar tempat laundry langganan dengan rating dan ulasannya. Semua data tersimpan **offline di SQLite** pada perangkat, dan aplikasi mengingatkanmu tepat pada hari estimasi cucian selesai agar tidak ada lagi cucian yang terlupakan di tempat laundry.

---

## ✨ Fitur Unggulan

### 🔎 Pencarian & Filter Kategori di Lemari (v2.2.0)
- **🔎 Kolom Pencarian:** Di tab Lemari (dan semua tahap cuci) kini ada kolom pencarian nama pakaian, kategori, atau merk — tidak perlu lagi scroll panjang untuk menemukan item yang mau dipindah.
- **🏷️ Chip Kategori:** Filter kategori dari Master Data dengan jumlah item per kategori di tahap aktif; pencarian dan filter bisa digabung, ada tombol hapus filter dan keadaan kosong yang jelas bila tidak ada hasil. Mode Pilih/Pilih semua mengikuti hasil filter, berlaku dua arah (Lemari→Kotor maupun Kotor→Lemari).

### 👋 Loading Screen Pembuka (v2.1.0)
- **🧺 Laundry Tracker by Eternal Sugarz:** Setiap aplikasi dibuka dari awal, tampil loading screen berlogo tile teal berikon kaos dengan gelembung sabun kecil, nama aplikasi, tagline, indikator memuat, dan footer copyright "© 2026 Laundry Tracker — Created by Irwan Firmanto AKA eternalsugarzy". Mengikuti tema terang/gelap, tampil ±2 detik sambil database disiapkan, lalu memudar halus ke Lemari.

### 🩹 Perbaikan Bilah Pilih Pakaian (v2.0.1)
- **🧹 Bilah Batch Tidak Mengintip Lagi:** Bilah "Pilih pakaian dulu" untuk pindah batch kini tersembunyi penuh saat mode Pilih tidak aktif, dan hanya meluncur naik saat mode Pilih dipakai.

### 🗂️ Tab Master Data Kembali & Tampilan Baru (v2.0.0)
- **🗂️ Master Data Terlihat Lagi:** Navigasi bawah kini 5 slot — Lemari, Pakaian, tombol +, Master Data, Pengaturan. Kategori, merk, dan tempat laundry mudah ditemukan, tidak lagi tersembunyi di Pengaturan.
- **➕ Tombol Tambah di Tab Bar:** Tombol tambah tidak lagi melayang tinggi menutupi daftar; kini lingkaran + menempel rapi di tengah tab bar. Ketuk untuk menambah pakaian baru atau order laundry kiloan.
- **🎨 Identitas Visual Baru di Semua Tab:** Palet segar latar kehijauan hangat + aksen teal (mode gelap hijau-hitam), kartu beradius lebih besar, tab Pakaian menjadi grid kartu foto dua kolom, dan Master Data dengan segmented pill baru.

### 🔘 Tombol Tambah Bulat di Semua Layar (v1.9.1)
- **➕ FAB Seragam:** Tombol tambah besar yang melayang menutupi daftar (tab Pakaian, Kategori, Tempat, Pilih Tempat) diganti tombol bulat minimalis 52px di pojok kanan bawah yang sama di seluruh aplikasi, dengan padding bawah daftar agar item terakhir tidak tertutup.

### 🗄️ Lemari Jadi Halaman Utama (v1.9.0)
- **🏠 Lemari Dulu:** Halaman utama adalah **Lemari** — keadaan normal pakaian. Tab tahap berurutan Lemari → Kotor → Dicuci → Dijemur → Kering → Dilipat dalam grid 3×2 yang rapi dan semua terlihat, masing-masing dengan jumlah pakaian.
- **➕ FAB Bulat Minimalis:** Tombol tambah berbentuk lingkaran kecil di pojok kanan bawah, tidak menghalangi isi layar.
- **📸 Form Pakaian Baru:** Foto besar di atas, field minimalis satu kolom, tombol simpan besar menempel di bawah dan selalu terlihat.
- **🧹 Lebih Rapi & Halus:** Tab Stok dihapus (fokus ke pakaian), elemen terpotong/tertumpuk diperbaiki, transisi antar tab dan bilah batch beranimasi halus.

### 🧺 Tab Tahap & Pindah Batch (v1.8.0)
- **🗂️ Tab Tahap Terpisah:** Kotor, Dicuci, Dijemur, Kering, Dilipat, Lemari — strip tab yang bisa digeser, tiap tab hanya menampilkan pakaian di tahap itu lengkap dengan jumlahnya.
- **☑️ Pindah Batch Massal:** Tekan lama pakaian atau tombol **Pilih**, tandai banyak pakaian sekaligus (termasuk "pilih semua di tab ini", pilihan bertahan lintas tab), lalu pindahkan bersama ke tahap mana pun dalam satu aksi. Pengingat jemuran tetap akurat per pakaian.
- **🎨 Tampilan Baru:** Grid foto pakaian besar, tipografi editorial tegas, tab bar datar (v1.9: Lemari, Pakaian, Pengaturan; sejak v2.0.0 lima slot dengan Master Data dan tombol + tengah), palet putih bersih + aksen biru sabun (diganti palet kehijauan + teal di v2.0.0).
- **📜 Changelog di Aplikasi:** Pengaturan → Versi Aplikasi menampilkan riwayat versi dan isi update terakhir.

### 🏠 Siklus Cuci di Rumah (v1.7.0)
- **🔄 Tahap per Pakaian:** Keranjang kotor → dicuci → dijemur → kering → dilipat → lemari. Sekali tap pindah tahap dari halaman Hari Ini; tekan lama untuk pindah bebas.
- **☀️ Pengingat Jemuran:** Saat pakaian masuk tahap dijemur, notifikasi lokal mengingatkan cek kering setelah ±3 jam dan angkat jemuran pukul 16.30.
- **🧴 Stok Perlengkapan:** Catatan deterjen, pewangi, dan pelembut dengan pengingat beli ulang saat stok menipis.
- **🎨 Desain Ulang Anti-Slop:** Kanvas kertas hangat, satu warna aksen, hairline separator, hierarki tipografi tenang (prinsip Things 3 & ClosetLog), dark mode yang dirancang, tanpa gradasi dan tanpa emoji sebagai ikon.
- **📥 Impor Backup JSON:** Pulihkan/gabungkan data dari file backup lewat tempel teks di Pengaturan. Mode laundry kiloan tetap ada sebagai menu sekunder.

### 📦 Order Laundry
- **📝 Pencatatan Order Lengkap:** Tempat laundry, tanggal mulai, estimasi selesai, total harga, catatan, dan status order (*diproses* → *sudah diambil*).
- **🧾 Foto Struk:** Lampirkan foto struk/bon pada setiap order sebagai bukti transaksi.
- **🔔 Pengingat Pengambilan Otomatis:** Notifikasi terjadwal berbunyi pukul 09.00 pada hari estimasi selesai — *"🧺 Laundry Siap Diambil!"* — dan otomatis dibatalkan begitu order ditandai sudah diambil.
- **👕 Item per Order:** Setiap order mencatat pakaian apa saja yang dicuci, terhubung ke lemari pakaian.

### 👕 Lemari Pakaian
- **📸 Koleksi Pakaian Bergambar:** Setiap pakaian tercatat dengan foto (kamera/galeri), nama, kategori, dan merk.
- **🔁 Riwayat Cucian:** Sistem menghitung sudah berapa kali setiap pakaian dicuci dari seluruh riwayat order.
- **🚨 Pencatatan Baju Hilang:** Catat pakaian yang hilang di tempat laundry agar tidak terlupa ditanyakan/diklaim.

### 🏪 Tempat Laundry
- **⭐ Rating, Favorit, & Ulasan:** Nilai tempat laundry langgananmu, tandai favorit, dan tulis ulasan pribadi.
- **🕐 Jam Operasional:** Catat jam buka–tutup setiap tempat.

### 🗂️ Master Data & Lainnya
- **🏷️ Master Data Terpusat:** Kelola kategori pakaian, daftar merk, dan tempat laundry (CRUD penuh) dari tab Master Data di navigasi bawah.
- **💾 Backup & Laporan:** Ekspor seluruh data sebagai **backup JSON** dan **laporan CSV**, dibagikan lewat *share sheet* bawaan iOS.
- **🎨 Tema Gelap & Terang:** Mengikuti tampilan sistem secara otomatis.
- **🔒 100% Offline & Privat:** Tidak ada server, tidak ada akun — seluruh data hanya ada di HP-mu.

---

## 🛠️ Teknologi yang Digunakan

| Komponen | Spesifikasi & Library |
| :--- | :--- |
| **Framework** | Expo SDK 58 · React Native 0.88 · React 19.3 |
| **Bahasa** | TypeScript 6 |
| **Navigasi** | Expo Router (file-based routing) |
| **Database** | expo-sqlite (SQLite lokal, mode sinkron) |
| **Foto & File** | expo-image-picker · expo-file-system · expo-sharing |
| **Notifikasi** | expo-notifications (pengingat terjadwal per order) |
| **Ikon** | @expo/vector-icons (Ionicons) |
| **Distribusi Update** | EAS Update (OTA) — branch `production`, runtime 1.6.0 |

---

## 🗄️ Skema Database Utama (`laundry.db`)

- **`laundry_orders`**: Data induk order — tempat, tanggal mulai/selesai, harga total, status, catatan, foto struk, dan ID notifikasi pengingat.
- **`laundry_items`**: Pakaian di dalam setiap order, terhubung ke lemari pakaian dan kategori, beserta status pengambilannya.
- **`laundry_wardrobe`**: Lemari pakaian — nama, kategori, foto, dan merk.
- **`laundry_places`**: Tempat laundry — alamat, jam buka/tutup, foto, rating, favorit, dan ulasan.
- **`laundry_categories`** & **`laundry_brands`**: Master data kategori pakaian dan merk.
- **`app_settings`**: Pengaturan aplikasi.

---

## 🚀 Panduan Instalasi (Development)

### Persyaratan Sistem
- Node.js & NPM
- Aplikasi **Expo Go** di iPhone (SDK 58)

### Langkah-langkah
1. **Clone Repositori**
   ```bash
   git clone https://github.com/eternalsugarzy/Project-IOS-Laundry.git
   cd Project-IOS-Laundry
   ```

2. **Instalasi Dependencies**
   ```bash
   npm install
   ```

3. **Jalankan Aplikasi**
   ```bash
   npx expo start
   ```
   Buka **Expo Go** di iPhone dan pindai QR Code yang muncul di terminal.

### 📲 Update OTA (EAS Update)
Pengguna yang membuka proyek ini dari akun Expo pemilik tidak perlu menjalankan server lokal — update terbaru diterbitkan lewat EAS Update:
```bash
eas update --branch production --message "Deskripsi update"
```

---

## 📁 Struktur Proyek

```
app/            Layar aplikasi (Expo Router): tab Beranda, Pakaian,
                Master Data, Pengaturan, detail order/baju/tempat
components/     Komponen UI & formulir (OrderForm, WardrobeForm, PlaceForm)
db/             Lapisan database SQLite (client, schema, repository per tabel)
lib/            Logika pendukung: foto, notifikasi, ekspor backup & laporan
context/        ThemeContext (tema gelap/terang)
constants/      Konstanta tema & warna
```

---

## 📜 Lisensi & Atribusi

Proyek pribadi yang dikembangkan untuk kebutuhan pencatatan laundry sehari-hari. Seluruh kode dan desain dilindungi hak cipta pemilik repositori.

<div align="center">
  Dibuat dengan ❤️ oleh Irwan Firmanto (<a href="https://github.com/eternalsugarzy">@eternalsugarzy</a>)
</div>
