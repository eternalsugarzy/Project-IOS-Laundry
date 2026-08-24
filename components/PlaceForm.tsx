// components/PlaceForm.tsx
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
import { PlaceInput } from '../db/places';
import { promptAndPickPhoto, deletePhoto } from '../lib/photos';

export function PlaceForm({
  initial,
  onSubmit,
  submitLabel,
}: {
  initial?: PlaceInput;
  onSubmit: (input: PlaceInput) => void;
  submitLabel: string;
}) {
  const [nama, setNama] = useState(initial?.nama_tempat ?? '');
  const [alamat, setAlamat] = useState(initial?.alamat ?? '');
  const [jamBuka, setJamBuka] = useState(initial?.jam_buka ?? '');
  const [jamTutup, setJamTutup] = useState(initial?.jam_tutup ?? '');
  const [rating, setRating] = useState(initial?.rating ?? 5);
  const [isFavorite, setIsFavorite] = useState(initial?.is_favorite ?? 0);
  const [review, setReview] = useState(initial?.review ?? '');
  const [fotoUri, setFotoUri] = useState<string | null>(initial?.foto_uri ?? null);

  async function handlePickPhoto() {
    const uri = await promptAndPickPhoto();
    if (uri) {
      setFotoUri(uri);
    }
  }

  function handleRemovePhoto() {
    Alert.alert('Hapus Foto', 'Hapus foto tempat laundry ini?', [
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
    const trimmed = nama.trim();
    if (!trimmed) {
      Alert.alert('Perhatian', 'Nama tempat laundry tidak boleh kosong.');
      return;
    }

    onSubmit({
      nama_tempat: trimmed,
      alamat: alamat.trim() || null,
      jam_buka: jamBuka.trim() || null,
      jam_tutup: jamTutup.trim() || null,
      rating,
      is_favorite: isFavorite,
      review: review.trim() || null,
      foto_uri: fotoUri,
    });
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Nama Tempat & Favorite Toggle */}
      <View style={styles.section}>
        <View style={styles.labelRow}>
          <Text style={styles.label}>Nama Tempat Laundry</Text>
          <TouchableOpacity
            style={styles.favoriteToggle}
            onPress={() => setIsFavorite((prev) => (prev ? 0 : 1))}
          >
            <Ionicons
              name={isFavorite ? 'star' : 'star-outline'}
              size={18}
              color={isFavorite ? '#EAB308' : colors.subtext}
            />
            <Text style={[styles.favoriteText, isFavorite === 1 && styles.favoriteTextActive]}>
              {isFavorite ? 'Favorit' : 'Tandai Favorit'}
            </Text>
          </TouchableOpacity>
        </View>
        <TextInput
          style={styles.input}
          value={nama}
          onChangeText={setNama}
          placeholder="Contoh: Fresh Laundry, Clean & Speed"
          placeholderTextColor={colors.subtext}
        />
      </View>

      {/* Rating Bintang (1 - 5) */}
      <View style={styles.section}>
        <Text style={styles.label}>Rating Kualitas ({rating} / 5 Bintang)</Text>
        <View style={styles.starRow}>
          {[1, 2, 3, 4, 5].map((star) => (
            <TouchableOpacity key={star} onPress={() => setRating(star)} activeOpacity={0.7}>
              <Ionicons
                name={star <= rating ? 'star' : 'star-outline'}
                size={30}
                color={star <= rating ? '#EAB308' : colors.subtext}
              />
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Alamat */}
      <View style={styles.section}>
        <Text style={styles.label}>Alamat / Lokasi (Opsional)</Text>
        <TextInput
          style={[styles.input, styles.multiline]}
          value={alamat}
          onChangeText={setAlamat}
          placeholder="Contoh: Jl. Kaliurang KM 5 No. 12"
          placeholderTextColor={colors.subtext}
          multiline
          numberOfLines={2}
        />
      </View>

      {/* Jam Operasional */}
      <View style={styles.section}>
        <Text style={styles.label}>Jam Operasional (Opsional)</Text>
        <View style={styles.row}>
          <View style={styles.half}>
            <TextInput
              style={styles.input}
              value={jamBuka}
              onChangeText={setJamBuka}
              placeholder="Buka: 08:00"
              placeholderTextColor={colors.subtext}
            />
          </View>
          <View style={styles.half}>
            <TextInput
              style={styles.input}
              value={jamTutup}
              onChangeText={setJamTutup}
              placeholder="Tutup: 21:00"
              placeholderTextColor={colors.subtext}
            />
          </View>
        </View>
      </View>

      {/* Review / Catatan Kelebihan */}
      <View style={styles.section}>
        <Text style={styles.label}>Catatan Review / Kelebihan (Opsional)</Text>
        <TextInput
          style={[styles.input, styles.multiline]}
          value={review}
          onChangeText={setReview}
          placeholder="Contoh: Wanginya tahan lama, setrika rapi, bisa kilat 1 hari"
          placeholderTextColor={colors.subtext}
          multiline
          numberOfLines={2}
        />
      </View>

      {/* Foto Tempat */}
      <View style={styles.section}>
        <Text style={styles.label}>Foto Tempat Laundry (Opsional)</Text>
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
          <TouchableOpacity style={styles.photoPlaceholder} onPress={handlePickPhoto}>
            <View style={styles.cameraIconCircle}>
              <Ionicons name="storefront-outline" size={26} color={colors.accent} />
            </View>
            <Text style={styles.photoTitle}>Tambah Foto Tempat Laundry</Text>
            <Text style={styles.photoSubtitle}>Foto tampak depan atau plang laundry</Text>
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
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.text,
    marginLeft: 2,
  },
  favoriteToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.sm,
  },
  favoriteText: {
    fontSize: 11,
    color: colors.subtext,
    fontWeight: '600',
  },
  favoriteTextActive: {
    color: '#B45309',
    fontWeight: '700',
  },
  starRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.card,
    borderRadius: radius.md,
    padding: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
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
  multiline: {
    minHeight: 60,
    textAlignVertical: 'top',
  },
  row: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  half: {
    flex: 1,
  },
  photoContainer: {
    backgroundColor: colors.card,
    borderRadius: radius.md,
    padding: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  photoPreview: {
    width: '100%',
    height: 180,
    borderRadius: radius.sm,
    backgroundColor: '#F3F4F6',
  },
  photoActions: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.sm,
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
    height: 140,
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
