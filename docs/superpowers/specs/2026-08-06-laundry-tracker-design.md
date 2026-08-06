# Laundry Tracker — Design Doc

**Tanggal:** 2026-08-06
**Status:** Approved

## Tujuan

Aplikasi mobile iOS pribadi (bukan App Store, testing via Expo Go lalu sideload
via Sideloadly/AltStore) untuk mencatat riwayat laundry: tempat, baju yang
dititipkan (dengan foto), status pengambilan, dan pengeluaran. Semua data
tersimpan lokal di HP — tidak ada backend/server.

## Tech Stack

- Expo SDK terbaru (managed workflow), TypeScript
- `expo-router` — bottom tabs sebagai navigasi utama, stack untuk layar detail/form
- `@expo/vector-icons` (Ionicons, outline) untuk semua ikon
- `expo-sqlite` — database lokal, satu-satunya sumber data (termasuk settings,
  lihat `app_settings` di bawah — tidak perlu AsyncStorage terpisah)
- `expo-image-picker` + `expo-file-system` — ambil foto (kamera/galeri), copy ke
  `FileSystem.documentDirectory/photos/` secara permanen (bukan URI cache)
- `expo-notifications` — notifikasi lokal
- `react-native-chart-kit` (+ `react-native-svg`) — grafik batang di Laporan
- `expo-sharing` + `expo-file-system` — export JSON via share sheet
- `@react-native-community/datetimepicker` — date & time picker native
- Package manager: npm

## Data Model (SQLite)

```
laundry_categories
  id INTEGER PRIMARY KEY AUTOINCREMENT
  nama_kategori TEXT NOT NULL
  -- seed: "Baju", "Celana", "Jaket", "Lainnya"
  -- hanya dipakai sebagai field pendukung di form Baju (dropdown).

laundry_wardrobe                    -- katalog baju reusable, CRUD sendiri
  id INTEGER PRIMARY KEY AUTOINCREMENT
  nama_baju TEXT NOT NULL
  category_id INTEGER NOT NULL REFERENCES laundry_categories(id)
  foto_uri TEXT
  created_at TEXT NOT NULL

laundry_places                      -- katalog tempat laundry, CRUD sendiri
  id INTEGER PRIMARY KEY AUTOINCREMENT
  nama_tempat TEXT NOT NULL
  alamat TEXT
  jam_buka TEXT                      -- "HH:mm", opsional
  jam_tutup TEXT                      -- "HH:mm", opsional
  foto_uri TEXT                        -- opsional
  created_at TEXT NOT NULL

laundry_orders
  id INTEGER PRIMARY KEY AUTOINCREMENT
  place_id INTEGER NOT NULL REFERENCES laundry_places(id)
  tanggal_mulai TEXT NOT NULL      -- ISO date
  tanggal_selesai TEXT             -- ISO date, nullable (estimasi)
  harga_total REAL NOT NULL DEFAULT 0
  status TEXT NOT NULL DEFAULT 'diproses'  -- 'diproses' | 'siap_diambil' | 'sudah_diambil'
  catatan TEXT
  foto_struk_uri TEXT
  notification_id TEXT             -- id notif expo-notifications aktif, buat cancel
  created_at TEXT NOT NULL

laundry_items                       -- baju yg disertakan dalam SATU order
  id INTEGER PRIMARY KEY AUTOINCREMENT
  order_id INTEGER NOT NULL REFERENCES laundry_orders(id) ON DELETE CASCADE
  wardrobe_id INTEGER REFERENCES laundry_wardrobe(id) ON DELETE SET NULL
  nama_baju TEXT NOT NULL             -- snapshot dari wardrobe saat dipilih
  category_id INTEGER NOT NULL REFERENCES laundry_categories(id)  -- snapshot
  foto_uri TEXT                        -- snapshot
  status_pengambilan TEXT NOT NULL DEFAULT 'belum_dicek' -- 'belum_dicek' | 'ada' | 'hilang'

app_settings                        -- key-value sederhana, satu baris per setting
  key TEXT PRIMARY KEY
  value TEXT
  -- key 'owner_name' → nama pemilik, diisi dari tab Pengaturan
```

**Kenapa `laundry_items` snapshot nama/kategori/foto, bukan live-join ke
wardrobe:** kalau cuma nyimpen `wardrobe_id` dan selalu JOIN, edit/hapus baju
di katalog akan diam-diam mengubah riwayat order lama (termasuk Riwayat
Barang Hilang). Snapshot dibuat saat baju dipilih ke order — riwayat tetap
akurat meski katalog berubah belakangan. `wardrobe_id` tetap disimpan
(nullable) hanya buat keperluan lain di masa depan.

