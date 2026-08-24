// db/items.ts
import { db } from './client';

export type PickupStatus = 'belum_dicek' | 'ada' | 'hilang';

export interface OrderItem {
  id: number;
  order_id: number;
  wardrobe_id: number | null;
  nama_baju: string;
  category_id: number;
  nama_kategori: string;
  foto_uri: string | null;
  merk: string | null;
  status_pengambilan: PickupStatus;
}

export interface ItemEditInput {
  nama_baju: string;
  category_id: number;
  foto_uri: string | null;
  merk: string | null;
}

export interface LostItem {
  id: number;
  order_id: number;
  nama_baju: string;
  category_id: number;
  nama_kategori: string;
  foto_uri: string | null;
  merk: string | null;
  tanggal_mulai: string;
  nama_tempat: string;
}

export interface WashedClothStat {
  nama_baju: string;
  merk: string | null;
  nama_kategori: string;
  foto_uri: string | null;
  wash_count: number;
}

const SELECT = `
  SELECT i.*, c.nama_kategori as nama_kategori
  FROM laundry_items i
  JOIN laundry_categories c ON c.id = i.category_id
`;

export function getItemsByOrder(orderId: number): OrderItem[] {
  return db.getAllSync<OrderItem>(`${SELECT} WHERE i.order_id = ? ORDER BY i.id`, [orderId]);
}

export function getItemById(id: number): OrderItem | null {
  return db.getFirstSync<OrderItem>(`${SELECT} WHERE i.id = ?`, [id]);
}

export function addItemsToOrder(orderId: number, wardrobeIds: number[]): void {
  for (const wardrobeId of wardrobeIds) {
    const wardrobe = db.getFirstSync<{
      nama_baju: string;
      category_id: number;
      foto_uri: string | null;
      merk: string | null;
    }>(
      'SELECT nama_baju, category_id, foto_uri, merk FROM laundry_wardrobe WHERE id = ?',
      [wardrobeId]
    );
    if (!wardrobe) continue;
    db.runSync(
      `INSERT INTO laundry_items (order_id, wardrobe_id, nama_baju, category_id, foto_uri, merk, status_pengambilan)
       VALUES (?, ?, ?, ?, ?, ?, 'belum_dicek')`,
      [orderId, wardrobeId, wardrobe.nama_baju, wardrobe.category_id, wardrobe.foto_uri, wardrobe.merk]
    );
  }
}

export function updateItem(id: number, input: ItemEditInput): void {
  db.runSync('UPDATE laundry_items SET nama_baju = ?, category_id = ?, foto_uri = ?, merk = ? WHERE id = ?', [
    input.nama_baju,
    input.category_id,
    input.foto_uri,
    input.merk?.trim() || null,
    id,
  ]);
}

export function removeItemFromOrder(id: number): void {
  db.runSync('DELETE FROM laundry_items WHERE id = ?', [id]);
}

export function setPickupResult(orderId: number, keptItemIds: number[]): void {
  const items = getItemsByOrder(orderId);
  for (const item of items) {
    const status: PickupStatus = keptItemIds.includes(item.id) ? 'ada' : 'hilang';
    db.runSync('UPDATE laundry_items SET status_pengambilan = ? WHERE id = ?', [status, item.id]);
  }
}

export function markItemAsFound(itemId: number): void {
  db.runSync(`UPDATE laundry_items SET status_pengambilan = 'ada' WHERE id = ?`, [itemId]);
}

export function getAllLostItems(): LostItem[] {
  return db.getAllSync<LostItem>(`
    SELECT i.id, i.order_id, i.nama_baju, i.category_id, c.nama_kategori as nama_kategori, i.foto_uri, i.merk,
           o.tanggal_mulai, p.nama_tempat as nama_tempat
    FROM laundry_items i
    JOIN laundry_categories c ON c.id = i.category_id
    JOIN laundry_orders o ON o.id = i.order_id
    JOIN laundry_places p ON p.id = o.place_id
    WHERE i.status_pengambilan = 'hilang'
    ORDER BY o.tanggal_mulai DESC
  `);
}

export function getMostWashedClothes(): WashedClothStat[] {
  return db.getAllSync<WashedClothStat>(`
    SELECT i.nama_baju, i.merk, c.nama_kategori as nama_kategori, i.foto_uri, COUNT(*) as wash_count
    FROM laundry_items i
    JOIN laundry_categories c ON c.id = i.category_id
    GROUP BY i.nama_baju, i.merk
    ORDER BY wash_count DESC
    LIMIT 5
  `);
}
