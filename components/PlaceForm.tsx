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
import { radius, spacing } from '../constants/theme';
import { useTheme } from '../context/ThemeContext';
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
  const { colors, isDark } = useTheme();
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
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
    >
      {/* Nama Tempat & Favorite Toggle */}
      <View style={styles.section}>
        <View style={styles.labelRow}>
          <Text style={[styles.label, { color: colors.text }]}>Nama Tempat Laundry</Text>
          <TouchableOpacity
            style={[
              styles.favoriteToggle,
              { backgroundColor: isFavorite ? '#FEF3C7' : colors.card, borderColor: colors.border },
            ]}
            onPress={() => setIsFavorite((prev) => (prev ? 0 : 1))}
          >
            <Ionicons
              name={isFavorite ? 'star' : 'star-outline'}
              size={18}
              color={isFavorite ? '#EAB308' : colors.subtext}
            />
            <Text
              style={[
                styles.favoriteText,
                { color: isFavorite ? '#B45309' : colors.subtext, fontWeight: isFavorite ? '700' : '600' },
              ]}
            >
              {isFavorite ? 'Favorit' : 'Tandai Favorit'}
            </Text>
          </TouchableOpacity>
        </View>
        <TextInput
          style={[
            styles.input,
            { backgroundColor: colors.card, borderColor: colors.border, color: colors.text },
          ]}
          value={nama}
          onChangeText={setNama}
          placeholder="Contoh: Fresh Laundry, Clean & Speed"
          placeholderTextColor={colors.subtext}
        />
      </View>

      {/* Rating Bintang (1 - 5) */}
      <View style={styles.section}>
        <Text style={[styles.label, { color: colors.text }]}>Rating Kualitas ({rating} / 5 Bintang)</Text>
        <View
          style={[
            styles.starRow,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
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
        <Text style={[styles.label, { color: colors.text }]}>Alamat / Lokasi (Opsional)</Text>
        <TextInput
          style={[
            styles.input,
            styles.multiline,
            { backgroundColor: colors.card, borderColor: colors.border, color: colors.text },
          ]}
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
        <Text style={[styles.label, { color: colors.text }]}>Jam Operasional (Opsional)</Text>
        <View style={styles.row}>
          <View style={styles.half}>
            <TextInput
              style={[
                styles.input,
                { backgroundColor: colors.card, borderColor: colors.border, color: colors.text },
              ]}
              value={jamBuka}
              onChangeText={setJamBuka}
              placeholder="Buka: 08:00"
              placeholderTextColor={colors.subtext}
            />
          </View>
          <View style={styles.half}>
            <TextInput
              style={[
                styles.input,
                { backgroundColor: colors.card, borderColor: colors.border, color: colors.text },
              ]}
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
        <Text style={[styles.label, { color: colors.text }]}>Catatan Review / Kelebihan (Opsional)</Text>
        <TextInput
          style={[
            styles.input,
            styles.multiline,
            { backgroundColor: colors.card, borderColor: colors.border, color: colors.text },
          ]}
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
        <Text style={[styles.label, { color: colors.text }]}>Foto Tempat Laundry (Opsional)</Text>
        {fotoUri ? (
          <View
            style={[
              styles.photoContainer,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <Image source={{ uri: fotoUri }} style={styles.photoPreview} />
            <View style={styles.photoActions}>
              <TouchableOpacity
                style={[
                  styles.photoActionBtn,
                  { backgroundColor: colors.background, borderColor: colors.border },
                ]}
                onPress={handlePickPhoto}
              >
                <Ionicons name="camera" size={16} color={colors.accent} />
                <Text style={[styles.photoActionText, { color: colors.accent }]}>Ganti Foto</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.photoActionBtn,
                  { backgroundColor: colors.background, borderColor: colors.danger },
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
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
            onPress={handlePickPhoto}
          >
            <View style={[styles.cameraIconCircle, { backgroundColor: colors.accentLight }]}>
              <Ionicons name="storefront-outline" size={26} color={colors.accent} />
            </View>
            <Text style={[styles.photoTitle, { color: colors.text }]}>
              Tambah Foto Tempat Laundry
            </Text>
            <Text style={[styles.photoSubtitle, { color: colors.subtext }]}>
              Foto tampak depan atau plang laundry
            </Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Tombol Simpan */}
      <TouchableOpacity
        style={[
          styles.submitButton,
          { backgroundColor: colors.accent, shadowColor: colors.accent },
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
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    marginLeft: 2,
  },
  favoriteToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radius.sm,
    borderWidth: 1,
  },
  favoriteText: {
    fontSize: 11,
  },
  starRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: radius.md,
    padding: spacing.sm,
    borderWidth: 1,
  },
  input: {
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 14,
    fontSize: 15,
    borderWidth: 1,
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
    borderRadius: radius.md,
    padding: spacing.sm,
    borderWidth: 1,
    alignItems: 'center',
  },
  photoPreview: {
    width: '100%',
    height: 180,
    borderRadius: radius.sm,
    backgroundColor: '#94A3B8',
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
  },
  photoActionText: {
    fontSize: 13,
    fontWeight: '600',
  },
  photoPlaceholder: {
    height: 140,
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
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 1,
  },
  submitText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 16,
  },
});
