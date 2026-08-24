// app/baju-hilang.tsx
import { useCallback, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  Image,
  Alert,
  StyleSheet,
  Linking,
} from 'react-native';
import { useFocusEffect, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { spacing, radius } from '../constants/theme';
import { useTheme } from '../context/ThemeContext';
import { getAllLostItems, markItemAsFound, LostItem } from '../db/items';
import { getOwnerName } from '../db/settings';
import { EmptyState } from '../components/EmptyState';

function formatDateDisplay(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString('id-ID', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export default function BajuHilangScreen() {
  const { colors, isDark } = useTheme();
  const [lostItems, setLostItems] = useState<LostItem[]>([]);
  const ownerName = getOwnerName();

  const load = useCallback(() => {
    setLostItems(getAllLostItems());
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  function handleMarkFound(item: LostItem) {
    Alert.alert(
      'Selesaikan Klaim',
      `Tandai pakaian "${item.nama_baju}" sudah ditemukan dan diterima kembali?`,
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Sudah Ditemukan',
          style: 'default',
          onPress: () => {
            markItemAsFound(item.id);
            load();
            Alert.alert('Sukses', 'Status pakaian berhasil diperbarui menjadi diterima.');
          },
        },
      ]
    );
  }

  async function handleClaimWhatsApp(item: LostItem) {
    const text = `Halo *${item.nama_tempat}*,\n\nSaya ingin menanyakan pakaian saya yang kemarin belum ditemukan / tertinggal saat pengambilan cucian:\n\n👕 *Pakaian:* ${item.nama_baju}\n🏷️ *Kategori:* ${item.nama_kategori}${item.merk ? `\n🏷️ *Merk:* ${item.merk}` : ''}\n📅 *Nota Tanggal:* ${formatDateDisplay(item.tanggal_mulai)}\n\nApakah pakaian tersebut sudah ditemukan di tempat cucian? Terima kasih banyak.\n\nSalam,\n*${ownerName}*`;

    const waUrl = `whatsapp://send?text=${encodeURIComponent(text)}`;
    const webWaUrl = `https://wa.me/?text=${encodeURIComponent(text)}`;

    try {
      const supported = await Linking.canOpenURL(waUrl);
      if (supported) {
        await Linking.openURL(waUrl);
      } else {
        await Linking.openURL(webWaUrl);
      }
    } catch {
      await Linking.openURL(webWaUrl);
    }
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View
        style={[
          styles.headerBanner,
          {
            backgroundColor: isDark ? 'rgba(239, 68, 68, 0.15)' : '#FEF2F2',
            borderColor: isDark ? '#991B1B' : '#FECACA',
          },
        ]}
      >
        <Ionicons name="warning" size={24} color={colors.danger} />
        <View style={{ flex: 1 }}>
          <Text style={[styles.headerBannerTitle, { color: colors.danger }]}>
            Pusat Klaim Pakaian Belum Diterima
          </Text>
          <Text style={[styles.headerBannerSub, { color: colors.subtext }]}>
            Daftar pakaian yang tidak ditemukan saat checklist pengambilan cucian.
          </Text>
        </View>
      </View>

      <FlatList
        data={lostItems}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <EmptyState
            icon="checkmark-circle-outline"
            title="Tidak ada pakaian hilang"
            subtitle="Semua pakaian cucian Anda aman dan telah diterima lengkap."
          />
        }
        renderItem={({ item }) => (
          <View
            style={[
              styles.card,
              {
                backgroundColor: colors.card,
                borderColor: colors.border,
              },
            ]}
          >
            <View style={styles.cardTopRow}>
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
                  <Ionicons name="shirt-outline" size={24} color={colors.subtext} />
                </View>
              )}
              <View style={styles.cardInfo}>
                <Text style={[styles.clothName, { color: colors.text }]}>{item.nama_baju}</Text>
                <View style={styles.tagsRow}>
                  <View style={[styles.tagKategori, { backgroundColor: colors.accentLight }]}>
                    <Text style={[styles.tagKategoriText, { color: colors.accent }]}>
                      {item.nama_kategori}
                    </Text>
                  </View>
                  {item.merk ? (
                    <View
                      style={[
                        styles.tagMerk,
                        { backgroundColor: isDark ? 'rgba(2, 132, 199, 0.25)' : '#E0F2FE' },
                      ]}
                    >
                      <Ionicons name="pricetag" size={10} color="#0284C7" />
                      <Text style={styles.tagMerkText}>{item.merk}</Text>
                    </View>
                  ) : null}
                </View>

                <View style={styles.metaRow}>
                  <Ionicons name="storefront-outline" size={12} color={colors.subtext} />
                  <Text style={[styles.metaText, { color: colors.subtext }]}>
                    {item.nama_tempat} • {formatDateDisplay(item.tanggal_mulai)}
                  </Text>
                </View>
              </View>
            </View>

            <View style={[styles.divider, { backgroundColor: colors.border }]} />

            <View style={styles.cardActions}>
              <TouchableOpacity
                style={[styles.waBtn, { backgroundColor: '#22C55E' }]}
                onPress={() => handleClaimWhatsApp(item)}
                activeOpacity={0.8}
              >
                <Ionicons name="logo-whatsapp" size={16} color="#FFFFFF" />
                <Text style={styles.waBtnText}>Klaim via WhatsApp</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.foundBtn,
                  { backgroundColor: colors.background, borderColor: colors.border },
                ]}
                onPress={() => handleMarkFound(item)}
                activeOpacity={0.7}
              >
                <Ionicons name="checkmark-circle-outline" size={16} color={colors.success} />
                <Text style={[styles.foundBtnText, { color: colors.success }]}>
                  Sudah Ditemukan
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: spacing.md,
  },
  headerBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    marginBottom: spacing.md,
  },
  headerBannerTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  headerBannerSub: {
    fontSize: 12,
    marginTop: 2,
  },
  list: {
    gap: spacing.md,
    paddingBottom: 40,
  },
  card: {
    borderRadius: radius.lg,
    padding: spacing.md,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOpacity: 0.03,
    shadowRadius: 5,
    elevation: 2,
    gap: spacing.sm,
  },
  cardTopRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  thumb: {
    width: 60,
    height: 60,
    borderRadius: radius.sm,
  },
  thumbPlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardInfo: {
    flex: 1,
    gap: 4,
  },
  clothName: {
    fontSize: 16,
    fontWeight: '700',
  },
  tagsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  tagKategori: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  tagKategoriText: {
    fontSize: 11,
    fontWeight: '600',
  },
  tagMerk: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  tagMerkText: {
    fontSize: 11,
    color: '#0284C7',
    fontWeight: '600',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  metaText: {
    fontSize: 12,
  },
  divider: {
    height: 1,
  },
  cardActions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  waBtn: {
    flex: 1.2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: radius.md,
  },
  waBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  foundBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 10,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  foundBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
});
