// app/(tabs)/index.tsx — Hari Ini: siklus cuci di rumah sebagai pusat.
// Desain: kanvas tenang, satu aksen, hairline separator (prinsip Things 3);
// foto baju jadi fokus visual (prinsip ClosetLog). Tanpa gradasi, tanpa emoji-ikon.
import { useCallback, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { useFocusEffect, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { spacing, radius, typography } from '../../constants/theme';
import { useTheme } from '../../context/ThemeContext';
import {
  WASH_STAGES, WashStage, getWardrobeByStage, setWashStage,
  setJemurNotifIds, nextStage, lowSupplies, Supply,
} from '../../db/home';
import { WardrobeItem } from '../../db/wardrobe';
import { queryOrders, Order } from '../../db/orders';
import { scheduleJemuran, cancelJemuran } from '../../lib/notifications';
import { EmptyState } from '../../components/EmptyState';

const STAGE_ICONS: Record<WashStage, keyof typeof Ionicons.glyphMap> = {
  kotor: 'basket-outline',
  dicuci: 'water-outline',
  dijemur: 'sunny-outline',
  kering: 'checkmark-circle-outline',
  dilipat: 'layers-outline',
  lemari: 'archive-outline',
};

function greeting(): string {
  const h = new Date().getHours();
  if (h >= 4 && h < 11) return 'Selamat pagi';
  if (h >= 11 && h < 15) return 'Selamat siang';
  if (h >= 15 && h < 18) return 'Selamat sore';
  return 'Selamat malam';
}

function sinceLabel(iso: string | null): string | null {
  if (!iso) return null;
  const mins = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
  if (mins < 60) return `${Math.max(1, mins)} mnt di tahap ini`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} jam di tahap ini`;
  return `${Math.floor(hours / 24)} hari di tahap ini`;
}

export default function HomeScreen() {
  const { colors } = useTheme();
  const [grouped, setGrouped] = useState<Record<WashStage, WardrobeItem[]>>({
    kotor: [], dicuci: [], dijemur: [], kering: [], dilipat: [], lemari: [],
  });
  const [activeOrders, setActiveOrders] = useState<Order[]>([]);
  const [low, setLow] = useState<Supply[]>([]);

  const load = useCallback(() => {
    setGrouped(getWardrobeByStage());
    setActiveOrders(queryOrders().filter((o) => o.status !== 'sudah_diambil'));
    setLow(lowSupplies());
  }, []);

  useFocusEffect(load);

  const total = WASH_STAGES.reduce((n, s) => n + grouped[s.key].length, 0);
  const inCycle = total - grouped.lemari.length;

  async function moveTo(item: WardrobeItem, target: WashStage) {
    if (item.status_cuci === 'dijemur' && target !== 'dijemur') {
      await cancelJemuran(item.jemur_notif_ids);
      setJemurNotifIds(item.id, null);
    }
    setWashStage(item.id, target);
    if (target === 'dijemur') {
      const ids = await scheduleJemuran(item.nama_baju);
      setJemurNotifIds(item.id, ids);
    }
    load();
  }

  function advance(item: WardrobeItem) {
    const next = nextStage(item.status_cuci as WashStage);
    if (next) void moveTo(item, next);
  }

  function moveMenu(item: WardrobeItem) {
    Alert.alert(item.nama_baju, 'Pindahkan ke tahap:', [
      ...WASH_STAGES.filter((s) => s.key !== item.status_cuci).map((s) => ({
        text: s.label,
        onPress: () => void moveTo(item, s.key),
      })),
      { text: 'Batal', style: 'cancel' as const },
    ]);
  }

  function renderRow(item: WardrobeItem, stage: WashStage, last: boolean) {
    const next = nextStage(stage);
    const since = sinceLabel(item.status_at);
    const nextLabel = next
      ? WASH_STAGES.find((s) => s.key === next)?.label.replace('Keranjang ', '').replace('Sudah ', '')
      : null;
    return (
      <View
        key={item.id}
        style={[
          styles.row,
          !last && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
        ]}
      >
        <TouchableOpacity
          style={styles.rowMain}
          onPress={() => router.push(`/baju/${item.id}`)}
          onLongPress={() => moveMenu(item)}
          activeOpacity={0.6}
        >
          {item.foto_uri ? (
            <Image source={{ uri: item.foto_uri }} style={styles.thumb} contentFit="cover" />
          ) : (
            <View style={[styles.thumb, styles.thumbEmpty, { backgroundColor: colors.surfaceMuted }]}>
              <Ionicons name="shirt-outline" size={20} color={colors.subtext} />
            </View>
          )}
          <View style={styles.rowText}>
            <Text style={[typography.body, { color: colors.text }]} numberOfLines={1}>
              {item.nama_baju}
            </Text>
            <Text style={[typography.caption, { color: colors.subtext }]} numberOfLines={1}>
              {[item.nama_kategori, item.merk, since].filter(Boolean).join(' · ')}
            </Text>
          </View>
        </TouchableOpacity>
        {next ? (
          <TouchableOpacity
            style={[styles.advanceBtn, { backgroundColor: colors.accentLight }]}
            onPress={() => advance(item)}
            activeOpacity={0.7}
            accessibilityLabel={`Pindah ke ${nextLabel}`}
          >
            <Text style={[styles.advanceLabel, { color: colors.accent }]}>{nextLabel}</Text>
            <Ionicons name="arrow-forward" size={14} color={colors.accent} />
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            style={[styles.advanceBtn, { backgroundColor: colors.surfaceMuted }]}
            onPress={() => moveMenu(item)}
            activeOpacity={0.7}
          >
            <Text style={[styles.advanceLabel, { color: colors.subtext }]}>Pakai</Text>
          </TouchableOpacity>
        )}
      </View>
    );
  }

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
    >
      <Text style={[typography.largeTitle, { color: colors.text }]}>{greeting()}</Text>
      <Text style={[typography.subhead, styles.subtitle, { color: colors.subtext }]}>
        {total === 0
          ? 'Belum ada pakaian tercatat. Tambahkan pakaian pertamamu.'
          : inCycle === 0
            ? 'Semua pakaian bersih di lemari.'
            : `${inCycle} pakaian sedang dalam siklus cuci.`}
      </Text>

      {low.length > 0 && (
        <TouchableOpacity
          style={[styles.notice, { backgroundColor: colors.warningLight }]}
          onPress={() => router.push('/(tabs)/stok')}
          activeOpacity={0.7}
        >
          <Ionicons name="alert-circle-outline" size={18} color={colors.warning} />
          <Text style={[typography.subhead, { color: colors.text, flex: 1 }]}>
            Stok menipis: {low.map((s) => s.nama).join(', ')}. Waktunya beli ulang.
          </Text>
          <Ionicons name="chevron-forward" size={16} color={colors.subtext} />
        </TouchableOpacity>
      )}

      {total === 0 ? (
        <EmptyState
          icon="shirt-outline"
          title="Lemari masih kosong"
          subtitle="Tambahkan pakaian lewat tombol + di bawah, lalu lacak siklus cucinya di sini."
        />
      ) : (
        WASH_STAGES.filter((s) => grouped[s.key].length > 0).map((stage) => (
          <View key={stage.key} style={styles.section}>
            <View style={styles.sectionHeader}>
              <Ionicons name={STAGE_ICONS[stage.key]} size={16} color={colors.accent} />
              <Text style={[typography.sectionLabel, { color: colors.text }]}>
                {stage.label.toUpperCase()}
              </Text>
              <Text style={[typography.caption, { color: colors.subtext }]}>
                {grouped[stage.key].length}
              </Text>
            </View>
            <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
              {grouped[stage.key].map((item, i) =>
                renderRow(item, stage.key, i === grouped[stage.key].length - 1)
              )}
            </View>
            <Text style={[typography.caption, styles.hint, { color: colors.subtext }]}>
              {stage.hint}. Tekan lama pakaian untuk pindah tahap bebas.
            </Text>
          </View>
        ))
      )}

      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Ionicons name="storefront-outline" size={16} color={colors.subtext} />
          <Text style={[typography.sectionLabel, { color: colors.subtext }]}>LAUNDRY KILOAN</Text>
        </View>
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          {activeOrders.length === 0 ? (
            <TouchableOpacity
              style={styles.row}
              onPress={() => router.push('/order/pilih-tempat')}
              activeOpacity={0.6}
            >
              <Text style={[typography.body, { color: colors.text, flex: 1 }]}>
                Tidak ada order berjalan
              </Text>
              <Text style={[typography.subhead, { color: colors.accent }]}>Buat order</Text>
            </TouchableOpacity>
          ) : (
            activeOrders.map((o, i) => (
              <TouchableOpacity
                key={o.id}
                style={[
                  styles.row,
                  i < activeOrders.length - 1 && {
                    borderBottomWidth: StyleSheet.hairlineWidth,
                    borderBottomColor: colors.border,
                  },
                ]}
                onPress={() => router.push(`/order/${o.id}`)}
                activeOpacity={0.6}
              >
                <View style={{ flex: 1 }}>
                  <Text style={[typography.body, { color: colors.text }]} numberOfLines={1}>
                    {o.nama_tempat}
                  </Text>
                  <Text style={[typography.caption, { color: colors.subtext }]}>
                    {o.status === 'siap_diambil' ? 'Siap diambil' : 'Sedang diproses'}
                    {o.tanggal_selesai ? ` · estimasi ${o.tanggal_selesai}` : ''}
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={16} color={colors.subtext} />
              </TouchableOpacity>
            ))
          )}
        </View>
        <TouchableOpacity onPress={() => router.push('/order/history')} activeOpacity={0.6}>
          <Text style={[typography.subhead, styles.hint, { color: colors.accent }]}>
            Lihat histori order
          </Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: spacing.md, paddingBottom: 120 },
  subtitle: { marginTop: spacing.xs, marginBottom: spacing.lg },
  notice: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.sm,
    padding: spacing.md, borderRadius: radius.md, marginBottom: spacing.lg,
  },
  section: { marginBottom: spacing.lg },
  sectionHeader: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.sm,
    marginBottom: spacing.sm, paddingHorizontal: spacing.xs,
  },
  card: { borderRadius: radius.lg, borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden' },
  row: {
    flexDirection: 'row', alignItems: 'center',
    paddingVertical: spacing.sm + 2, paddingHorizontal: spacing.md,
    gap: spacing.sm, minHeight: 56,
  },
  rowMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  thumb: { width: 44, height: 44, borderRadius: radius.sm },
  thumbEmpty: { alignItems: 'center', justifyContent: 'center' },
  rowText: { flex: 1, gap: 2 },
  advanceBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingHorizontal: spacing.sm + 2, paddingVertical: 7, borderRadius: 999,
  },
  advanceLabel: { fontSize: 13, fontWeight: '600' },
  hint: { marginTop: spacing.sm, paddingHorizontal: spacing.xs },
});
