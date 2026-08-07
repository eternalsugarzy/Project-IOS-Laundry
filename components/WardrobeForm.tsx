// components/WardrobeForm.tsx
import { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, Image, StyleSheet, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, spacing } from '../constants/theme';
import { Category, getAllCategories, createCategory } from '../db/categories';
import { WardrobeInput } from '../db/wardrobe';
import { promptAndPickPhoto } from '../lib/photos';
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
  const [categoryId, setCategoryId] = useState<number | null>(initial?.category_id ?? categories[0]?.id ?? null);
  const [fotoUri, setFotoUri] = useState<string | null>(initial?.foto_uri ?? null);

  async function handlePickPhoto() {
    const uri = await promptAndPickPhoto();
    if (uri) setFotoUri(uri);
  }

  function handleSubmit() {
    if (!nama.trim() || !categoryId) return;
    onSubmit({ nama_baju: nama.trim(), category_id: categoryId, foto_uri: fotoUri });
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.label}>Nama Baju</Text>
      <TextInput style={styles.input} value={nama} onChangeText={setNama} placeholder="Kemeja putih kotak-kotak" />

      <Text style={styles.label}>Kategori</Text>
      <CategoryPicker
        categories={categories}
        selectedId={categoryId}
        onChange={setCategoryId}
        onCategoryCreated={(c) => setCategories((prev) => [...prev, c])}
      />

      <Text style={styles.label}>Foto</Text>
      <TouchableOpacity style={styles.photoBox} onPress={handlePickPhoto}>
        {fotoUri ? (
          <Image source={{ uri: fotoUri }} style={styles.photoPreview} />
        ) : (
          <View style={styles.photoPlaceholder}>
            <Ionicons name="camera-outline" size={28} color={colors.subtext} />
            <Text style={styles.photoText}>Tambah foto</Text>
          </View>
        )}
      </TouchableOpacity>

      <TouchableOpacity style={styles.submitButton} onPress={handleSubmit}>
        <Text style={styles.submitText}>{submitLabel}</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: spacing.md, gap: spacing.sm },
  label: { fontSize: 13, color: colors.subtext, marginTop: spacing.sm },
  input: { backgroundColor: colors.card, borderRadius: radius.sm, padding: spacing.md, fontSize: 16, color: colors.text },
  photoBox: { marginTop: spacing.xs },
  photoPreview: { width: '100%', height: 180, borderRadius: radius.md },
  photoPlaceholder: {
    height: 180,
    borderRadius: radius.md,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
  },
  photoText: { color: colors.subtext, fontSize: 13 },
  submitButton: {
    backgroundColor: colors.accent,
    borderRadius: radius.md,
    paddingVertical: spacing.md,
    alignItems: 'center',
    marginTop: spacing.lg,
  },
  submitText: { color: '#FFFFFF', fontWeight: '600', fontSize: 16 },
});
