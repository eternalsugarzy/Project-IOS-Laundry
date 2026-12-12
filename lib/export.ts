// lib/export.ts
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { getAllCategories, Category } from '../db/categories';
import { getAllPlaces, Place } from '../db/places';
import { getAllWardrobe, WardrobeItem } from '../db/wardrobe';
import { queryOrders, Order } from '../db/orders';
import { getItemsByOrder, OrderItem } from '../db/items';
import { getSetting } from '../db/settings';
import { getSupplies, Supply } from '../db/home';
import { db } from '../db/client';

export interface ExportData {
  app: string;
  version: string;
  exported_at: string;
  owner_name: string | null;
  categories: Category[];
  places: Place[];
  wardrobe: WardrobeItem[];
  orders: Array<Order & { items: OrderItem[] }>;
  supplies?: Supply[];
}

export function buildExportData(): ExportData {
  const orders = queryOrders().map((order) => ({
    ...order,
    items: getItemsByOrder(order.id),
  }));
  return {
    app: 'Laundry Tracker',
    version: '1.7.0',
    exported_at: new Date().toISOString(),
    owner_name: getSetting('owner_name') ?? 'Muhammad (eternalsugarzy)',
    categories: getAllCategories(),
    places: getAllPlaces(),
    wardrobe: getAllWardrobe(),
    orders,
    supplies: getSupplies(),
  };
}

export async function exportAndShareJSON(): Promise<void> {
  const data = buildExportData();
  const path = `${FileSystem.documentDirectory}laundry-backup-${Date.now()}.json`;
  await FileSystem.writeAsStringAsync(path, JSON.stringify(data, null, 2));

  const available = await Sharing.isAvailableAsync();
  if (!available) throw new Error('Fitur share tidak didukung pada simulator ini.');

  await Sharing.shareAsync(path, {
    mimeType: 'application/json',
    dialogTitle: 'Simpan / Bagikan Backup JSON Laundry',
    UTI: 'public.json',
  });
}

