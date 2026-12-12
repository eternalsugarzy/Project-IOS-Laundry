// app/order/history.tsx
import { useCallback, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  FlatList,
  TouchableOpacity,
  Modal,
  StyleSheet,
  Platform,
  ScrollView,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { spacing, radius } from '../../constants/theme';
import { useTheme } from '../../context/ThemeContext';
import {
  queryOrders,
  Order,
  OrderStatus,
} from '../../db/orders';
import { getItemsByOrder } from '../../db/items';
import { getAllPlaces, Place } from '../../db/places';
import { OrderCard } from '../../components/OrderCard';
import { EmptyState } from '../../components/EmptyState';

type TimeFilterType = 'semua' | 'hari_ini' | 'minggu_ini' | 'bulan_ini' | 'tahun_ini';

const STATUS_FILTERS: { label: string; value: OrderStatus | 'semua'; icon: string }[] = [
  { label: 'Semua', value: 'semua', icon: 'list-outline' },
  { label: 'Diproses', value: 'diproses', icon: 'sync-outline' },
  { label: 'Siap', value: 'siap_diambil', icon: 'cube-outline' },
  { label: 'Selesai', value: 'sudah_diambil', icon: 'checkmark-circle-outline' },
];

export default function HistoryOrderScreen() {
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const safeTopPadding = Math.max(insets.top, Platform.OS === 'ios' ? 44 : 20);

  const [orders, setOrders] = useState<Order[]>([]);
  const [counts, setCounts] = useState<Record<number, number>>({});
  const [places, setPlaces] = useState<Place[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<OrderStatus | 'semua'>('semua');
  const [selectedPlaceId, setSelectedPlaceId] = useState<number | null>(null);
  const [timeFilter, setTimeFilter] = useState<TimeFilterType>('semua');
  const [targetDate, setTargetDate] = useState<Date>(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);

  const loadData = useCallback(() => {
    setPlaces(getAllPlaces());

    // 1. Fetch raw query by status & search
    const all = queryOrders({
      search: search.trim() || undefined,
      status: statusFilter === 'semua' ? undefined : statusFilter,
    });

    // 2. Filter by Place
    let filtered = selectedPlaceId
      ? all.filter((o) => o.place_id === selectedPlaceId)
      : all;

    // 3. Filter by Time
    if (timeFilter === 'hari_ini') {
      const iso = `${targetDate.getFullYear()}-${String(targetDate.getMonth() + 1).padStart(2, '0')}-${String(targetDate.getDate()).padStart(2, '0')}`;
      filtered = filtered.filter((o) => o.tanggal_mulai === iso);
    } else if (timeFilter === 'minggu_ini') {
      const d = new Date(targetDate);
      const day = d.getDay();
      const diff = d.getDate() - day + (day === 0 ? -6 : 1);
      const monday = new Date(d.setDate(diff));
      const startISO = `${monday.getFullYear()}-${String(monday.getMonth() + 1).padStart(2, '0')}-${String(monday.getDate()).padStart(2, '0')}`;

      const sunday = new Date(monday);
      sunday.setDate(monday.getDate() + 6);
      const endISO = `${sunday.getFullYear()}-${String(sunday.getMonth() + 1).padStart(2, '0')}-${String(sunday.getDate()).padStart(2, '0')}`;

      filtered = filtered.filter(
        (o) => o.tanggal_mulai >= startISO && o.tanggal_mulai <= endISO
      );
    } else if (timeFilter === 'bulan_ini') {
      const monthPrefix = `${targetDate.getFullYear()}-${String(targetDate.getMonth() + 1).padStart(2, '0')}`;
      filtered = filtered.filter((o) => o.tanggal_mulai.startsWith(monthPrefix));
    } else if (timeFilter === 'tahun_ini') {
      const yearPrefix = `${targetDate.getFullYear()}`;
      filtered = filtered.filter((o) => o.tanggal_mulai.startsWith(yearPrefix));
    }

    setOrders(filtered);

    const nextCounts: Record<number, number> = {};
    for (const order of filtered) {
      nextCounts[order.id] = getItemsByOrder(order.id).length;
    }
    setCounts(nextCounts);
  }, [search, statusFilter, selectedPlaceId, timeFilter, targetDate]);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  const totalSpent = orders.reduce((sum, o) => sum + o.harga_total, 0);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header Bar Kompak & Rapi */}
      <View
        style={[
          styles.headerBar,
          {
            paddingTop: safeTopPadding,
            backgroundColor: colors.card,
            borderBottomColor: colors.border,
          },
        ]}
      >
        <TouchableOpacity
          style={[styles.backButton, { backgroundColor: colors.background }]}
          onPress={() => router.back()}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Ionicons name="arrow-back" size={20} color={colors.text} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={[styles.headerTitle, { color: colors.text }]}>Histori Order</Text>
        </View>
        <View
          style={[
            styles.summaryPillHeader,
            {
              backgroundColor: isDark ? 'rgba(56, 189, 248, 0.15)' : '#F0F9FF',
              borderColor: isDark ? 'rgba(56, 189, 248, 0.3)' : '#BAE6FD',
            },
          ]}
        >
          <Text style={[styles.summaryPillText, { color: colors.accent }]}>
            Rp {totalSpent.toLocaleString('id-ID')} ({orders.length})
          </Text>
        </View>
      </View>

      <FlatList
        data={orders}
        keyExtractor={(o) => String(o.id)}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <View style={styles.compactFilterSection}>
            {/* Search Box Ramping */}
            <View
              style={[
                styles.compactSearchBox,
                { backgroundColor: colors.card, borderColor: colors.border },
              ]}
            >
              <Ionicons name="search-outline" size={16} color={colors.subtext} />
              <TextInput
                style={[styles.compactSearchInput, { color: colors.text }]}
                placeholder="Cari tempat, baju, merk, atau catatan..."
                placeholderTextColor={colors.subtext}
                value={search}
                onChangeText={setSearch}
              />
              {search.length > 0 && (
                <TouchableOpacity onPress={() => setSearch('')}>
                  <Ionicons name="close-circle" size={16} color={colors.subtext} />
                </TouchableOpacity>
              )}
            </View>

            {/* Filter Waktu - 1 Baris Scroll Kompak */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.compactChipRow}
            >
              {(
                [
                  { label: 'Semua Waktu', value: 'semua' },
                  { label: 'Hari Ini', value: 'hari_ini' },
                  { label: 'Minggu Ini', value: 'minggu_ini' },
                  { label: 'Bulan Ini', value: 'bulan_ini' },
                  { label: 'Tahun Ini', value: 'tahun_ini' },
                ] as { label: string; value: TimeFilterType }[]
              ).map((t) => {
                const isSelected = timeFilter === t.value;
                return (
                  <TouchableOpacity
                    key={t.value}
                    style={[
                      styles.compactFilterChip,
                      {
                        backgroundColor: isSelected ? colors.accent : colors.card,
                        borderColor: isSelected ? colors.accent : colors.border,
                      },
                    ]}
                    onPress={() => setTimeFilter(t.value)}
                  >
                    <Text
                      style={[
                        styles.compactFilterChipText,
                        {
                          color: isSelected ? '#FFFFFF' : colors.subtext,
                          fontWeight: isSelected ? '700' : '500',
                        },
                      ]}
                    >
                      {t.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}

              {timeFilter === 'hari_ini' && (
                <TouchableOpacity
                  style={[
                    styles.compactFilterChip,
                    { backgroundColor: colors.accentLight, borderColor: colors.accent },
                  ]}
                  onPress={() => setShowDatePicker(true)}
                >
                  <Ionicons name="calendar" size={12} color={colors.accent} />
                  <Text
                    style={[
                      styles.compactFilterChipText,
                      { color: colors.accent, fontWeight: '700' },
                    ]}
                  >
                    {targetDate.toLocaleDateString('id-ID')}
                  </Text>
                </TouchableOpacity>
              )}
            </ScrollView>

            {/* Filter Status & Tempat - Baris ke-2 Ramping */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.compactChipRow}
            >
              {/* Status Chips */}
              {STATUS_FILTERS.map((s) => {
                const isSelected = statusFilter === s.value;
                return (
                  <TouchableOpacity
                    key={s.value}
                    style={[
                      styles.compactFilterChip,
                      {
                        backgroundColor: isSelected ? colors.accent : colors.card,
                        borderColor: isSelected ? colors.accent : colors.border,
                      },
                    ]}
                    onPress={() => setStatusFilter(s.value)}
                  >
                    <Ionicons
                      name={s.icon as any}
                      size={12}
                      color={isSelected ? '#FFFFFF' : colors.subtext}
                    />
                    <Text
                      style={[
                        styles.compactFilterChipText,
                        {
                          color: isSelected ? '#FFFFFF' : colors.subtext,
                          fontWeight: isSelected ? '700' : '500',
                        },
                      ]}
                    >
                      {s.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}

              {/* Tempat Laundry Chips */}
              {places.length > 0 &&
                places.map((p) => {
                  const isSelected = selectedPlaceId === p.id;
                  return (
                    <TouchableOpacity
                      key={p.id}
                      style={[
                        styles.compactFilterChip,
                        {
                          backgroundColor: isSelected ? '#0284C7' : colors.card,
                          borderColor: isSelected ? '#0284C7' : colors.border,
                        },
                      ]}
                      onPress={() => setSelectedPlaceId(isSelected ? null : p.id)}
                    >
                      <Ionicons
                        name="storefront-outline"
                        size={12}
                        color={isSelected ? '#FFFFFF' : colors.subtext}
                      />
                      <Text
                        style={[
                          styles.compactFilterChipText,
                          {
                            color: isSelected ? '#FFFFFF' : colors.subtext,
                            fontWeight: isSelected ? '700' : '500',
                          },
                        ]}
                      >
                        {p.nama_tempat}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
            </ScrollView>
          </View>
        }
        ListEmptyComponent={
          <EmptyState
            icon="receipt-outline"
            title="Tidak ada histori order"
            subtitle="Tidak ada data order yang cocok dengan filter atau pencarian saat ini."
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

      {/* Date Picker Modal */}
      {showDatePicker && (
        <Modal transparent animationType="fade" visible={showDatePicker}>
          <View style={styles.datePickerOverlay}>
            <View
              style={[
                styles.datePickerModalCard,
                { backgroundColor: colors.card, borderColor: colors.border },
              ]}
            >
              <View style={[styles.datePickerHeader, { borderBottomColor: colors.border }]}>
                <Text style={[styles.datePickerTitle, { color: colors.text }]}>Pilih Tanggal</Text>
                <TouchableOpacity onPress={() => setShowDatePicker(false)}>
                  <Text style={[styles.datePickerDoneText, { color: colors.accent }]}>
                    Selesai
                  </Text>
                </TouchableOpacity>
              </View>
              <DateTimePicker
                value={targetDate}
                mode="date"
                display={Platform.OS === 'ios' ? 'inline' : 'default'}
                themeVariant={isDark ? 'dark' : 'light'}
                textColor={colors.text}
                accentColor={colors.accent}
                onChange={(_, date) => {
                  if (Platform.OS !== 'ios') setShowDatePicker(false);
                  if (date) setTargetDate(date);
                }}
              />
            </View>
          </View>
        </Modal>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.xs + 2,
    borderBottomWidth: 1,
    gap: spacing.sm,
  },
  backButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '800',
  },
  summaryPillHeader: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.lg,
    borderWidth: 1,
  },
  summaryPillText: {
    fontSize: 12,
    fontWeight: '700',
  },
  listContent: {
    paddingHorizontal: spacing.md,
    paddingBottom: 40,
    gap: spacing.xs,
  },
  compactFilterSection: {
    paddingTop: spacing.xs,
    paddingBottom: spacing.xs,
    gap: 6,
  },
  compactSearchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: radius.md,
    paddingHorizontal: spacing.sm,
    borderWidth: 1,
  },
  compactSearchInput: {
    flex: 1,
    paddingVertical: 8,
    fontSize: 13,
  },
  compactChipRow: {
    gap: 5,
    paddingVertical: 2,
  },
  compactFilterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.lg,
    borderWidth: 1,
  },
  compactFilterChipText: {
    fontSize: 11,
  },
  datePickerOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.md,
  },
  datePickerModalCard: {
    width: '100%',
    maxWidth: 380,
    borderRadius: radius.lg,
    padding: spacing.md,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 1,
  },
  datePickerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: spacing.sm,
    borderBottomWidth: 1,
    marginBottom: spacing.sm,
  },
  datePickerTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  datePickerDoneText: {
    fontSize: 15,
    fontWeight: '700',
  },
});
