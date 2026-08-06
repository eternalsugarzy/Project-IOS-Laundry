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
