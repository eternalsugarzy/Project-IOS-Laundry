// app/(tabs)/kelola-pakaian.tsx — v2.0: grid kartu foto 2 kolom,
// search + filter kategori/merk chip seragam, tambah lewat tombol + tab bar.
import { useCallback, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  FlatList,
  TouchableOpacity,
  Image,
  Alert,
  StyleSheet,
  useWindowDimensions,
} from 'react-native';
import { useFocusEffect, router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { spacing, radius } from '../../constants/theme';
import { useTheme } from '../../context/ThemeContext';
import { getAllWardrobe, deleteWardrobeItem, WardrobeItem } from '../../db/wardrobe';
import { getAllCategories, Category } from '../../db/categories';
import { getAllBrands, Brand } from '../../db/brands';
import { deletePhoto } from '../../lib/photos';
import { EmptyState } from '../../components/EmptyState';

export default function KelolaPakaianScreen() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const cardW = Math.floor((width - spacing.md * 2 - spacing.md) / 2);
  const [items, setItems] = useState<WardrobeItem[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<number | null>(null);
  const [selectedBrand, setSelectedBrand] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  const load = useCallback(() => {
    setItems(getAllWardrobe());
    setCategories(getAllCategories());
    setBrands(getAllBrands());
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  function handleDelete(item: WardrobeItem) {
    Alert.alert('Hapus Pakaian', `Hapus "${item.nama_baju}" dari lemari pakaian Anda?`, [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Hapus',
        style: 'destructive',
        onPress: async () => {
          const { deletedPhotoUri } = deleteWardrobeItem(item.id);
          if (deletedPhotoUri) {
            await deletePhoto(deletedPhotoUri);
          }
          load();
        },
      },
    ]);
  }

  const filteredItems = items.filter((item) => {
    const matchCat = selectedCategory === null || item.category_id === selectedCategory;
    const matchBrand = selectedBrand === null || item.merk === selectedBrand;
    const searchTerms = search.toLowerCase().trim();
    const matchSearch =
      !searchTerms ||
      item.nama_baju.toLowerCase().includes(searchTerms) ||
      item.nama_kategori.toLowerCase().includes(searchTerms) ||
      (item.merk && item.merk.toLowerCase().includes(searchTerms));
    return matchCat && matchBrand && matchSearch;
  });

  const isFiltering = selectedCategory !== null || selectedBrand !== null || search.trim() !== '';

  function renderChip(label: string, selected: boolean, onPress: () => void, icon?: boolean) {
    return (
      <TouchableOpacity
        onPress={onPress}
        style={[
          styles.chip,
          {
            backgroundColor: selected ? colors.accent : colors.card,
            borderColor: selected ? colors.accent : colors.border,
          },
        ]}
        activeOpacity={0.7}
      >
        {icon && (
          <Ionicons
            name="pricetag"
            size={11}
            color={selected ? colors.onAccent : colors.subtext}
          />
        )}
        <Text
          style={[
            styles.chipText,
            {
              color: selected ? colors.onAccent : colors.subtext,
              fontWeight: selected ? '700' : '500',
            },
          ]}
          numberOfLines={1}
        >
          {label}
        </Text>
      </TouchableOpacity>
    );
  }

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: colors.background, paddingTop: insets.top },
      ]}
    >
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]} numberOfLines={1}>
          Pakaian
        </Text>
        <Text style={[styles.subtitle, { color: colors.subtext }]}>
          Koleksi pakaian, kategori, dan merkmu.
        </Text>
      </View>

      {/* Search multi-field: nama, kategori, merk */}
      <View
        style={[styles.searchBox, { backgroundColor: colors.card, borderColor: colors.border }]}
      >
        <Ionicons name="search-outline" size={18} color={colors.subtext} />
        <TextInput
          style={[styles.searchInput, { color: colors.text }]}
          placeholder="Cari pakaian, kategori, atau merk..."
          placeholderTextColor={colors.subtext}
          value={search}
          onChangeText={setSearch}
        />
        {search.length > 0 && (
          <TouchableOpacity onPress={() => setSearch('')} hitSlop={8}>
            <Ionicons name="close-circle" size={18} color={colors.subtext} />
          </TouchableOpacity>
        )}
      </View>

      {/* Filter kategori */}
      <View style={styles.filterSection}>
        <View style={styles.filterHeader}>
          <Text style={[styles.filterLabel, { color: colors.subtext }]}>KATEGORI</Text>
          {selectedCategory !== null && (
            <TouchableOpacity onPress={() => setSelectedCategory(null)} hitSlop={6}>
              <Text style={[styles.resetFilterText, { color: colors.accent }]}>Reset</Text>
            </TouchableOpacity>
          )}
        </View>
        <FlatList
          horizontal
          data={[{ id: 0, nama_kategori: 'Semua' } as Category, ...categories]}
          keyExtractor={(c) => String(c.id)}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipRow}
          renderItem={({ item }) => {
            const isAll = item.id === 0;
            const isSelected = isAll ? selectedCategory === null : selectedCategory === item.id;
            return renderChip(item.nama_kategori, isSelected, () =>
              setSelectedCategory(isAll ? null : item.id)
            );
          }}
        />
      </View>

      {/* Filter merk dari Master Data */}
      {brands.length > 0 && (
        <View style={styles.filterSection}>
          <View style={styles.filterHeader}>
            <Text style={[styles.filterLabel, { color: colors.subtext }]}>MERK</Text>
            {selectedBrand !== null && (
              <TouchableOpacity onPress={() => setSelectedBrand(null)} hitSlop={6}>
                <Text style={[styles.resetFilterText, { color: colors.accent }]}>Reset</Text>
              </TouchableOpacity>
            )}
          </View>
          <FlatList
            horizontal
            data={[{ id: 0, nama_merk: 'Semua' } as Brand, ...brands]}
            keyExtractor={(b) => String(b.id)}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipRow}
            renderItem={({ item }) => {
              const isAll = item.id === 0;
              const isSelected = isAll
                ? selectedBrand === null
                : selectedBrand === item.nama_merk;
              return renderChip(
                item.nama_merk,
                isSelected,
                () => setSelectedBrand(isAll ? null : item.nama_merk),
                !isAll
              );
            }}
          />
        </View>
      )}

      {/* Counter ringkas + reset semua filter */}
      <View style={styles.countRow}>
        <Text style={[styles.countText, { color: colors.subtext }]} numberOfLines={1}>
          <Text style={{ fontWeight: '700', color: colors.text }}>{filteredItems.length}</Text>{' '}
          dari {items.length} pakaian
        </Text>
        {isFiltering && (
          <TouchableOpacity
            onPress={() => {
              setSelectedCategory(null);
              setSelectedBrand(null);
              setSearch('');
            }}
            hitSlop={6}
          >
            <Text style={[styles.clearAllText, { color: colors.danger }]}>Reset filter</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Grid kartu foto 2 kolom */}
      <FlatList
        data={filteredItems}
        keyExtractor={(i) => String(i.id)}
        numColumns={2}
        columnWrapperStyle={styles.columnRow}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <EmptyState
            icon="shirt-outline"
            title="Pakaian tidak ditemukan"
            subtitle={
              isFiltering
                ? 'Tidak ada pakaian yang cocok dengan filter / pencarian.'
                : 'Ketuk tombol + di tengah bawah untuk mendaftarkan pakaian pertamamu.'
            }
          />
        }
        renderItem={({ item }) => (
          <TouchableOpacity
            style={[styles.card, { width: cardW, backgroundColor: colors.card, borderColor: colors.border }]}
            activeOpacity={0.75}
            onPress={() => router.push(`/baju/${item.id}`)}
            onLongPress={() => handleDelete(item)}
          >
            <View>
              {item.foto_uri ? (
                <Image source={{ uri: item.foto_uri }} style={styles.photo} />
              ) : (
                <View style={[styles.photo, styles.photoPlaceholder, { backgroundColor: colors.surfaceMuted }]}>
                  <Ionicons name="shirt-outline" size={40} color={colors.subtext} />
                </View>
              )}
              <TouchableOpacity
                onPress={() => handleDelete(item)}
                style={[styles.trashBtn, { backgroundColor: colors.card }]}
                hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                accessibilityLabel={`Hapus ${item.nama_baju}`}
              >
                <Ionicons name="trash-outline" size={15} color={colors.danger} />
              </TouchableOpacity>
            </View>
            <View style={styles.info}>
              <Text style={[styles.nama, { color: colors.text }]} numberOfLines={2}>
                {item.nama_baju}
              </Text>
              <Text style={[styles.meta, { color: colors.subtext }]} numberOfLines={1}>
                {[item.nama_kategori, item.merk].filter(Boolean).join(' · ') || 'Tanpa kategori'}
              </Text>
            </View>
          </TouchableOpacity>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: spacing.md },
  header: { paddingTop: spacing.sm, paddingBottom: spacing.md },
  title: { fontSize: 34, fontWeight: '800', letterSpacing: -0.8 },
  subtitle: { fontSize: 14, lineHeight: 19, marginTop: 2 },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderRadius: 999,
    paddingHorizontal: spacing.md,
    borderWidth: 1,
  },
  searchInput: { flex: 1, paddingVertical: 11, fontSize: 14 },
  filterSection: { marginTop: spacing.sm },
  filterHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
    marginLeft: 2,
  },
  filterLabel: { fontSize: 10.5, fontWeight: '800', letterSpacing: 0.8 },
  resetFilterText: { fontSize: 11.5, fontWeight: '700' },
  chipRow: { gap: 6, paddingVertical: 2, paddingRight: spacing.md },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
  },
  chipText: { fontSize: 12.5 },
  countRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.md,
    marginBottom: spacing.sm,
    paddingHorizontal: 2,
  },
  countText: { fontSize: 12.5, flexShrink: 1 },
  clearAllText: { fontSize: 12.5, fontWeight: '700' },
  list: { paddingBottom: 32 },
  columnRow: { gap: spacing.md, marginBottom: spacing.md },
  card: {
    borderRadius: radius.xl,
    borderWidth: 1,
    overflow: 'hidden',
  },
  photo: { width: '100%', aspectRatio: 0.95 },
  photoPlaceholder: { alignItems: 'center', justifyContent: 'center' },
  trashBtn: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    opacity: 0.92,
  },
  info: { padding: spacing.sm + 4, gap: 2 },
  nama: { fontSize: 15, fontWeight: '700', lineHeight: 19, minHeight: 19 },
  meta: { fontSize: 12.5, lineHeight: 16 },
});
