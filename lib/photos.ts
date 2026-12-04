// lib/photos.ts
import * as ImagePicker from 'expo-image-picker';
import {
  documentDirectory,
  getInfoAsync,
  makeDirectoryAsync,
  copyAsync,
  deleteAsync,
} from 'expo-file-system/legacy';
import { Alert } from 'react-native';
import { db } from '../db/client';

const PHOTOS_DIR = documentDirectory + 'photos/';

async function ensurePhotosDir(): Promise<void> {
  const info = await getInfoAsync(PHOTOS_DIR);
  if (!info.exists) {
    await makeDirectoryAsync(PHOTOS_DIR, { intermediates: true });
  }
}

export async function pickAndSavePhoto(source: 'camera' | 'gallery'): Promise<string | null> {
  const permission =
    source === 'camera'
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permission.granted) return null;

  const result =
    source === 'camera'
      ? await ImagePicker.launchCameraAsync({ quality: 0.7 })
      : await ImagePicker.launchImageLibraryAsync({ quality: 0.7 });

  if (result.canceled || !result.assets?.[0]) return null;

  await ensurePhotosDir();
  const ext = result.assets[0].uri.split('.').pop() ?? 'jpg';
  const filename = `${Date.now()}-${Math.round(Math.random() * 1e6)}.${ext}`;
  const dest = PHOTOS_DIR + filename;
  await copyAsync({ from: result.assets[0].uri, to: dest });
  return dest;
}

export async function deletePhoto(uri: string | null): Promise<void> {
  if (!uri) return;
  const info = await getInfoAsync(uri);
  if (info.exists) {
    await deleteAsync(uri, { idempotent: true });
  }
}

export function promptAndPickPhoto(): Promise<string | null> {
  return new Promise((resolve) => {
    Alert.alert('Ambil Foto', 'Pilih sumber foto', [
      { text: 'Kamera', onPress: () => pickAndSavePhoto('camera').then(resolve) },
      { text: 'Galeri', onPress: () => pickAndSavePhoto('gallery').then(resolve) },
      { text: 'Batal', style: 'cancel', onPress: () => resolve(null) },
    ]);
  });
}

const PHOTO_PATH_COLUMNS: ReadonlyArray<readonly [table: string, column: string]> = [
  ['laundry_wardrobe', 'foto_uri'],
  ['laundry_items', 'foto_uri'],
  ['laundry_places', 'foto_uri'],
  ['laundry_orders', 'foto_struk_uri'],
];

async function findCurrentPhotoUri(stored: string): Promise<string | null> {
  const info = await getInfoAsync(stored);
  if (info.exists) return stored;
  const filename = stored.split('/').pop();
  if (!filename) return null;
  const candidate = PHOTOS_DIR + filename;
  if (candidate === stored) return null;
  const candidateInfo = await getInfoAsync(candidate);
  return candidateInfo.exists ? candidate : null;
}

/**
 * Perbaiki alamat foto yang tersimpan di database setelah folder data
 * aplikasi berpindah (mis. Expo Go naik SDK dan documentDirectory berubah).
 * Database mencatat alamat lengkap file, jadi alamat lama bisa menunjuk ke
 * lokasi yang sudah tidak ada walaupun file fotonya ikut terbawa ke folder
 * baru. Fungsi ini mencocokkan ulang berdasarkan nama file dan menulis
 * alamat yang benar kembali ke database. Aman dipanggil setiap aplikasi
 * dibuka: baris yang alamatnya masih valid tidak disentuh.
 */
export async function repairPhotoPaths(): Promise<void> {
  const resolved = new Map<string, string | null>();
  for (const [table, column] of PHOTO_PATH_COLUMNS) {
    const rows = db.getAllSync<{ id: number; uri: string }>(
      `SELECT id, ${column} AS uri FROM ${table} WHERE ${column} IS NOT NULL AND ${column} <> ''`
    );
    for (const row of rows) {
      if (!resolved.has(row.uri)) {
        resolved.set(row.uri, await findCurrentPhotoUri(row.uri));
      }
      const current = resolved.get(row.uri);
      if (current && current !== row.uri) {
        db.runSync(`UPDATE ${table} SET ${column} = ? WHERE id = ?`, [current, row.id]);
      }
    }
  }
}
