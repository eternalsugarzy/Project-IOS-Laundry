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
  ScrollView,
} from 'react-native';
import { useFocusEffect, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, radius } from '../../constants/theme';
import { getAllWardrobe, deleteWardrobeItem, getAllBrands, WardrobeItem } from '../../db/wardrobe';
import { getAllCategories, Category } from '../../db/categories';
import { deletePhoto } from '../../lib/photos';
import { EmptyState } from '../../components/EmptyState';

export default function KelolaPakaianScreen() {
  const [items, setItems] = useState<WardrobeItem[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<string[]>([]);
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
    const matchSearch =
      !search.trim() ||
      item.nama_baju.toLowerCase().includes(search.toLowerCase()) ||
      item.nama_kategori.toLowerCase().includes(search.toLowerCase()) ||
      (item.merk && item.merk.toLowerCase().includes(search.toLowerCase()));
    return matchCat && matchBrand && matchSearch;
  });

  const isFiltering = selectedCategory !== null || selectedBrand !== null || search.trim() !== '';

  return (
    <View style={styles.container}>
      {/* Search Box */}
      <View style={styles.searchBox}>
        <Ionicons name="search-outline" size={18} color={colors.subtext} />
        <TextInput
          style={styles.searchInput}
          placeholder="Cari nama pakaian atau merk (e.g. Uniqlo)..."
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
          <Text style={styles.filterLabel}>KATEGORI</Text>
          {selectedCategory !== null && (
            <TouchableOpacity onPress={() => setSelectedCategory(null)}>
              <Text style={styles.resetFilterText}>Reset</Text>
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
                style={[styles.chip, isSelected && styles.chipActive]}
                activeOpacity={0.7}
              >
                <Text style={[styles.chipText, isSelected && styles.chipTextActive]}>
                  {item.nama_kategori}
                </Text>
              </TouchableOpacity>
            );
          }}
        />
      </View>

      {/* Filter Section: Merk / Brand (Muncul jika ada data merk) */}
      {brands.length > 0 && (
        <View style={styles.filterSection}>
          <View style={styles.filterHeader}>
            <Text style={styles.filterLabel}>MERK / BRAND</Text>
            {selectedBrand !== null && (
              <TouchableOpacity onPress={() => setSelectedBrand(null)}>
                <Text style={styles.resetFilterText}>Reset</Text>
              </TouchableOpacity>
            )}
          </View>

          <FlatList
            horizontal
            data={['Semua', ...brands]}
            keyExtractor={(b) => b}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipRow}
            renderItem={({ item }) => {
              const isAll = item === 'Semua';
              const isSelected = isAll ? selectedBrand === null : selectedBrand === item;
              return (
                <TouchableOpacity
                  onPress={() => setSelectedBrand(isAll ? null : item)}
                  style={[styles.brandChip, isSelected && styles.brandChipActive]}
                  activeOpacity={0.7}
                >
                  <Ionicons
                    name="pricetag"
                    size={11}
                    color={isSelected ? '#FFFFFF' : colors.subtext}
                    style={{ marginRight: 4 }}
                  />
                  <Text style={[styles.brandChipText, isSelected && styles.brandChipTextActive]}>
                    {item}
                  </Text>
                </TouchableOpacity>
              );
            }}
          />
        </View>
      )}

      {/* Counter Info Bar */}
      <View style={styles.countRow}>
        <Text style={styles.countText}>
          Menampilkan <Text style={{ fontWeight: '700', color: colors.text }}>{filteredItems.length}</Text> dari{' '}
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
            <Text style={styles.clearAllText}>Hapus Semua Filter</Text>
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
            style={styles.card}
            activeOpacity={0.7}
            onPress={() => router.push(`/baju/${item.id}`)}
          >
            {/* Foto Baju */}
            {item.foto_uri ? (
              <Image source={{ uri: item.foto_uri }} style={styles.thumb} />
            ) : (
              <View style={[styles.thumb, styles.thumbPlaceholder]}>
                <Ionicons name="shirt-outline" size={24} color={colors.subtext} />
              </View>
            )}

            {/* Info Baju */}
            <View style={styles.info}>
              <Text style={styles.nama} numberOfLines={2}>
                {item.nama_baju}
              </Text>

              <View style={styles.tagsRow}>
                {/* Badge Kategori */}
                <View style={styles.kategoriBadge}>
                  <Text style={styles.kategoriBadgeText}>{item.nama_kategori}</Text>
                </View>

                {/* Badge Merk jika ada */}
                {item.merk ? (
                  <View style={styles.brandBadge}>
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
        style={styles.addButton}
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
    backgroundColor: colors.background,
    paddingHorizontal: spacing.md,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.card,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    marginTop: spacing.md,
    marginBottom: spacing.xs,
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: '#000',
    shadowOpacity: 0.02,
    shadowRadius: 4,
    elevation: 1,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 11,
    color: colors.text,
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
    color: colors.subtext,
    letterSpacing: 0.5,
  },
  resetFilterText: {
    fontSize: 11,
    color: colors.accent,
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
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipActive: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
    shadowColor: colors.accent,
    shadowOpacity: 0.2,
    shadowRadius: 3,
    elevation: 2,
  },
  chipText: {
    fontSize: 12,
    color: colors.subtext,
    fontWeight: '500',
  },
  chipTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  brandChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.lg,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  brandChipActive: {
    backgroundColor: '#0284C7',
    borderColor: '#0284C7',
    shadowColor: '#0284C7',
    shadowOpacity: 0.2,
    shadowRadius: 3,
    elevation: 2,
  },
  brandChipText: {
    fontSize: 11,
    color: colors.subtext,
    fontWeight: '500',
  },
  brandChipTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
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
    color: colors.subtext,
  },
  clearAllText: {
    fontSize: 12,
    color: colors.danger,
    fontWeight: '600',
  },
  list: {
    gap: spacing.sm,
    paddingTop: 4,
    paddingBottom: 90,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.card,
    borderRadius: radius.md,
    padding: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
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
    backgroundColor: '#F3F4F6',
  },
  thumbPlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F3F4F6',
  },
  info: {
    flex: 1,
    gap: 4,
  },
  nama: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.text,
    lineHeight: 20,
  },
  tagsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  kategoriBadge: {
    backgroundColor: '#E6F4FE',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radius.sm,
  },
  kategoriBadgeText: {
    color: colors.accent,
    fontSize: 11,
    fontWeight: '600',
  },
  brandBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#E0F2FE',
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
    bottom: spacing.lg,
    left: spacing.md,
    right: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    backgroundColor: colors.accent,
    borderRadius: radius.md,
    paddingVertical: 14,
    shadowColor: colors.accent,
    shadowOpacity: 0.35,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 5,
  },
  addButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 15,
  },
});
