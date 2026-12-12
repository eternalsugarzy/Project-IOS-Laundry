// components/PickupChecklistModal.tsx
import { useEffect, useState } from 'react';
import {
  View,
  Text,
  Modal,
  FlatList,
  TouchableOpacity,
  Image,
  StyleSheet,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { radius, spacing } from '../constants/theme';
import { useTheme } from '../context/ThemeContext';
import { Order, updateOrderStatus } from '../db/orders';
import { OrderItem, setPickupResult } from '../db/items';
import { cancelForOrder } from '../lib/notifications';

export function PickupChecklistModal({
  visible,
  order,
  items,
  onClose,
  onDone,
}: {
  visible: boolean;
  order: Order;
  items: OrderItem[];
  onClose: () => void;
  onDone: () => void;
}) {
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const safeTopPadding = Math.max(insets.top, Platform.OS === 'ios' ? 52 : 24);
  const safeBottomPadding = Math.max(insets.bottom, Platform.OS === 'ios' ? 24 : 16);

  const [checked, setChecked] = useState<Set<number>>(new Set());

  useEffect(() => {
    if (visible) setChecked(new Set(items.map((i) => i.id)));
  }, [visible, items]);

  function toggle(id: number) {
    setChecked((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function handleConfirm() {
    setPickupResult(order.id, Array.from(checked));
    updateOrderStatus(order.id, 'sudah_diambil');
    await cancelForOrder(order);
    onDone();
  }

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <View
        style={[
          styles.container,
          {
            backgroundColor: colors.background,
            paddingTop: Platform.OS === 'ios' ? 16 : safeTopPadding,
            paddingBottom: safeBottomPadding,
          },
        ]}
      >
        <View style={[styles.header, { borderBottomColor: colors.border, backgroundColor: colors.card }]}>
          <View>
            <Text style={[styles.title, { color: colors.text }]}>Cek Baju yang Diambil</Text>
            <Text style={[styles.subtitle, { color: colors.subtext }]}>
              Centang baju yang diterima. Yang tidak dicentang otomatis "Hilang".
            </Text>
          </View>
          <TouchableOpacity
            onPress={onClose}
            style={[styles.closeBtn, { backgroundColor: colors.background }]}
          >
            <Ionicons name="close" size={22} color={colors.text} />
          </TouchableOpacity>
        </View>

        <FlatList
          data={items}
          keyExtractor={(i) => String(i.id)}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => {
            const isChecked = checked.has(item.id);
            return (
              <TouchableOpacity
                style={[
                  styles.row,
                  {
                    backgroundColor: colors.card,
                    borderColor: isChecked ? colors.accent : colors.border,
                  },
                  isChecked && {
                    backgroundColor: isDark ? 'rgba(74, 222, 128, 0.1)' : '#F0FDF4',
                  },
                ]}
                onPress={() => toggle(item.id)}
                activeOpacity={0.7}
              >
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
                    <Ionicons name="shirt-outline" size={18} color={colors.subtext} />
                  </View>
                )}
                <View style={styles.info}>
                  <Text style={[styles.nama, { color: colors.text }]}>{item.nama_baju}</Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                    <Text style={{ fontSize: 11, color: colors.subtext }}>{item.nama_kategori}</Text>
                    {item.merk ? (
                      <Text style={{ fontSize: 11, color: '#0284C7', fontWeight: '600' }}>
                        • {item.merk}
                      </Text>
                    ) : null}
                  </View>
                </View>
                <Ionicons
                  name={isChecked ? 'checkbox' : 'square-outline'}
                  size={24}
                  color={isChecked ? colors.accent : colors.subtext}
                />
              </TouchableOpacity>
            );
          }}
        />

        <TouchableOpacity
          style={[
            styles.confirmBtn,
            { backgroundColor: colors.accent, shadowColor: colors.accent },
          ]}
          onPress={handleConfirm}
          activeOpacity={0.85}
        >
          <Ionicons name="checkmark-done" size={20} color="#FFFFFF" />
          <Text style={styles.confirmText}>
            Konfirmasi Pengambilan ({checked.size}/{items.length})
          </Text>
        </TouchableOpacity>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.md,
    borderBottomWidth: 1,
  },
  title: { fontSize: 17, fontWeight: '700' },
  subtitle: { fontSize: 12, marginTop: 2 },
  closeBtn: {
    padding: 6,
    borderRadius: radius.sm,
  },
  list: { padding: spacing.md, gap: spacing.sm },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderRadius: radius.md,
    padding: spacing.sm,
    borderWidth: 1,
  },
  thumb: { width: 44, height: 44, borderRadius: radius.sm },
  thumbPlaceholder: { alignItems: 'center', justifyContent: 'center' },
  info: { flex: 1, gap: 2 },
  nama: { fontSize: 14, fontWeight: '600' },
  confirmBtn: {
    flexDirection: 'row',
    gap: spacing.xs,
    borderRadius: radius.md,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    margin: spacing.md,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 1,
  },
  confirmText: { color: '#FFFFFF', fontWeight: '700', fontSize: 15 },
});
