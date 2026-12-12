// app/(tabs)/stok.tsx — stok deterjen/pewangi/pelembut + pengingat beli ulang.
import { useCallback, useState } from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity, Alert, TextInput, Modal,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { spacing, radius, typography } from '../../constants/theme';
import { useTheme } from '../../context/ThemeContext';
import {
  Supply, getSupplies, createSupply, setSupplyAmount, deleteSupply,
} from '../../db/home';
import { EmptyState } from '../../components/EmptyState';

const JENIS_ICONS: Record<string, keyof typeof Ionicons.glyphMap> = {
  deterjen: 'flask-outline',
  pewangi: 'flower-outline',
  pelembut: 'leaf-outline',
  lainnya: 'cube-outline',
};

export default function StokScreen() {
  const { colors } = useTheme();
  const [supplies, setSupplies] = useState<Supply[]>([]);
  const [showAdd, setShowAdd] = useState(false);
  const [nama, setNama] = useState('');
  const [jenis, setJenis] = useState('deterjen');
  const [satuan, setSatuan] = useState('botol');

  const load = useCallback(() => setSupplies(getSupplies()), []);
  useFocusEffect(load);

  function change(s: Supply, delta: number) {
    setSupplyAmount(s.id, Math.round((s.jumlah + delta) * 10) / 10);
    load();
  }

  function confirmDelete(s: Supply) {
    Alert.alert('Hapus stok', `Hapus "${s.nama}" dari daftar stok?`, [
      { text: 'Batal', style: 'cancel' },
      { text: 'Hapus', style: 'destructive', onPress: () => { deleteSupply(s.id); load(); } },
    ]);
  }

  function add() {
    if (!nama.trim()) return;
    createSupply(nama, jenis, satuan);
    setNama(''); setSatuan('botol'); setJenis('deterjen'); setShowAdd(false);
    load();
  }

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
    >
      <Text style={[typography.largeTitle, { color: colors.text }]}>Stok</Text>
      <Text style={[typography.subhead, styles.subtitle, { color: colors.subtext }]}>
        Perlengkapan cuci di rumah. Stok di bawah ambang akan diingatkan di halaman Hari Ini.
      </Text>

      {supplies.length === 0 ? (
        <EmptyState
          icon="flask-outline"
          title="Belum ada stok tercatat"
          subtitle="Tambahkan deterjen, pewangi, atau pelembut yang kamu pakai di rumah."
        />
      ) : (
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          {supplies.map((s, i) => {
            const lowStock = s.jumlah <= s.ambang;
            return (
              <View
                key={s.id}
                style={[
                  styles.row,
                  i < supplies.length - 1 && {
                    borderBottomWidth: StyleSheet.hairlineWidth,
                    borderBottomColor: colors.border,
                  },
                ]}
              >
                <View style={[styles.iconBox, { backgroundColor: lowStock ? colors.warningLight : colors.accentLight }]}>
                  <Ionicons
                    name={JENIS_ICONS[s.jenis] ?? 'cube-outline'}
                    size={20}
                    color={lowStock ? colors.warning : colors.accent}
                  />
                </View>
                <TouchableOpacity style={{ flex: 1 }} onLongPress={() => confirmDelete(s)} activeOpacity={0.7}>
                  <Text style={[typography.body, { color: colors.text }]} numberOfLines={1}>{s.nama}</Text>
                  <Text style={[typography.caption, { color: lowStock ? colors.warning : colors.subtext }]}>
                    {lowStock ? 'Menipis — waktunya beli ulang' : 'Stok aman'}
                  </Text>
                </TouchableOpacity>
                <View style={styles.stepper}>
                  <TouchableOpacity
                    style={[styles.stepBtn, { backgroundColor: colors.surfaceMuted }]}
                    onPress={() => change(s, -0.5)}
                    accessibilityLabel={`Kurangi ${s.nama}`}
                  >
                    <Ionicons name="remove" size={16} color={colors.text} />
                  </TouchableOpacity>
                  <Text style={[typography.headline, styles.amount, { color: colors.text }]}>
                    {s.jumlah % 1 === 0 ? s.jumlah : s.jumlah.toFixed(1)}
                    <Text style={[typography.caption, { color: colors.subtext }]}> {s.satuan}</Text>
                  </Text>
                  <TouchableOpacity
                    style={[styles.stepBtn, { backgroundColor: colors.surfaceMuted }]}
                    onPress={() => change(s, 0.5)}
                    accessibilityLabel={`Tambah ${s.nama}`}
                  >
                    <Ionicons name="add" size={16} color={colors.text} />
                  </TouchableOpacity>
                </View>
              </View>
            );
          })}
        </View>
      )}
      <Text style={[typography.caption, styles.hint, { color: colors.subtext }]}>
        Tombol −/+ mengubah stok per 0,5. Tekan lama item untuk menghapus.
      </Text>

      <TouchableOpacity
        style={[styles.addBtn, { backgroundColor: colors.accent }]}
        onPress={() => setShowAdd(true)}
        activeOpacity={0.8}
      >
        <Ionicons name="add" size={18} color={colors.onAccent} />
        <Text style={[typography.headline, { color: colors.onAccent }]}>Tambah stok</Text>
      </TouchableOpacity>

      <Modal visible={showAdd} transparent animationType="slide" onRequestClose={() => setShowAdd(false)}>
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, { backgroundColor: colors.card }]}>
            <Text style={[typography.title, { color: colors.text }]}>Stok baru</Text>
            <TextInput
              style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
              placeholder="Nama, mis. Deterjen cair"
              placeholderTextColor={colors.subtext}
              value={nama}
              onChangeText={setNama}
              autoFocus
            />
            <View style={styles.chips}>
              {Object.keys(JENIS_ICONS).map((j) => (
                <TouchableOpacity
                  key={j}
                  style={[
                    styles.chip,
                    { backgroundColor: jenis === j ? colors.accent : colors.surfaceMuted },
                  ]}
                  onPress={() => setJenis(j)}
                >
                  <Text style={{ color: jenis === j ? colors.onAccent : colors.text, fontWeight: '600', fontSize: 13 }}>
                    {j[0].toUpperCase() + j.slice(1)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            <TextInput
              style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
              placeholder="Satuan, mis. botol / pouch / kg"
              placeholderTextColor={colors.subtext}
              value={satuan}
              onChangeText={setSatuan}
            />
            <View style={styles.modalActions}>
              <TouchableOpacity onPress={() => setShowAdd(false)} style={styles.modalBtn}>
                <Text style={[typography.headline, { color: colors.subtext }]}>Batal</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={add} style={styles.modalBtn}>
                <Text style={[typography.headline, { color: colors.accent }]}>Simpan</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: spacing.md, paddingBottom: 120 },
  subtitle: { marginTop: spacing.xs, marginBottom: spacing.lg },
  card: { borderRadius: radius.lg, borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden' },
  row: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.md,
    paddingVertical: spacing.md, paddingHorizontal: spacing.md, minHeight: 64,
  },
  iconBox: {
    width: 40, height: 40, borderRadius: radius.sm,
    alignItems: 'center', justifyContent: 'center',
  },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  stepBtn: {
    width: 30, height: 30, borderRadius: 15,
    alignItems: 'center', justifyContent: 'center',
  },
  amount: { minWidth: 64, textAlign: 'center' },
  hint: { marginTop: spacing.sm, paddingHorizontal: spacing.xs },
  addBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm,
    marginTop: spacing.lg, paddingVertical: 14, borderRadius: radius.md,
  },
  modalBackdrop: {
    flex: 1, backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl,
    padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xl,
  },
  input: {
    borderWidth: StyleSheet.hairlineWidth, borderRadius: radius.md,
    paddingHorizontal: spacing.md, paddingVertical: 12, fontSize: 16,
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: { paddingHorizontal: spacing.md, paddingVertical: 8, borderRadius: 999 },
  modalActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: spacing.lg },
  modalBtn: { paddingVertical: spacing.sm, paddingHorizontal: spacing.sm },
});
