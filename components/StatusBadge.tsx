// components/StatusBadge.tsx
import { View, Text, StyleSheet } from 'react-native';
import { radius, spacing } from '../constants/theme';
import { OrderStatus } from '../db/orders';
import { useTheme } from '../context/ThemeContext';

const LABELS: Record<OrderStatus, string> = {
  diproses: 'Diproses',
  siap_diambil: 'Siap Diambil',
  sudah_diambil: 'Sudah Diambil',
};

export function StatusBadge({ status }: { status: OrderStatus }) {
  const { colors, isDark } = useTheme();

  const badgeColor =
    status === 'diproses'
      ? colors.warning
      : status === 'siap_diambil'
      ? colors.accent
      : colors.success;

  const bgColor =
    status === 'diproses'
      ? colors.warningLight
      : status === 'siap_diambil'
      ? colors.accentLight
      : colors.successLight;

  return (
    <View style={[styles.badge, { backgroundColor: bgColor }]}>
      <Text style={[styles.text, { color: badgeColor }]}>{LABELS[status]}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radius.sm,
    alignSelf: 'flex-start',
  },
  text: {
    fontSize: 12,
    fontWeight: '700',
  },
});
