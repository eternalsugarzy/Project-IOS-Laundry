// db/wardrobe.ts
import { db } from './client';
import { getAllBrands as getMasterBrands } from './brands';

export interface WardrobeItem {
  id: number;
  nama_baju: string;
  category_id: number;
  nama_kategori: string;
  foto_uri: string | null;
  merk: string | null;
  created_at: string;
  status_cuci: string;
  status_at: string | null;
  jemur_notif_ids: string | null;
}

export interface WardrobeInput {
  nama_baju: string;
  category_id: number;
  foto_uri: string | null;
  merk: string | null;
}

const SELECT = `
  SELECT w.*, c.nama_kategori as nama_kategori
  FROM laundry_wardrobe w
  JOIN laundry_categories c ON c.id = w.category_id
`;

export function getAllWardrobe(): WardrobeItem[] {
  return db.getAllSync<WardrobeItem>(`${SELECT} ORDER BY w.nama_baju`);
}

export function searchWardrobe(query: string): WardrobeItem[] {
  return db.getAllSync<WardrobeItem>(
    `${SELECT} WHERE w.nama_baju LIKE ? OR w.merk LIKE ? OR c.nama_kategori LIKE ? ORDER BY w.nama_baju`,
    [`%${query}%`, `%${query}%`, `%${query}%`]
  );
}

export function getWardrobeById(id: number): WardrobeItem | null {
  return db.getFirstSync<WardrobeItem>(`${SELECT} WHERE w.id = ?`, [id]);
}

export function getAllBrands(): string[] {
  return getMasterBrands().map((b) => b.nama_merk);
}

export function createWardrobeItem(input: WardrobeInput): WardrobeItem {
  const created_at = new Date().toISOString();
  const result = db.runSync(
    'INSERT INTO laundry_wardrobe (nama_baju, category_id, foto_uri, merk, created_at) VALUES (?, ?, ?, ?, ?)',
    [input.nama_baju, input.category_id, input.foto_uri, input.merk?.trim() || null, created_at]
  );
  const created = getWardrobeById(result.lastInsertRowId);
  if (!created) throw new Error('Gagal membuat baju baru.');
  return created;
}

export function updateWardrobeItem(id: number, input: WardrobeInput): void {
  db.runSync(
    'UPDATE laundry_wardrobe SET nama_baju = ?, category_id = ?, foto_uri = ?, merk = ? WHERE id = ?',
    [input.nama_baju, input.category_id, input.foto_uri, input.merk?.trim() || null, id]
  );
}

export function deleteWardrobeItem(id: number): { deletedPhotoUri: string | null } {
  const item = getWardrobeById(id);
  if (!item) throw new Error('Baju tidak ditemukan.');

  const usage = db.getFirstSync<{ count: number }>(
    'SELECT COUNT(*) as count FROM laundry_items WHERE wardrobe_id = ?',
    [id]
  );
  db.runSync('DELETE FROM laundry_wardrobe WHERE id = ?', [id]);

  const stillReferenced = (usage?.count ?? 0) > 0;
  return { deletedPhotoUri: stillReferenced ? null : item.foto_uri };
}
