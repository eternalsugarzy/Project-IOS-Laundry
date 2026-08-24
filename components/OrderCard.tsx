// components/OrderCard.tsx
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { radius, spacing } from '../constants/theme';
import { Order } from '../db/orders';
import { StatusBadge } from './StatusBadge';
import { useTheme } from '../context/ThemeContext';

function formatDate(iso: string): string {
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}

export function OrderCard({
  order,
  itemCount,
  onPress,
}: {
  order: Order;
  itemCount: number;
  onPress: () => void;
}) {
  const { colors, isDark } = useTheme();

  return (
    <TouchableOpacity
      style={[
        styles.card,
        {
          backgroundColor: colors.card,
          borderColor: colors.border,
        },
      ]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View style={styles.headerRow}>
        <View style={styles.placeContainer}>
          <View style={[styles.iconCircle, { backgroundColor: colors.accentLight }]}>
            <Ionicons name="storefront-outline" size={16} color={colors.accent} />
          </View>
          <Text style={[styles.place, { color: colors.text }]}>{order.nama_tempat}</Text>
        </View>
        <StatusBadge status={order.status} />
      </View>

      <View style={styles.dateRow}>
        <Ionicons name="calendar-outline" size={14} color={colors.subtext} />
        <Text style={[styles.dates, { color: colors.subtext }]}>
          {formatDate(order.tanggal_mulai)}
          {order.tanggal_selesai ? ` → ${formatDate(order.tanggal_selesai)}` : ' (Estimasi belum diatur)'}
        </Text>
      </View>

      <View style={[styles.divider, { backgroundColor: colors.border }]} />

      <View style={styles.footerRow}>
        <View style={styles.priceBox}>
          <Text style={[styles.priceLabel, { color: colors.subtext }]}>Total Biaya</Text>
          <Text style={[styles.price, { color: colors.text }]}>
            Rp {order.harga_total.toLocaleString('id-ID')}
          </Text>
        </View>
        <View style={[styles.itemBadge, { backgroundColor: colors.accentLight }]}>
          <Ionicons name="shirt-outline" size={13} color={colors.accent} />
          <Text style={[styles.itemCountText, { color: colors.accent }]}>
            {itemCount} Pakaian
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.sm,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOpacity: 0.03,
    shadowRadius: 5,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  placeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  iconCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  place: {
    fontSize: 16,
    fontWeight: '700',
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  dates: {
    fontSize: 12,
  },
  divider: {
    height: 1,
    marginVertical: spacing.sm,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  priceBox: {
    gap: 1,
  },
  priceLabel: {
    fontSize: 10,
    textTransform: 'uppercase',
    fontWeight: '600',
  },
  price: {
    fontSize: 15,
    fontWeight: '700',
  },
  itemBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.sm,
  },
  itemCountText: {
    fontSize: 12,
    fontWeight: '600',
  },
});
