// app/order/[id]/item/pilih.tsx
import { useState } from 'react';
import { View, Text, TextInput, FlatList, TouchableOpacity, Image, Modal, StyleSheet } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, spacing } from '../../../../constants/theme';
import { getAllWardrobe, searchWardrobe, createWardrobeItem, WardrobeItem } from '../../../../db/wardrobe';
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
    <View style={styles.container}>
      <View style={styles.searchBox}>
        <Ionicons name="search-outline" size={18} color={colors.subtext} />
        <TextInput
          style={styles.searchInput}
          placeholder="Cari baju..."
          placeholderTextColor={colors.subtext}
          value={search}
          onChangeText={handleSearch}
        />
      </View>

      <FlatList
        horizontal
        data={[{ id: 0, nama_kategori: 'Semua' } as Category, ...categories]}
        keyExtractor={(c) => String(c.id)}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipRow}
        renderItem={({ item }) => (
          <Text
            onPress={() => setCategoryFilter(item.id === 0 ? null : item.id)}
            style={[
              styles.chip,
              (item.id === 0 ? categoryFilter === null : categoryFilter === item.id) && styles.chipActive,
            ]}
          >
            {item.nama_kategori}
          </Text>
        )}
      />

      <FlatList
        data={visible}
        keyExtractor={(w) => String(w.id)}
        contentContainerStyle={styles.list}
        ListEmptyComponent={<EmptyState icon="shirt-outline" title="Tidak ada baju" />}
        renderItem={({ item }) => (
          <TouchableOpacity style={styles.row} onPress={() => toggle(item.id)}>
            {item.foto_uri ? (
              <Image source={{ uri: item.foto_uri }} style={styles.thumb} />
            ) : (
              <View style={[styles.thumb, styles.thumbPlaceholder]}>
                <Ionicons name="shirt-outline" size={18} color={colors.subtext} />
              </View>
            )}
            <View style={styles.info}>
              <Text style={styles.nama}>{item.nama_baju}</Text>
              <Text style={styles.kategori}>{item.nama_kategori}</Text>
            </View>
            <Ionicons
              name={selected.has(item.id) ? 'checkbox' : 'square-outline'}
              size={22}
              color={selected.has(item.id) ? colors.accent : colors.subtext}
            />
          </TouchableOpacity>
        )}
      />

      <View style={styles.footer}>
        <TouchableOpacity style={styles.secondaryBtn} onPress={() => setShowAdd(true)}>
          <Ionicons name="add-circle-outline" size={18} color={colors.accent} />
          <Text style={styles.secondaryBtnText}>Tambah Baju Baru</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.confirmBtn} onPress={handleConfirm}>
          <Text style={styles.confirmText}>Tambahkan ({selected.size})</Text>
        </TouchableOpacity>
      </View>

      <Modal visible={showAdd} animationType="slide" onRequestClose={() => setShowAdd(false)}>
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
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, padding: spacing.md },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.card,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
  },
  searchInput: { flex: 1, paddingVertical: spacing.sm, color: colors.text },
  chipRow: { gap: spacing.sm, paddingVertical: spacing.md },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.lg,
    backgroundColor: colors.card,
    color: colors.subtext,
    fontSize: 13,
    overflow: 'hidden',
  },
  chipActive: { backgroundColor: colors.accent, color: '#FFFFFF', fontWeight: '600' },
  list: { gap: spacing.sm, paddingBottom: spacing.md },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.card,
    borderRadius: radius.md,
    padding: spacing.sm,
  },
  thumb: { width: 44, height: 44, borderRadius: radius.sm },
  thumbPlaceholder: { alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background },
  info: { flex: 1 },
  nama: { fontSize: 14, fontWeight: '600', color: colors.text },
  kategori: { fontSize: 12, color: colors.subtext },
  footer: { flexDirection: 'row', gap: spacing.sm, paddingTop: spacing.sm },
  secondaryBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xs },
  secondaryBtnText: { color: colors.accent, fontWeight: '600' },
  confirmBtn: { flex: 1, backgroundColor: colors.accent, borderRadius: radius.md, padding: spacing.md, alignItems: 'center' },
  confirmText: { color: '#FFFFFF', fontWeight: '700' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: spacing.md },
  modalTitle: { fontSize: 18, fontWeight: '700', color: colors.text },
});
