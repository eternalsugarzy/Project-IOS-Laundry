// db/brands.ts
import { db } from './client';

export interface Brand {
  id: number;
  nama_merk: string;
}

export function getAllBrands(): Brand[] {
  return db.getAllSync<Brand>('SELECT * FROM laundry_brands ORDER BY nama_merk ASC');
}

export function getBrandById(id: number): Brand | null {
  return db.getFirstSync<Brand>('SELECT * FROM laundry_brands WHERE id = ?', [id]);
}

export function getBrandByName(name: string): Brand | null {
  return db.getFirstSync<Brand>('SELECT * FROM laundry_brands WHERE LOWER(nama_merk) = LOWER(?)', [
    name.trim(),
  ]);
}

export function createBrand(nama_merk: string): Brand {
  const trimmed = nama_merk.trim();
  if (!trimmed) throw new Error('Nama merk tidak boleh kosong.');

  const existing = getBrandByName(trimmed);
  if (existing) return existing;

  const result = db.runSync('INSERT INTO laundry_brands (nama_merk) VALUES (?)', [trimmed]);
  const created = getBrandById(result.lastInsertRowId);
  if (!created) throw new Error('Gagal menambahkan merk baru.');
  return created;
}

export function updateBrand(id: number, nama_merk: string): void {
  const trimmed = nama_merk.trim();
  if (!trimmed) throw new Error('Nama merk tidak boleh kosong.');

  const old = getBrandById(id);
  if (!old) throw new Error('Merk tidak ditemukan.');

  db.runSync('UPDATE laundry_brands SET nama_merk = ? WHERE id = ?', [trimmed, id]);

  // Sinkronkan nama merk di tabel pakaian dan item
  db.runSync('UPDATE laundry_wardrobe SET merk = ? WHERE merk = ?', [trimmed, old.nama_merk]);
  db.runSync('UPDATE laundry_items SET merk = ? WHERE merk = ?', [trimmed, old.nama_merk]);
}

export function deleteBrand(id: number): void {
  const brand = getBrandById(id);
  if (!brand) throw new Error('Merk tidak ditemukan.');

  db.runSync('DELETE FROM laundry_brands WHERE id = ?', [id]);
}

export function getBrandUsageCount(brandName: string): number {
  const row = db.getFirstSync<{ count: number }>(
    'SELECT COUNT(*) as count FROM laundry_wardrobe WHERE merk = ?',
    [brandName]
  );
  return row?.count ?? 0;
}

export function searchBrands(query: string): Brand[] {
  const trimmed = query.trim();
  if (!trimmed) return getAllBrands();
  return db.getAllSync<Brand>(
    'SELECT * FROM laundry_brands WHERE nama_merk LIKE ? ORDER BY nama_merk ASC',
    [`%${trimmed}%`]
  );
}
