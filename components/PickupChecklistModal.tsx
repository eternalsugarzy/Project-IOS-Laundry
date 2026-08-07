// components/PickupChecklistModal.tsx
import { useEffect, useState } from 'react';
import { View, Text, Modal, FlatList, TouchableOpacity, Image, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, spacing } from '../constants/theme';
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
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={styles.header}>
        <Text style={styles.title}>Cek Baju yang Diambil</Text>
        <TouchableOpacity onPress={onClose}>
          <Ionicons name="close" size={24} color={colors.text} />
        </TouchableOpacity>
      </View>
      <Text style={styles.subtitle}>
        Centang baju yang benar-benar kamu ambil. Yang tidak dicentang akan ditandai "Hilang".
      </Text>
      <FlatList
        data={items}
        keyExtractor={(i) => String(i.id)}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <TouchableOpacity style={styles.row} onPress={() => toggle(item.id)}>
            {item.foto_uri ? (
              <Image source={{ uri: item.foto_uri }} style={styles.thumb} />
            ) : (
              <View style={[styles.thumb, styles.thumbPlaceholder]}>
                <Ionicons name="shirt-outline" size={18} color={colors.subtext} />
              </View>
            )}
            <Text style={styles.nama}>{item.nama_baju}</Text>
            <Ionicons
              name={checked.has(item.id) ? 'checkbox' : 'square-outline'}
              size={22}
              color={checked.has(item.id) ? colors.accent : colors.subtext}
            />
          </TouchableOpacity>
        )}
      />
      <TouchableOpacity style={styles.confirmBtn} onPress={handleConfirm}>
        <Text style={styles.confirmText}>Konfirmasi Pengambilan</Text>
      </TouchableOpacity>
    </Modal>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: spacing.md },
  title: { fontSize: 18, fontWeight: '700', color: colors.text },
  subtitle: { fontSize: 13, color: colors.subtext, paddingHorizontal: spacing.md, marginBottom: spacing.sm },
  list: { paddingHorizontal: spacing.md, gap: spacing.sm },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.card,
    borderRadius: radius.md,
    padding: spacing.sm,
  },
  thumb: { width: 40, height: 40, borderRadius: radius.sm },
  thumbPlaceholder: { alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background },
  nama: { flex: 1, fontSize: 14, color: colors.text },
  confirmBtn: {
    backgroundColor: colors.accent,
    borderRadius: radius.md,
    padding: spacing.md,
    alignItems: 'center',
    margin: spacing.md,
  },
  confirmText: { color: '#FFFFFF', fontWeight: '700', fontSize: 16 },
});
