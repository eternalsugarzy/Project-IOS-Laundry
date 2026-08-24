// db/places.ts
import { db } from './client';

export interface Place {
  id: number;
  nama_tempat: string;
  alamat: string | null;
  jam_buka: string | null;
  jam_tutup: string | null;
  foto_uri: string | null;
  rating: number;
  is_favorite: number;
  review: string | null;
  created_at: string;
}

export interface PlaceInput {
  nama_tempat: string;
  alamat: string | null;
  jam_buka: string | null;
  jam_tutup: string | null;
  foto_uri: string | null;
  rating?: number;
  is_favorite?: number;
  review?: string | null;
}

export function getAllPlaces(): Place[] {
  return db.getAllSync<Place>('SELECT * FROM laundry_places ORDER BY is_favorite DESC, nama_tempat ASC');
}

export function getPlaceById(id: number): Place | null {
  return db.getFirstSync<Place>('SELECT * FROM laundry_places WHERE id = ?', [id]);
}

export function createPlace(input: PlaceInput): Place {
  const created_at = new Date().toISOString();
  const result = db.runSync(
    `INSERT INTO laundry_places (nama_tempat, alamat, jam_buka, jam_tutup, foto_uri, rating, is_favorite, review, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      input.nama_tempat,
      input.alamat,
      input.jam_buka,
      input.jam_tutup,
      input.foto_uri,
      input.rating ?? 0,
      input.is_favorite ?? 0,
      input.review ?? null,
      created_at,
    ]
  );
  const created = getPlaceById(result.lastInsertRowId);
  if (!created) throw new Error('Gagal menambahkan tempat laundry.');
  return created;
}

export function updatePlace(id: number, input: PlaceInput): void {
  db.runSync(
    `UPDATE laundry_places
     SET nama_tempat = ?, alamat = ?, jam_buka = ?, jam_tutup = ?, foto_uri = ?, rating = ?, is_favorite = ?, review = ?
     WHERE id = ?`,
    [
      input.nama_tempat,
      input.alamat,
      input.jam_buka,
      input.jam_tutup,
      input.foto_uri,
      input.rating ?? 0,
      input.is_favorite ?? 0,
      input.review ?? null,
      id,
    ]
  );
}

export function toggleFavoritePlace(id: number): number {
  const place = getPlaceById(id);
  if (!place) throw new Error('Tempat tidak ditemukan.');
  const newFav = place.is_favorite ? 0 : 1;
  db.runSync('UPDATE laundry_places SET is_favorite = ? WHERE id = ?', [newFav, id]);
  return newFav;
}

export function deletePlace(id: number): { deletedPhotoUri: string | null } {
  const place = getPlaceById(id);
  if (!place) throw new Error('Tempat tidak ditemukan.');

  const usage = db.getFirstSync<{ count: number }>(
    'SELECT COUNT(*) as count FROM laundry_orders WHERE place_id = ?',
    [id]
  );
  if ((usage?.count ?? 0) > 0) {
    throw new Error('Tempat ini masih punya riwayat order, tidak bisa dihapus.');
  }

  db.runSync('DELETE FROM laundry_places WHERE id = ?', [id]);
  return { deletedPhotoUri: place.foto_uri };
}

export function searchPlaces(query: string): Place[] {
  return db.getAllSync<Place>(
    'SELECT * FROM laundry_places WHERE nama_tempat LIKE ? OR alamat LIKE ? ORDER BY is_favorite DESC, nama_tempat ASC',
    [`%${query}%`, `%${query}%`]
  );
}
