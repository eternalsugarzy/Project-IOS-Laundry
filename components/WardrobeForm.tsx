// components/WardrobeForm.tsx — form pakaian (v1.9).
// Foto besar di atas sebagai fokus, field minimalis satu kolom,
// tombol simpan besar menempel di bawah agar selalu terlihat.
import { useState } from 'react';
import {
  View, Text, TextInput, Pressable, StyleSheet, ScrollView, Alert,
  KeyboardAvoidingView, Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { radius, spacing } from '../constants/theme';
import { useTheme } from '../context/ThemeContext';
import { Category, getAllCategories } from '../db/categories';
import { WardrobeInput } from '../db/wardrobe';
import { promptAndPickPhoto, deletePhoto } from '../lib/photos';
import { CategoryPicker } from './CategoryPicker';
import { BrandPicker } from './BrandPicker';

export function WardrobeForm({
  initial,
  onSubmit,
  submitLabel,
}: {
  initial?: WardrobeInput;
  onSubmit: (input: WardrobeInput) => void;
  submitLabel: string;
}) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [categories, setCategories] = useState<Category[]>(() => getAllCategories());
  const [nama, setNama] = useState(initial?.nama_baju ?? '');
  const [merk, setMerk] = useState<string | null>(initial?.merk ?? null);
  const [categoryId, setCategoryId] = useState<number | null>(
    initial?.category_id ?? categories[0]?.id ?? null
  );
  const [fotoUri, setFotoUri] = useState<string | null>(initial?.foto_uri ?? null);
  const [namaFocus, setNamaFocus] = useState(false);

  const canSave = nama.trim().length > 0 && categoryId != null;

  async function handlePickPhoto() {
    const uri = await promptAndPickPhoto();
    if (uri) setFotoUri(uri);
  }

  function handleRemovePhoto() {
    Alert.alert('Hapus Foto', 'Hapus foto dari pakaian ini?', [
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
    if (!nama.trim()) {
      Alert.alert('Perhatian', 'Nama pakaian tidak boleh kosong.');
      return;
    }
    if (!categoryId) {
      Alert.alert('Perhatian', 'Pilih kategori pakaian terlebih dahulu.');
      return;
    }
    onSubmit({
      nama_baju: nama.trim(),
      merk: merk ? merk.trim() : null,
      category_id: categoryId,
      foto_uri: fotoUri,
    });
  }

  return (
    <KeyboardAvoidingView
      style={[styles.flex, { backgroundColor: colors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        style={styles.flex}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Foto besar: ketuk untuk ambil/ganti */}
        <Pressable
          onPress={handlePickPhoto}
          style={({ pressed }) => [
            styles.photoHero,
            { backgroundColor: colors.surfaceMuted, opacity: pressed ? 0.85 : 1 },
          ]}
        >
          {fotoUri ? (
            <Image source={{ uri: fotoUri }} style={styles.photo} contentFit="cover" />
          ) : (
            <View style={styles.photoEmpty}>
              <View style={[styles.cameraCircle, { backgroundColor: colors.accentLight }]}>
                <Ionicons name="camera-outline" size={28} color={colors.accent} />
              </View>
              <Text style={[styles.photoTitle, { color: colors.text }]}>
                Tambah foto pakaian
              </Text>
              <Text style={[styles.photoSub, { color: colors.subtext }]}>
                Opsional — membantu mengenali pakaianmu
              </Text>
            </View>
          )}
          {fotoUri && (
            <>
              <View style={styles.photoHint}>
                <Ionicons name="camera" size={13} color="#FFFFFF" />
                <Text style={styles.photoHintText}>Ketuk untuk ganti</Text>
              </View>
              <Pressable
                onPress={handleRemovePhoto}
                hitSlop={8}
                style={({ pressed }) => [
                  styles.photoRemove,
                  { opacity: pressed ? 0.7 : 1 },
                ]}
              >
                <Ionicons name="trash-outline" size={17} color="#FFFFFF" />
              </Pressable>
            </>
          )}
        </Pressable>

        {/* Nama */}
        <View style={styles.section}>
          <Text style={[styles.label, { color: colors.subtext }]}>NAMA PAKAIAN</Text>
          <TextInput
            style={[
              styles.input,
              {
                backgroundColor: colors.surfaceMuted,
                borderColor: namaFocus ? colors.accent : 'transparent',
                color: colors.text,
              },
            ]}
            value={nama}
            onChangeText={setNama}
            onFocus={() => setNamaFocus(true)}
            onBlur={() => setNamaFocus(false)}
            placeholder="Contoh: Kaos hitam polos"
            placeholderTextColor={colors.subtext}
            returnKeyType="done"
          />
        </View>

        {/* Kategori */}
        <View style={styles.section}>
          <Text style={[styles.label, { color: colors.subtext }]}>KATEGORI</Text>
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

        {/* Merk */}
        <View style={styles.section}>
          <Text style={[styles.label, { color: colors.subtext }]}>MERK (OPSIONAL)</Text>
          <BrandPicker selectedBrand={merk} onChange={setMerk} />
        </View>
      </ScrollView>

      {/* Simpan: menempel di bawah, selalu terlihat */}
      <View
        style={[
          styles.saveBar,
          {
            backgroundColor: colors.background,
            borderTopColor: colors.border,
            paddingBottom: insets.bottom + spacing.sm,
          },
        ]}
      >
        <Pressable
          onPress={handleSubmit}
          style={({ pressed }) => [
            styles.saveBtn,
            {
              backgroundColor: canSave ? colors.accent : colors.surfaceMuted,
              opacity: pressed ? 0.85 : 1,
              transform: [{ scale: pressed ? 0.99 : 1 }],
            },
          ]}
        >
          <Text
            style={[
              styles.saveText,
              { color: canSave ? colors.onAccent : colors.subtext },
            ]}
            numberOfLines={1}
          >
            {submitLabel}
          </Text>
        </Pressable>
        {!canSave && (
          <Text style={[styles.saveHint, { color: colors.subtext }]}>
            Isi nama pakaian dulu untuk menyimpan.
          </Text>
        )}
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { padding: spacing.md, gap: spacing.lg, paddingBottom: spacing.xl },
  photoHero: {
    width: '100%', aspectRatio: 1.15, borderRadius: radius.xl, overflow: 'hidden',
  },
  photo: { width: '100%', height: '100%' },
  photoEmpty: {
    flex: 1, alignItems: 'center', justifyContent: 'center', gap: 6,
    paddingHorizontal: spacing.lg,
  },
  cameraCircle: {
    width: 56, height: 56, borderRadius: 28,
    alignItems: 'center', justifyContent: 'center', marginBottom: 4,
  },
  photoTitle: { fontSize: 16, fontWeight: '700', textAlign: 'center' },
  photoSub: { fontSize: 13, textAlign: 'center', lineHeight: 18 },
  photoHint: {
    position: 'absolute', left: 10, bottom: 10,
    flexDirection: 'row', alignItems: 'center', gap: 5,
    backgroundColor: 'rgba(0,0,0,0.55)', paddingHorizontal: 10, paddingVertical: 5,
    borderRadius: 999,
  },
  photoHintText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  photoRemove: {
    position: 'absolute', top: 10, right: 10,
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: 'rgba(0,0,0,0.55)',
    alignItems: 'center', justifyContent: 'center',
  },
  section: { gap: spacing.sm },
  label: { fontSize: 11.5, fontWeight: '800', letterSpacing: 1.2 },
  input: {
    height: 54, borderRadius: radius.md, borderWidth: 1.5,
    paddingHorizontal: spacing.md, fontSize: 16,
  },
  saveBar: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: spacing.md, paddingTop: spacing.sm, gap: 6,
  },
  saveBtn: {
    height: 54, borderRadius: 999,
    alignItems: 'center', justifyContent: 'center', paddingHorizontal: spacing.md,
  },
  saveText: { fontSize: 16, fontWeight: '800' },
  saveHint: { fontSize: 12.5, textAlign: 'center' },
});
