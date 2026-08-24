// components/WardrobeForm.tsx
import { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Image,
  StyleSheet,
  ScrollView,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, spacing } from '../constants/theme';
import { Category, getAllCategories } from '../db/categories';
import { WardrobeInput } from '../db/wardrobe';
import { promptAndPickPhoto, deletePhoto } from '../lib/photos';
import { CategoryPicker } from './CategoryPicker';

export function WardrobeForm({
  initial,
  onSubmit,
  submitLabel,
}: {
  initial?: WardrobeInput;
  onSubmit: (input: WardrobeInput) => void;
  submitLabel: string;
}) {
  const [categories, setCategories] = useState<Category[]>(() => getAllCategories());
  const [nama, setNama] = useState(initial?.nama_baju ?? '');
  const [merk, setMerk] = useState(initial?.merk ?? '');
  const [categoryId, setCategoryId] = useState<number | null>(
    initial?.category_id ?? categories[0]?.id ?? null
  );
  const [fotoUri, setFotoUri] = useState<string | null>(initial?.foto_uri ?? null);

  async function handlePickPhoto() {
    const uri = await promptAndPickPhoto();
    if (uri) {
      setFotoUri(uri);
    }
  }

  function handleRemovePhoto() {
    Alert.alert('Hapus Foto', 'Hapus foto dari baju ini?', [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Hapus',
        style: 'destructive',
        onPress: async () => {
          if (fotoUri && fotoUri !== initial?.foto_uri) {
            await deletePhoto(fotoUri);
          }
          setFotoUri(null);
        },
      },
    ]);
  }

  function handleSubmit() {
    const trimmedNama = nama.trim();
    if (!trimmedNama) {
      Alert.alert('Perhatian', 'Nama baju tidak boleh kosong.');
      return;
    }
    if (!categoryId) {
      Alert.alert('Perhatian', 'Pilih kategori pakaian terlebih dahulu.');
      return;
    }

    onSubmit({
      nama_baju: trimmedNama,
      merk: merk.trim() || null,
      category_id: categoryId,
      foto_uri: fotoUri,
    });
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Input Nama Baju */}
      <View style={styles.section}>
        <Text style={styles.label}>Nama Pakaian</Text>
        <TextInput
          style={styles.input}
          value={nama}
          onChangeText={setNama}
          placeholder="Contoh: Kemeja Formal Putih, Kaos Oversize"
          placeholderTextColor={colors.subtext}
        />
      </View>

      {/* Input Merk Pakaian */}
      <View style={styles.section}>
        <Text style={styles.label}>Merk / Brand (Opsional)</Text>
        <TextInput
          style={styles.input}
          value={merk}
          onChangeText={setMerk}
          placeholder="Contoh: Uniqlo, Zara, H&M, Erigo, Nike"
          placeholderTextColor={colors.subtext}
        />
      </View>

      {/* Picker Kategori */}
      <View style={styles.section}>
        <Text style={styles.label}>Kategori</Text>
        <CategoryPicker
          categories={categories}
          selectedId={categoryId}
          onChange={setCategoryId}
          onCategoryCreated={(c) => {
            setCategories((prev) => [...prev, c]);
            setCategoryId(c.id);
          }}
        />
      </View>

      {/* Upload Foto Baju */}
      <View style={styles.section}>
        <Text style={styles.label}>Foto Pakaian (Opsional)</Text>
        {fotoUri ? (
          <View style={styles.photoContainer}>
            <Image source={{ uri: fotoUri }} style={styles.photoPreview} />
            <View style={styles.photoActions}>
              <TouchableOpacity style={styles.photoActionBtn} onPress={handlePickPhoto}>
                <Ionicons name="camera" size={16} color={colors.accent} />
                <Text style={styles.photoActionText}>Ganti Foto</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.photoActionBtn, { borderColor: '#FCA5A5' }]}
                onPress={handleRemovePhoto}
              >
                <Ionicons name="trash" size={16} color={colors.danger} />
                <Text style={[styles.photoActionText, { color: colors.danger }]}>Hapus</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          <TouchableOpacity style={styles.photoPlaceholder} onPress={handlePickPhoto} activeOpacity={0.7}>
            <View style={styles.cameraIconCircle}>
              <Ionicons name="camera-outline" size={26} color={colors.accent} />
            </View>
            <Text style={styles.photoTitle}>Ambil / Pilih Foto Baju</Text>
            <Text style={styles.photoSubtitle}>Membantu mengidentifikasi baju saat pengambilan</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Tombol Simpan */}
      <TouchableOpacity style={styles.submitButton} onPress={handleSubmit} activeOpacity={0.8}>
        <Ionicons name="checkmark-circle-outline" size={20} color="#FFFFFF" />
        <Text style={styles.submitText}>{submitLabel}</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: spacing.md,
    gap: spacing.md,
    paddingBottom: spacing.xl * 2,
  },
  section: {
    gap: spacing.xs,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.text,
    marginLeft: 2,
  },
  input: {
    backgroundColor: colors.card,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 14,
    fontSize: 15,
    color: colors.text,
    borderWidth: 1,
    borderColor: colors.border,
  },
  photoContainer: {
    backgroundColor: colors.card,
    borderRadius: radius.md,
    padding: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  photoPreview: {
    width: '100%',
    height: 220,
    borderRadius: radius.sm,
    backgroundColor: '#F3F4F6',
  },
  photoActions: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.sm,
    width: '100%',
  },
  photoActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
  },
  photoActionText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.accent,
  },
  photoPlaceholder: {
    height: 150,
    borderRadius: radius.md,
    backgroundColor: colors.card,
    borderWidth: 1.5,
    borderColor: '#D1D5DB',
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingHorizontal: spacing.md,
  },
  cameraIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#E6F4FE',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  photoTitle: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '600',
  },
  photoSubtitle: {
    color: colors.subtext,
    fontSize: 12,
    textAlign: 'center',
  },
  submitButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    backgroundColor: colors.accent,
    borderRadius: radius.md,
    paddingVertical: 15,
    marginTop: spacing.sm,
    shadowColor: colors.accent,
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 4,
  },
  submitText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 16,
  },
});
