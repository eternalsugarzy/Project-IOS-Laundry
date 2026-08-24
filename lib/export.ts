// lib/export.ts
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { getAllCategories, Category } from '../db/categories';
import { getAllPlaces, Place } from '../db/places';
import { getAllWardrobe, WardrobeItem } from '../db/wardrobe';
import { queryOrders, Order } from '../db/orders';
import { getItemsByOrder, OrderItem } from '../db/items';
import { getSetting } from '../db/settings';

export interface ExportData {
  app: string;
  version: string;
  exported_at: string;
  owner_name: string | null;
  categories: Category[];
  places: Place[];
  wardrobe: WardrobeItem[];
  orders: Array<Order & { items: OrderItem[] }>;
}

export function buildExportData(): ExportData {
  const orders = queryOrders().map((order) => ({
    ...order,
    items: getItemsByOrder(order.id),
  }));
  return {
    app: 'Laundry Tracker',
    version: '1.2.0',
    exported_at: new Date().toISOString(),
    owner_name: getSetting('owner_name') ?? 'Muhammad (eternalsugarzy)',
    categories: getAllCategories(),
    places: getAllPlaces(),
    wardrobe: getAllWardrobe(),
    orders,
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
