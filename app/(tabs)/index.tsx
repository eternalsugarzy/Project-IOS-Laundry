// app/(tabs)/index.tsx — Lemari (v1.9).
// Konsep: halaman utama adalah LEMARI — keadaan normal pakaian.
// Tahap cuci (Kotor → Dicuci → Dijemur → Kering → Dilipat) adalah
// pengecualian sementara sampai pakaian kembali ke lemari.
// Tab tahap: grid 3×2 yang rapi, semua terlihat, tidak ada yang terpotong.
// Mode Pilih untuk pindah batch massal; FAB bulat minimalis untuk tambah.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  View, Text, ScrollView, StyleSheet, Pressable, Alert,
  useWindowDimensions, ActivityIndicator, Animated, LayoutAnimation,
  Platform, UIManager,
} from 'react-native';
import { useFocusEffect, router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { spacing, radius } from '../../constants/theme';
import { useTheme } from '../../context/ThemeContext';
import {
  STAGE_TABS, STAGE_TAB_LABEL, STAGE_EMPTY, WashStage,
  getWardrobeByStage, setWashStageBatch, setJemurNotifIds,
} from '../../db/home';
import { WardrobeItem } from '../../db/wardrobe';
import { queryOrders, Order } from '../../db/orders';
import { scheduleJemuran, cancelJemuran } from '../../lib/notifications';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

const STAGE_ICONS: Record<WashStage, keyof typeof Ionicons.glyphMap> = {
  lemari: 'archive-outline',
  kotor: 'basket-outline',
  dicuci: 'water-outline',
  dijemur: 'sunny-outline',
  kering: 'checkmark-circle-outline',
  dilipat: 'layers-outline',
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

export default function LemariScreen() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [grouped, setGrouped] = useState(EMPTY_GROUPED);
  const [activeOrders, setActiveOrders] = useState<Order[]>([]);
  const [stage, setStage] = useState<WashStage>('lemari');
  const [selecting, setSelecting] = useState(false);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [moving, setMoving] = useState(false);

  // Animasi halus: konten memudar + bergeser kecil tiap ganti tab,
  // bilah batch meluncur naik saat mode Pilih aktif.
  const fade = useRef(new Animated.Value(1)).current;
  const shift = useRef(new Animated.Value(0)).current;
  const barY = useRef(new Animated.Value(120)).current;

  useEffect(() => {
    Animated.spring(barY, {
      toValue: selecting ? 0 : 120,
      useNativeDriver: true,
      damping: 22,
      stiffness: 260,
    }).start();
  }, [selecting, barY]);

  const load = useCallback(() => {
    setGrouped(getWardrobeByStage());
    setActiveOrders(queryOrders().filter((o) => o.status !== 'sudah_diambil'));
  }, []);

  useFocusEffect(load);

  const items = grouped[stage];
  const total = useMemo(
    () => STAGE_TABS.reduce((n, k) => n + grouped[k].length, 0),
    [grouped]
  );
  const inCycle = total - grouped.lemari.length;
  const allSelected = items.length > 0 && items.every((i) => selected.has(i.id));

  // Grid 2 kolom; lebar kartu dihitung pasti agar tidak overflow.
  const gutter = spacing.md;
  const cardW = Math.floor((width - spacing.md * 2 - gutter) / 2);

  function exitSelect() {
    setSelecting(false);
    setSelected(new Set());
  }

  function toggle(item: WardrobeItem) {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(item.id)) next.delete(item.id);
      else next.add(item.id);
      return next;
    });
  }

  function switchStage(next: WashStage) {
    if (next === stage) return;
    fade.setValue(0);
    shift.setValue(10);
    setStage(next);
    Animated.parallel([
      Animated.timing(fade, { toValue: 1, duration: 220, useNativeDriver: true }),
      Animated.timing(shift, { toValue: 0, duration: 220, useNativeDriver: true }),
    ]).start();
  }

  async function moveBatch(target: WashStage) {
    const chosen = STAGE_TABS.flatMap((k) => grouped[k]).filter((i) =>
      selected.has(i.id)
    );
    if (chosen.length === 0 || moving) return;
    setMoving(true);
    try {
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
      load();
      switchStage(target);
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

  const subtitle = selecting
    ? 'Ketuk pakaian untuk menandai, lalu pilih tahap tujuan di bawah.'
    : total === 0
      ? 'Catat pakaianmu, lalu lacak siklus cucinya di sini.'
      : inCycle === 0
        ? 'Semua pakaian bersih di lemari.'
        : `${grouped.lemari.length} di lemari · ${inCycle} sedang dalam siklus cuci`;

  function renderCard(item: WardrobeItem) {
    const isSel = selected.has(item.id);
    const since = stage === 'lemari' ? null : sinceLabel(item.status_at);
    return (
      <Pressable
        key={item.id}
        style={({ pressed }) => [
          { width: cardW, opacity: pressed ? 0.75 : 1 },
        ]}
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
            { backgroundColor: colors.surfaceMuted },
            isSel && { borderColor: colors.accent },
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
              <Text style={styles.sinceText} numberOfLines={1}>{since}</Text>
            </View>
          )}
          {selecting && (
            <View
              style={[
                styles.check,
                isSel
                  ? { backgroundColor: colors.accent, borderColor: colors.accent }
                  : { backgroundColor: 'rgba(255,255,255,0.9)', borderColor: colors.border },
              ]}
            >
              {isSel && <Ionicons name="checkmark" size={16} color={colors.onAccent} />}
            </View>
          )}
        </View>
        <Text style={[styles.cardName, { color: colors.text }]} numberOfLines={2}>
          {item.nama_baju}
        </Text>
        <Text style={[styles.cardMeta, { color: colors.subtext }]} numberOfLines={1}>
          {[item.nama_kategori, item.merk].filter(Boolean).join(' · ') || 'Tanpa kategori'}
        </Text>
      </Pressable>
    );
  }

  const empty = STAGE_EMPTY[stage];

  return (
    <View style={[styles.screen, { backgroundColor: colors.background, paddingTop: insets.top }]}>
      {/* Header: judul = tahap aktif, aksi Pilih/Selesai di kanan */}
      <View style={styles.header}>
        <View style={styles.headerText}>
          <Text style={[styles.title, { color: colors.text }]} numberOfLines={1}>
            {selecting ? `${selected.size} dipilih` : STAGE_TAB_LABEL[stage]}
          </Text>
          <Text style={[styles.subtitle, { color: colors.subtext }]}>{subtitle}</Text>
        </View>
        {total > 0 && (
          <Pressable
            onPress={() => (selecting ? exitSelect() : setSelecting(true))}
            hitSlop={10}
            style={({ pressed }) => [styles.headerBtn, { opacity: pressed ? 0.5 : 1 }]}
          >
            <Text style={[styles.headerAction, { color: colors.accent }]}>
              {selecting ? 'Selesai' : 'Pilih'}
            </Text>
          </Pressable>
        )}
      </View>

      {/* Tab tahap: grid 3×2, semua terlihat rapi, Lemari pertama */}
      <View style={styles.tabGrid}>
        {STAGE_TABS.map((key) => {
          const active = key === stage;
          const count = grouped[key].length;
          return (
            <Pressable
              key={key}
              onPress={() => switchStage(key)}
              style={({ pressed }) => [
                styles.stageTab,
                {
                  backgroundColor: active ? colors.text : colors.surfaceMuted,
                  opacity: pressed ? 0.7 : 1,
                },
              ]}
            >
              <Ionicons
                name={STAGE_ICONS[key]}
                size={15}
                color={active ? colors.background : colors.subtext}
              />
              <Text
                style={[
                  styles.stageTabLabel,
                  { color: active ? colors.background : colors.text },
                ]}
                numberOfLines={1}
              >
                {STAGE_TAB_LABEL[key]}
              </Text>
              <View
                style={[
                  styles.countBadge,
                  { backgroundColor: active ? colors.accent : colors.border },
                ]}
              >
                <Text
                  style={[
                    styles.countText,
                    { color: active ? colors.onAccent : colors.subtext },
                  ]}
                  numberOfLines={1}
                >
                  {count}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </View>

      {selecting && items.length > 0 && (
        <Pressable
          style={({ pressed }) => [styles.selectAllRow, { opacity: pressed ? 0.6 : 1 }]}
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
          <Text style={[styles.selectAllText, { color: colors.text }]} numberOfLines={1}>
            Pilih semua di {STAGE_TAB_LABEL[stage]} ({items.length})
          </Text>
        </Pressable>
      )}

      <Animated.View
        style={{ flex: 1, opacity: fade, transform: [{ translateY: shift }] }}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.content,
            { paddingBottom: selecting ? 170 : 120 },
          ]}
        >
          {items.length === 0 ? (
            <View style={styles.empty}>
              <Ionicons name={STAGE_ICONS[stage]} size={44} color={colors.border} />
              <Text style={[styles.emptyTitle, { color: colors.text }]}>{empty.title}</Text>
              <Text style={[styles.emptySub, { color: colors.subtext }]}>{empty.body}</Text>
              {stage === 'lemari' && total === 0 && (
                <Pressable
                  onPress={() => router.push('/baju/new')}
                  style={({ pressed }) => [
                    styles.emptyBtn,
                    { backgroundColor: colors.accent, opacity: pressed ? 0.8 : 1 },
                  ]}
                >
                  <Text style={[styles.emptyBtnText, { color: colors.onAccent }]}>
                    Tambah pakaian
                  </Text>
                </Pressable>
              )}
            </View>
          ) : (
            <View style={[styles.grid, { gap: gutter }]}>{items.map(renderCard)}</View>
          )}

          {/* Laundry kiloan: sekunder, di bawah isi tahap */}
          {!selecting && (
            <View style={[styles.kiloan, { borderTopColor: colors.border }]}>
              <View style={styles.kiloanHeader}>
                <Text style={[styles.kiloanLabel, { color: colors.subtext }]}>
                  LAUNDRY KILOAN
                </Text>
                <Pressable
                  onPress={() => router.push('/order/history')}
                  hitSlop={8}
                  style={({ pressed }) => ({ opacity: pressed ? 0.5 : 1 })}
                >
                  <Text style={[styles.kiloanLink, { color: colors.accent }]}>Histori</Text>
                </Pressable>
              </View>
              {activeOrders.length === 0 ? (
                <Pressable
                  style={({ pressed }) => [styles.kiloanRow, { opacity: pressed ? 0.6 : 1 }]}
                  onPress={() => router.push('/order/pilih-tempat')}
                >
                  <Text
                    style={[styles.kiloanText, { color: colors.text }]}
                    numberOfLines={1}
                  >
                    Tidak ada order berjalan
                  </Text>
                  <Text style={[styles.kiloanLink, { color: colors.accent }]}>
                    Buat order
                  </Text>
                </Pressable>
              ) : (
                activeOrders.map((o) => (
                  <Pressable
                    key={o.id}
                    style={({ pressed }) => [styles.kiloanRow, { opacity: pressed ? 0.6 : 1 }]}
                    onPress={() => router.push(`/order/${o.id}`)}
                  >
                    <View style={styles.kiloanTextWrap}>
                      <Text
                        style={[styles.kiloanText, { color: colors.text }]}
                        numberOfLines={1}
                      >
                        {o.nama_tempat}
                      </Text>
                      <Text
                        style={[styles.kiloanMeta, { color: colors.subtext }]}
                        numberOfLines={1}
                      >
                        {o.status === 'siap_diambil' ? 'Siap diambil' : 'Sedang diproses'}
                        {o.tanggal_selesai ? ` · estimasi ${o.tanggal_selesai}` : ''}
                      </Text>
                    </View>
                    <Ionicons name="chevron-forward" size={16} color={colors.subtext} />
                  </Pressable>
                ))
              )}
            </View>
          )}
        </ScrollView>
      </Animated.View>

      {/* FAB bulat minimalis: tambah pakaian / order */}
      {!selecting && (
        <Pressable
          onPress={addMenu}
          accessibilityLabel="Tambah"
          style={({ pressed }) => [
            styles.fab,
            {
              backgroundColor: colors.accent,
              bottom: insets.bottom + 96,
              opacity: pressed ? 0.85 : 1,
              transform: [{ scale: pressed ? 0.94 : 1 }],
            },
          ]}
        >
          <Ionicons name="add" size={26} color={colors.onAccent} />
        </Pressable>
      )}

      {/* Bilah aksi batch: meluncur naik saat mode Pilih */}
      <Animated.View
        pointerEvents={selecting ? 'auto' : 'none'}
        style={[
          styles.actionBar,
          {
            backgroundColor: colors.card,
            borderTopColor: colors.border,
            paddingBottom: insets.bottom + spacing.sm,
            transform: [{ translateY: barY }],
          },
        ]}
      >
        <Text style={[styles.actionBarLabel, { color: colors.subtext }]} numberOfLines={1}>
          {selected.size === 0
            ? 'PILIH PAKAIAN DULU'
            : `PINDAHKAN ${selected.size} PAKAIAN KE:`}
        </Text>
        <View style={styles.actionGrid}>
          {STAGE_TABS.map((key) => (
            <Pressable
              key={key}
              disabled={selected.size === 0 || moving}
              onPress={() => void moveBatch(key)}
              style={({ pressed }) => [
                styles.actionBtn,
                {
                  backgroundColor: selected.size === 0 ? colors.surfaceMuted : colors.accent,
                  opacity: moving ? 0.6 : pressed ? 0.8 : 1,
                },
              ]}
            >
              <Ionicons
                name={STAGE_ICONS[key]}
                size={14}
                color={selected.size === 0 ? colors.subtext : colors.onAccent}
              />
              <Text
                style={[
                  styles.actionBtnLabel,
                  { color: selected.size === 0 ? colors.subtext : colors.onAccent },
                ]}
                numberOfLines={1}
              >
                {STAGE_TAB_LABEL[key]}
              </Text>
            </Pressable>
          ))}
        </View>
        {moving && (
          <ActivityIndicator color={colors.accent} style={styles.movingSpinner} />
        )}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: {
    flexDirection: 'row', alignItems: 'flex-start',
    paddingHorizontal: spacing.md, paddingTop: spacing.sm, paddingBottom: spacing.md,
  },
  headerText: { flex: 1, minWidth: 0, paddingRight: spacing.md },
  title: { fontSize: 34, fontWeight: '800', letterSpacing: -0.8 },
  subtitle: { fontSize: 14, lineHeight: 19, marginTop: 2 },
  headerBtn: { paddingTop: 8, flexShrink: 0 },
  headerAction: { fontSize: 16, fontWeight: '700' },
  tabGrid: {
    flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm,
    paddingHorizontal: spacing.md, paddingBottom: spacing.md,
  },
  stageTab: {
    flexBasis: '31%', flexGrow: 1,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5,
    height: 40, paddingHorizontal: 6, borderRadius: 999,
  },
  stageTabLabel: { fontSize: 13.5, fontWeight: '700', flexShrink: 1 },
  countBadge: {
    minWidth: 20, height: 20, borderRadius: 10,
    alignItems: 'center', justifyContent: 'center', paddingHorizontal: 5,
    flexShrink: 0,
  },
  countText: { fontSize: 11.5, fontWeight: '800' },
  selectAllRow: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.sm,
    paddingHorizontal: spacing.md, paddingBottom: spacing.md,
  },
  selectAllText: { fontSize: 15, fontWeight: '600', flexShrink: 1 },
  content: { paddingHorizontal: spacing.md },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  photoWrap: {
    width: '100%', aspectRatio: 0.92, borderRadius: radius.lg,
    overflow: 'hidden', borderWidth: 3, borderColor: 'transparent',
  },
  photo: { width: '100%', height: '100%' },
  photoEmpty: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  sincePill: {
    position: 'absolute', left: 8, bottom: 8, maxWidth: '70%',
    backgroundColor: 'rgba(0,0,0,0.55)', paddingHorizontal: 8, paddingVertical: 3,
    borderRadius: 999,
  },
  sinceText: { color: '#FFFFFF', fontSize: 11, fontWeight: '700' },
  check: {
    position: 'absolute', top: 8, right: 8, width: 26, height: 26, borderRadius: 13,
    borderWidth: 1.5, alignItems: 'center', justifyContent: 'center',
  },
  cardName: { fontSize: 15, fontWeight: '700', lineHeight: 19, marginTop: spacing.sm, minHeight: 19 },
  cardMeta: { fontSize: 12.5, lineHeight: 16, marginBottom: spacing.md },
  empty: { alignItems: 'center', paddingVertical: 56, paddingHorizontal: spacing.xl, gap: 6 },
  emptyTitle: { fontSize: 17, fontWeight: '700', textAlign: 'center' },
  emptySub: { fontSize: 14, textAlign: 'center', lineHeight: 20 },
  emptyBtn: {
    marginTop: spacing.md, paddingHorizontal: 20, height: 44,
    borderRadius: 999, alignItems: 'center', justifyContent: 'center',
  },
  emptyBtnText: { fontSize: 15, fontWeight: '700' },
  kiloan: {
    borderTopWidth: StyleSheet.hairlineWidth,
    marginTop: spacing.lg, paddingTop: spacing.md,
  },
  kiloanHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
  },
  kiloanLabel: { fontSize: 12, fontWeight: '800', letterSpacing: 1.4 },
  kiloanLink: { fontSize: 14, fontWeight: '700', flexShrink: 0 },
  kiloanRow: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.sm,
    paddingVertical: spacing.md,
  },
  kiloanTextWrap: { flex: 1, minWidth: 0 },
  kiloanText: { fontSize: 16, fontWeight: '600', flexShrink: 1 },
  kiloanMeta: { fontSize: 12.5, marginTop: 2 },
  fab: {
    position: 'absolute', right: spacing.md,
    width: 52, height: 52, borderRadius: 26,
    alignItems: 'center', justifyContent: 'center',
    shadowColor: '#000', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.18, shadowRadius: 8, elevation: 4,
  },
  actionBar: {
    position: 'absolute', left: 0, right: 0, bottom: 0,
    borderTopWidth: StyleSheet.hairlineWidth, paddingTop: spacing.sm,
    paddingHorizontal: spacing.md,
  },
  actionBarLabel: {
    fontSize: 11.5, fontWeight: '800', letterSpacing: 1, marginBottom: spacing.sm,
  },
  actionGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  actionBtn: {
    flexBasis: '31%', flexGrow: 1, height: 42,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5,
    paddingHorizontal: 6, borderRadius: 999,
  },
  actionBtnLabel: { fontSize: 13.5, fontWeight: '700', flexShrink: 1 },
  movingSpinner: { marginTop: spacing.sm },
});
