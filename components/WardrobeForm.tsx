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
import { radius, spacing } from '../constants/theme';
import { useTheme } from '../context/ThemeContext';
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
  const { colors, isDark } = useTheme();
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
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
    >
      {/* Input Nama Baju */}
      <View style={styles.section}>
        <Text style={[styles.label, { color: colors.text }]}>Nama Pakaian</Text>
        <TextInput
          style={[
            styles.input,
            {
              backgroundColor: colors.card,
              borderColor: colors.border,
              color: colors.text,
            },
          ]}
          value={nama}
          onChangeText={setNama}
          placeholder="Contoh: Kemeja Formal Putih, Kaos Oversize"
          placeholderTextColor={colors.subtext}
        />
      </View>

      {/* Input Merk Pakaian */}
      <View style={styles.section}>
        <Text style={[styles.label, { color: colors.text }]}>Merk / Brand (Opsional)</Text>
        <TextInput
          style={[
            styles.input,
            {
              backgroundColor: colors.card,
              borderColor: colors.border,
              color: colors.text,
            },
          ]}
          value={merk}
          onChangeText={setMerk}
          placeholder="Contoh: Uniqlo, Zara, H&M, Erigo, Nike"
          placeholderTextColor={colors.subtext}
        />
      </View>

      {/* Picker Kategori */}
      <View style={styles.section}>
        <Text style={[styles.label, { color: colors.text }]}>Kategori</Text>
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
        <Text style={[styles.label, { color: colors.text }]}>Foto Pakaian (Opsional)</Text>
        {fotoUri ? (
          <View
            style={[
              styles.photoContainer,
              {
                backgroundColor: colors.card,
                borderColor: colors.border,
              },
            ]}
          >
            <Image source={{ uri: fotoUri }} style={styles.photoPreview} />
            <View style={styles.photoActions}>
              <TouchableOpacity
                style={[
                  styles.photoActionBtn,
                  {
                    backgroundColor: colors.background,
                    borderColor: colors.border,
                  },
                ]}
                onPress={handlePickPhoto}
              >
                <Ionicons name="camera" size={16} color={colors.accent} />
                <Text style={[styles.photoActionText, { color: colors.accent }]}>Ganti Foto</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.photoActionBtn,
                  {
                    backgroundColor: colors.background,
                    borderColor: colors.danger,
                  },
                ]}
                onPress={handleRemovePhoto}
              >
                <Ionicons name="trash" size={16} color={colors.danger} />
                <Text style={[styles.photoActionText, { color: colors.danger }]}>Hapus</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          <TouchableOpacity
            style={[
              styles.photoPlaceholder,
              {
                backgroundColor: colors.card,
                borderColor: colors.border,
              },
            ]}
            onPress={handlePickPhoto}
            activeOpacity={0.7}
          >
            <View style={[styles.cameraIconCircle, { backgroundColor: colors.accentLight }]}>
              <Ionicons name="camera-outline" size={26} color={colors.accent} />
            </View>
            <Text style={[styles.photoTitle, { color: colors.text }]}>Ambil / Pilih Foto Baju</Text>
            <Text style={[styles.photoSubtitle, { color: colors.subtext }]}>
              Membantu mengidentifikasi baju saat pengambilan
            </Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Tombol Simpan */}
      <TouchableOpacity
        style={[
          styles.submitButton,
          {
            backgroundColor: colors.accent,
            shadowColor: colors.accent,
          },
        ]}
        onPress={handleSubmit}
        activeOpacity={0.8}
      >
        <Ionicons name="checkmark-circle-outline" size={20} color="#FFFFFF" />
        <Text style={styles.submitText}>{submitLabel}</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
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
    marginLeft: 2,
  },
  input: {
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 14,
    fontSize: 15,
    borderWidth: 1,
  },
  photoContainer: {
    borderRadius: radius.md,
    padding: spacing.sm,
    borderWidth: 1,
    alignItems: 'center',
  },
  photoPreview: {
    width: '100%',
    height: 220,
    borderRadius: radius.sm,
    backgroundColor: '#94A3B8',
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
  },
  photoActionText: {
    fontSize: 13,
    fontWeight: '600',
  },
  photoPlaceholder: {
    height: 150,
    borderRadius: radius.md,
    borderWidth: 1.5,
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
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  photoTitle: {
    fontSize: 14,
    fontWeight: '600',
  },
  photoSubtitle: {
    fontSize: 12,
    textAlign: 'center',
  },
  submitButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    borderRadius: radius.md,
    paddingVertical: 15,
    marginTop: spacing.sm,
    shadowOffset: { width: 0, height: 4 },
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
