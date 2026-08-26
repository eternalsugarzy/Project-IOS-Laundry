// app/(tabs)/kelola-pakaian.tsx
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
} from 'react-native';
import { useFocusEffect, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { spacing, radius } from '../../constants/theme';
import { useTheme } from '../../context/ThemeContext';
import { getAllWardrobe, deleteWardrobeItem, WardrobeItem } from '../../db/wardrobe';
import { getAllCategories, Category } from '../../db/categories';
import { getAllBrands, Brand } from '../../db/brands';
import { deletePhoto } from '../../lib/photos';
import { EmptyState } from '../../components/EmptyState';

export default function KelolaPakaianScreen() {
  const { colors, isDark } = useTheme();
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

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Search Box Cerdas Multi-Field */}
      <View
        style={[
          styles.searchBox,
          {
            backgroundColor: colors.card,
            borderColor: colors.border,
          },
        ]}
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
          <TouchableOpacity onPress={() => setSearch('')}>
            <Ionicons name="close-circle" size={18} color={colors.subtext} />
          </TouchableOpacity>
        )}
      </View>

      {/* Filter Section: Kategori */}
      <View style={styles.filterSection}>
        <View style={styles.filterHeader}>
          <Text style={[styles.filterLabel, { color: colors.subtext }]}>KATEGORI</Text>
          {selectedCategory !== null && (
            <TouchableOpacity onPress={() => setSelectedCategory(null)}>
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
            return (
              <TouchableOpacity
                onPress={() => setSelectedCategory(isAll ? null : item.id)}
                style={[
                  styles.chip,
                  {
                    backgroundColor: isSelected ? colors.accent : colors.card,
                    borderColor: isSelected ? colors.accent : colors.border,
                  },
                ]}
                activeOpacity={0.7}
              >
                <Text
                  style={[
                    styles.chipText,
                    {
                      color: isSelected ? '#FFFFFF' : colors.subtext,
                      fontWeight: isSelected ? '700' : '500',
                    },
                  ]}
                >
                  {item.nama_kategori}
                </Text>
              </TouchableOpacity>
            );
          }}
        />
      </View>

      {/* Filter Section: Merk / Brand dari Master Data */}
      {brands.length > 0 && (
        <View style={styles.filterSection}>
          <View style={styles.filterHeader}>
            <Text style={[styles.filterLabel, { color: colors.subtext }]}>MERK / BRAND</Text>
            {selectedBrand !== null && (
              <TouchableOpacity onPress={() => setSelectedBrand(null)}>
                <Text style={[styles.resetFilterText, { color: '#0284C7' }]}>Reset</Text>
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
              return (
                <TouchableOpacity
                  onPress={() => setSelectedBrand(isAll ? null : item.nama_merk)}
                  style={[
                    styles.brandChip,
                    {
                      backgroundColor: isSelected ? '#0284C7' : colors.card,
                      borderColor: isSelected ? '#0284C7' : colors.border,
                    },
                  ]}
                  activeOpacity={0.7}
                >
                  {!isAll && (
                    <Ionicons
                      name="pricetag"
                      size={11}
                      color={isSelected ? '#FFFFFF' : colors.subtext}
                      style={{ marginRight: 4 }}
                    />
                  )}
                  <Text
                    style={[
                      styles.brandChipText,
                      {
                        color: isSelected ? '#FFFFFF' : colors.subtext,
                        fontWeight: isSelected ? '700' : '500',
                      },
                    ]}
                  >
                    {item.nama_merk}
                  </Text>
                </TouchableOpacity>
              );
            }}
          />
        </View>
      )}

      {/* Counter Info Bar */}
      <View style={styles.countRow}>
        <Text style={[styles.countText, { color: colors.subtext }]}>
          Menampilkan{' '}
          <Text style={{ fontWeight: '700', color: colors.text }}>{filteredItems.length}</Text> dari{' '}
          {items.length} pakaian
        </Text>
        {isFiltering && (
          <TouchableOpacity
            onPress={() => {
              setSelectedCategory(null);
              setSelectedBrand(null);
              setSearch('');
            }}
          >
            <Text style={[styles.clearAllText, { color: colors.danger }]}>Hapus Semua Filter</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Wardrobe Items List */}
      <FlatList
        data={filteredItems}
        keyExtractor={(i) => String(i.id)}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <EmptyState
            icon="shirt-outline"
            title="Pakaian tidak ditemukan"
            subtitle={
              isFiltering
                ? 'Tidak ada pakaian yang cocok dengan filter / pencarian.'
                : 'Mulai daftarkan koleksi pakaian dan merk favorit Anda.'
            }
          />
        }
        renderItem={({ item }) => (
          <TouchableOpacity
            style={[
              styles.card,
              {
                backgroundColor: colors.card,
                borderColor: colors.border,
              },
            ]}
            activeOpacity={0.7}
            onPress={() => router.push(`/baju/${item.id}`)}
          >
            {/* Foto Baju */}
            {item.foto_uri ? (
              <Image source={{ uri: item.foto_uri }} style={styles.thumb} />
            ) : (
              <View
                style={[
                  styles.thumb,
                  styles.thumbPlaceholder,
                  { backgroundColor: isDark ? '#334155' : '#F3F4F6' },
                ]}
              >
                <Ionicons name="shirt-outline" size={24} color={colors.subtext} />
              </View>
            )}

            {/* Info Baju */}
            <View style={styles.info}>
              <Text style={[styles.nama, { color: colors.text }]} numberOfLines={2}>
                {item.nama_baju}
              </Text>

              <View style={styles.tagsRow}>
                {/* Badge Kategori */}
                <View style={[styles.kategoriBadge, { backgroundColor: colors.accentLight }]}>
                  <Text style={[styles.kategoriBadgeText, { color: colors.accent }]}>
                    {item.nama_kategori}
                  </Text>
                </View>

                {/* Badge Merk */}
                {item.merk ? (
                  <View
                    style={[
                      styles.brandBadge,
                      { backgroundColor: isDark ? 'rgba(2, 132, 199, 0.25)' : '#E0F2FE' },
                    ]}
                  >
                    <Ionicons name="pricetag-outline" size={10} color="#0284C7" />
                    <Text style={styles.brandBadgeText}>{item.merk}</Text>
                  </View>
                ) : null}
              </View>
            </View>

            {/* Action Buttons */}
            <View style={styles.cardActions}>
              <TouchableOpacity
                onPress={() => router.push(`/baju/${item.id}`)}
                style={styles.iconBtn}
              >
                <Ionicons name="pencil-outline" size={17} color={colors.subtext} />
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => handleDelete(item)}
                style={styles.iconBtn}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Ionicons name="trash-outline" size={17} color={colors.danger} />
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        )}
      />

      {/* Floating Add Button */}
      <TouchableOpacity
        style={[
          styles.addButton,
          {
            backgroundColor: colors.accent,
            shadowColor: colors.accent,
          },
        ]}
        onPress={() => router.push('/baju/new')}
        activeOpacity={0.85}
      >
        <Ionicons name="add" size={22} color="#FFFFFF" />
        <Text style={styles.addButtonText}>Tambah Baju Baru</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: spacing.md,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    marginTop: spacing.md,
    marginBottom: spacing.xs,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOpacity: 0.02,
    shadowRadius: 4,
    elevation: 1,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 11,
    fontSize: 14,
  },
  filterSection: {
    marginTop: spacing.xs,
  },
  filterHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
    marginLeft: 2,
  },
  filterLabel: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  resetFilterText: {
    fontSize: 11,
    fontWeight: '600',
  },
  chipRow: {
    gap: 6,
    paddingVertical: 2,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.lg,
    borderWidth: 1,
  },
  chipText: {
    fontSize: 12,
  },
  brandChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.lg,
    borderWidth: 1,
  },
  brandChipText: {
    fontSize: 11,
  },
  countRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.sm,
    marginBottom: 4,
    paddingHorizontal: 2,
  },
  countText: {
    fontSize: 12,
  },
  clearAllText: {
    fontSize: 12,
    fontWeight: '600',
  },
  list: {
    gap: spacing.sm,
    paddingTop: 4,
    paddingBottom: 110,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderRadius: radius.md,
    padding: spacing.sm,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOpacity: 0.03,
    shadowRadius: 5,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  thumb: {
    width: 60,
    height: 60,
    borderRadius: radius.sm,
  },
  thumbPlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  info: {
    flex: 1,
    gap: 4,
  },
  nama: {
    fontSize: 15,
    fontWeight: '700',
    lineHeight: 20,
  },
  tagsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  kategoriBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radius.sm,
  },
  kategoriBadgeText: {
    fontSize: 11,
    fontWeight: '600',
  },
  brandBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radius.sm,
  },
  brandBadgeText: {
    color: '#0284C7',
    fontSize: 11,
    fontWeight: '600',
  },
  cardActions: {
    flexDirection: 'row',
    gap: 2,
  },
  iconBtn: {
    padding: 8,
    borderRadius: radius.sm,
  },
  addButton: {
    position: 'absolute',
    bottom: 95,
    left: spacing.md,
    right: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    borderRadius: radius.md,
    paddingVertical: 14,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 5,
  },
  addButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 15,
  },
});
