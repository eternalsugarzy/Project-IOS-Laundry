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
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLocalSearchParams, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { spacing, radius } from '../../../../constants/theme';
import { useTheme } from '../../../../context/ThemeContext';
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
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const safeTopPadding = Math.max(insets.top, Platform.OS === 'ios' ? 52 : 24);
  const safeBottomPadding = Math.max(insets.bottom, Platform.OS === 'ios' ? 24 : 16);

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
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Search Box */}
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
              style={[
                styles.card,
                {
                  backgroundColor: colors.card,
                  borderColor: isChecked ? colors.accent : colors.border,
                },
                isChecked && { backgroundColor: isDark ? 'rgba(74, 222, 128, 0.1)' : '#F0FDF4' },
              ]}
              onPress={() => toggle(item.id)}
              activeOpacity={0.7}
            >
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
                  <Ionicons name="shirt-outline" size={20} color={colors.subtext} />
                </View>
              )}
              <View style={styles.info}>
                <Text style={[styles.nama, { color: colors.text }]}>{item.nama_baju}</Text>
                <View style={styles.tagsRow}>
                  <View style={[styles.catBadge, { backgroundColor: colors.accentLight }]}>
                    <Text style={[styles.catBadgeText, { color: colors.accent }]}>
                      {item.nama_kategori}
                    </Text>
                  </View>
                  {item.merk ? (
                    <View
                      style={[
                        styles.brandBadge,
                        { backgroundColor: isDark ? 'rgba(2, 132, 199, 0.25)' : '#E0F2FE' },
                      ]}
                    >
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
      <View
        style={[
          styles.footer,
          {
            backgroundColor: colors.card,
            borderTopColor: colors.border,
            paddingBottom: safeBottomPadding,
          },
        ]}
      >
        <TouchableOpacity
          style={[styles.secondaryBtn, { backgroundColor: colors.accentLight }]}
          onPress={() => setShowAdd(true)}
          activeOpacity={0.8}
        >
          <Ionicons name="add-circle-outline" size={18} color={colors.accent} />
          <Text style={[styles.secondaryBtnText, { color: colors.accent }]}>Tambah Baru</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.confirmBtn,
            { backgroundColor: colors.accent, shadowColor: colors.accent },
            selected.size === 0 && { opacity: 0.6 },
          ]}
          onPress={handleConfirm}
          disabled={selected.size === 0}
          activeOpacity={0.85}
        >
          <Text style={styles.confirmText}>Tambahkan ({selected.size})</Text>
        </TouchableOpacity>
      </View>

      {/* Modal Add Baju Baru dengan PageSheet & Safe Insets */}
      <Modal
        visible={showAdd}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowAdd(false)}
      >
        <View
          style={[
            styles.modalSafeContainer,
            {
              backgroundColor: colors.background,
              paddingTop: Platform.OS === 'ios' ? 16 : safeTopPadding,
              paddingBottom: safeBottomPadding,
            },
          ]}
        >
          <View
            style={[
              styles.modalHeader,
              {
                backgroundColor: colors.card,
                borderBottomColor: colors.border,
              },
            ]}
          >
            <Text style={[styles.modalTitle, { color: colors.text }]}>Baju Baru</Text>
            <TouchableOpacity
              onPress={() => setShowAdd(false)}
              style={[styles.modalCloseBtn, { backgroundColor: colors.background }]}
            >
              <Ionicons name="close" size={22} color={colors.text} />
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
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    marginHorizontal: spacing.md,
    marginTop: spacing.sm,
    borderWidth: 1,
  },
  searchInput: { flex: 1, paddingVertical: 10, fontSize: 14 },
  chipRow: { gap: 6, paddingHorizontal: spacing.md, paddingVertical: 4 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.lg,
    borderWidth: 1,
  },
  chipText: { fontSize: 12 },
  list: { padding: spacing.md, gap: spacing.sm, paddingBottom: 110 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderRadius: radius.md,
    padding: spacing.sm,
    borderWidth: 1,
  },
  thumb: { width: 48, height: 48, borderRadius: radius.sm },
  thumbPlaceholder: { alignItems: 'center', justifyContent: 'center' },
  info: { flex: 1, gap: 2 },
  nama: { fontSize: 14, fontWeight: '700' },
  tagsRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
  catBadge: {
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 4,
  },
  catBadgeText: { fontSize: 10, fontWeight: '600' },
  brandBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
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
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
  },
  secondaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 13,
    borderRadius: radius.md,
  },
  secondaryBtnText: { fontWeight: '600', fontSize: 13 },
  confirmBtn: {
    flex: 1,
    borderRadius: radius.md,
    paddingVertical: 13,
    alignItems: 'center',
    justifyContent: 'center',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 1,
  },
  confirmText: { color: '#FFFFFF', fontWeight: '700', fontSize: 14 },
  modalSafeContainer: {
    flex: 1,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
  },
  modalTitle: { fontSize: 18, fontWeight: '700' },
  modalCloseBtn: {
    padding: 6,
    borderRadius: radius.sm,
  },
});
