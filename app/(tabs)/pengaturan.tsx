// app/(tabs)/pengaturan.tsx
import { useCallback, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Switch,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, radius } from '../../constants/theme';
import { db } from '../../db/client';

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

  const loadStats = useCallback(() => {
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
    } catch {
      // ignore
    }
  }, []);

  useFocusEffect(useCallback(() => {
    loadStats();
  }, [loadStats]));

  function handleAboutApp() {
    Alert.alert(
      'Tentang Aplikasi',
      'Laundry Tracker adalah aplikasi pencatatan laundry pribadi offline yang memudahkan Anda melacak pakaian yang sedang dicuci, tempat laundry langganan, dan checklist pengambilan baju agar tidak ada yang tertinggal atau hilang.',
      [{ text: 'Tutup', style: 'default' }]
    );
  }

  function handleStorageInfo() {
    Alert.alert(
      'Penyimpanan Lokal',
      'Seluruh data pakaian, tempat laundry, order, dan foto struk tersimpan secara lokal di memori HP Anda menggunakan SQLite dan File System. Tidak memerlukan internet dan data Anda 100% aman.',
      [{ text: 'Mengerti', style: 'default' }]
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Header Profile / App Brand Card */}
      <View style={styles.brandCard}>
        <View style={styles.logoCircle}>
          <Ionicons name="shirt" size={32} color="#FFFFFF" />
        </View>
        <Text style={styles.appName}>Laundry Tracker</Text>
        <Text style={styles.appTagline}>Catatan Laundry Pribadi Offline</Text>
        <View style={styles.versionBadge}>
          <Text style={styles.versionText}>v1.0.0 (Expo SDK 54)</Text>
        </View>
      </View>

      {/* Ringkasan Data Section */}
      <Text style={styles.sectionHeader}>RINGKASAN DATA LOKAL</Text>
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

      {/* Menu Grup Informasi */}
      <Text style={styles.sectionHeader}>INFORMASI & BANTUAN</Text>
      <View style={styles.menuGroup}>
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
            <Ionicons name="file-tray-full-outline" size={20} color="#16A34A" />
          </View>
          <Text style={styles.menuText}>Penyimpanan Offline (SQLite)</Text>
          <Ionicons name="chevron-forward" size={18} color={colors.subtext} />
        </TouchableOpacity>

        <View style={styles.divider} />

        <View style={styles.menuItem}>
          <View style={[styles.menuIconBadge, { backgroundColor: '#FEF3C7' }]}>
            <Ionicons name="phone-portrait-outline" size={20} color="#D97706" />
          </View>
          <Text style={styles.menuText}>Versi Aplikasi</Text>
          <Text style={styles.menuValue}>1.0.0</Text>
        </View>
      </View>

      <Text style={styles.footerNote}>
        Dibuat untuk mencatat dan melacak cucian laundry pribadi dengan rapi dan terorganisir.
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
    padding: spacing.lg,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  logoCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
    shadowColor: colors.accent,
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 4,
  },
  appName: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.text,
  },
  appTagline: {
    fontSize: 13,
    color: colors.subtext,
    marginTop: 2,
  },
  versionBadge: {
    backgroundColor: '#E6F4FE',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: radius.lg,
    marginTop: spacing.sm,
  },
  versionText: {
    fontSize: 12,
    color: colors.accent,
    fontWeight: '600',
  },
  sectionHeader: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.subtext,
    marginLeft: spacing.xs,
    marginTop: spacing.sm,
    marginBottom: spacing.xs,
    letterSpacing: 0.5,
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
    fontWeight: '700',
    color: colors.text,
    marginTop: 4,
  },
  statLabel: {
    fontSize: 12,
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
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  menuText: {
    flex: 1,
    fontSize: 15,
    color: colors.text,
    fontWeight: '500',
  },
  menuValue: {
    fontSize: 14,
    color: colors.subtext,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginLeft: 56,
  },
  footerNote: {
    fontSize: 12,
    color: colors.subtext,
    textAlign: 'center',
    lineHeight: 18,
    paddingHorizontal: spacing.md,
  },
});
