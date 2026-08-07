// components/PlaceForm.tsx
import { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, Image, StyleSheet, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, spacing } from '../constants/theme';
import { PlaceInput } from '../db/places';
import { promptAndPickPhoto } from '../lib/photos';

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
  const [fotoUri, setFotoUri] = useState<string | null>(initial?.foto_uri ?? null);

  async function handlePickPhoto() {
    const uri = await promptAndPickPhoto();
    if (uri) setFotoUri(uri);
  }

  function handleSubmit() {
    if (!nama.trim()) return;
    onSubmit({
      nama_tempat: nama.trim(),
      alamat: alamat.trim() || null,
      jam_buka: jamBuka.trim() || null,
      jam_tutup: jamTutup.trim() || null,
      foto_uri: fotoUri,
    });
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.label}>Nama Tempat</Text>
      <TextInput style={styles.input} value={nama} onChangeText={setNama} placeholder="MCR Laundry" />

      <Text style={styles.label}>Alamat (opsional)</Text>
      <TextInput style={styles.input} value={alamat} onChangeText={setAlamat} placeholder="Jl. Contoh No. 1" />

      <View style={styles.row}>
        <View style={styles.half}>
          <Text style={styles.label}>Jam Buka</Text>
          <TextInput style={styles.input} value={jamBuka} onChangeText={setJamBuka} placeholder="08:00" />
        </View>
        <View style={styles.half}>
          <Text style={styles.label}>Jam Tutup</Text>
          <TextInput style={styles.input} value={jamTutup} onChangeText={setJamTutup} placeholder="20:00" />
        </View>
      </View>

      <Text style={styles.label}>Foto (opsional)</Text>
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
  row: { flexDirection: 'row', gap: spacing.sm },
  half: { flex: 1 },
  photoBox: { marginTop: spacing.xs },
  photoPreview: { width: '100%', height: 160, borderRadius: radius.md },
  photoPlaceholder: {
    height: 160,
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