export async function exportAndShareCSV(): Promise<void> {
  const orders = queryOrders();
  const rows = [
    ['ID Order', 'Tempat Laundry', 'Tanggal Masuk', 'Estimasi Selesai', 'Total Biaya (Rp)', 'Status', 'Catatan', 'Daftar Baju'].join(','),
  ];

  for (const o of orders) {
    const items = getItemsByOrder(o.id);
    const itemsText = items.map((i) => `${i.nama_baju}${i.merk ? ` (${i.merk})` : ''}`).join('; ');
    const safeCatatan = (o.catatan || '').replace(/"/g, '""');
    const safePlace = o.nama_tempat.replace(/"/g, '""');
    const safeItems = itemsText.replace(/"/g, '""');

    rows.push(
      [
        o.id,
        `"${safePlace}"`,
        o.tanggal_mulai,
        o.tanggal_selesai || '-',
        o.harga_total,
        o.status,
        `"${safeCatatan}"`,
        `"${safeItems}"`,
      ].join(',')
    );
  }

  const csvContent = rows.join('\n');
  const path = `${FileSystem.documentDirectory}laundry-laporan-${Date.now()}.csv`;
  await FileSystem.writeAsStringAsync(path, csvContent);

  const available = await Sharing.isAvailableAsync();
  if (!available) throw new Error('Fitur share tidak didukung pada simulator ini.');

  await Sharing.shareAsync(path, {
    mimeType: 'text/csv',
    dialogTitle: 'Buka / Bagikan Laporan CSV Excel Laundry',
    UTI: 'public.comma-separated-values-text',
  });
}

/**
 * Impor backup JSON (gabung, tidak menghapus data yang ada).
 * Kategori/tempat dicocokkan berdasarkan nama; pakaian & order ditambahkan baru.
 * Foto tidak ikut berpindah (path lokal perangkat asal) — foto_uri dikosongkan.
 */
export function importBackupJSON(jsonText: string): { pakaian: number; order: number; stok: number } {
  const data = JSON.parse(jsonText) as ExportData;
  if (!data || data.app !== 'Laundry Tracker' || !Array.isArray(data.wardrobe)) {
    throw new Error('Format file tidak dikenali sebagai backup Laundry Tracker.');
  }
  let pakaian = 0;
  let order = 0;
  let stok = 0;
  const now = new Date().toISOString();

  const categoryIdByName = new Map<string, number>();
  for (const c of getAllCategories()) categoryIdByName.set(c.nama_kategori.toLowerCase(), c.id);
  for (const c of data.categories ?? []) {
    const key = c.nama_kategori.toLowerCase();
    if (!categoryIdByName.has(key)) {
      const r = db.runSync('INSERT INTO laundry_categories (nama_kategori) VALUES (?)', [c.nama_kategori]);
      categoryIdByName.set(key, r.lastInsertRowId);
    }
  }
  const fallbackCategory = categoryIdByName.values().next().value as number;

  const placeIdByName = new Map<string, number>();
  for (const p of getAllPlaces()) placeIdByName.set(p.nama_tempat.toLowerCase(), p.id);
  for (const p of data.places ?? []) {
    const key = p.nama_tempat.toLowerCase();
    if (!placeIdByName.has(key)) {
      const r = db.runSync(
        'INSERT INTO laundry_places (nama_tempat, alamat, jam_buka, jam_tutup, foto_uri, rating, is_favorite, review, created_at) VALUES (?, ?, ?, ?, NULL, ?, ?, ?, ?)',
        [p.nama_tempat, p.alamat, p.jam_buka, p.jam_tutup, p.rating ?? 0, p.is_favorite ?? 0, p.review, p.created_at ?? now]
      );
      placeIdByName.set(key, r.lastInsertRowId);
    }
  }

  const wardrobeIdMap = new Map<number, number>();
  for (const w of data.wardrobe) {
    const catId =
      categoryIdByName.get((w.nama_kategori ?? '').toLowerCase()) ?? fallbackCategory;
    const r = db.runSync(
      'INSERT INTO laundry_wardrobe (nama_baju, category_id, foto_uri, merk, created_at, status_cuci, status_at) VALUES (?, ?, NULL, ?, ?, ?, ?)',
      [w.nama_baju, catId, w.merk, w.created_at ?? now, w.status_cuci ?? 'lemari', w.status_at ?? null]
    );
    wardrobeIdMap.set(w.id, r.lastInsertRowId);
    pakaian++;
  }

  for (const o of data.orders ?? []) {
    const placeId = placeIdByName.get((o.nama_tempat ?? '').toLowerCase());
    if (!placeId) continue;
    const r = db.runSync(
      'INSERT INTO laundry_orders (place_id, tanggal_mulai, tanggal_selesai, harga_total, status, catatan, foto_struk_uri, notification_id, created_at) VALUES (?, ?, ?, ?, ?, ?, NULL, NULL, ?)',
      [placeId, o.tanggal_mulai, o.tanggal_selesai, o.harga_total, o.status, o.catatan, o.created_at ?? now]
    );
    for (const item of o.items ?? []) {
      const catId =
        categoryIdByName.get((item.nama_kategori ?? '').toLowerCase()) ?? fallbackCategory;
      db.runSync(
        'INSERT INTO laundry_items (order_id, wardrobe_id, nama_baju, category_id, foto_uri, merk, status_pengambilan) VALUES (?, ?, ?, ?, NULL, ?, ?)',
        [
          r.lastInsertRowId,
          item.wardrobe_id ? wardrobeIdMap.get(item.wardrobe_id) ?? null : null,
          item.nama_baju,
          catId,
          item.merk,
          item.status_pengambilan ?? 'belum_dicek',
        ]
      );
    }
    order++;
  }

  for (const s of data.supplies ?? []) {
    db.runSync(
      'INSERT INTO laundry_supplies (nama, jenis, jumlah, satuan, ambang, updated_at) VALUES (?, ?, ?, ?, ?, ?)',
      [s.nama, s.jenis, s.jumlah, s.satuan, s.ambang, now]
    );
    stok++;
  }

  return { pakaian, order, stok };
}
