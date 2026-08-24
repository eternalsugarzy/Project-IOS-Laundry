// app/(tabs)/pengaturan.tsx
import { useCallback, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Modal,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { colors, spacing, radius } from '../../constants/theme';
import { db } from '../../db/client';
import { getFilteredSpendingSummary, SpendingSummary } from '../../db/orders';
import { exportAndShareJSON, exportAndShareCSV } from '../../lib/export';
import { sendTestNotification } from '../../lib/notifications';

type SpendingFilterType = 'hari_ini' | 'minggu_ini' | 'bulan_ini' | 'tahun_ini' | 'semua';

interface AppStats {
  totalOrders: number;
  totalWardrobe: number;
  totalPlaces: number;
  totalCategories: number;
}

export default function PengaturanScreen() {
  const [stats, setStats] = useState<AppStats>({
    totalOrders: 0,
    totalWardrobe: 0,
    totalPlaces: 0,
    totalCategories: 0,
  });

  const [spendingFilter, setSpendingFilter] = useState<SpendingFilterType>('bulan_ini');
  const [targetDate, setTargetDate] = useState<Date>(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [spending, setSpending] = useState<SpendingSummary>({
    totalSpent: 0,
    orderCount: 0,
    avgPerOrder: 0,
  });

  const loadData = useCallback(() => {
    try {
      const orders = db.getFirstSync<{ c: number }>('SELECT COUNT(*) as c FROM laundry_orders')?.c ?? 0;
      const wardrobe = db.getFirstSync<{ c: number }>('SELECT COUNT(*) as c FROM laundry_wardrobe')?.c ?? 0;
      const places = db.getFirstSync<{ c: number }>('SELECT COUNT(*) as c FROM laundry_places')?.c ?? 0;
      const categories = db.getFirstSync<{ c: number }>('SELECT COUNT(*) as c FROM laundry_categories')?.c ?? 0;

      setStats({
        totalOrders: orders,
        totalWardrobe: wardrobe,
        totalPlaces: places,
        totalCategories: categories,
      });

      // Load spending summary with active filter
      setSpending(getFilteredSpendingSummary(spendingFilter, targetDate));
    } catch {
      // ignore
    }
  }, [spendingFilter, targetDate]);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  async function handleExportJSON() {
    try {
      setIsExporting(true);
      await exportAndShareJSON();
    } catch (err) {
      Alert.alert('Gagal Ekspor JSON', (err as Error).message);
    } finally {
      setIsExporting(false);
    }
  }

  async function handleExportCSV() {
    try {
      setIsExporting(true);
      await exportAndShareCSV();
    } catch (err) {
      Alert.alert('Gagal Ekspor CSV', (err as Error).message);
    } finally {
      setIsExporting(false);
    }
  }

  async function handleTestNotification() {
    try {
      await sendTestNotification();
      Alert.alert(
        'Notifikasi Terkirim!',
        'Notifikasi tes telah dikirim ke status bar iPhone Anda. Pastikan izin notifikasi diaktifkan.'
      );
    } catch (err) {
      Alert.alert('Gagal Mengirim Notifikasi', (err as Error).message);
    }
  }

  function handleAboutApp() {
    Alert.alert(
      'Tentang Laundry Tracker',
      'Laundry Tracker adalah aplikasi pencatatan laundry pribadi offline yang dirancang khusus untuk memonitor seluruh aktivitas laundry, melacak pakaian berharga berdasarkan merk dan kategori, mengontrol pengeluaran biaya laundry, serta mencegah pakaian hilang dengan sistem checklist cerdas.',
      [{ text: 'Tutup', style: 'default' }]
    );
  }

  function handleStorageInfo() {
    Alert.alert(
      'Penyimpanan Offline (SQLite)',
      'Aplikasi ini 100% offline dan mandiri. Seluruh data transaksi, lemari baju, tempat laundry, dan foto nota disimpan langsung di memori lokal iPhone Anda menggunakan database SQLite dan File System internal.',
      [{ text: 'Mengerti', style: 'default' }]
    );
  }

  function handleChangelog() {
    Alert.alert(
      'Catatan Rilis v1.2.0',
      '• Perbaikan Status Bar & Notif Bar iOS (Dark/Light high contrast)\n• Redesain Modal Pemilihan Baju dengan SafeAreaView iPhone 16\n• Ekspor & Backup Data (JSON & CSV Excel)\n• Rating Bintang & Tempat Laundry Favorit\n• Notifikasi Pengingat Pengambilan Cucian\n• Analisis Pengeluaran Fleksibel (Hari, Minggu, Bulan, Tahun)',
      [{ text: 'Keren!', style: 'default' }]
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Brand Card & Developer Profile Card */}
      <View style={styles.brandCard}>
        <View style={styles.logoCircle}>
          <Ionicons name="shirt" size={32} color="#FFFFFF" />
        </View>
        <Text style={styles.appName}>Laundry Tracker</Text>
        <Text style={styles.appTagline}>Aplikasi Catatan Laundry Pribadi Offline</Text>

        <View style={styles.badgeRow}>
          <View style={styles.versionBadge}>
            <Text style={styles.versionText}>v1.2.0 (Terbaru)</Text>
          </View>
          <View style={[styles.versionBadge, { backgroundColor: '#DCFCE7' }]}>
            <Text style={[styles.versionText, { color: '#16A34A' }]}>100% Offline</Text>
          </View>
        </View>

        <View style={styles.creatorCard}>
          <View style={styles.creatorAvatar}>
            <Ionicons name="person" size={18} color={colors.accent} />
          </View>
          <View style={styles.creatorInfo}>
            <Text style={styles.creatorLabel}>PEMBUAT & PENGEMBANG</Text>
            <Text style={styles.creatorName}>Muhammad (eternalsugarzy)</Text>
          </View>
        </View>
      </View>

      {/* Interactive Financial & Spending Analytics Card */}
      <Text style={styles.sectionHeader}>ANALISIS PENGELUARAN LAUNDRY</Text>
      <View style={styles.analyticsCard}>
        {/* Filter Switcher Pills */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.spendingFilterRow}
        >
          <TouchableOpacity
            style={[styles.filterPill, spendingFilter === 'hari_ini' && styles.filterPillActive]}
            onPress={() => setSpendingFilter('hari_ini')}
          >
            <Text
              style={[
                styles.filterPillText,
                spendingFilter === 'hari_ini' && styles.filterPillTextActive,
              ]}
            >
              Hari Ini
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.filterPill, spendingFilter === 'minggu_ini' && styles.filterPillActive]}
            onPress={() => setSpendingFilter('minggu_ini')}
          >
            <Text
              style={[
                styles.filterPillText,
                spendingFilter === 'minggu_ini' && styles.filterPillTextActive,
              ]}
            >
              Minggu Ini
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.filterPill, spendingFilter === 'bulan_ini' && styles.filterPillActive]}
            onPress={() => setSpendingFilter('bulan_ini')}
          >
            <Text
              style={[
                styles.filterPillText,
                spendingFilter === 'bulan_ini' && styles.filterPillTextActive,
              ]}
            >
              Bulan Ini
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.filterPill, spendingFilter === 'tahun_ini' && styles.filterPillActive]}
            onPress={() => setSpendingFilter('tahun_ini')}
          >
            <Text
              style={[
                styles.filterPillText,
                spendingFilter === 'tahun_ini' && styles.filterPillTextActive,
              ]}
            >
              Tahun Ini
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.filterPill, spendingFilter === 'semua' && styles.filterPillActive]}
            onPress={() => setSpendingFilter('semua')}
          >
            <Text
              style={[
                styles.filterPillText,
                spendingFilter === 'semua' && styles.filterPillTextActive,
              ]}
            >
              Semua Waktu
            </Text>
          </TouchableOpacity>
        </ScrollView>

        {/* Display Total Pengeluaran */}
        <View style={styles.totalDisplayBox}>
          <Text style={styles.totalDisplayLabel}>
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
          <Text style={styles.totalDisplayAmount}>
            Rp {spending.totalSpent.toLocaleString('id-ID')}
          </Text>
        </View>

        <View style={styles.analyticsDetailsRow}>
          <View style={styles.analyticsDetailBox}>
            <Text style={styles.analyticsDetailLabel}>Jumlah Order</Text>
            <Text style={styles.analyticsDetailValue}>{spending.orderCount} Transaksi</Text>
          </View>
          <View style={styles.analyticsDetailBox}>
            <Text style={styles.analyticsDetailLabel}>Rata-rata / Order</Text>
            <Text style={styles.analyticsDetailValue}>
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
            <Text style={styles.changeDateText}>
              Ganti Tanggal ({targetDate.toLocaleDateString('id-ID')})
            </Text>
          </TouchableOpacity>
        )}

        {showDatePicker && (
          <Modal transparent animationType="fade" visible={showDatePicker}>
            <View style={styles.datePickerOverlay}>
              <View style={styles.datePickerModalCard}>
                <View style={styles.datePickerHeader}>
                  <Text style={styles.datePickerTitle}>Pilih Tanggal Analisis</Text>
                  <TouchableOpacity onPress={() => setShowDatePicker(false)}>
                    <Text style={styles.datePickerDoneText}>Selesai</Text>
                  </TouchableOpacity>
                </View>
                <DateTimePicker
                  value={targetDate}
                  mode="date"
                  display={Platform.OS === 'ios' ? 'inline' : 'default'}
                  themeVariant="light"
                  textColor="#1A1A1A"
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

      {/* Backup & Ekspor Data Section */}
      <Text style={styles.sectionHeader}>BACKUP & EKSPOR LAPORAN DATA</Text>
      <View style={styles.exportCard}>
        <TouchableOpacity
          style={styles.exportButton}
          onPress={handleExportCSV}
          disabled={isExporting}
          activeOpacity={0.8}
        >
          <View style={[styles.exportIconBadge, { backgroundColor: '#DCFCE7' }]}>
            <Ionicons name="document-text" size={20} color="#16A34A" />
          </View>
          <View style={styles.exportBtnInfo}>
            <Text style={styles.exportBtnTitle}>Ekspor Laporan ke Excel / CSV</Text>
            <Text style={styles.exportBtnSub}>Download atau kirim riwayat order ke WhatsApp/Files</Text>
          </View>
          <Ionicons name="share-outline" size={18} color={colors.accent} />
        </TouchableOpacity>

        <View style={styles.exportDivider} />

        <TouchableOpacity
          style={styles.exportButton}
          onPress={handleExportJSON}
          disabled={isExporting}
          activeOpacity={0.8}
        >
          <View style={[styles.exportIconBadge, { backgroundColor: '#E0F2FE' }]}>
            <Ionicons name="cloud-download" size={20} color="#0284C7" />
          </View>
          <View style={styles.exportBtnInfo}>
            <Text style={styles.exportBtnTitle}>Backup Lengkap (Format JSON)</Text>
            <Text style={styles.exportBtnSub}>Simpan seluruh data lemari baju, kategori & tempat</Text>
          </View>
          <Ionicons name="share-outline" size={18} color={colors.accent} />
        </TouchableOpacity>

        {isExporting && (
          <View style={styles.exportingOverlay}>
            <ActivityIndicator color={colors.accent} size="small" />
            <Text style={styles.exportingText}>Menyiapkan file ekspor...</Text>
          </View>
        )}
      </View>

      {/* Ringkasan Data Database SQLite Section */}
      <Text style={styles.sectionHeader}>RINGKASAN DATA DATABASE LOKAL</Text>
      <View style={styles.statsGrid}>
        <View style={styles.statBox}>
          <Ionicons name="receipt-outline" size={20} color={colors.accent} />
          <Text style={styles.statNumber}>{stats.totalOrders}</Text>
          <Text style={styles.statLabel}>Total Order</Text>
        </View>
        <View style={styles.statBox}>
          <Ionicons name="shirt-outline" size={20} color="#3B82F6" />
          <Text style={styles.statNumber}>{stats.totalWardrobe}</Text>
          <Text style={styles.statLabel}>Koleksi Baju</Text>
        </View>
        <View style={styles.statBox}>
          <Ionicons name="storefront-outline" size={20} color="#F59E0B" />
          <Text style={styles.statNumber}>{stats.totalPlaces}</Text>
          <Text style={styles.statLabel}>Tempat Laundry</Text>
        </View>
        <View style={styles.statBox}>
          <Ionicons name="pricetags-outline" size={20} color="#8B5CF6" />
          <Text style={styles.statNumber}>{stats.totalCategories}</Text>
          <Text style={styles.statLabel}>Kategori</Text>
        </View>
      </View>

      {/* Menu Grup Informasi & Utilitas */}
      <Text style={styles.sectionHeader}>INFORMASI & PENGATURAN SISTEM</Text>
      <View style={styles.menuGroup}>
        <TouchableOpacity style={styles.menuItem} onPress={handleTestNotification}>
          <View style={[styles.menuIconBadge, { backgroundColor: '#FEE2E2' }]}>
            <Ionicons name="notifications-outline" size={20} color="#EF4444" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.menuText}>Tes Notifikasi HP</Text>
            <Text style={{ fontSize: 11, color: colors.subtext }}>Kirim notifikasi tes ke iPhone Anda</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.subtext} />
        </TouchableOpacity>

        <View style={styles.divider} />

        <TouchableOpacity style={styles.menuItem} onPress={handleAboutApp}>
          <View style={[styles.menuIconBadge, { backgroundColor: '#E0F2FE' }]}>
            <Ionicons name="information-circle-outline" size={20} color="#0284C7" />
          </View>
          <Text style={styles.menuText}>Tentang Aplikasi</Text>
          <Ionicons name="chevron-forward" size={18} color={colors.subtext} />
        </TouchableOpacity>

        <View style={styles.divider} />

        <TouchableOpacity style={styles.menuItem} onPress={handleStorageInfo}>
          <View style={[styles.menuIconBadge, { backgroundColor: '#DCFCE7' }]}>
            <Ionicons name="server-outline" size={20} color="#16A34A" />
          </View>
          <Text style={styles.menuText}>Penyimpanan Offline (SQLite)</Text>
          <Ionicons name="chevron-forward" size={18} color={colors.subtext} />
        </TouchableOpacity>

        <View style={styles.divider} />

        <TouchableOpacity style={styles.menuItem} onPress={handleChangelog}>
          <View style={[styles.menuIconBadge, { backgroundColor: '#FEF3C7' }]}>
            <Ionicons name="git-branch-outline" size={20} color="#D97706" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.menuText}>Versi Aplikasi</Text>
            <Text style={{ fontSize: 11, color: colors.subtext }}>Ketuk untuk melihat changelog</Text>
          </View>
          <Text style={styles.menuValue}>1.2.0</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.footerNote}>
        Dikembangkan oleh Muhammad (eternalsugarzy) • Laundry Tracker v1.2.0
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: spacing.md,
    paddingBottom: spacing.xl * 2,
  },
  brandCard: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    alignItems: 'center',
    padding: spacing.md,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  logoCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
    shadowColor: colors.accent,
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 4,
  },
  appName: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.text,
  },
  appTagline: {
    fontSize: 12,
    color: colors.subtext,
    marginTop: 2,
  },
  badgeRow: {
    flexDirection: 'row',
    gap: spacing.xs,
    marginTop: spacing.sm,
  },
  versionBadge: {
    backgroundColor: '#E6F4FE',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: radius.lg,
  },
  versionText: {
    fontSize: 11,
    color: colors.accent,
    fontWeight: '600',
  },
  creatorCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.background,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    marginTop: spacing.md,
    width: '100%',
    borderWidth: 1,
    borderColor: colors.border,
  },
  creatorAvatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#E6F4FE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  creatorInfo: {
    flex: 1,
  },
  creatorLabel: {
    fontSize: 9,
    fontWeight: '700',
    color: colors.subtext,
    letterSpacing: 0.5,
  },
  creatorName: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.text,
    marginTop: 1,
  },
  sectionHeader: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.subtext,
    marginLeft: spacing.xs,
    marginTop: spacing.sm,
    marginBottom: spacing.xs,
    letterSpacing: 0.5,
  },
  analyticsCard: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.md,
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
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  filterPillActive: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  filterPillText: {
    fontSize: 12,
    color: colors.subtext,
    fontWeight: '600',
  },
  filterPillTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  totalDisplayBox: {
    backgroundColor: '#F0FDFA',
    borderRadius: radius.md,
    padding: spacing.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#CCFBF1',
    marginTop: 2,
  },
  totalDisplayLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.accent,
    textTransform: 'uppercase',
  },
  totalDisplayAmount: {
    fontSize: 24,
    fontWeight: '800',
    color: '#0F766E',
    marginTop: 2,
  },
  analyticsDetailsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  analyticsDetailBox: {
    flex: 1,
    backgroundColor: colors.background,
    borderRadius: radius.sm,
    padding: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  analyticsDetailLabel: {
    fontSize: 11,
    color: colors.subtext,
  },
  analyticsDetailValue: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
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
    color: colors.accent,
    fontWeight: '600',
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
    backgroundColor: '#FFFFFF',
    borderRadius: radius.lg,
    padding: spacing.md,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 8,
  },
  datePickerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    marginBottom: spacing.sm,
  },
  datePickerTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1A1A1A',
  },
  datePickerDoneText: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.accent,
  },
  exportCard: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.xs,
    marginBottom: spacing.md,
  },
  exportButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    gap: spacing.sm,
  },
  exportIconBadge: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  exportBtnInfo: {
    flex: 1,
    gap: 2,
  },
  exportBtnTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
  },
  exportBtnSub: {
    fontSize: 11,
    color: colors.subtext,
  },
  exportDivider: {
    height: 1,
    backgroundColor: colors.border,
    marginHorizontal: spacing.md,
  },
  exportingOverlay: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 10,
    backgroundColor: '#F3F4F6',
    borderRadius: radius.sm,
    margin: spacing.xs,
  },
  exportingText: {
    fontSize: 12,
    color: colors.subtext,
    fontWeight: '500',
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
    backgroundColor: colors.card,
    borderRadius: radius.md,
    padding: spacing.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  statNumber: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.text,
    marginTop: 4,
  },
  statLabel: {
    fontSize: 11,
    color: colors.subtext,
    marginTop: 2,
  },
  menuGroup: {
    backgroundColor: colors.card,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    marginBottom: spacing.lg,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: 14,
  },
  menuIconBadge: {
    width: 34,
    height: 34,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  menuText: {
    flex: 1,
    fontSize: 14,
    color: colors.text,
    fontWeight: '600',
  },
  menuValue: {
    fontSize: 13,
    color: colors.subtext,
    fontWeight: '600',
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginLeft: 56,
  },
  footerNote: {
    fontSize: 11,
    color: colors.subtext,
    textAlign: 'center',
    lineHeight: 18,
    paddingHorizontal: spacing.md,
  },
});