**Kenapa `laundry_places` TIDAK di-snapshot ke order** (beda dari wardrobe):
alamat/jam buka-tutup tempat cuma informasi profil tempat, bukan sesuatu yang
perlu "dibekukan" per order — order cukup `place_id`, nama tempat selalu
diambil live dari `laundry_places`. Konsekuensinya: **tempat yang sudah
pernah dipakai di sebuah order tidak boleh dihapus** (cek dulu ada order yang
mereferensikan atau tidak; kalau ada, tombol hapus di-disable + tampilkan
alasan). Ini lebih simpel daripada snapshot + fallback "tempat tidak
diketahui" di semua layar riwayat.

Migration & seed jalan sekali saat app start (cek `PRAGMA user_version`,
jalankan `CREATE TABLE IF NOT EXISTS`, seed kategori kalau tabel kosong).

## Struktur Navigasi

5 tab bawah (kiri ke kanan): **Home · Kelola Pakaian · Tambah Order (+) ·
Laporan · Pengaturan**.

```
app/
  _layout.tsx                       → root stack, init DB, minta izin notifikasi
  (tabs)/
    _layout.tsx                      → bottom tab bar, 5 tab. Tab ke-3 pakai
                                         tabBarButton custom (ikon "+" besar,
                                         terangkat/beraksen) dan listener
                                         tabPress yang preventDefault() lalu
                                         router.push('/order/pilih-tempat') —
                                         jadi BUKAN layar tab sungguhan, cuma
                                         shortcut ke alur tambah order.
    index.tsx                         → Home: list order, search, filter status
    kelola-pakaian.tsx                 → Kelola Baju: list katalog wardrobe,
                                         tambah/edit/hapus (nama, kategori
                                         dropdown + "Tambah kategori baru",
                                         foto)
    tambah.tsx                          → placeholder kosong, tidak pernah
                                         dirender (tabPress selalu di-intercept)
    laporan.tsx                          → Dashboard: filter periode, total,
                                         chart, ranking tempat
    pengaturan.tsx                        → Export/Import data, link ke
                                         Kelola Kategori, Kelola Tempat, dan
                                         input Nama Pemilik
  order/
    pilih-tempat.tsx                  → Step 1 bikin order: pilih tempat dari
                                         laundry_places (search + "+ Tambah
                                         tempat baru" inline: nama, alamat,
                                         jam buka/tutup, foto opsional)
    new.tsx                            → Step 2: form order (tanggal_mulai,
                                         tanggal_selesai, harga_total,
                                         catatan, foto struk) untuk place_id
                                         terpilih → simpan → redirect ke detail
    [id].tsx                            → Detail order: info, ubah status,
                                         checklist, list baju, edit/hapus order
    [id]/edit.tsx                        → Edit order (reuse form new.tsx)
    [id]/item/pilih.tsx                   → Pilih baju dari katalog
                                         (multi-select) + "+ Tambah baju baru"
                                         inline
    [id]/item/[itemId].tsx                 → Edit baju di dalam order ini
                                         (snapshot), atau keluarkan dari order
  kategori/index.tsx                    → Kelola Kategori (list, tambah, edit,
                                         hapus) — diakses dari Pengaturan
  tempat/
    index.tsx                          → Kelola Tempat (list semua tempat,
                                         CRUD lengkap) — diakses dari Pengaturan
    new.tsx / [id].tsx                  → Form tambah/edit tempat
    [id]/riwayat.tsx                     → Riwayat kunjungan ke tempat ini,
                                         total pengeluaran, daftar baju yang
                                         pernah dilaundry di situ
  barang-hilang.tsx                       → Semua baju status 'hilang' lintas
                                         order (foto, nama, kategori, tanggal,
                                         tempat)
```

## Modul Kode (isolasi tanggung jawab)

- `db/schema.ts` — migration + seed
- `db/orders.ts`, `db/items.ts`, `db/categories.ts`, `db/wardrobe.ts`,
  `db/places.ts`, `db/settings.ts` — query functions per tabel; layar tidak
  pernah panggil SQLite langsung, selalu lewat modul ini
- `lib/photos.ts` — `pickAndSavePhoto()`: kamera/galeri → copy ke document
  directory → return path lokal; `deletePhoto(uri)` dipanggil saat entri
  katalog (baju/tempat) atau order dihapus (ponytail: tidak melacak apakah
  file foto masih dipakai baris lain sebelum dihapus — risiko rendah untuk
  app personal; tambahkan reference counting kalau nanti kejadian thumbnail
  hilang)
