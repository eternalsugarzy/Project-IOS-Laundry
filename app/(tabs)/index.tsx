// app/(tabs)/index.tsx
import { useCallback, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  FlatList,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { useFocusEffect, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { spacing, radius } from '../../constants/theme';
import { useTheme } from '../../context/ThemeContext';
import {
  queryOrders,
  getWeeklySpendingSummary,
  Order,
  OrderStatus,
  SpendingSummary,
} from '../../db/orders';
import { getItemsByOrder } from '../../db/items';
import { OrderCard } from '../../components/OrderCard';
import { EmptyState } from '../../components/EmptyState';

const FILTERS: { label: string; value: OrderStatus | 'semua'; icon: string }[] = [
  { label: 'Semua', value: 'semua', icon: 'list-outline' },
  { label: 'Diproses', value: 'diproses', icon: 'sync-outline' },
  { label: 'Siap Diambil', value: 'siap_diambil', icon: 'cube-outline' },
  { label: 'Sudah Diambil', value: 'sudah_diambil', icon: 'checkmark-circle-outline' },
];

export default function HomeScreen() {
  const { colors, isDark } = useTheme();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<OrderStatus | 'semua'>('semua');
  const [orders, setOrders] = useState<Order[]>([]);
  const [counts, setCounts] = useState<Record<number, number>>({});
  const [weeklySpending, setWeeklySpending] = useState<SpendingSummary>({
    totalSpent: 0,
    orderCount: 0,
    avgPerOrder: 0,
  });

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

    // Load Pengeluaran Mingguan
    setWeeklySpending(getWeeklySpendingSummary());
  }, [search, filter]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Banner Total Pengeluaran Mingguan */}
      <View
        style={[
          styles.spendingCard,
          {
            backgroundColor: colors.accent,
            shadowColor: colors.accent,
          },
        ]}
      >
        <View style={styles.spendingHeader}>
          <View style={styles.spendingTitleRow}>
            <View style={styles.spendingIconBadge}>
              <Ionicons name="wallet" size={20} color="#FFFFFF" />
            </View>
            <View>
              <Text style={styles.spendingSubTitle}>PENGELUARAN MINGGU INI</Text>
              <Text style={styles.spendingAmount}>
                Rp {weeklySpending.totalSpent.toLocaleString('id-ID')}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.spendingDivider} />

        <View style={styles.spendingFooterRow}>
          <View style={styles.spendingStatItem}>
            <Ionicons name="receipt-outline" size={14} color="#E0F2FE" />
            <Text style={styles.spendingStatText}>
              {weeklySpending.orderCount} Order Minggu Ini
            </Text>
          </View>
          {weeklySpending.orderCount > 0 && (
            <View style={styles.spendingStatItem}>
              <Ionicons name="calculator-outline" size={14} color="#E0F2FE" />
              <Text style={styles.spendingStatText}>
                Rata-rata: Rp {weeklySpending.avgPerOrder.toLocaleString('id-ID')}
              </Text>
            </View>
          )}
        </View>
      </View>

      {/* Search Input */}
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
          placeholder="Cari tempat, baju, atau merk..."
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

      {/* Filter Status Pills */}
      <View style={styles.filterSection}>
        <FlatList
          horizontal
          data={FILTERS}
          keyExtractor={(f) => f.value}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterRow}
          renderItem={({ item }) => {
            const isActive = filter === item.value;
            return (
              <TouchableOpacity
                onPress={() => setFilter(item.value)}
                style={[
                  styles.filterChip,
                  {
                    backgroundColor: isActive ? colors.accent : colors.card,
                    borderColor: isActive ? colors.accent : colors.border,
                  },
                ]}
                activeOpacity={0.7}
              >
                <Ionicons
                  name={item.icon as any}
                  size={14}
                  color={isActive ? '#FFFFFF' : colors.subtext}
                />
                <Text
                  style={[
                    styles.filterChipText,
                    {
                      color: isActive ? '#FFFFFF' : colors.subtext,
                      fontWeight: isActive ? '700' : '600',
                    },
                  ]}
                >
                  {item.label}
                </Text>
              </TouchableOpacity>
            );
          }}
        />
      </View>

      {/* Orders List */}
      <FlatList
        data={orders}
        keyExtractor={(o) => String(o.id)}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <EmptyState
            icon="shirt-outline"
            title="Belum ada laundry"
            subtitle="Tap tombol (+) di tab bar untuk mencatat order cucian baru."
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
  container: {
    flex: 1,
    paddingHorizontal: spacing.md,
  },
  spendingCard: {
    borderRadius: radius.lg,
    padding: spacing.md,
    marginTop: spacing.md,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  spendingHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  spendingTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  spendingIconBadge: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  spendingSubTitle: {
    fontSize: 10,
    fontWeight: '700',
    color: '#E0F2FE',
    letterSpacing: 0.5,
  },
  spendingAmount: {
    fontSize: 22,
    fontWeight: '800',
    color: '#FFFFFF',
    marginTop: 2,
  },
  spendingDivider: {
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    marginVertical: 10,
  },
  spendingFooterRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  spendingStatItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  spendingStatText: {
    fontSize: 12,
    color: '#F0FDFA',
    fontWeight: '500',
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    marginTop: spacing.sm,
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
    marginTop: 6,
    marginBottom: 4,
  },
  filterRow: {
    gap: 6,
    paddingVertical: 4,
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: radius.lg,
    borderWidth: 1,
  },
  filterChipText: {
    fontSize: 12,
  },
  list: {
    paddingTop: 4,
    paddingBottom: 100,
  },
});
