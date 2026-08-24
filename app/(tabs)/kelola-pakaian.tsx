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
import { colors, spacing, radius } from '../../constants/theme';
import { getAllWardrobe, deleteWardrobeItem, WardrobeItem } from '../../db/wardrobe';
import { getAllCategories, Category } from '../../db/categories';
import { deletePhoto } from '../../lib/photos';
import { EmptyState } from '../../components/EmptyState';

export default function KelolaPakaianScreen() {
  const [items, setItems] = useState<WardrobeItem[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<number | null>(null);
  const [search, setSearch] = useState('');

  const load = useCallback(() => {
    setItems(getAllWardrobe());
    setCategories(getAllCategories());
  }, []);

  useFocusEffect(useCallback(() => {
    load();
  }, [load]));

  function handleDelete(item: WardrobeItem) {
    Alert.alert('Hapus Baju', `Hapus "${item.nama_baju}" dari katalog?`, [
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
    const matchSearch =
      !search.trim() ||
      item.nama_baju.toLowerCase().includes(search.toLowerCase()) ||
      item.nama_kategori.toLowerCase().includes(search.toLowerCase());
    return matchCat && matchSearch;
  });

  return (
    <View style={styles.container}>
      {/* Search Input */}
      <View style={styles.searchBox}>
        <Ionicons name="search-outline" size={18} color={colors.subtext} />
        <TextInput
          style={styles.searchInput}
          placeholder="Cari baju atau kategori..."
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

      {/* Category Filter Chips */}
      {categories.length > 0 && (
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
      )}

      {/* Wardrobe List */}
      <FlatList
        data={filteredItems}
        keyExtractor={(i) => String(i.id)}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <EmptyState
            icon="shirt-outline"
            title="Katalog baju kosong"
            subtitle="Tambah koleksi baju Anda untuk memudahkan memilih saat laundry."
          />
        }
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.row}
            activeOpacity={0.7}
            onPress={() => router.push(`/baju/${item.id}`)}
          >
            {item.foto_uri ? (
              <Image source={{ uri: item.foto_uri }} style={styles.thumb} />
            ) : (
              <View style={[styles.thumb, styles.thumbPlaceholder]}>
                <Ionicons name="shirt-outline" size={20} color={colors.subtext} />
              </View>
            )}
            <View style={styles.info}>
              <Text style={styles.nama}>{item.nama_baju}</Text>
              <View style={styles.badgeRow}>
                <Text style={styles.kategoriBadge}>{item.nama_kategori}</Text>
              </View>
            </View>
            <TouchableOpacity
              onPress={() => handleDelete(item)}
              style={styles.deleteAction}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Ionicons name="trash-outline" size={18} color={colors.danger} />
            </TouchableOpacity>
          </TouchableOpacity>
        )}
      />

      <TouchableOpacity
        style={styles.addButton}
        onPress={() => router.push('/baju/new')}
        activeOpacity={0.8}
      >
        <Ionicons name="add" size={20} color="#FFFFFF" />
        <Text style={styles.addButtonText}>Tambah Baju</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, paddingHorizontal: spacing.md },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.card,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    marginTop: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  searchInput: { flex: 1, paddingVertical: 10, color: colors.text, fontSize: 14 },
  chipRow: { gap: spacing.sm, paddingVertical: spacing.sm },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.lg,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipActive: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  chipText: {
    fontSize: 13,
    color: colors.subtext,
    fontWeight: '500',
  },
  chipTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  list: { gap: spacing.sm, paddingBottom: 80, paddingTop: spacing.xs },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.card,
    borderRadius: radius.md,
    padding: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  thumb: { width: 52, height: 52, borderRadius: radius.sm, backgroundColor: '#F3F4F6' },
  thumbPlaceholder: { alignItems: 'center', justifyContent: 'center', backgroundColor: '#F3F4F6' },
  info: { flex: 1 },
  nama: { fontSize: 15, fontWeight: '600', color: colors.text },
  badgeRow: { marginTop: 4 },
  kategoriBadge: {
    alignSelf: 'flex-start',
    backgroundColor: '#E6F4FE',
    color: colors.accent,
    fontSize: 11,
    fontWeight: '600',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radius.sm,
    overflow: 'hidden',
  },
  deleteAction: {
    padding: 8,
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
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 4,
  },
  addButtonText: { color: '#FFFFFF', fontWeight: '600', fontSize: 15 },
});
