// components/StatusBadge.tsx
import { View, Text, StyleSheet } from 'react-native';
import { colors, radius, spacing } from '../constants/theme';
import { OrderStatus } from '../db/orders';

const LABELS: Record<OrderStatus, string> = {
  diproses: 'Diproses',
  siap_diambil: 'Siap Diambil',
  sudah_diambil: 'Sudah Diambil',
};

const BADGE_COLORS: Record<OrderStatus, string> = {
  diproses: colors.statusDiproses,
  siap_diambil: colors.statusSiap,
  sudah_diambil: colors.statusSelesai,
};

export function StatusBadge({ status }: { status: OrderStatus }) {
  const color = BADGE_COLORS[status];
  return (
    <View style={[styles.badge, { backgroundColor: `${color}22` }]}>
      <Text style={[styles.text, { color }]}>{LABELS[status]}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: { paddingHorizontal: spacing.sm, paddingVertical: 4, borderRadius: radius.sm, alignSelf: 'flex-start' },
  text: { fontSize: 12, fontWeight: '600' },
});
