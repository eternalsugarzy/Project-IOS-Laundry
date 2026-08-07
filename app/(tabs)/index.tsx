// app/(tabs)/index.tsx
import { useCallback, useState } from 'react';
import { View, Text, TextInput, FlatList, StyleSheet } from 'react-native';
import { useFocusEffect, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, radius } from '../../constants/theme';
import { queryOrders, Order, OrderStatus } from '../../db/orders';
import { getItemsByOrder } from '../../db/items';
import { OrderCard } from '../../components/OrderCard';
import { EmptyState } from '../../components/EmptyState';

const FILTERS: { label: string; value: OrderStatus | 'semua' }[] = [
  { label: 'Semua', value: 'semua' },
  { label: 'Diproses', value: 'diproses' },
  { label: 'Siap Diambil', value: 'siap_diambil' },
  { label: 'Sudah Diambil', value: 'sudah_diambil' },
];

export default function HomeScreen() {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<OrderStatus | 'semua'>('semua');
  const [orders, setOrders] = useState<Order[]>([]);
  const [counts, setCounts] = useState<Record<number, number>>({});

  const load = useCallback(() => {
    const result = queryOrders({
      search: search.trim() || undefined,
      status: filter === 'semua' ? undefined : filter,
    });
    setOrders(result);
    const nextCounts: Record<number, number> = {};
    for (const order of result) {
      nextCounts[order.id] = getItemsByOrder(order.id).length;
    }
    setCounts(nextCounts);
  }, [search, filter]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  return (
    <View style={styles.container}>
      <View style={styles.searchBox}>
        <Ionicons name="search-outline" size={18} color={colors.subtext} />
        <TextInput
          style={styles.searchInput}
          placeholder="Cari tempat atau nama baju..."
          placeholderTextColor={colors.subtext}
          value={search}
          onChangeText={setSearch}
        />
      </View>

      <FlatList
        horizontal
        data={FILTERS}
        keyExtractor={(f) => f.value}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterRow}
        renderItem={({ item }) => (
          <Text
            onPress={() => setFilter(item.value)}
            style={[styles.filterChip, filter === item.value && styles.filterChipActive]}
          >
            {item.label}
          </Text>
        )}
      />

      <FlatList
        data={orders}
        keyExtractor={(o) => String(o.id)}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <EmptyState
            icon="shirt-outline"
            title="Belum ada laundry"
            subtitle="Tap tombol + di tab bar untuk bikin order baru."
          />
        }
        renderItem={({ item }) => (
          <OrderCard
            order={item}
            itemCount={counts[item.id] ?? 0}
            onPress={() => router.push(`/order/${item.id}`)}
          />
        )}
      />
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
  },
  searchInput: { flex: 1, paddingVertical: spacing.sm, color: colors.text },
  filterRow: { gap: spacing.sm, paddingVertical: spacing.md },
  filterChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.lg,
    backgroundColor: colors.card,
    color: colors.subtext,
    fontSize: 13,
    overflow: 'hidden',
  },
  filterChipActive: { backgroundColor: colors.accent, color: '#FFFFFF', fontWeight: '600' },
  list: { paddingBottom: spacing.xl },
});
