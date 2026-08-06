// db/places.ts
import { db } from './client';

export interface Place {
  id: number;
  nama_tempat: string;
  alamat: string | null;
  jam_buka: string | null;
  jam_tutup: string | null;
  foto_uri: string | null;
  created_at: string;
}

export interface PlaceInput {
  nama_tempat: string;
  alamat: string | null;
  jam_buka: string | null;
  jam_tutup: string | null;
  foto_uri: string | null;
}

export function getAllPlaces(): Place[] {
  return db.getAllSync<Place>('SELECT * FROM laundry_places ORDER BY nama_tempat');
}

export function getPlaceById(id: number): Place | null {
  return db.getFirstSync<Place>('SELECT * FROM laundry_places WHERE id = ?', [id]);
}

export function createPlace(input: PlaceInput): Place {
  const created_at = new Date().toISOString();
  const result = db.runSync(
    `INSERT INTO laundry_places (nama_tempat, alamat, jam_buka, jam_tutup, foto_uri, created_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [input.nama_tempat, input.alamat, input.jam_buka, input.jam_tutup, input.foto_uri, created_at]
  );
  return { id: result.lastInsertRowId, created_at, ...input };
}

export function updatePlace(id: number, input: PlaceInput): void {
  db.runSync(
    `UPDATE laundry_places SET nama_tempat = ?, alamat = ?, jam_buka = ?, jam_tutup = ?, foto_uri = ?
     WHERE id = ?`,
    [input.nama_tempat, input.alamat, input.jam_buka, input.jam_tutup, input.foto_uri, id]
  );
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
    'SELECT * FROM laundry_places WHERE nama_tempat LIKE ? ORDER BY nama_tempat',
    [`%${query}%`]
  );
}
