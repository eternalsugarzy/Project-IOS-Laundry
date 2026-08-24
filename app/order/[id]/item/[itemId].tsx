// app/order/[id]/item/[itemId].tsx
import { useCallback, useState } from 'react';
import { View, Text, StyleSheet, Image, TouchableOpacity, Alert, ScrollView } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, spacing } from '../../../../constants/theme';
import { getItemById, removeItemFromOrder, OrderItem } from '../../../../db/items';

export default function OrderItemDetailScreen() {
  const { itemId } = useLocalSearchParams<{ id: string; itemId: string }>();
  const [item, setItem] = useState<OrderItem | null>(null);

  const load = useCallback(() => {
    if (itemId) {
      setItem(getItemById(Number(itemId)));
    }
  }, [itemId]);

  useState(() => {
    load();
  });

  if (!item) {
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.emptyText}>Baju tidak ditemukan</Text>
      </View>
    );
  }

  function handleRemove() {
    Alert.alert('Keluarkan Baju', `Keluarkan "${item?.nama_baju}" dari order cucian ini?`, [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Keluarkan',
        style: 'destructive',
        onPress: () => {
          if (item) {
            removeItemFromOrder(item.id);
            router.back();
          }
        },
      },
    ]);
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.card}>
        {item.foto_uri ? (
          <Image source={{ uri: item.foto_uri }} style={styles.image} />
        ) : (
          <View style={styles.imagePlaceholder}>
            <Ionicons name="shirt-outline" size={48} color={colors.subtext} />
            <Text style={styles.placeholderText}>Tidak ada foto baju</Text>
          </View>
        )}

        <View style={styles.infoSection}>
          <Text style={styles.nama}>{item.nama_baju}</Text>
          <View style={styles.badgesRow}>
            <View style={styles.categoryBadge}>
              <Ionicons name="pricetag-outline" size={13} color={colors.accent} />
              <Text style={styles.categoryText}>{item.nama_kategori}</Text>
            </View>
            {item.merk ? (
              <View style={styles.brandBadge}>
                <Ionicons name="pricetag" size={11} color="#0284C7" />
                <Text style={styles.brandText}>{item.merk}</Text>
              </View>
            ) : null}
          </View>

          <View style={styles.statusRow}>
            <Text style={styles.statusLabel}>Status Pengambilan:</Text>
            <View
              style={[
                styles.statusBadge,
                item.status_pengambilan === 'ada' && styles.statusBadgeAda,
                item.status_pengambilan === 'hilang' && styles.statusBadgeHilang,
              ]}
            >
              <Text
                style={[
                  styles.statusText,
                  item.status_pengambilan === 'ada' && styles.statusTextAda,
                  item.status_pengambilan === 'hilang' && styles.statusTextHilang,
                ]}
              >
                {item.status_pengambilan === 'ada'
                  ? 'Sudah Diterima'
                  : item.status_pengambilan === 'hilang'
                  ? 'Hilang / Belum Diterima'
                  : 'Belum Dicek'}
              </Text>
            </View>
          </View>
        </View>
      </View>

      <TouchableOpacity style={styles.removeBtn} onPress={handleRemove}>
        <Ionicons name="trash-outline" size={18} color={colors.danger} />
        <Text style={styles.removeBtnText}>Keluarkan dari Order</Text>
      </TouchableOpacity>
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
    gap: spacing.md,
  },
  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
  emptyText: {
    color: colors.subtext,
    fontSize: 15,
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.md,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border,
  },
  image: {
    width: '100%',
    height: 240,
    backgroundColor: '#F3F4F6',
  },
  imagePlaceholder: {
    height: 180,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
  },
  placeholderText: {
    fontSize: 13,
    color: colors.subtext,
  },
  infoSection: {
    padding: spacing.md,
    gap: spacing.sm,
  },
  nama: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.text,
  },
  badgesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  categoryBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    backgroundColor: '#E6F4FE',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.sm,
  },
  categoryText: {
    color: colors.accent,
    fontWeight: '600',
    fontSize: 13,
  },
  brandBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#E0F2FE',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.sm,
  },
  brandText: {
    color: '#0284C7',
    fontWeight: '600',
    fontSize: 12,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.sm,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  statusLabel: {
    fontSize: 14,
    color: colors.subtext,
  },
  statusBadge: {
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.sm,
  },
  statusBadgeAda: {
    backgroundColor: '#DCFCE7',
  },
  statusBadgeHilang: {
    backgroundColor: '#FEE2E2',
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.subtext,
  },
  statusTextAda: {
    color: '#16A34A',
  },
  statusTextHilang: {
    color: colors.danger,
  },
  removeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: '#FCA5A5',
    borderRadius: radius.md,
    paddingVertical: 14,
  },
  removeBtnText: {
    color: colors.danger,
    fontWeight: '600',
    fontSize: 15,
  },
});
