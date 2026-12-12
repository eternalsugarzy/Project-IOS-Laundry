// db/home.ts — siklus cuci di rumah.
// Konsep (v1.9): keadaan normal pakaian adalah DI LEMARI. Tahap cuci
// (kotor → dicuci → dijemur → kering → dilipat) adalah pengecualian
// sementara sampai pakaian kembali ke lemari.
import { db } from './client';
import { WardrobeItem } from './wardrobe';

export type WashStage = 'kotor' | 'dicuci' | 'dijemur' | 'kering' | 'dilipat' | 'lemari';

export const WASH_STAGES: Array<{ key: WashStage; label: string; hint: string }> = [
  { key: 'kotor', label: 'Keranjang kotor', hint: 'Sudah dipakai, menunggu dicuci' },
  { key: 'dicuci', label: 'Sedang dicuci', hint: 'Di mesin / direndam' },
  { key: 'dijemur', label: 'Dijemur', hint: 'Pengingat cek kering aktif' },
  { key: 'kering', label: 'Sudah kering', hint: 'Siap diangkat & dilipat' },
  { key: 'dilipat', label: 'Sudah dilipat', hint: 'Tinggal masuk lemari' },
  { key: 'lemari', label: 'Di lemari', hint: 'Bersih dan siap dipakai' },
];

/**
 * Urutan TAB di layar utama: Lemari (halaman utama) lebih dulu, baru
 * tahap siklus cuci mengikuti alurnya. Beda dari WASH_STAGES yang urut
 * siklus untuk logika nextStage.
 */
export const STAGE_TABS: WashStage[] = [
  'lemari', 'kotor', 'dicuci', 'dijemur', 'kering', 'dilipat',
];

export const STAGE_TAB_LABEL: Record<WashStage, string> = {
  lemari: 'Lemari',
  kotor: 'Kotor',
  dicuci: 'Dicuci',
  dijemur: 'Dijemur',
  kering: 'Kering',
  dilipat: 'Dilipat',
};

/** Satu kalimat penjelasan per tahap untuk empty state. */
export const STAGE_EMPTY: Record<WashStage, { title: string; body: string }> = {
  lemari: {
    title: 'Lemari masih kosong',
    body: 'Pakaian bersihmu tinggal di sini. Tambahkan pakaian pertamamu.',
  },
  kotor: {
    title: 'Keranjang kotor kosong',
    body: 'Pakaian yang selesai dipakai pindahkan ke sini, menunggu dicuci.',
  },
  dicuci: {
    title: 'Tidak ada yang sedang dicuci',
    body: 'Pakaian dari keranjang kotor yang mulai dicuci pindahkan ke sini.',
  },
  dijemur: {
    title: 'Tidak ada jemuran',
    body: 'Pakaian yang dijemur muncul di sini, lengkap dengan pengingat cek kering.',
  },
  kering: {
    title: 'Belum ada yang kering',
    body: 'Jemuran yang sudah kering pindahkan ke sini sebelum dilipat.',
  },
  dilipat: {
    title: 'Tidak ada lipatan menunggu',
    body: 'Pakaian kering yang sudah dilipat pindahkan ke sini, tinggal masuk lemari.',
  },
};

export function nextStage(stage: WashStage): WashStage | null {
  const i = WASH_STAGES.findIndex((s) => s.key === stage);
  return i >= 0 && i < WASH_STAGES.length - 1 ? WASH_STAGES[i + 1].key : null;
}

const SELECT = `
  SELECT w.*, c.nama_kategori as nama_kategori
  FROM laundry_wardrobe w
  JOIN laundry_categories c ON c.id = w.category_id
`;

export function getWardrobeByStage(): Record<WashStage, WardrobeItem[]> {
  const rows = db.getAllSync<WardrobeItem>(`${SELECT} ORDER BY w.status_at DESC, w.nama_baju`);
  const grouped: Record<WashStage, WardrobeItem[]> = {
    kotor: [], dicuci: [], dijemur: [], kering: [], dilipat: [], lemari: [],
  };
  for (const row of rows) {
    const stage = (WASH_STAGES.some((s) => s.key === row.status_cuci)
      ? row.status_cuci
      : 'lemari') as WashStage;
    grouped[stage].push(row);
  }
  return grouped;
}

export function setWashStage(id: number, stage: WashStage): void {
  db.runSync('UPDATE laundry_wardrobe SET status_cuci = ?, status_at = ? WHERE id = ?', [
    stage,
    new Date().toISOString(),
    id,
  ]);
}

/** Pindah banyak pakaian ke satu tahap dalam satu transaksi (batch massal). */
export function setWashStageBatch(ids: number[], stage: WashStage): void {
  if (ids.length === 0) return;
  const now = new Date().toISOString();
  db.withTransactionSync(() => {
    for (const id of ids) {
      db.runSync('UPDATE laundry_wardrobe SET status_cuci = ?, status_at = ? WHERE id = ?', [
        stage,
        now,
        id,
      ]);
    }
  });
}

export function setJemurNotifIds(id: number, ids: string[] | null): void {
  db.runSync('UPDATE laundry_wardrobe SET jemur_notif_ids = ? WHERE id = ?', [
    ids && ids.length ? JSON.stringify(ids) : null,
    id,
  ]);
}

// ---- Stok perlengkapan ----

export interface Supply {
  id: number;
  nama: string;
  jenis: string;
  jumlah: number;
  satuan: string;
  ambang: number;
  updated_at: string;
}

export function getSupplies(): Supply[] {
  return db.getAllSync<Supply>('SELECT * FROM laundry_supplies ORDER BY nama');
}

export function createSupply(nama: string, jenis: string, satuan: string): void {
  db.runSync(
    'INSERT INTO laundry_supplies (nama, jenis, jumlah, satuan, ambang, updated_at) VALUES (?, ?, 1, ?, 1, ?)',
    [nama.trim(), jenis, satuan.trim() || 'botol', new Date().toISOString()]
  );
}

export function setSupplyAmount(id: number, jumlah: number): void {
  db.runSync('UPDATE laundry_supplies SET jumlah = ?, updated_at = ? WHERE id = ?', [
    Math.max(0, jumlah),
    new Date().toISOString(),
    id,
  ]);
}

export function deleteSupply(id: number): void {
  db.runSync('DELETE FROM laundry_supplies WHERE id = ?', [id]);
}

export function lowSupplies(): Supply[] {
  return getSupplies().filter((s) => s.jumlah <= s.ambang);
}
