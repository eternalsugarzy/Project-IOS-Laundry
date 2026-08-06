// db/categories.ts
import { db } from './client';

export interface Category {
  id: number;
  nama_kategori: string;
}

const FALLBACK_NAME = 'Lainnya';

export function getAllCategories(): Category[] {
  return db.getAllSync<Category>('SELECT * FROM laundry_categories ORDER BY nama_kategori');
}

export function createCategory(nama: string): Category {
  const result = db.runSync('INSERT INTO laundry_categories (nama_kategori) VALUES (?)', [nama]);
  return { id: result.lastInsertRowId, nama_kategori: nama };
}

export function updateCategory(id: number, nama: string): void {
  db.runSync('UPDATE laundry_categories SET nama_kategori = ? WHERE id = ?', [nama, id]);
}

export function deleteCategory(id: number): void {
  const fallback = db.getFirstSync<Category>(
    'SELECT * FROM laundry_categories WHERE nama_kategori = ?',
    [FALLBACK_NAME]
  );
  if (!fallback) {
    throw new Error(`Kategori "${FALLBACK_NAME}" tidak ditemukan, tidak bisa hapus kategori.`);
  }
  if (fallback.id === id) {
    throw new Error(`Kategori "${FALLBACK_NAME}" tidak boleh dihapus.`);
  }
  db.runSync('UPDATE laundry_wardrobe SET category_id = ? WHERE category_id = ?', [fallback.id, id]);
  db.runSync('UPDATE laundry_items SET category_id = ? WHERE category_id = ?', [fallback.id, id]);
  db.runSync('DELETE FROM laundry_categories WHERE id = ?', [id]);
}
