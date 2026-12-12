// app/(tabs)/index.tsx — Cucian (v1.8).
// Rombak total: tahap siklus cuci jadi TAB sendiri-sendiri (strip tab yang
// bisa digeser, tiap tab hanya isi tahap itu + jumlahnya), pakaian tampil
// sebagai grid foto besar, dan mode Pilih untuk pindah BATCH massal.
// Bahasa visual: editorial minimalis — judul besar tegas, chrome seminimal
// mungkin, satu aksen. Tanpa gradasi, tanpa emoji-ikon, tanpa kartu bertumpuk.
import { useCallback, useMemo, useState } from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity, Alert,
  useWindowDimensions, ActivityIndicator,
} from 'react-native';
import { useFocusEffect, router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { spacing, radius } from '../../constants/theme';
import { useTheme } from '../../context/ThemeContext';
import {
  WASH_STAGES, WashStage, getWardrobeByStage, setWashStageBatch,
  setJemurNotifIds, lowSupplies, Supply,
} from '../../db/home';
import { WardrobeItem } from '../../db/wardrobe';
import { queryOrders, Order } from '../../db/orders';
import { scheduleJemuran, cancelJemuran } from '../../lib/notifications';

const STAGE_ICONS: Record<WashStage, keyof typeof Ionicons.glyphMap> = {
  kotor: 'basket-outline',
  dicuci: 'water-outline',
  dijemur: 'sunny-outline',
  kering: 'checkmark-circle-outline',
  dilipat: 'layers-outline',
  lemari: 'archive-outline',
};

// Label tab pendek agar strip tab ringkas.
const STAGE_TAB_LABEL: Record<WashStage, string> = {
  kotor: 'Kotor',
  dicuci: 'Dicuci',
  dijemur: 'Dijemur',
  kering: 'Kering',
  dilipat: 'Dilipat',
  lemari: 'Lemari',
};

function sinceLabel(iso: string | null): string | null {
  if (!iso) return null;
  const mins = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
  if (mins < 60) return `${Math.max(1, mins)} mnt`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} jam`;
  return `${Math.floor(hours / 24)} hari`;
}

const EMPTY_GROUPED: Record<WashStage, WardrobeItem[]> = {
  kotor: [], dicuci: [], dijemur: [], kering: [], dilipat: [], lemari: [],
};

export default function CucianScreen() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [grouped, setGrouped] = useState(EMPTY_GROUPED);
  const [activeOrders, setActiveOrders] = useState<Order[]>([]);
  const [low, setLow] = useState<Supply[]>([]);
  const [stage, setStage] = useState<WashStage>('kotor');
  const [selecting, setSelecting] = useState(false);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [moving, setMoving] = useState(false);

  const load = useCallback(() => {
    setGrouped(getWardrobeByStage());
    setActiveOrders(queryOrders().filter((o) => o.status !== 'sudah_diambil'));
    setLow(lowSupplies());
  }, []);

  useFocusEffect(load);

  const items = grouped[stage];
  const total = useMemo(
    () => WASH_STAGES.reduce((n, s) => n + grouped[s.key].length, 0),
    [grouped]
  );
  const inCycle = total - grouped.lemari.length;
  const allSelected = items.length > 0 && items.every((i) => selected.has(i.id));

  // Grid 2 kolom, foto besar.
  const gutter = spacing.sm;
  const cardW = (width - spacing.md * 2 - gutter) / 2;

  function exitSelect() {
    setSelecting(false);
    setSelected(new Set());
  }

  function toggle(item: WardrobeItem) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(item.id)) next.delete(item.id);
      else next.add(item.id);
      return next;
    });
  }

  function switchStage(next: WashStage) {
    setStage(next);
    // Pilihan dipertahankan lintas tab agar batch bisa lintas tahap.
  }

  async function moveBatch(target: WashStage) {
    const chosen = WASH_STAGES.flatMap((s) => grouped[s.key]).filter((i) =>
      selected.has(i.id)
    );
    if (chosen.length === 0 || moving) return;
    setMoving(true);
    try {
      // Pengingat jemuran per pakaian: batalkan yang keluar dari dijemur,
      // jadwalkan yang masuk ke dijemur.
      for (const item of chosen) {
        if (item.status_cuci === 'dijemur' && target !== 'dijemur') {
          await cancelJemuran(item.jemur_notif_ids);
          setJemurNotifIds(item.id, null);
        }
      }
      setWashStageBatch(chosen.map((i) => i.id), target);
      if (target === 'dijemur') {
        for (const item of chosen) {
          if (item.status_cuci !== 'dijemur') {
            const ids = await scheduleJemuran(item.nama_baju);
            setJemurNotifIds(item.id, ids);
          }
        }
      }
      exitSelect();
      setStage(target);
      load();
    } finally {
      setMoving(false);
    }
  }

  function addMenu() {
    Alert.alert('Tambah', 'Mau menambahkan apa?', [
      { text: 'Pakaian baru', onPress: () => router.push('/baju/new') },
      { text: 'Order laundry kiloan', onPress: () => router.push('/order/pilih-tempat') },
      { text: 'Batal', style: 'cancel' },
    ]);
  }

  function renderCard(item: WardrobeItem) {
    const isSel = selected.has(item.id);
    const since = sinceLabel(item.status_at);
    return (
      <TouchableOpacity
        key={item.id}
        style={{ width: cardW }}
        activeOpacity={0.75}
        onPress={() => {
          if (selecting) toggle(item);
          else router.push(`/baju/${item.id}`);
        }}
        onLongPress={() => {
          if (!selecting) {
            setSelecting(true);
            setSelected(new Set([item.id]));
          }
        }}
      >
        <View
          style={[
            styles.photoWrap,
            { backgroundColor: colors.surfaceMuted, height: cardW * 1.08 },
            isSel && { borderColor: colors.accent, borderWidth: 3 },
          ]}
        >
          {item.foto_uri ? (
            <Image source={{ uri: item.foto_uri }} style={styles.photo} contentFit="cover" />
          ) : (
            <View style={styles.photoEmpty}>
              <Ionicons name="shirt-outline" size={40} color={colors.subtext} />
            </View>
          )}
          {since && (
            <View style={styles.sincePill}>
              <Text style={styles.sinceText}>{since}</Text>
            </View>
          )}
          {selecting && (
            <View
              style={[
                styles.check,
                isSel
                  ? { backgroundColor: colors.accent, borderColor: colors.accent }
                  : { backgroundColor: 'rgba(255,255,255,0.85)', borderColor: colors.border },
              ]}
            >
              {isSel && <Ionicons name="checkmark" size={16} color={colors.onAccent} />}
            </View>
          )}
        </View>
        <Text style={[styles.cardName, { color: colors.text }]} numberOfLines={1}>
          {item.nama_baju}
        </Text>
        <Text style={[styles.cardMeta, { color: colors.subtext }]} numberOfLines={1}>
          {[item.nama_kategori, item.merk].filter(Boolean).join(' · ') || '—'}
        </Text>
      </TouchableOpacity>
    );
  }

  return (
    <View style={[styles.screen, { backgroundColor: colors.background, paddingTop: insets.top }]}>
      {/* Header editorial: judul besar + aksi minimal */}
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.title, { color: colors.text }]}>
            {selecting ? `${selected.size} dipilih` : 'Cucian'}
          </Text>
          <Text style={[styles.subtitle, { color: colors.subtext }]}>
            {selecting
              ? 'Ketuk pakaian untuk menandai, lalu pilih tahap tujuan di bawah.'
              : total === 0
                ? 'Belum ada pakaian tercatat.'
                : inCycle === 0
                  ? 'Semua pakaian bersih di lemari.'
                  : `${inCycle} pakaian dalam siklus · ${grouped.lemari.length} di lemari`}
          </Text>
        </View>
        {selecting ? (
          <TouchableOpacity onPress={exitSelect} hitSlop={10} activeOpacity={0.6}>
            <Text style={[styles.headerAction, { color: colors.accent }]}>Selesai</Text>
          </TouchableOpacity>
        ) : (
          <View style={styles.headerActions}>
            <TouchableOpacity
              onPress={() => setSelecting(true)}
              hitSlop={10}
              activeOpacity={0.6}
              disabled={total === 0}
            >
              <Text
                style={[
                  styles.headerAction,
                  { color: total === 0 ? colors.border : colors.accent },
                ]}
              >
                Pilih
              </Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={addMenu} hitSlop={10} activeOpacity={0.6}>
              <Ionicons name="add-circle" size={30} color={colors.accent} />
            </TouchableOpacity>
          </View>
        )}
      </View>

      {/* Tab tahap: terpisah, bisa digeser, dengan jumlah */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.tabStrip}
        style={styles.tabStripWrap}
      >
        {WASH_STAGES.map((s) => {
          const active = s.key === stage;
          const count = grouped[s.key].length;
          return (
            <TouchableOpacity
              key={s.key}
              onPress={() => switchStage(s.key)}
              activeOpacity={0.7}
              style={[
                styles.stageTab,
                active
                  ? { backgroundColor: colors.text }
                  : { backgroundColor: colors.surfaceMuted },
              ]}
            >
              <Ionicons
                name={STAGE_ICONS[s.key]}
                size={15}
                color={active ? colors.background : colors.subtext}
              />
              <Text
                style={[
                  styles.stageTabLabel,
                  { color: active ? colors.background : colors.text },
                ]}
              >
                {STAGE_TAB_LABEL[s.key]}
              </Text>
              <Text
                style={[
                  styles.stageTabCount,
                  { color: active ? colors.background : colors.subtext },
                ]}
              >
                {count}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {selecting && items.length > 0 && (
        <TouchableOpacity
          style={styles.selectAllRow}
          activeOpacity={0.6}
          onPress={() =>
            setSelected((prev) => {
              const next = new Set(prev);
              if (allSelected) items.forEach((i) => next.delete(i.id));
              else items.forEach((i) => next.add(i.id));
              return next;
            })
          }
        >
          <Ionicons
            name={allSelected ? 'checkbox' : 'square-outline'}
            size={20}
            color={colors.accent}
          />
          <Text style={[styles.selectAllText, { color: colors.text }]}>
            Pilih semua di tab {STAGE_TAB_LABEL[stage]} ({items.length})
          </Text>
        </TouchableOpacity>
      )}

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: selecting ? 150 : 110 },
        ]}
      >
        {low.length > 0 && !selecting && (
          <TouchableOpacity
            style={[styles.notice, { backgroundColor: colors.warningLight }]}
            onPress={() => router.push('/(tabs)/stok')}
            activeOpacity={0.7}
          >
            <Ionicons name="alert-circle-outline" size={18} color={colors.warning} />
            <Text style={[styles.noticeText, { color: colors.text }]}>
              Stok menipis: {low.map((s) => s.nama).join(', ')}
            </Text>
            <Ionicons name="chevron-forward" size={16} color={colors.subtext} />
          </TouchableOpacity>
        )}

        {items.length === 0 ? (
          <View style={styles.empty}>
            <Ionicons name={STAGE_ICONS[stage]} size={44} color={colors.border} />
            <Text style={[styles.emptyTitle, { color: colors.text }]}>
              Tidak ada pakaian di {STAGE_TAB_LABEL[stage].toLowerCase()}
            </Text>
            <Text style={[styles.emptySub, { color: colors.subtext }]}>
              {WASH_STAGES.find((s) => s.key === stage)?.hint}. Pindahkan pakaian dari tab
              lain dengan tombol Pilih.
            </Text>
          </View>
        ) : (
          <View style={[styles.grid, { gap: gutter }]}>{items.map(renderCard)}</View>
        )}

        {!selecting && (
          <View style={[styles.kiloan, { borderTopColor: colors.border }]}>
            <View style={styles.kiloanHeader}>
              <Text style={[styles.kiloanLabel, { color: colors.subtext }]}>
                LAUNDRY KILOAN
              </Text>
              <TouchableOpacity onPress={() => router.push('/order/history')} activeOpacity={0.6}>
                <Text style={[styles.kiloanLink, { color: colors.accent }]}>Histori</Text>
              </TouchableOpacity>
            </View>
            {activeOrders.length === 0 ? (
              <TouchableOpacity
                style={styles.kiloanRow}
                onPress={() => router.push('/order/pilih-tempat')}
                activeOpacity={0.6}
              >
                <Text style={[styles.kiloanText, { color: colors.text }]}>
                  Tidak ada order berjalan
                </Text>
                <Text style={[styles.kiloanLink, { color: colors.accent }]}>Buat order</Text>
              </TouchableOpacity>
            ) : (
              activeOrders.map((o) => (
                <TouchableOpacity
                  key={o.id}
                  style={styles.kiloanRow}
                  onPress={() => router.push(`/order/${o.id}`)}
                  activeOpacity={0.6}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.kiloanText, { color: colors.text }]} numberOfLines={1}>
                      {o.nama_tempat}
                    </Text>
                    <Text style={[styles.kiloanMeta, { color: colors.subtext }]}>
                      {o.status === 'siap_diambil' ? 'Siap diambil' : 'Sedang diproses'}
                      {o.tanggal_selesai ? ` · estimasi ${o.tanggal_selesai}` : ''}
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={16} color={colors.subtext} />
                </TouchableOpacity>
              ))
            )}
          </View>
        )}
      </ScrollView>

      {/* Bilah aksi batch */}
      {selecting && (
        <View
          style={[
            styles.actionBar,
            {
              backgroundColor: colors.card,
              borderTopColor: colors.border,
              paddingBottom: insets.bottom + spacing.sm,
            },
          ]}
        >
          <Text style={[styles.actionBarLabel, { color: colors.subtext }]}>
            {selected.size === 0
              ? 'Pilih pakaian dulu'
              : `Pindahkan ${selected.size} pakaian ke:`}
          </Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.actionStrip}
          >
            {WASH_STAGES.map((s) => (
              <TouchableOpacity
                key={s.key}
                disabled={selected.size === 0 || moving}
                onPress={() => void moveBatch(s.key)}
                activeOpacity={0.7}
                style={[
                  styles.actionBtn,
                  {
                    backgroundColor:
                      selected.size === 0 ? colors.surfaceMuted : colors.accent,
                    opacity: moving ? 0.6 : 1,
                  },
                ]}
              >
                <Ionicons
                  name={STAGE_ICONS[s.key]}
                  size={15}
                  color={selected.size === 0 ? colors.subtext : colors.onAccent}
                />
                <Text
                  style={[
                    styles.actionBtnLabel,
                    { color: selected.size === 0 ? colors.subtext : colors.onAccent },
                  ]}
                >
                  {STAGE_TAB_LABEL[s.key]}
                </Text>
              </TouchableOpacity>
            ))}
            {moving && <ActivityIndicator color={colors.accent} style={{ marginLeft: 4 }} />}
          </ScrollView>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: {
    flexDirection: 'row', alignItems: 'flex-start',
    paddingHorizontal: spacing.md, paddingTop: spacing.sm, paddingBottom: spacing.md,
  },
  title: { fontSize: 36, fontWeight: '800', letterSpacing: -1 },
  subtitle: { fontSize: 14, marginTop: 2, paddingRight: spacing.md },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingTop: 6 },
  headerAction: { fontSize: 16, fontWeight: '700' },
  tabStripWrap: { flexGrow: 0 },
  tabStrip: { paddingHorizontal: spacing.md, gap: spacing.sm, paddingBottom: spacing.md },
  stageTab: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingHorizontal: 14, paddingVertical: 9, borderRadius: 999,
  },
  stageTabLabel: { fontSize: 14, fontWeight: '700' },
  stageTabCount: { fontSize: 13, fontWeight: '600', opacity: 0.75 },
  selectAllRow: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.sm,
    paddingHorizontal: spacing.md, paddingBottom: spacing.md,
  },
  selectAllText: { fontSize: 15, fontWeight: '600' },
  content: { paddingHorizontal: spacing.md },
  notice: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.sm,
    padding: spacing.md, borderRadius: radius.md, marginBottom: spacing.md,
  },
  noticeText: { flex: 1, fontSize: 14, fontWeight: '600' },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  photoWrap: { borderRadius: radius.lg, overflow: 'hidden', borderWidth: 0 },
  photo: { width: '100%', height: '100%' },
  photoEmpty: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  sincePill: {
    position: 'absolute', left: 8, bottom: 8,
    backgroundColor: 'rgba(0,0,0,0.55)', paddingHorizontal: 8, paddingVertical: 3,
    borderRadius: 999,
  },
  sinceText: { color: '#FFFFFF', fontSize: 11, fontWeight: '700' },
  check: {
    position: 'absolute', top: 8, right: 8, width: 26, height: 26, borderRadius: 13,
    borderWidth: 1.5, alignItems: 'center', justifyContent: 'center',
  },
  cardName: { fontSize: 15, fontWeight: '700', marginTop: spacing.sm },
  cardMeta: { fontSize: 12.5, marginBottom: spacing.md },
  empty: { alignItems: 'center', paddingVertical: 64, paddingHorizontal: spacing.xl, gap: 6 },
  emptyTitle: { fontSize: 17, fontWeight: '700', textAlign: 'center' },
  emptySub: { fontSize: 14, textAlign: 'center', lineHeight: 20 },
  kiloan: { borderTopWidth: StyleSheet.hairlineWidth, marginTop: spacing.lg, paddingTop: spacing.md },
  kiloanHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  kiloanLabel: { fontSize: 12, fontWeight: '800', letterSpacing: 1.4 },
  kiloanLink: { fontSize: 14, fontWeight: '700' },
  kiloanRow: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.sm,
    paddingVertical: spacing.md,
  },
  kiloanText: { fontSize: 16, fontWeight: '600', flex: 1 },
  kiloanMeta: { fontSize: 12.5, marginTop: 2 },
  actionBar: {
    position: 'absolute', left: 0, right: 0, bottom: 0,
    borderTopWidth: StyleSheet.hairlineWidth, paddingTop: spacing.sm,
  },
  actionBarLabel: {
    fontSize: 12, fontWeight: '800', letterSpacing: 1,
    paddingHorizontal: spacing.md, marginBottom: spacing.sm,
  },
  actionStrip: { paddingHorizontal: spacing.md, gap: spacing.sm, alignItems: 'center' },
  actionBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingHorizontal: 16, paddingVertical: 11, borderRadius: 999,
  },
  actionBtnLabel: { fontSize: 14, fontWeight: '700' },
});
