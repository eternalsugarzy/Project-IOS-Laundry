import { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, Image, StyleSheet, ScrollView, Platform } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, spacing } from '../constants/theme';
import { promptAndPickPhoto } from '../lib/photos';

export interface OrderFormValues {
  tanggal_mulai: string;
  tanggal_selesai: string | null;
  harga_total: number;
  catatan: string | null;
  foto_struk_uri: string | null;
}

function toISO(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function fromISO(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function OrderForm({
  initial,
  onSubmit,
  submitLabel,
}: {
  initial?: OrderFormValues;
  onSubmit: (values: OrderFormValues) => void;
  submitLabel: string;
}) {
  const [mulai, setMulai] = useState(initial ? fromISO(initial.tanggal_mulai) : new Date());
  const [selesai, setSelesai] = useState<Date | null>(initial?.tanggal_selesai ? fromISO(initial.tanggal_selesai) : null);
  const [showMulaiPicker, setShowMulaiPicker] = useState(false);
  const [showSelesaiPicker, setShowSelesaiPicker] = useState(false);
  const [harga, setHarga] = useState(initial ? String(initial.harga_total) : '');
  const [catatan, setCatatan] = useState(initial?.catatan ?? '');
  const [strukUri, setStrukUri] = useState<string | null>(initial?.foto_struk_uri ?? null);

  async function handlePickStruk() {
    const uri = await promptAndPickPhoto();
    if (uri) setStrukUri(uri);
  }

  function handleSubmit() {
    onSubmit({
      tanggal_mulai: toISO(mulai),
      tanggal_selesai: selesai ? toISO(selesai) : null,
      harga_total: Number(harga) || 0,
      catatan: catatan.trim() || null,
      foto_struk_uri: strukUri,
    });
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.label}>Tanggal Mulai</Text>
      <TouchableOpacity style={styles.dateField} onPress={() => setShowMulaiPicker(true)}>
        <Text style={styles.dateText}>{toISO(mulai)}</Text>
      </TouchableOpacity>
      {showMulaiPicker && (
        <DateTimePicker
          value={mulai}
          mode="date"
          display={Platform.OS === 'ios' ? 'inline' : 'default'}
          onChange={(_, date) => {
            setShowMulaiPicker(Platform.OS === 'ios');
            if (date) setMulai(date);
          }}
        />
      )}

      <Text style={styles.label}>Tanggal Selesai (estimasi)</Text>
      <TouchableOpacity style={styles.dateField} onPress={() => setShowSelesaiPicker(true)}>
        <Text style={styles.dateText}>{selesai ? toISO(selesai) : 'Belum ditentukan'}</Text>
      </TouchableOpacity>
      {selesai && (
        <TouchableOpacity onPress={() => setSelesai(null)}>
          <Text style={styles.clearText}>Hapus tanggal selesai</Text>
        </TouchableOpacity>
      )}
      {showSelesaiPicker && (
        <DateTimePicker
          value={selesai ?? new Date()}
          mode="date"
          display={Platform.OS === 'ios' ? 'inline' : 'default'}
          onChange={(_, date) => {
            setShowSelesaiPicker(Platform.OS === 'ios');
            if (date) setSelesai(date);
          }}
        />
      )}

      <Text style={styles.label}>Harga Total</Text>
      <TextInput style={styles.input} value={harga} onChangeText={setHarga} keyboardType="numeric" placeholder="0" />

      <Text style={styles.label}>Catatan (opsional)</Text>
      <TextInput
        style={[styles.input, styles.multiline]}
        value={catatan}
        onChangeText={setCatatan}
        multiline
        placeholder="Catatan tambahan..."
      />

      <Text style={styles.label}>Foto Struk (opsional)</Text>
      <TouchableOpacity style={styles.photoBox} onPress={handlePickStruk}>
        {strukUri ? (
          <Image source={{ uri: strukUri }} style={styles.photoPreview} />
        ) : (
          <View style={styles.photoPlaceholder}>
            <Ionicons name="receipt-outline" size={28} color={colors.subtext} />
            <Text style={styles.photoText}>Tambah foto struk</Text>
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
  multiline: { minHeight: 80, textAlignVertical: 'top' },
  dateField: { backgroundColor: colors.card, borderRadius: radius.sm, padding: spacing.md },
  dateText: { fontSize: 16, color: colors.text },
  clearText: { color: colors.danger, fontSize: 13, marginTop: spacing.xs },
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
