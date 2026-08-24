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
  TextInput,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { spacing, radius } from '../../constants/theme';
import { useTheme, ThemeMode } from '../../context/ThemeContext';
import { db } from '../../db/client';
import {
  getFilteredSpendingSummary,
  getTopPlacesBySpending,
  SpendingSummary,
  PlaceSpendingStat,
} from '../../db/orders';
import { getMostWashedClothes, getAllLostItems, WashedClothStat } from '../../db/items';
import { getOwnerName, setOwnerName } from '../../db/settings';
import { exportAndShareJSON, exportAndShareCSV } from '../../lib/export';
import { sendTestNotification } from '../../lib/notifications';

type SpendingFilterType = 'hari_ini' | 'minggu_ini' | 'bulan_ini' | 'tahun_ini' | 'semua';

interface AppStats {
  totalOrders: number;
  totalWardrobe: number;
  totalPlaces: number;
  totalCategories: number;
  lostItemsCount: number;
}

export default function PengaturanScreen() {
  const { colors, themeMode, setThemeMode, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const safeTopPadding = Math.max(insets.top, Platform.OS === 'ios' ? 52 : 24);
  const safeBottomPadding = Math.max(insets.bottom, Platform.OS === 'ios' ? 24 : 16);

  const [ownerName, setOwnerNameState] = useState(getOwnerName());
  const [showEditNameModal, setShowEditNameModal] = useState(false);
  const [inputName, setInputName] = useState(ownerName);

  const [stats, setStats] = useState<AppStats>({
    totalOrders: 0,
    totalWardrobe: 0,
    totalPlaces: 0,
    totalCategories: 0,
    lostItemsCount: 0,
  });

  const [topWashed, setTopWashed] = useState<WashedClothStat[]>([]);
  const [topPlaces, setTopPlaces] = useState<PlaceSpendingStat[]>([]);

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
      const currentName = getOwnerName();
      setOwnerNameState(currentName);

      const orders = db.getFirstSync<{ c: number }>('SELECT COUNT(*) as c FROM laundry_orders')?.c ?? 0;
      const wardrobe = db.getFirstSync<{ c: number }>('SELECT COUNT(*) as c FROM laundry_wardrobe')?.c ?? 0;
      const places = db.getFirstSync<{ c: number }>('SELECT COUNT(*) as c FROM laundry_places')?.c ?? 0;
      const categories = db.getFirstSync<{ c: number }>('SELECT COUNT(*) as c FROM laundry_categories')?.c ?? 0;
      const lost = getAllLostItems().length;

      setStats({
        totalOrders: orders,
        totalWardrobe: wardrobe,
        totalPlaces: places,
        totalCategories: categories,
        lostItemsCount: lost,
      });

      // Load analytics
      setSpending(getFilteredSpendingSummary(spendingFilter, targetDate));
      setTopWashed(getMostWashedClothes());
      setTopPlaces(getTopPlacesBySpending());
    } catch {
      // ignore
    }
  }, [spendingFilter, targetDate]);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  function handleSaveOwnerName() {
    const trimmed = inputName.trim();
    if (!trimmed) {
      Alert.alert('Perhatian', 'Nama tidak boleh kosong.');
      return;
    }
    setOwnerName(trimmed);
    setOwnerNameState(trimmed);
    setShowEditNameModal(false);
    loadData();
  }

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
      'Catatan Rilis v1.4.0',
      '• Personalisasi Pemilik: Sapaan Otomatis (Halo, Firmanto 👋)\n• Preset Layanan Cepat (Express 1 Hari / Reguler 3 Hari / Hemat 5 Hari)\n• Pusat Pelacakan Baju Hilang & Template WhatsApp Klaim\n• Statistik Pakaian Paling Sering Dicuci & Tempat Laundry Teratas\n• Mode Gelap Global & Liquid Glass Tab Bar (expo-blur)',
      [{ text: 'Keren!', style: 'default' }]
    );
  }

  const THEME_OPTIONS: { label: string; value: ThemeMode; icon: string }[] = [
    { label: 'Sistem', value: 'system', icon: 'phone-portrait-outline' },
    { label: 'Terang', value: 'light', icon: 'sunny-outline' },
    { label: 'Gelap', value: 'dark', icon: 'moon-outline' },
  ];

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
    >
      {/* Brand Card & Developer Profile Card */}
      <View
        style={[
          styles.brandCard,
          {
            backgroundColor: colors.card,
            borderColor: colors.border,
          },
        ]}
      >
        <View style={[styles.logoCircle, { backgroundColor: colors.accent }]}>
          <Ionicons name="shirt" size={32} color="#FFFFFF" />
        </View>
        <Text style={[styles.appName, { color: colors.text }]}>Laundry Tracker</Text>
        <Text style={[styles.appTagline, { color: colors.subtext }]}>
          Aplikasi Catatan Laundry Pribadi Offline
        </Text>

        <View style={styles.badgeRow}>
          <View style={[styles.versionBadge, { backgroundColor: colors.accentLight }]}>
            <Text style={[styles.versionText, { color: colors.accent }]}>v1.4.0 (Terbaru)</Text>
          </View>
          <View style={[styles.versionBadge, { backgroundColor: colors.successLight }]}>
            <Text style={[styles.versionText, { color: colors.success }]}>100% Offline</Text>
          </View>
        </View>

        {/* Pemilik Akun Card (Firmanto) */}
        <TouchableOpacity
          style={[
            styles.creatorCard,
            {
              backgroundColor: isDark ? 'rgba(255, 255, 255, 0.05)' : colors.background,
              borderColor: colors.border,
            },
          ]}
          onPress={() => {
            setInputName(ownerName);
            setShowEditNameModal(true);
          }}
          activeOpacity={0.8}
        >
          <View style={[styles.creatorAvatar, { backgroundColor: colors.accentLight }]}>
            <Ionicons name="person" size={18} color={colors.accent} />
          </View>
          <View style={styles.creatorInfo}>
            <Text style={[styles.creatorLabel, { color: colors.subtext }]}>
              PEMILIK APLIKASI
            </Text>
            <Text style={[styles.creatorName, { color: colors.text }]}>{ownerName}</Text>
          </View>
          <View style={[styles.editNameBtn, { backgroundColor: colors.accentLight }]}>
            <Ionicons name="pencil" size={13} color={colors.accent} />
            <Text style={[styles.editNameText, { color: colors.accent }]}>Ubah</Text>
          </View>
        </TouchableOpacity>
      </View>

      {/* Tema Tampilan / Dark Mode Switcher */}
      <Text style={[styles.sectionHeader, { color: colors.subtext }]}>TEMA TAMPILAN (DARK MODE)</Text>
      <View
        style={[
          styles.themeCard,
          {
            backgroundColor: colors.card,
            borderColor: colors.border,
          },
        ]}
      >
        <View style={styles.themeOptionsRow}>
          {THEME_OPTIONS.map((opt) => {
            const isSelected = themeMode === opt.value;
            return (
              <TouchableOpacity
                key={opt.value}
                style={[
                  styles.themeOptionBtn,
                  {
                    backgroundColor: isSelected ? colors.accent : colors.background,
                    borderColor: isSelected ? colors.accent : colors.border,
                  },
                ]}
                onPress={() => setThemeMode(opt.value)}
                activeOpacity={0.7}
              >
                <Ionicons
                  name={opt.icon as any}
                  size={18}
                  color={isSelected ? '#FFFFFF' : colors.subtext}
                />
                <Text
                  style={[
                    styles.themeOptionText,
                    {
                      color: isSelected ? '#FFFFFF' : colors.subtext,
                      fontWeight: isSelected ? '700' : '500',
                    },
                  ]}
                >
                  {opt.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* Menu Pusat Baju Hilang / Belum Diterima */}
      <Text style={[styles.sectionHeader, { color: colors.subtext }]}>
        PUSAT KLAIM & BARANG HILANG
      </Text>
      <TouchableOpacity
        style={[
          styles.lostMenuCard,
          {
            backgroundColor: stats.lostItemsCount > 0
              ? isDark
                ? 'rgba(239, 68, 68, 0.15)'
                : '#FEF2F2'
              : colors.card,
            borderColor: stats.lostItemsCount > 0
              ? isDark
                ? '#991B1B'
                : '#FECACA'
              : colors.border,
          },
        ]}
        onPress={() => router.push('/baju-hilang')}
        activeOpacity={0.8}
      >
        <View
          style={[
            styles.lostMenuIconBadge,
            {
              backgroundColor: stats.lostItemsCount > 0 ? colors.dangerLight : colors.accentLight,
            },
          ]}
        >
          <Ionicons
            name="shirt-outline"
            size={20}
            color={stats.lostItemsCount > 0 ? colors.danger : colors.accent}
          />
        </View>
        <View style={{ flex: 1 }}>
          <Text
            style={[
              styles.lostMenuTitle,
              { color: stats.lostItemsCount > 0 ? colors.danger : colors.text },
            ]}
          >
            Pusat Pakaian Hilang / Belum Diterima
          </Text>
          <Text style={{ fontSize: 11, color: colors.subtext }}>
            {stats.lostItemsCount > 0
              ? `${stats.lostItemsCount} pakaian perlu diklaim ke pihak laundry`
              : 'Semua pakaian cucian Anda telah diterima lengkap'}
          </Text>
        </View>
        <Ionicons
          name="chevron-forward"
          size={18}
          color={stats.lostItemsCount > 0 ? colors.danger : colors.subtext}
        />
      </TouchableOpacity>

      {/* Interactive Financial & Spending Analytics Card */}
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
      </View>

      {/* Wawasan & Statistik Cerdas Laundry */}
      <Text style={[styles.sectionHeader, { color: colors.subtext }]}>
        WAWASAN & STATISTIK LAUNDRY
      </Text>
      <View
        style={[
          styles.insightCard,
          { backgroundColor: colors.card, borderColor: colors.border },
        ]}
      >
        {/* Pakaian Paling Sering Dicuci */}
        <Text style={[styles.insightSubHeader, { color: colors.text }]}>
          👕 Pakaian Paling Sering Dicuci
        </Text>
        {topWashed.length > 0 ? (
          <View style={styles.insightList}>
            {topWashed.map((item, idx) => (
              <View
                key={idx}
                style={[
                  styles.insightRow,
                  { borderBottomColor: colors.border },
                  idx === topWashed.length - 1 && { borderBottomWidth: 0 },
                ]}
              >
                <View style={[styles.rankCircle, { backgroundColor: colors.accentLight }]}>
                  <Text style={[styles.rankText, { color: colors.accent }]}>#{idx + 1}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.insightTitle, { color: colors.text }]}>
                    {item.nama_baju}
                  </Text>
                  <Text style={[styles.insightSubtitle, { color: colors.subtext }]}>
                    {item.nama_kategori} {item.merk ? `• ${item.merk}` : ''}
                  </Text>
                </View>
                <View style={[styles.countBadgePill, { backgroundColor: colors.accentLight }]}>
                  <Text style={[styles.countBadgePillText, { color: colors.accent }]}>
                    {item.wash_count}x Dicuci
                  </Text>
                </View>
              </View>
            ))}
          </View>
        ) : (
          <Text style={[styles.insightEmptyText, { color: colors.subtext }]}>
            Belum ada data cucian yang tercatat.
          </Text>
        )}

        <View style={[styles.divider, { backgroundColor: colors.border, marginVertical: 8 }]} />

        {/* Tempat Laundry Terfavorit */}
        <Text style={[styles.insightSubHeader, { color: colors.text }]}>
          🏪 Tempat Laundry Berdasarkan Pengeluaran
        </Text>
        {topPlaces.length > 0 ? (
          <View style={styles.insightList}>
            {topPlaces.map((p, idx) => (
              <View
                key={p.place_id}
                style={[
                  styles.insightRow,
                  { borderBottomColor: colors.border },
                  idx === topPlaces.length - 1 && { borderBottomWidth: 0 },
                ]}
              >
                <View style={[styles.rankCircle, { backgroundColor: colors.successLight }]}>
                  <Text style={[styles.rankText, { color: colors.success }]}>#{idx + 1}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.insightTitle, { color: colors.text }]}>
                    {p.nama_tempat}
                  </Text>
                  <Text style={[styles.insightSubtitle, { color: colors.subtext }]}>
                    {p.order_count} Transaksi
                  </Text>
                </View>
                <Text style={[styles.placeTotalSpent, { color: colors.accent }]}>
                  Rp {p.total_spent.toLocaleString('id-ID')}
                </Text>
              </View>
            ))}
          </View>
        ) : (
          <Text style={[styles.insightEmptyText, { color: colors.subtext }]}>
            Belum ada transaksi di tempat laundry.
          </Text>
        )}
      </View>

      {/* Backup & Ekspor Data Section */}
      <Text style={[styles.sectionHeader, { color: colors.subtext }]}>
        BACKUP & EKSPOR LAPORAN DATA
      </Text>
      <View
        style={[
          styles.exportCard,
          {
            backgroundColor: colors.card,
            borderColor: colors.border,
          },
        ]}
      >
        <TouchableOpacity
          style={styles.exportButton}
          onPress={handleExportCSV}
          disabled={isExporting}
          activeOpacity={0.8}
        >
          <View style={[styles.exportIconBadge, { backgroundColor: colors.successLight }]}>
            <Ionicons name="document-text" size={20} color={colors.success} />
          </View>
          <View style={styles.exportBtnInfo}>
            <Text style={[styles.exportBtnTitle, { color: colors.text }]}>
              Ekspor Laporan ke Excel / CSV
            </Text>
            <Text style={[styles.exportBtnSub, { color: colors.subtext }]}>
              Download atau kirim riwayat order ke WhatsApp/Files
            </Text>
          </View>
          <Ionicons name="share-outline" size={18} color={colors.accent} />
        </TouchableOpacity>

        <View style={[styles.exportDivider, { backgroundColor: colors.border }]} />

        <TouchableOpacity
          style={styles.exportButton}
          onPress={handleExportJSON}
          disabled={isExporting}
          activeOpacity={0.8}
        >
          <View style={[styles.exportIconBadge, { backgroundColor: colors.accentLight }]}>
            <Ionicons name="cloud-download" size={20} color={colors.accent} />
          </View>
          <View style={styles.exportBtnInfo}>
            <Text style={[styles.exportBtnTitle, { color: colors.text }]}>
              Backup Lengkap (Format JSON)
            </Text>
            <Text style={[styles.exportBtnSub, { color: colors.subtext }]}>
              Simpan seluruh data lemari baju, kategori & tempat
            </Text>
          </View>
          <Ionicons name="share-outline" size={18} color={colors.accent} />
        </TouchableOpacity>

        {isExporting && (
          <View
            style={[
              styles.exportingOverlay,
              { backgroundColor: isDark ? '#334155' : '#F3F4F6' },
            ]}
          >
            <ActivityIndicator color={colors.accent} size="small" />
            <Text style={[styles.exportingText, { color: colors.subtext }]}>
              Menyiapkan file ekspor...
            </Text>
          </View>
        )}
      </View>

      {/* Ringkasan Data Database SQLite Section */}
      <Text style={[styles.sectionHeader, { color: colors.subtext }]}>
        RINGKASAN DATA DATABASE LOKAL
      </Text>
      <View style={styles.statsGrid}>
        <View
          style={[
            styles.statBox,
            {
              backgroundColor: colors.card,
              borderColor: colors.border,
            },
          ]}
        >
          <Ionicons name="receipt-outline" size={20} color={colors.accent} />
          <Text style={[styles.statNumber, { color: colors.text }]}>{stats.totalOrders}</Text>
          <Text style={[styles.statLabel, { color: colors.subtext }]}>Total Order</Text>
        </View>
        <View
          style={[
            styles.statBox,
            {
              backgroundColor: colors.card,
              borderColor: colors.border,
            },
          ]}
        >
          <Ionicons name="shirt-outline" size={20} color="#3B82F6" />
          <Text style={[styles.statNumber, { color: colors.text }]}>{stats.totalWardrobe}</Text>
          <Text style={[styles.statLabel, { color: colors.subtext }]}>Koleksi Baju</Text>
        </View>
        <View
          style={[
            styles.statBox,
            {
              backgroundColor: colors.card,
              borderColor: colors.border,
            },
          ]}
        >
          <Ionicons name="storefront-outline" size={20} color="#F59E0B" />
          <Text style={[styles.statNumber, { color: colors.text }]}>{stats.totalPlaces}</Text>
          <Text style={[styles.statLabel, { color: colors.subtext }]}>Tempat Laundry</Text>
        </View>
        <View
          style={[
            styles.statBox,
            {
              backgroundColor: colors.card,
              borderColor: colors.border,
            },
          ]}
        >
          <Ionicons name="pricetags-outline" size={20} color="#8B5CF6" />
          <Text style={[styles.statNumber, { color: colors.text }]}>{stats.totalCategories}</Text>
          <Text style={[styles.statLabel, { color: colors.subtext }]}>Kategori</Text>
        </View>
      </View>

      {/* Menu Grup Informasi & Utilitas */}
      <Text style={[styles.sectionHeader, { color: colors.subtext }]}>
        INFORMASI & PENGATURAN SISTEM
      </Text>
      <View
        style={[
          styles.menuGroup,
          {
            backgroundColor: colors.card,
            borderColor: colors.border,
          },
        ]}
      >
        <TouchableOpacity style={styles.menuItem} onPress={handleTestNotification}>
          <View style={[styles.menuIconBadge, { backgroundColor: colors.dangerLight }]}>
            <Ionicons name="notifications-outline" size={20} color={colors.danger} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.menuText, { color: colors.text }]}>Tes Notifikasi HP</Text>
            <Text style={{ fontSize: 11, color: colors.subtext }}>
              Kirim notifikasi tes ke iPhone Anda
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.subtext} />
        </TouchableOpacity>

        <View style={[styles.divider, { backgroundColor: colors.border }]} />

        <TouchableOpacity style={styles.menuItem} onPress={handleAboutApp}>
          <View style={[styles.menuIconBadge, { backgroundColor: colors.accentLight }]}>
            <Ionicons name="information-circle-outline" size={20} color={colors.accent} />
          </View>
          <Text style={[styles.menuText, { color: colors.text }]}>Tentang Aplikasi</Text>
          <Ionicons name="chevron-forward" size={18} color={colors.subtext} />
        </TouchableOpacity>

        <View style={[styles.divider, { backgroundColor: colors.border }]} />

        <TouchableOpacity style={styles.menuItem} onPress={handleStorageInfo}>
          <View style={[styles.menuIconBadge, { backgroundColor: colors.successLight }]}>
            <Ionicons name="server-outline" size={20} color={colors.success} />
          </View>
          <Text style={[styles.menuText, { color: colors.text }]}>Penyimpanan Offline (SQLite)</Text>
          <Ionicons name="chevron-forward" size={18} color={colors.subtext} />
        </TouchableOpacity>

        <View style={[styles.divider, { backgroundColor: colors.border }]} />

        <TouchableOpacity style={styles.menuItem} onPress={handleChangelog}>
          <View style={[styles.menuIconBadge, { backgroundColor: colors.warningLight }]}>
            <Ionicons name="git-branch-outline" size={20} color={colors.warning} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.menuText, { color: colors.text }]}>Versi Aplikasi</Text>
            <Text style={{ fontSize: 11, color: colors.subtext }}>
              Ketuk untuk melihat changelog
            </Text>
          </View>
          <Text style={[styles.menuValue, { color: colors.subtext }]}>1.4.0</Text>
        </TouchableOpacity>
      </View>

      <Text style={[styles.footerNote, { color: colors.subtext }]}>
        Pengguna: {ownerName} • Dikembangkan oleh Muhammad (eternalsugarzy) • Laundry Tracker v1.4.0
      </Text>

      {/* Modal Edit Nama Pemilik */}
      <Modal
        visible={showEditNameModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowEditNameModal(false)}
      >
        <View
          style={[
            styles.editModalContainer,
            {
              backgroundColor: colors.card,
              paddingTop: Platform.OS === 'ios' ? 16 : safeTopPadding,
              paddingBottom: safeBottomPadding,
            },
          ]}
        >
          <View style={[styles.editModalHeader, { borderBottomColor: colors.border }]}>
            <View>
              <Text style={[styles.editModalTitle, { color: colors.text }]}>
                Ubah Nama Pemilik
              </Text>
              <Text style={[styles.editModalSub, { color: colors.subtext }]}>
                Nama ini akan muncul di sapaan Home & laporan
              </Text>
            </View>
            <TouchableOpacity
              onPress={() => setShowEditNameModal(false)}
              style={[styles.editModalClose, { backgroundColor: colors.background }]}
            >
              <Ionicons name="close" size={22} color={colors.text} />
            </TouchableOpacity>
          </View>

          <View style={{ padding: spacing.md, gap: spacing.md }}>
            <Text style={[styles.editModalLabel, { color: colors.text }]}>Nama Panggilan</Text>
            <TextInput
              style={[
                styles.editModalInput,
                {
                  backgroundColor: colors.background,
                  borderColor: colors.border,
                  color: colors.text,
                },
              ]}
              value={inputName}
              onChangeText={setInputName}
              placeholder="Contoh: Firmanto"
              placeholderTextColor={colors.subtext}
              autoFocus
            />

            <TouchableOpacity
              style={[
                styles.editModalSaveBtn,
                { backgroundColor: colors.accent, shadowColor: colors.accent },
              ]}
              onPress={handleSaveOwnerName}
              activeOpacity={0.8}
            >
              <Ionicons name="checkmark-circle" size={20} color="#FFFFFF" />
              <Text style={styles.editModalSaveText}>Simpan Nama</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: spacing.md,
    paddingBottom: 110,
  },
  brandCard: {
    borderRadius: radius.lg,
    alignItems: 'center',
    padding: spacing.md,
    marginBottom: spacing.md,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  logoCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 4,
  },
  appName: {
    fontSize: 20,
    fontWeight: '800',
  },
  appTagline: {
    fontSize: 12,
    marginTop: 2,
  },
  badgeRow: {
    flexDirection: 'row',
    gap: spacing.xs,
    marginTop: spacing.sm,
  },
  versionBadge: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: radius.lg,
  },
  versionText: {
    fontSize: 11,
    fontWeight: '600',
  },
  creatorCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    marginTop: spacing.md,
    width: '100%',
    borderWidth: 1,
  },
  creatorAvatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  creatorInfo: {
    flex: 1,
  },
  creatorLabel: {
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  creatorName: {
    fontSize: 14,
    fontWeight: '700',
    marginTop: 1,
  },
  editNameBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.sm,
  },
  editNameText: {
    fontSize: 11,
    fontWeight: '700',
  },
  sectionHeader: {
    fontSize: 11,
    fontWeight: '700',
    marginLeft: spacing.xs,
    marginTop: spacing.sm,
    marginBottom: spacing.xs,
    letterSpacing: 0.5,
  },
  themeCard: {
    borderRadius: radius.lg,
    padding: spacing.sm,
    borderWidth: 1,
    marginBottom: spacing.md,
    shadowColor: '#000',
    shadowOpacity: 0.03,
    shadowRadius: 4,
    elevation: 1,
  },
  themeOptionsRow: {
    flexDirection: 'row',
    gap: 6,
  },
  themeOptionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  themeOptionText: {
    fontSize: 13,
  },
  lostMenuCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderRadius: radius.lg,
    padding: spacing.md,
    borderWidth: 1,
    marginBottom: spacing.md,
  },
  lostMenuIconBadge: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lostMenuTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  analyticsCard: {
    borderRadius: radius.lg,
    padding: spacing.md,
    borderWidth: 1,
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
  insightCard: {
    borderRadius: radius.lg,
    borderWidth: 1,
    padding: spacing.md,
    marginBottom: spacing.md,
    gap: 6,
  },
  insightSubHeader: {
    fontSize: 13,
    fontWeight: '700',
    marginTop: 4,
  },
  insightList: {
    gap: 4,
    marginTop: 4,
  },
  insightRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: 8,
    borderBottomWidth: 1,
  },
  rankCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rankText: {
    fontSize: 11,
    fontWeight: '800',
  },
  insightTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  insightSubtitle: {
    fontSize: 11,
    marginTop: 1,
  },
  countBadgePill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.sm,
  },
  countBadgePillText: {
    fontSize: 11,
    fontWeight: '700',
  },
  placeTotalSpent: {
    fontSize: 13,
    fontWeight: '700',
  },
  insightEmptyText: {
    fontSize: 12,
    fontStyle: 'italic',
    paddingVertical: 6,
  },
  exportCard: {
    borderRadius: radius.lg,
    borderWidth: 1,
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
  },
  exportBtnSub: {
    fontSize: 11,
  },
  exportDivider: {
    height: 1,
    marginHorizontal: spacing.md,
  },
  exportingOverlay: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 10,
    borderRadius: radius.sm,
    margin: spacing.xs,
  },
  exportingText: {
    fontSize: 12,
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
  menuGroup: {
    borderRadius: radius.md,
    borderWidth: 1,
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
    fontWeight: '600',
  },
  menuValue: {
    fontSize: 13,
    fontWeight: '600',
  },
  divider: {
    height: 1,
    marginLeft: 56,
  },
  footerNote: {
    fontSize: 11,
    textAlign: 'center',
    lineHeight: 18,
    paddingHorizontal: spacing.md,
  },
  editModalContainer: {
    flex: 1,
  },
  editModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
  },
  editModalTitle: {
    fontSize: 17,
    fontWeight: '700',
  },
  editModalSub: {
    fontSize: 12,
    marginTop: 2,
  },
  editModalClose: {
    padding: 6,
    borderRadius: radius.sm,
  },
  editModalLabel: {
    fontSize: 13,
    fontWeight: '600',
    marginLeft: 2,
  },
  editModalInput: {
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 14,
    fontSize: 15,
  },
  editModalSaveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: radius.md,
    paddingVertical: 14,
    marginTop: spacing.xs,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 4,
  },
  editModalSaveText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 15,
  },
});
