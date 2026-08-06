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
- `expo-sqlite` — database lokal, satu-satunya sumber data
- `expo-image-picker` + `expo-file-system` — ambil foto (kamera/galeri), copy ke
  `FileSystem.documentDirectory/photos/` secara permanen (bukan URI cache)
- `expo-notifications` — notifikasi lokal
- `react-native-chart-kit` (+ `react-native-svg`) — grafik batang di Laporan
- `expo-sharing` + `expo-file-system` — export JSON via share sheet
- `@react-native-community/datetimepicker` — date picker native (diperlukan
  untuk form order, tidak disebut eksplisit di request tapi wajib untuk fitur
  date picker)
- Package manager: npm

## Data Model (SQLite)

```
laundry_categories
  id INTEGER PRIMARY KEY AUTOINCREMENT
  nama_kategori TEXT NOT NULL
  -- seed: "Baju", "Celana", "Jaket", "Lainnya"

laundry_orders
  id INTEGER PRIMARY KEY AUTOINCREMENT
  nama_tempat TEXT NOT NULL
  tanggal_mulai TEXT NOT NULL      -- ISO date
  tanggal_selesai TEXT             -- ISO date, nullable (estimasi)
  harga_total REAL NOT NULL DEFAULT 0
  status TEXT NOT NULL DEFAULT 'diproses'  -- 'diproses' | 'siap_diambil' | 'sudah_diambil'
  catatan TEXT
  foto_struk_uri TEXT
  notification_id TEXT             -- id notif expo-notifications aktif, buat cancel
  created_at TEXT NOT NULL

laundry_items
  id INTEGER PRIMARY KEY AUTOINCREMENT
  order_id INTEGER NOT NULL REFERENCES laundry_orders(id) ON DELETE CASCADE
  category_id INTEGER NOT NULL REFERENCES laundry_categories(id)
  nama_baju TEXT NOT NULL
  foto_uri TEXT
  status_pengambilan TEXT NOT NULL DEFAULT 'belum_dicek' -- 'belum_dicek' | 'ada' | 'hilang'
```

`nama_tempat` tetap text field polos (bukan tabel terpisah) — grouping "per
tempat" di layar Laporan/Riwayat dilakukan dengan match string
(trim + case-insensitive). Tidak ada autocomplete di v1.

Migration & seed jalan sekali saat app start (cek `PRAGMA user_version`,
jalankan `CREATE TABLE IF NOT EXISTS`, seed kategori kalau tabel kosong).

## Struktur Navigasi

```
app/
  _layout.tsx                    → root stack, init DB, minta izin notifikasi
  (tabs)/
    _layout.tsx                   → bottom tab bar (4 tab, Ionicons outline)
    index.tsx                      → Home: list order, search, filter status
    laporan.tsx                     → Dashboard: filter periode, total, chart, ranking tempat
    kategori.tsx                     → CRUD kategori
    pengaturan.tsx                    → Export/Import JSON
  order/
    new.tsx                        → Form tambah order → redirect ke detail
    [id].tsx                        → Detail order: info, ubah status, checklist,
                                        list baju, tombol edit/hapus order
    [id]/edit.tsx                    → Edit order (reuse form component dgn new.tsx)
    [id]/item/new.tsx                 → Tambah baju ke order
    [id]/item/[itemId].tsx             → Edit baju
  tempat/[nama].tsx                  → Riwayat per tempat laundry
  barang-hilang.tsx                    → Semua baju status 'hilang' lintas order
```

Layar-layar di luar `(tabs)/` adalah stack screen, diakses lewat navigasi
dari dalam tab (bukan tab sendiri), sesuai request.

## Modul Kode (isolasi tanggung jawab)

- `db/schema.ts` — migration + seed
- `db/orders.ts`, `db/items.ts`, `db/categories.ts` — query functions per tabel;
  layar tidak pernah panggil SQLite langsung, selalu lewat modul ini
- `lib/photos.ts` — `pickAndSavePhoto()`: kamera/galeri → copy ke
  document directory → return path lokal; `deletePhoto(uri)` saat item/order dihapus
- `lib/notifications.ts`:
  - `scheduleForOrder(order)` — cancel `notification_id` lama (kalau ada), lalu
    kalau `tanggal_selesai` ada & status bukan `sudah_diambil`, jadwalkan notif
    baru jam **09:00** di tanggal itu, isi "Laundry di [nama_tempat] sudah
    waktunya diambil!", simpan id baru ke kolom `notification_id`
  - dipanggil dari: create order, edit order (tanggal_selesai berubah), ubah
    status jadi `sudah_diambil`
  - `cancelForOrder(order)` — dipanggil saat hapus order
  - Minta permission notifikasi sekali di root layout saat app pertama dibuka
- `lib/export.ts` — serialize orders+items+categories (tanpa foto) ke JSON,
  tulis ke file temp via FileSystem, buka share sheet via expo-sharing

## Interaksi Kunci

**Ubah status ke "Sudah Diambil":** buka modal checklist semua baju di order
itu (default semua tercentang). Simpan → baju yang dicentang jadi `ada`, yang
tidak dicentang jadi `hilang`. Order.status jadi `sudah_diambil`, notifikasi
terkait di-cancel.

**Hapus order:** hapus semua `laundry_items` (cascade di level DB), hapus
semua file foto terkait (item + struk), cancel notifikasi.

**Hapus kategori:** kalau masih dipakai item, item-item itu di-reassign ke
kategori "Lainnya" (dicari by nama, atau di-seed dengan id tetap yang tidak
boleh dihapus dari UI).

**Laporan:** filter Mingguan/Bulanan/Tahunan berdasarkan `tanggal_mulai`.
Breakdown chart: Mingguan → per hari (7 bar), Bulanan → per minggu dalam
bulan itu, Tahunan → per bulan dalam tahun itu.

## Desain Visual

Background putih/abu sangat muda, satu warna aksen (biru muda/teal) untuk
tombol & elemen interaktif. Card rounded + shadow tipis, whitespace luas,
minim border. Badge status: Diproses (kuning/oranye), Siap Diambil (biru),
Sudah Diambil (hijau), Hilang (merah). Font sistem (San Francisco), hierarki
judul tebal / subteks abu-abu tipis. Bahasa UI: Bahasa Indonesia.

## Non-Goals (v1)

- Import JSON (dikerjakan belakangan kalau waktu memungkinkan)
- Autocomplete nama tempat
- Auth, sync antar device, backend
- EAS Build / sideload — tahap terpisah setelah app selesai & stabil di Expo Go

## Testing Selama Development

`npx expo start` di terminal terpisah, scan QR pakai Expo Go di iPhone (WiFi
sama), Fast Refresh otomatis tiap ada perubahan kode.
