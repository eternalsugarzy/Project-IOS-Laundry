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
import { spacing, radius } from '../../constants/theme';
import { useTheme, ThemeMode } from '../../context/ThemeContext';
import { db } from '../../db/client';
import {
  getTopPlacesBySpending,
  PlaceSpendingStat,
} from '../../db/orders';
import { getMostWashedClothes, getAllLostItems, WashedClothStat } from '../../db/items';
import { getOwnerName, setOwnerName } from '../../db/settings';
import { exportAndShareJSON, exportAndShareCSV, importBackupJSON } from '../../lib/export';
import { sendTestNotification } from '../../lib/notifications';

interface AppStats {
  totalOrders: number;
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
    lostItemsCount: 0,
  });

  const [topWashed, setTopWashed] = useState<WashedClothStat[]>([]);
  const [topPlaces, setTopPlaces] = useState<PlaceSpendingStat[]>([]);
  const [isExporting, setIsExporting] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [importText, setImportText] = useState('');

  function handleImport() {
    try {
      const result = importBackupJSON(importText);
      setShowImportModal(false);
      setImportText('');
      Alert.alert(
        'Impor selesai',
        `${result.pakaian} pakaian, ${result.order} order, dan ${result.stok} stok ditambahkan. Foto dari perangkat asal tidak ikut berpindah.`
      );
      loadData();
    } catch (e) {
      Alert.alert('Impor gagal', e instanceof Error ? e.message : 'Isi JSON tidak valid.');
    }
  }

  const loadData = useCallback(() => {
    try {
      const currentName = getOwnerName();
      setOwnerNameState(currentName);

      const orders = db.getFirstSync<{ c: number }>('SELECT COUNT(*) as c FROM laundry_orders')?.c ?? 0;
      const lost = getAllLostItems().length;

      setStats({
        totalOrders: orders,
        lostItemsCount: lost,
      });

      // Load analytics
      setTopWashed(getMostWashedClothes());
      setTopPlaces(getTopPlacesBySpending());
    } catch {
      // ignore
    }
  }, []);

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
      'Catatan Rilis v1.5.0',
      '• Master Data Merk / Brand (CRUD Penuh) & Dropdown Picker di Form Pakaian\n• Analisis Pengeluaran & Ringkasan Database Dipindahkan ke Tab Home\n• Layar Khusus Histori Order Lengkap dengan Filter Tempat, Waktu, dan Pencarian Cerdas\n• Home Hanya Menampilkan 3 Order Terakhir yang Ringkas & Interaktif\n• Reposisi Tombol Tambah Master Data Tanpa Menutupi List saat Scroll',
      [{ text: 'Luar Biasa!', style: 'default' }]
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
      {/* Brand Card & Owner Profile Card */}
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
            <Text style={[styles.versionText, { color: colors.accent }]}>v1.6.0 (SDK 57)</Text>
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

      {/* Menu Tombol Khusus Histori Order Lengkap */}
      <Text style={[styles.sectionHeader, { color: colors.subtext }]}>
        HISTORI & RIWAYAT TRANSAKSI
      </Text>
      <TouchableOpacity
        style={[
          styles.historyMenuCard,
          {
            backgroundColor: colors.card,
            borderColor: colors.border,
          },
        ]}
        onPress={() => router.push('/order/history')}
        activeOpacity={0.8}
      >
        <View style={[styles.historyMenuIconBadge, { backgroundColor: colors.accentLight }]}>
          <Ionicons name="receipt" size={22} color={colors.accent} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.historyMenuTitle, { color: colors.text }]}>
            Histori Seluruh Order
          </Text>
          <Text style={{ fontSize: 11, color: colors.subtext, marginTop: 1 }}>
            Filter berdasarkan tempat, hari, tgl, minggu, bulan & tahun
          </Text>
        </View>
        <View style={[styles.historyCountPill, { backgroundColor: colors.accentLight }]}>
          <Text style={[styles.historyCountText, { color: colors.accent }]}>
            {stats.totalOrders} Order
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={colors.subtext} />
      </TouchableOpacity>

      {/* Tema Tampilan / Dark Mode Switcher (Icon Minimalis Saja) */}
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
                  size={20}
                  color={isSelected ? '#FFFFFF' : colors.subtext}
                />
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
              ? `${stats.lostItemsCount} pakaian perlu diklaim via WhatsApp`
              : 'Semua pakaian cucian Anda telah diterima lengkap'}
          </Text>
        </View>
        <Ionicons
          name="chevron-forward"
          size={18}
          color={stats.lostItemsCount > 0 ? colors.danger : colors.subtext}
        />
      </TouchableOpacity>

      {/* Wawasan & Statistik Cerdas Laundry */}
      <Text style={[styles.sectionHeader, { color: colors.subtext }]}>
        WAWASAN & STATISTIK CERDAS LAUNDRY
      </Text>
      <View
        style={[
          styles.insightCard,
          { backgroundColor: colors.card, borderColor: colors.border },
        ]}
      >
        {/* Pakaian Paling Sering Dicuci */}
        <Text style={[styles.insightSubHeader, { color: colors.text }]}>
          Pakaian paling sering dicuci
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
              Simpan seluruh data lemari baju, merk, kategori & tempat
            </Text>
          </View>
          <Ionicons name="share-outline" size={18} color={colors.accent} />
        </TouchableOpacity>

        <View style={[styles.exportDivider, { backgroundColor: colors.border }]} />

        <TouchableOpacity
          style={styles.exportButton}
          onPress={() => setShowImportModal(true)}
          activeOpacity={0.8}
        >
          <View style={[styles.exportIconBadge, { backgroundColor: colors.warningLight }]}>
            <Ionicons name="cloud-upload-outline" size={20} color={colors.warning} />
          </View>
          <View style={styles.exportBtnInfo}>
            <Text style={[styles.exportBtnTitle, { color: colors.text }]}>
              Impor Backup JSON
            </Text>
            <Text style={[styles.exportBtnSub, { color: colors.subtext }]}>
              Tempel isi file backup; data digabung, tidak menghapus yang ada
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.subtext} />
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
        <TouchableOpacity style={styles.menuItem} onPress={() => router.push('/(tabs)/master-data')}>
          <View style={[styles.menuIconBadge, { backgroundColor: colors.accentLight }]}>
            <Ionicons name="layers-outline" size={20} color={colors.accent} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.menuText, { color: colors.text }]}>Master Data</Text>
            <Text style={{ fontSize: 11, color: colors.subtext }}>
              Kategori, merk, dan tempat laundry
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.subtext} />
        </TouchableOpacity>

        <View style={[styles.divider, { backgroundColor: colors.border }]} />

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
          <Text style={[styles.menuValue, { color: colors.subtext }]}>1.6.0</Text>
        </TouchableOpacity>
      </View>

      <Text style={[styles.footerNote, { color: colors.subtext }]}>
        Pengguna: {ownerName} • Dikembangkan oleh Muhammad (eternalsugarzy) • Laundry Tracker v1.7.0 (SDK 58)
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
      {/* Modal Impor Backup JSON */}
      <Modal
        visible={showImportModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowImportModal(false)}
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
                Impor Backup JSON
              </Text>
              <Text style={[styles.editModalSub, { color: colors.subtext }]}>
                Buka file backup, salin seluruh isinya, tempel di sini
              </Text>
            </View>
            <TouchableOpacity
              onPress={() => setShowImportModal(false)}
              style={[styles.editModalClose, { backgroundColor: colors.background }]}
            >
              <Ionicons name="close" size={22} color={colors.text} />
            </TouchableOpacity>
          </View>

          <View style={{ padding: spacing.md, gap: spacing.md, flex: 1 }}>
            <TextInput
              style={[
                styles.editModalInput,
                {
                  backgroundColor: colors.background,
                  borderColor: colors.border,
                  color: colors.text,
                  flex: 1,
                  textAlignVertical: 'top',
                  fontSize: 13,
                },
              ]}
              value={importText}
              onChangeText={setImportText}
              placeholder='{"app": "Laundry Tracker", ...}'
              placeholderTextColor={colors.subtext}
              multiline
              autoCapitalize="none"
              autoCorrect={false}
            />
            <TouchableOpacity
              style={[styles.editModalSaveBtn, { backgroundColor: colors.accent }]}
              onPress={handleImport}
              activeOpacity={0.8}
            >
              <Ionicons name="cloud-upload-outline" size={20} color="#FFFFFF" />
              <Text style={styles.editModalSaveText}>Impor Data</Text>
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
    shadowOpacity: 0.05,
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
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 1,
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
  historyMenuCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderRadius: radius.lg,
    padding: spacing.md,
    borderWidth: 1,
    marginBottom: spacing.md,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 2,
  },
  historyMenuIconBadge: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
  },
  historyMenuTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  historyCountPill: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radius.sm,
  },
  historyCountText: {
    fontSize: 11,
    fontWeight: '700',
  },
  themeCard: {
    borderRadius: radius.lg,
    padding: spacing.sm,
    borderWidth: 1,
    marginBottom: spacing.md,
    shadowColor: '#000',
    shadowOpacity: 0.05,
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
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 1,
  },
  editModalSaveText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 15,
  },
});
