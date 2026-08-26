// app/(tabs)/index.tsx
import { useCallback, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Modal,
  Platform,
} from 'react-native';
import { useFocusEffect, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { spacing, radius } from '../../constants/theme';
import { useTheme } from '../../context/ThemeContext';
import {
  queryOrders,
  getFilteredSpendingSummary,
  Order,
  OrderStatus,
  SpendingSummary,
} from '../../db/orders';
import { getItemsByOrder, getAllLostItems } from '../../db/items';
import { getOwnerName } from '../../db/settings';
import { db } from '../../db/client';
import { OrderCard } from '../../components/OrderCard';
import { EmptyState } from '../../components/EmptyState';

type SpendingFilterType = 'hari_ini' | 'minggu_ini' | 'bulan_ini' | 'tahun_ini' | 'semua';

interface AppStats {
  totalOrders: number;
  totalWardrobe: number;
  totalPlaces: number;
  totalBrands: number;
}

function getGreeting(name: string): { title: string; subtitle: string } {
  const hour = new Date().getHours();
  let salutation = 'Selamat Malam';
  let icon = '🌙';

  if (hour >= 4 && hour < 11) {
    salutation = 'Selamat Pagi';
    icon = '☀️';
  } else if (hour >= 11 && hour < 15) {
    salutation = 'Selamat Siang';
    icon = '🌤️';
  } else if (hour >= 15 && hour < 18) {
    salutation = 'Selamat Sore';
    icon = '🌇';
  }

  return {
    title: `${salutation}, ${name} ${icon}`,
    subtitle: 'Pantau dan kelola cucian Anda hari ini',
  };
}

export default function HomeScreen() {
  const { colors, isDark } = useTheme();

  const [ownerName, setOwnerNameState] = useState(getOwnerName());
  const [search, setSearch] = useState('');
  const [orders, setOrders] = useState<Order[]>([]);
  const [totalOrderCount, setTotalOrderCount] = useState(0);
  const [counts, setCounts] = useState<Record<number, number>>({});
  const [lostCount, setLostCount] = useState(0);

  // Financial Analytics
  const [spendingFilter, setSpendingFilter] = useState<SpendingFilterType>('bulan_ini');
  const [targetDate, setTargetDate] = useState<Date>(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [spending, setSpending] = useState<SpendingSummary>({
    totalSpent: 0,
    orderCount: 0,
    avgPerOrder: 0,
  });

  // Local Database Stats
  const [stats, setStats] = useState<AppStats>({
    totalOrders: 0,
    totalWardrobe: 0,
    totalPlaces: 0,
    totalBrands: 0,
  });

  const loadData = useCallback(() => {
    // 1. Owner & Lost
    setOwnerNameState(getOwnerName());
    setLostCount(getAllLostItems().length);

    // 2. Orders Search & Top 3
    const allFiltered = queryOrders({
      search: search.trim() || undefined,
    });
    setTotalOrderCount(allFiltered.length);
    const top3 = allFiltered.slice(0, 3);
    setOrders(top3);

    const nextCounts: Record<number, number> = {};
    for (const order of top3) {
      nextCounts[order.id] = getItemsByOrder(order.id).length;
    }
    setCounts(nextCounts);

    // 3. Financial Analytics
    setSpending(getFilteredSpendingSummary(spendingFilter, targetDate));

    // 4. Local DB Stats
    try {
      const ordersC = db.getFirstSync<{ c: number }>('SELECT COUNT(*) as c FROM laundry_orders')?.c ?? 0;
      const wardrobeC = db.getFirstSync<{ c: number }>('SELECT COUNT(*) as c FROM laundry_wardrobe')?.c ?? 0;
      const placesC = db.getFirstSync<{ c: number }>('SELECT COUNT(*) as c FROM laundry_places')?.c ?? 0;
      const brandsC = db.getFirstSync<{ c: number }>('SELECT COUNT(*) as c FROM laundry_brands')?.c ?? 0;

      setStats({
        totalOrders: ordersC,
        totalWardrobe: wardrobeC,
        totalPlaces: placesC,
        totalBrands: brandsC,
      });
    } catch {}
  }, [search, spendingFilter, targetDate]);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  const greeting = getGreeting(ownerName);

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Sapaan Pengguna "Firmanto" */}
      <View style={styles.greetingHeader}>
        <View>
          <Text style={[styles.greetingTitle, { color: colors.text }]}>{greeting.title}</Text>
          <Text style={[styles.greetingSubtitle, { color: colors.subtext }]}>
            {greeting.subtitle}
          </Text>
        </View>
        <TouchableOpacity
          style={[styles.profileButton, { backgroundColor: colors.accentLight }]}
          onPress={() => router.push('/(tabs)/pengaturan')}
          activeOpacity={0.8}
        >
          <Ionicons name="person" size={18} color={colors.accent} />
        </TouchableOpacity>
      </View>

      {/* Alert Banner Jika Ada Pakaian Hilang */}
      {lostCount > 0 && (
        <TouchableOpacity
          style={[
            styles.lostBanner,
            {
              backgroundColor: isDark ? 'rgba(239, 68, 68, 0.18)' : '#FEF2F2',
              borderColor: isDark ? '#991B1B' : '#FECACA',
            },
          ]}
          onPress={() => router.push('/baju-hilang')}
          activeOpacity={0.8}
        >
          <View style={[styles.lostIconCircle, { backgroundColor: colors.dangerLight }]}>
            <Ionicons name="alert" size={18} color={colors.danger} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.lostBannerTitle, { color: colors.danger }]}>
              {lostCount} Pakaian Belum Diterima
            </Text>
            <Text style={[styles.lostBannerSub, { color: colors.subtext }]}>
              Tap di sini untuk melihat & klaim via WhatsApp
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.danger} />
        </TouchableOpacity>
      )}

      {/* Search Bar Pintar Multi-Lini */}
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
          placeholder="Cari tempat, nama baju, merk, atau catatan..."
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

      {/* CARD 1: ANALISIS PENGELUARAN LAUNDRY INTERAKTIF (DIPINDAHKAN KE HOME) */}
      <Text style={[styles.sectionHeader, { color: colors.subtext }]}>
        ANALISIS PENGELUARAN LAUNDRY
      </Text>
      <View
        style={[
          styles.analyticsCard,
          {
            backgroundColor: colors.card,
            borderColor: colors.border,
          },
        ]}
      >
        {/* Filter Switcher Pills */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.spendingFilterRow}
        >
          <TouchableOpacity
            style={[
              styles.filterPill,
              {
                backgroundColor: spendingFilter === 'hari_ini' ? colors.accent : colors.background,
                borderColor: spendingFilter === 'hari_ini' ? colors.accent : colors.border,
              },
            ]}
            onPress={() => setSpendingFilter('hari_ini')}
          >
            <Text
              style={[
                styles.filterPillText,
                {
                  color: spendingFilter === 'hari_ini' ? '#FFFFFF' : colors.subtext,
                  fontWeight: spendingFilter === 'hari_ini' ? '700' : '600',
                },
              ]}
            >
              Hari Ini
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.filterPill,
              {
                backgroundColor: spendingFilter === 'minggu_ini' ? colors.accent : colors.background,
                borderColor: spendingFilter === 'minggu_ini' ? colors.accent : colors.border,
              },
            ]}
            onPress={() => setSpendingFilter('minggu_ini')}
          >
            <Text
              style={[
                styles.filterPillText,
                {
                  color: spendingFilter === 'minggu_ini' ? '#FFFFFF' : colors.subtext,
                  fontWeight: spendingFilter === 'minggu_ini' ? '700' : '600',
                },
              ]}
            >
              Minggu Ini
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.filterPill,
              {
                backgroundColor: spendingFilter === 'bulan_ini' ? colors.accent : colors.background,
                borderColor: spendingFilter === 'bulan_ini' ? colors.accent : colors.border,
              },
            ]}
            onPress={() => setSpendingFilter('bulan_ini')}
          >
            <Text
              style={[
                styles.filterPillText,
                {
                  color: spendingFilter === 'bulan_ini' ? '#FFFFFF' : colors.subtext,
                  fontWeight: spendingFilter === 'bulan_ini' ? '700' : '600',
                },
              ]}
            >
              Bulan Ini
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.filterPill,
              {
                backgroundColor: spendingFilter === 'tahun_ini' ? colors.accent : colors.background,
                borderColor: spendingFilter === 'tahun_ini' ? colors.accent : colors.border,
              },
            ]}
            onPress={() => setSpendingFilter('tahun_ini')}
          >
            <Text
              style={[
                styles.filterPillText,
                {
                  color: spendingFilter === 'tahun_ini' ? '#FFFFFF' : colors.subtext,
                  fontWeight: spendingFilter === 'tahun_ini' ? '700' : '600',
                },
              ]}
            >
              Tahun Ini
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.filterPill,
              {
                backgroundColor: spendingFilter === 'semua' ? colors.accent : colors.background,
                borderColor: spendingFilter === 'semua' ? colors.accent : colors.border,
              },
            ]}
            onPress={() => setSpendingFilter('semua')}
          >
            <Text
              style={[
                styles.filterPillText,
                {
                  color: spendingFilter === 'semua' ? '#FFFFFF' : colors.subtext,
                  fontWeight: spendingFilter === 'semua' ? '700' : '600',
                },
              ]}
            >
              Semua Waktu
            </Text>
          </TouchableOpacity>
        </ScrollView>

        {/* Display Total Pengeluaran */}
        <View
          style={[
            styles.totalDisplayBox,
            {
              backgroundColor: isDark ? 'rgba(56, 189, 248, 0.12)' : '#F0FDFA',
              borderColor: isDark ? 'rgba(56, 189, 248, 0.3)' : '#CCFBF1',
            },
          ]}
        >
          <Text style={[styles.totalDisplayLabel, { color: colors.accent }]}>
            {spendingFilter === 'hari_ini'
              ? 'Total Hari Ini'
              : spendingFilter === 'minggu_ini'
              ? 'Total Minggu Ini'
              : spendingFilter === 'bulan_ini'
              ? 'Total Bulan Ini'
              : spendingFilter === 'tahun_ini'
              ? 'Total Tahun Ini'
              : 'Total Seluruh Pengeluaran'}
          </Text>
          <Text style={[styles.totalDisplayAmount, { color: isDark ? '#38BDF8' : '#0F766E' }]}>
            Rp {spending.totalSpent.toLocaleString('id-ID')}
          </Text>
        </View>

        <View style={styles.analyticsDetailsRow}>
          <View
            style={[
              styles.analyticsDetailBox,
              {
                backgroundColor: isDark ? 'rgba(255, 255, 255, 0.04)' : colors.background,
                borderColor: colors.border,
              },
            ]}
          >
            <Text style={[styles.analyticsDetailLabel, { color: colors.subtext }]}>
              Jumlah Order
            </Text>
            <Text style={[styles.analyticsDetailValue, { color: colors.text }]}>
              {spending.orderCount} Transaksi
            </Text>
          </View>
          <View
            style={[
              styles.analyticsDetailBox,
              {
                backgroundColor: isDark ? 'rgba(255, 255, 255, 0.04)' : colors.background,
                borderColor: colors.border,
              },
            ]}
          >
            <Text style={[styles.analyticsDetailLabel, { color: colors.subtext }]}>
              Rata-rata / Order
            </Text>
            <Text style={[styles.analyticsDetailValue, { color: colors.text }]}>
              Rp {spending.avgPerOrder.toLocaleString('id-ID')}
            </Text>
          </View>
        </View>

        {spendingFilter === 'hari_ini' && (
          <TouchableOpacity
            style={styles.changeDateBtn}
            onPress={() => setShowDatePicker(true)}
          >
            <Ionicons name="calendar-outline" size={14} color={colors.accent} />
            <Text style={[styles.changeDateText, { color: colors.accent }]}>
              Ganti Tanggal ({targetDate.toLocaleDateString('id-ID')})
            </Text>
          </TouchableOpacity>
        )}
      </View>

      {/* CARD 2: RINGKASAN DATABASE LOKAL (DIPINDAHKAN KE HOME) */}
      <Text style={[styles.sectionHeader, { color: colors.subtext }]}>
        RINGKASAN DATA DATABASE LOKAL
      </Text>
      <View style={styles.statsGrid}>
        <TouchableOpacity
          style={[
            styles.statBox,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
          onPress={() => router.push('/order/history')}
          activeOpacity={0.8}
        >
          <Ionicons name="receipt-outline" size={20} color={colors.accent} />
          <Text style={[styles.statNumber, { color: colors.text }]}>{stats.totalOrders}</Text>
          <Text style={[styles.statLabel, { color: colors.subtext }]}>Total Order</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.statBox,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
          onPress={() => router.push('/(tabs)/kelola-pakaian')}
          activeOpacity={0.8}
        >
          <Ionicons name="shirt-outline" size={20} color="#3B82F6" />
          <Text style={[styles.statNumber, { color: colors.text }]}>{stats.totalWardrobe}</Text>
          <Text style={[styles.statLabel, { color: colors.subtext }]}>Koleksi Baju</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.statBox,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
          onPress={() => router.push('/(tabs)/master-data')}
          activeOpacity={0.8}
        >
          <Ionicons name="storefront-outline" size={20} color="#F59E0B" />
          <Text style={[styles.statNumber, { color: colors.text }]}>{stats.totalPlaces}</Text>
          <Text style={[styles.statLabel, { color: colors.subtext }]}>Tempat Laundry</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.statBox,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
          onPress={() => router.push('/(tabs)/master-data')}
          activeOpacity={0.8}
        >
          <Ionicons name="pricetags-outline" size={20} color="#8B5CF6" />
          <Text style={[styles.statNumber, { color: colors.text }]}>{stats.totalBrands}</Text>
          <Text style={[styles.statLabel, { color: colors.subtext }]}>Koleksi Merk</Text>
        </TouchableOpacity>
      </View>

      {/* CARD 3: ORDER TERAKHIR (MAKSIMAL 3 ORDER) & LINK KE HISTORI LENGKAP */}
      <View style={styles.recentOrdersHeaderRow}>
        <View>
          <Text style={[styles.sectionHeaderNoMargin, { color: colors.text }]}>
            Order Terakhir
          </Text>
          <Text style={[styles.sectionSub, { color: colors.subtext }]}>
            Menampilkan 3 transaksi cucian terbaru
          </Text>
        </View>
        <TouchableOpacity
          style={[styles.seeAllBtn, { backgroundColor: colors.accentLight }]}
          onPress={() => router.push('/order/history')}
          activeOpacity={0.8}
        >
          <Text style={[styles.seeAllText, { color: colors.accent }]}>
            Lihat Semua ({totalOrderCount})
          </Text>
          <Ionicons name="chevron-forward" size={14} color={colors.accent} />
        </TouchableOpacity>
      </View>

      {orders.length > 0 ? (
        <View style={styles.recentOrdersList}>
          {orders.map((item) => (
            <OrderCard
              key={item.id}
              order={item}
              itemCount={counts[item.id] ?? 0}
              onPress={() => router.push(`/order/${item.id}`)}
            />
          ))}

          {totalOrderCount > 3 && (
            <TouchableOpacity
              style={[
                styles.viewFullHistoryButton,
                { backgroundColor: colors.card, borderColor: colors.border },
              ]}
              onPress={() => router.push('/order/history')}
              activeOpacity={0.8}
            >
              <Ionicons name="time-outline" size={18} color={colors.accent} />
              <Text style={[styles.viewFullHistoryText, { color: colors.accent }]}>
                Lihat Seluruh Histori Order ({totalOrderCount}) →
              </Text>
            </TouchableOpacity>
          )}
        </View>
      ) : (
        <EmptyState
          icon="shirt-outline"
          title="Belum ada transaksi laundry"
          subtitle="Ketuk tombol (+) di tab bar untuk mencatat order cucian baru Anda."
        />
      )}

      {/* Modal Date Picker untuk Filter Hari Ini */}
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
                <Text style={[styles.datePickerTitle, { color: colors.text }]}>
                  Pilih Tanggal Analisis
                </Text>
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
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.xs,
    paddingBottom: 110,
  },
  greetingHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.sm,
    marginBottom: spacing.xs,
    paddingHorizontal: 2,
  },
  greetingTitle: {
    fontSize: 18,
    fontWeight: '800',
  },
  greetingSubtitle: {
    fontSize: 12,
    marginTop: 2,
  },
  profileButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lostBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    marginVertical: spacing.xs,
  },
  lostIconCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lostBannerTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  lostBannerSub: {
    fontSize: 11,
    marginTop: 1,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    marginTop: spacing.xs,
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
  sectionHeader: {
    fontSize: 11,
    fontWeight: '700',
    marginLeft: 2,
    marginTop: spacing.sm,
    marginBottom: 4,
    letterSpacing: 0.5,
  },
  sectionHeaderNoMargin: {
    fontSize: 15,
    fontWeight: '700',
  },
  sectionSub: {
    fontSize: 11,
    marginTop: 1,
  },
  analyticsCard: {
    borderRadius: radius.lg,
    padding: spacing.md,
    borderWidth: 1,
    marginBottom: spacing.sm,
    shadowColor: '#000',
    shadowOpacity: 0.03,
    shadowRadius: 5,
    elevation: 2,
    gap: spacing.sm,
  },
  spendingFilterRow: {
    gap: 6,
    paddingVertical: 2,
  },
  filterPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.lg,
    borderWidth: 1,
  },
  filterPillText: {
    fontSize: 12,
  },
  totalDisplayBox: {
    borderRadius: radius.md,
    padding: spacing.md,
    alignItems: 'center',
    borderWidth: 1,
    marginTop: 2,
  },
  totalDisplayLabel: {
    fontSize: 11,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  totalDisplayAmount: {
    fontSize: 24,
    fontWeight: '800',
    marginTop: 2,
  },
  analyticsDetailsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  analyticsDetailBox: {
    flex: 1,
    borderRadius: radius.sm,
    padding: 10,
    alignItems: 'center',
    borderWidth: 1,
  },
  analyticsDetailLabel: {
    fontSize: 11,
  },
  analyticsDetailValue: {
    fontSize: 14,
    fontWeight: '700',
    marginTop: 2,
  },
  changeDateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 6,
  },
  changeDateText: {
    fontSize: 12,
    fontWeight: '600',
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  statBox: {
    flex: 1,
    minWidth: '45%',
    borderRadius: radius.md,
    padding: spacing.md,
    alignItems: 'center',
    borderWidth: 1,
  },
  statNumber: {
    fontSize: 22,
    fontWeight: '800',
    marginTop: 4,
  },
  statLabel: {
    fontSize: 11,
    marginTop: 2,
  },
  recentOrdersHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
    marginTop: spacing.xs,
    paddingHorizontal: 2,
  },
  seeAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.sm,
  },
  seeAllText: {
    fontSize: 12,
    fontWeight: '700',
  },
  recentOrdersList: {
    gap: spacing.xs,
  },
  viewFullHistoryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: radius.md,
    borderWidth: 1,
    marginTop: 4,
  },
  viewFullHistoryText: {
    fontSize: 13,
    fontWeight: '700',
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
    shadowOpacity: 0.2,
    shadowRadius: 10,
    elevation: 8,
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
