// app/(tabs)/index.tsx — Lemari (v2.2).
// v2.2: kolom pencarian + filter chip kategori di semua tahap,
// agar item mudah ditemukan saat dipindah antar tahap (dua arah).
// Konsep: halaman utama adalah LEMARI — keadaan normal pakaian.
// Tahap cuci (Kotor → Dicuci → Dijemur → Kering → Dilipat) adalah
// pengecualian sementara sampai pakaian kembali ke lemari.
// Tab tahap: grid 3×2 yang rapi, semua terlihat, tidak ada yang terpotong.
// Mode Pilih untuk pindah batch massal; tambah lewat tombol + tengah tab bar.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  View, Text, TextInput, ScrollView, StyleSheet, Pressable,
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
import { getAllCategories, Category } from '../../db/categories';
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
  const [categories, setCategories] = useState<Category[]>([]);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<number | null>(null);

  // Animasi halus: konten memudar + bergeser kecil tiap ganti tab,
  // bilah batch meluncur naik saat mode Pilih aktif.
  const fade = useRef(new Animated.Value(1)).current;
  const shift = useRef(new Animated.Value(0)).current;
  // Jarak sembunyi harus melebihi tinggi bilah penuh (label + 2 baris
  // tombol + padding + safe-area bawah ±170) agar tidak mengintip.
  const barY = useRef(new Animated.Value(320)).current;

  useEffect(() => {
    Animated.spring(barY, {
      toValue: selecting ? 0 : 320,
      useNativeDriver: true,
      damping: 22,
      stiffness: 260,
    }).start();
  }, [selecting, barY]);

  const load = useCallback(() => {
    setGrouped(getWardrobeByStage());
    setCategories(getAllCategories());
    setActiveOrders(queryOrders().filter((o) => o.status !== 'sudah_diambil'));
  }, []);

  useFocusEffect(load);

  const stageItems = grouped[stage];
  // Pencarian + filter kategori berlaku di tahap aktif mana pun,
  // jadi sama bergunanya Lemari→Kotor maupun Kotor→Lemari.
  const query = search.trim().toLowerCase();
  const isFiltering = query !== '' || selectedCategory !== null;
  const items = stageItems.filter((item) => {
    const matchCat =
      selectedCategory === null || item.category_id === selectedCategory;
    const matchSearch =
      !query ||
      item.nama_baju.toLowerCase().includes(query) ||
      item.nama_kategori.toLowerCase().includes(query) ||
      (item.merk?.toLowerCase().includes(query) ?? false);
    return matchCat && matchSearch;
  });
  // Chip hanya kategori Master Data yang ada isinya di tahap aktif
  // (ditambah kategori terpilih agar tetap bisa dilepas saat ganti tahap).
  const stageCategoryIds = new Set(stageItems.map((i) => i.category_id));
  const chipCategories = categories.filter(
    (c) => stageCategoryIds.has(c.id) || c.id === selectedCategory
  );

  function resetFilter() {
    setSearch('');
    setSelectedCategory(null);
  }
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
          styles.card,
          {
            width: cardW,
            backgroundColor: colors.card,
            borderColor: colors.border,
            opacity: pressed ? 0.75 : 1,
          },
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
                  backgroundColor: active ? colors.accent : colors.card,
                  borderColor: active ? colors.accent : colors.border,
                  opacity: pressed ? 0.7 : 1,
                },
              ]}
            >
              <Ionicons
                name={STAGE_ICONS[key]}
                size={15}
                color={active ? colors.onAccent : colors.accent}
              />
              <Text
                style={[
                  styles.stageTabLabel,
                  { color: active ? colors.onAccent : colors.text },
                ]}
                numberOfLines={1}
              >
                {STAGE_TAB_LABEL[key]}
              </Text>
              <View
                style={[
                  styles.countBadge,
                  { backgroundColor: active ? colors.background : colors.surfaceMuted },
                ]}
              >
                <Text
                  style={[
                    styles.countText,
                    { color: active ? colors.accent : colors.subtext },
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

      {/* Pencarian + filter kategori (v2.2) */}
      {total > 0 && (
        <>
          <View
            style={[
              styles.searchBox,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <Ionicons name="search-outline" size={18} color={colors.subtext} />
            <TextInput
              style={[styles.searchInput, { color: colors.text }]}
              placeholder={`Cari di ${STAGE_TAB_LABEL[stage]}: nama, kategori, merk...`}
              placeholderTextColor={colors.subtext}
              value={search}
              onChangeText={setSearch}
              returnKeyType="search"
              autoCorrect={false}
            />
            {search.length > 0 && (
              <Pressable onPress={() => setSearch('')} hitSlop={8}>
                <Ionicons name="close-circle" size={18} color={colors.subtext} />
              </Pressable>
            )}
          </View>
          {chipCategories.length > 0 && (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.chipScroll}
              contentContainerStyle={styles.chipRow}
              keyboardShouldPersistTaps="handled"
            >
              {[{ id: 0, nama_kategori: 'Semua' } as Category, ...chipCategories].map(
                (c) => {
                  const isAll = c.id === 0;
                  const active = isAll
                    ? selectedCategory === null
                    : selectedCategory === c.id;
                  const count = isAll
                    ? stageItems.length
                    : stageItems.filter((i) => i.category_id === c.id).length;
                  return (
                    <Pressable
                      key={c.id}
                      onPress={() => setSelectedCategory(isAll ? null : c.id)}
                      style={({ pressed }) => [
                        styles.chip,
                        {
                          backgroundColor: active ? colors.accent : colors.card,
                          borderColor: active ? colors.accent : colors.border,
                          opacity: pressed ? 0.7 : 1,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          {
                            color: active ? colors.onAccent : colors.subtext,
                            fontWeight: active ? '700' : '500',
                          },
                        ]}
                        numberOfLines={1}
                      >
                        {c.nama_kategori} · {count}
                      </Text>
                    </Pressable>
                  );
                }
              )}
            </ScrollView>
          )}
          {isFiltering && (
            <View style={styles.countRow}>
              <Text style={[styles.resultCountText, { color: colors.subtext }]} numberOfLines={1}>
                <Text style={{ fontWeight: '700', color: colors.text }}>{items.length}</Text>
                {' '}dari {stageItems.length} pakaian di {STAGE_TAB_LABEL[stage]}
              </Text>
              <Pressable onPress={resetFilter} hitSlop={8}>
                <Text style={[styles.resetText, { color: colors.accent }]}>
                  Hapus filter
                </Text>
              </Pressable>
            </View>
          )}
        </>
      )}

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
            Pilih semua{isFiltering ? ' hasil filter' : ''} di {STAGE_TAB_LABEL[stage]} ({items.length})
          </Text>
        </Pressable>
      )}

      <Animated.View
        style={{ flex: 1, opacity: fade, transform: [{ translateY: shift }] }}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          contentContainerStyle={[
            styles.content,
            { paddingBottom: selecting ? 170 : 32 },
          ]}
        >
          {items.length === 0 ? (
            <View style={styles.empty}>
              <Ionicons
                name={isFiltering && stageItems.length > 0 ? 'search-outline' : STAGE_ICONS[stage]}
                size={44}
                color={colors.border}
              />
              <Text style={[styles.emptyTitle, { color: colors.text }]}>
                {isFiltering && stageItems.length > 0
                  ? 'Tidak ada hasil'
                  : empty.title}
              </Text>
              <Text style={[styles.emptySub, { color: colors.subtext }]}>
                {isFiltering && stageItems.length > 0
                  ? `Tidak ada pakaian di ${STAGE_TAB_LABEL[stage]} yang cocok dengan pencarian/filtermu.`
                  : empty.body}
              </Text>
              {isFiltering && stageItems.length > 0 && (
                <Pressable
                  onPress={resetFilter}
                  style={({ pressed }) => [
                    styles.emptyBtn,
                    { backgroundColor: colors.accent, opacity: pressed ? 0.8 : 1 },
                  ]}
                >
                  <Text style={[styles.emptyBtnText, { color: colors.onAccent }]}>
                    Hapus pencarian & filter
                  </Text>
                </Pressable>
              )}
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
            <View style={[styles.kiloan, { borderColor: colors.border, backgroundColor: colors.card }]}>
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
    height: 50, paddingHorizontal: 6, borderRadius: radius.lg, borderWidth: 1,
  },
  stageTabLabel: { fontSize: 13.5, fontWeight: '700', flexShrink: 1 },
  countBadge: {
    minWidth: 20, height: 20, borderRadius: 10,
    alignItems: 'center', justifyContent: 'center', paddingHorizontal: 5,
    flexShrink: 0,
  },
  countText: { fontSize: 11.5, fontWeight: '800' },
  searchBox: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.sm,
    marginHorizontal: spacing.md, marginBottom: spacing.sm,
    borderRadius: 999, paddingHorizontal: spacing.md, borderWidth: 1,
  },
  searchInput: { flex: 1, paddingVertical: 11, fontSize: 14 },
  chipScroll: { flexGrow: 0, marginBottom: spacing.sm },
  chipRow: { gap: 6, paddingHorizontal: spacing.md, paddingVertical: 2 },
  chip: {
    paddingHorizontal: 12, paddingVertical: 7,
    borderRadius: 999, borderWidth: 1,
  },
  chipText: { fontSize: 12.5 },
  countRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: spacing.md, paddingBottom: spacing.md,
  },
  resultCountText: { fontSize: 12.5, flexShrink: 1 },
  resetText: { fontSize: 12.5, fontWeight: '700', flexShrink: 0 },
  selectAllRow: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.sm,
    paddingHorizontal: spacing.md, paddingBottom: spacing.md,
  },
  selectAllText: { fontSize: 15, fontWeight: '600', flexShrink: 1 },
  content: { paddingHorizontal: spacing.md },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  card: {
    borderRadius: radius.xl, borderWidth: 1, padding: spacing.sm,
    marginBottom: spacing.md,
  },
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
  cardMeta: { fontSize: 12.5, lineHeight: 16, marginBottom: 2 },
  empty: { alignItems: 'center', paddingVertical: 56, paddingHorizontal: spacing.xl, gap: 6 },
  emptyTitle: { fontSize: 17, fontWeight: '700', textAlign: 'center' },
  emptySub: { fontSize: 14, textAlign: 'center', lineHeight: 20 },
  emptyBtn: {
    marginTop: spacing.md, paddingHorizontal: 20, height: 44,
    borderRadius: 999, alignItems: 'center', justifyContent: 'center',
  },
  emptyBtnText: { fontSize: 15, fontWeight: '700' },
  kiloan: {
    borderWidth: 1, borderRadius: radius.xl,
    marginTop: spacing.sm, padding: spacing.md,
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