- `lib/notifications.ts`:
  - `scheduleForOrder(order)` — cancel `notification_id` lama (kalau ada),
    lalu kalau `tanggal_selesai` ada & status bukan `sudah_diambil`,
    jadwalkan notif baru jam **09:00** di tanggal itu, isi "Laundry di
    [nama tempat] sudah waktunya diambil!" (nama tempat di-lookup dari
    `laundry_places` via `place_id`), simpan id baru ke kolom
    `notification_id`
  - dipanggil dari: create order, edit order (tanggal_selesai berubah), ubah
    status jadi `sudah_diambil`
  - `cancelForOrder(order)` — dipanggil saat hapus order
  - Minta permission notifikasi sekali di root layout saat app pertama dibuka
- `lib/export.ts` — serialize orders+items+categories+wardrobe+places (tanpa
  file foto) + `owner_name` ke JSON, tulis ke file temp via FileSystem, buka
  share sheet via expo-sharing

## Interaksi Kunci

**Bikin order baru:** tap tombol "+" di tab bar (tab ke-3) → Pilih Tempat
(search list `laundry_places`, atau "+ Tambah tempat baru" inline) → Form
Order (tanggal, harga, catatan, foto struk) → simpan → redirect ke Detail
Order → dari situ "Pilih Baju" untuk mulai nambahin baju ke order ini.

**Tambah baju ke order:** dari Detail Order → "Pilih Baju" → list katalog
(`laundry_wardrobe`, search + filter kategori, checkbox multi-select) →
tombol "+ Tambah Baju Baru" buka form cepat (nama, kategori dropdown dengan
opsi "+ Tambah kategori baru", foto kamera/galeri) yang insert ke
`laundry_wardrobe` lalu auto-check → tombol Konfirmasi insert baris
`laundry_items` (snapshot nama/kategori/foto) untuk tiap baju terpilih.

**Kelola Pakaian (tab 2):** CRUD katalog baju independen dari order — tambah,
edit (nama/kategori/foto), hapus. Menghapus entri katalog tidak mengubah
riwayat order yang sudah menyertakan baju itu (karena snapshot), hanya
melepas `wardrobe_id` (`SET NULL`) dan baju itu tidak lagi muncul di daftar
pilihan untuk order baru.

**Kelola Tempat (Pengaturan → Kelola Tempat):** CRUD tempat laundry (nama,
alamat, jam buka-tutup, foto opsional). Hapus tempat diblokir kalau masih ada
`laundry_orders` yang mereferensikan (lihat catatan snapshot di atas).

**Kelola Kategori (Pengaturan → Kelola Kategori):** list, tambah, edit nama,
hapus. Hapus kategori yang masih dipakai `laundry_wardrobe`/`laundry_items` →
baris itu di-reassign ke kategori "Lainnya".

**Nama Pemilik (Pengaturan):** satu input text, simpan ke `app_settings`
(key `owner_name`), ikut disertakan sebagai metadata saat export JSON.

**Ubah status ke "Sudah Diambil":** buka modal checklist semua baju di order
itu (default semua tercentang). Simpan → baju yang dicentang jadi `ada`, yang
tidak dicentang jadi `hilang`. Order.status jadi `sudah_diambil`, notifikasi
terkait di-cancel.

**Hapus order:** hapus semua `laundry_items` milik order itu (cascade di
level DB) — ini hanya melepas baju dari order, katalog `laundry_wardrobe`
tidak ikut terhapus. Hapus file foto struk. Cancel notifikasi.

**Laporan:** filter Mingguan/Bulanan/Tahunan berdasarkan `tanggal_mulai`.
Breakdown chart: Mingguan → per hari (7 bar), Bulanan → per minggu dalam
bulan itu, Tahunan → per bulan dalam tahun itu. Ranking pengeluaran per
tempat pakai JOIN ke `laundry_places` via `place_id` (bukan lagi group-by
text).

## Desain Visual

Background putih/abu sangat muda, satu warna aksen (biru muda/teal) untuk
tombol & elemen interaktif. Card rounded + shadow tipis, whitespace luas,
minim border. Badge status: Diproses (kuning/oranye), Siap Diambil (biru),
Sudah Diambil (hijau), Hilang (merah). Font sistem (San Francisco), hierarki
judul tebal / subteks abu-abu tipis. Bahasa UI: Bahasa Indonesia. Tombol
"Tambah Order" di tengah tab bar dibuat lebih besar & terangkat (elevated
circular button, warna aksen) — pola umum seperti tab kamera di app lain.

## Non-Goals (v1)

- Import JSON (dikerjakan belakangan kalau waktu memungkinkan)
- Autocomplete nama tempat saat order dibuat (sudah tergantikan oleh picker
  `laundry_places`, jadi ini otomatis terpenuhi lewat data model baru)
- Auth, sync antar device, backend
- EAS Build / sideload — tahap terpisah setelah app selesai & stabil di Expo Go

## Testing Selama Development

`npx expo start` di terminal terpisah, scan QR pakai Expo Go di iPhone (WiFi
sama), Fast Refresh otomatis tiap ada perubahan kode.
