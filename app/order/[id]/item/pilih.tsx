// app/order/[id]/item/pilih.tsx
import { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  FlatList,
  TouchableOpacity,
  Image,
  Modal,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, spacing } from '../../../../constants/theme';
import {
  getAllWardrobe,
  searchWardrobe,
  createWardrobeItem,
  WardrobeItem,
} from '../../../../db/wardrobe';
import { getAllCategories, Category } from '../../../../db/categories';
import { addItemsToOrder } from '../../../../db/items';
import { WardrobeForm } from '../../../../components/WardrobeForm';
import { EmptyState } from '../../../../components/EmptyState';

export default function PilihBajuScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const orderId = Number(id);

  const [categories] = useState<Category[]>(() => getAllCategories());
  const [categoryFilter, setCategoryFilter] = useState<number | null>(null);
  const [search, setSearch] = useState('');
  const [wardrobe, setWardrobe] = useState<WardrobeItem[]>(() => getAllWardrobe());
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [showAdd, setShowAdd] = useState(false);

  function refresh(query: string) {
    setWardrobe(query.trim() ? searchWardrobe(query.trim()) : getAllWardrobe());
  }

  function handleSearch(text: string) {
    setSearch(text);
    refresh(text);
  }

  const visible = wardrobe.filter((w) => !categoryFilter || w.category_id === categoryFilter);

  function toggle(itemId: number) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(itemId)) next.delete(itemId);
      else next.add(itemId);
      return next;
    });
  }

  function handleConfirm() {
    addItemsToOrder(orderId, Array.from(selected));
    router.back();
  }

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      {/* Search Box */}
      <View style={styles.searchBox}>
        <Ionicons name="search-outline" size={18} color={colors.subtext} />
        <TextInput
          style={styles.searchInput}
          placeholder="Cari nama pakaian atau merk..."
          placeholderTextColor={colors.subtext}
          value={search}
          onChangeText={handleSearch}
        />
        {search.length > 0 && (
          <TouchableOpacity onPress={() => handleSearch('')}>
            <Ionicons name="close-circle" size={18} color={colors.subtext} />
          </TouchableOpacity>
        )}
      </View>

      {/* Category Filter Chips */}
      <View style={{ maxHeight: 44, marginVertical: 4 }}>
        <FlatList
          horizontal
          data={[{ id: 0, nama_kategori: 'Semua' } as Category, ...categories]}
          keyExtractor={(c) => String(c.id)}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipRow}
          renderItem={({ item }) => {
            const isAll = item.id === 0;
            const isSelected = isAll ? categoryFilter === null : categoryFilter === item.id;
            return (
              <TouchableOpacity
                onPress={() => setCategoryFilter(isAll ? null : item.id)}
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

      {/* Clothes List */}
      <FlatList
        data={visible}
        keyExtractor={(w) => String(w.id)}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={<EmptyState icon="shirt-outline" title="Tidak ada baju" />}
        renderItem={({ item }) => {
          const isChecked = selected.has(item.id);
          return (
            <TouchableOpacity
              style={[styles.card, isChecked && styles.cardChecked]}
              onPress={() => toggle(item.id)}
              activeOpacity={0.7}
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
                <View style={styles.tagsRow}>
                  <View style={styles.catBadge}>
                    <Text style={styles.catBadgeText}>{item.nama_kategori}</Text>
                  </View>
                  {item.merk ? (
                    <View style={styles.brandBadge}>
                      <Ionicons name="pricetag" size={10} color="#0284C7" />
                      <Text style={styles.brandBadgeText}>{item.merk}</Text>
                    </View>
                  ) : null}
                </View>
              </View>
              <Ionicons
                name={isChecked ? 'checkbox' : 'square-outline'}
                size={24}
                color={isChecked ? colors.accent : colors.subtext}
              />
            </TouchableOpacity>
          );
        }}
      />

      {/* Action Footer */}
      <View style={styles.footer}>
        <TouchableOpacity
          style={styles.secondaryBtn}
          onPress={() => setShowAdd(true)}
          activeOpacity={0.8}
        >
          <Ionicons name="add-circle-outline" size={18} color={colors.accent} />
          <Text style={styles.secondaryBtnText}>Tambah Baru</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.confirmBtn, selected.size === 0 && { opacity: 0.6 }]}
          onPress={handleConfirm}
          disabled={selected.size === 0}
          activeOpacity={0.85}
        >
          <Text style={styles.confirmText}>Tambahkan ({selected.size})</Text>
        </TouchableOpacity>
      </View>

      {/* Modal Add Baju Baru */}
      <Modal visible={showAdd} animationType="slide" onRequestClose={() => setShowAdd(false)}>
        <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Baju Baru</Text>
            <TouchableOpacity onPress={() => setShowAdd(false)}>
              <Ionicons name="close" size={24} color={colors.text} />
            </TouchableOpacity>
          </View>
          <WardrobeForm
            submitLabel="Simpan & Pilih"
            onSubmit={(input) => {
              const created = createWardrobeItem(input);
              setShowAdd(false);
              refresh(search);
              setSelected((prev) => new Set(prev).add(created.id));
            }}
          />
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.card,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    marginHorizontal: spacing.md,
    marginTop: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  searchInput: { flex: 1, paddingVertical: 10, color: colors.text, fontSize: 14 },
  chipRow: { gap: 6, paddingHorizontal: spacing.md, paddingVertical: 4 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.lg,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipActive: { backgroundColor: colors.accent, borderColor: colors.accent },
  chipText: { fontSize: 12, color: colors.subtext, fontWeight: '500' },
  chipTextActive: { color: '#FFFFFF', fontWeight: '700' },
  list: { padding: spacing.md, gap: spacing.sm, paddingBottom: 80 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.card,
    borderRadius: radius.md,
    padding: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardChecked: {
    borderColor: colors.accent,
    backgroundColor: '#F0FDF4',
  },
  thumb: { width: 48, height: 48, borderRadius: radius.sm, backgroundColor: '#F3F4F6' },
  thumbPlaceholder: { alignItems: 'center', justifyContent: 'center' },
  info: { flex: 1, gap: 2 },
  nama: { fontSize: 14, fontWeight: '700', color: colors.text },
  tagsRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
  catBadge: {
    backgroundColor: '#E6F4FE',
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 4,
  },
  catBadgeText: { fontSize: 10, color: colors.accent, fontWeight: '600' },
  brandBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    backgroundColor: '#E0F2FE',
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 4,
  },
  brandBadgeText: { fontSize: 10, color: '#0284C7', fontWeight: '600' },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    gap: spacing.sm,
    padding: spacing.md,
    backgroundColor: colors.card,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  secondaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 13,
    borderRadius: radius.md,
    backgroundColor: '#E6F4FE',
  },
  secondaryBtnText: { color: colors.accent, fontWeight: '600', fontSize: 13 },
  confirmBtn: {
    flex: 1,
    backgroundColor: colors.accent,
    borderRadius: radius.md,
    paddingVertical: 13,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.accent,
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 3,
  },
  confirmText: { color: '#FFFFFF', fontWeight: '700', fontSize: 14 },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.card,
  },
  modalTitle: { fontSize: 18, fontWeight: '700', color: colors.text },
});
