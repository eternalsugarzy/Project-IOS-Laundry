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
    exported_at: new Date().toISOString(),
    owner_name: getSetting('owner_name'),
    categories: getAllCategories(),
    places: getAllPlaces(),
    wardrobe: getAllWardrobe(),
    orders,
  };
}

export async function exportAndShare(): Promise<void> {
  const data = buildExportData();
  const path = FileSystem.documentDirectory + `laundry-export-${Date.now()}.json`;
  await FileSystem.writeAsStringAsync(path, JSON.stringify(data, null, 2));

  const available = await Sharing.isAvailableAsync();
  if (!available) throw new Error('Fitur share tidak tersedia di perangkat ini.');

  await Sharing.shareAsync(path, { mimeType: 'application/json' });
}
