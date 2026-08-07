// components/OrderCard.tsx
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { colors, radius, spacing } from '../constants/theme';
import { Order } from '../db/orders';
import { StatusBadge } from './StatusBadge';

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
  return (
    <TouchableOpacity style={styles.card} onPress={onPress}>
      <View style={styles.headerRow}>
        <Text style={styles.place}>{order.nama_tempat}</Text>
        <StatusBadge status={order.status} />
      </View>
      <Text style={styles.dates}>
        {formatDate(order.tanggal_mulai)}
        {order.tanggal_selesai ? ` – ${formatDate(order.tanggal_selesai)}` : ''}
      </Text>
      <View style={styles.footerRow}>
        <Text style={styles.price}>Rp {order.harga_total.toLocaleString('id-ID')}</Text>
        <Text style={styles.itemCount}>{itemCount} baju</Text>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.md,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  place: { fontSize: 16, fontWeight: '700', color: colors.text },
  dates: { fontSize: 13, color: colors.subtext, marginTop: spacing.xs },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: spacing.sm,
    alignItems: 'center',
  },
  price: { fontSize: 15, fontWeight: '600', color: colors.text },
  itemCount: { fontSize: 13, color: colors.subtext },
});
