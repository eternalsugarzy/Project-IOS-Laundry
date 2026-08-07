// app/order/[id].tsx
import { useCallback, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Image, Alert, StyleSheet } from 'react-native';
import { useFocusEffect, useLocalSearchParams, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, spacing } from '../../constants/theme';
import { getOrderById, updateOrderStatus, deleteOrder, Order } from '../../db/orders';
import { getItemsByOrder, removeItemFromOrder, OrderItem } from '../../db/items';
import { cancelForOrder } from '../../lib/notifications';
import { deletePhoto } from '../../lib/photos';
import { StatusBadge } from '../../components/StatusBadge';
import { PickupChecklistModal } from '../../components/PickupChecklistModal';

export default function DetailOrderScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const orderId = Number(id);
  const [order, setOrder] = useState<Order | null>(null);
  const [items, setItems] = useState<OrderItem[]>([]);
  const [checklistVisible, setChecklistVisible] = useState(false);

  const load = useCallback(() => {
    setOrder(getOrderById(orderId));
    setItems(getItemsByOrder(orderId));
  }, [orderId]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  if (!order) return null;

  function handleAdvanceStatus() {
    if (order!.status === 'diproses') {
      updateOrderStatus(order!.id, 'siap_diambil');
      load();
    } else if (order!.status === 'siap_diambil') {
      setChecklistVisible(true);
    }
  }

  function handleRemoveItem(item: OrderItem) {
    Alert.alert('Keluarkan Baju', `Keluarkan "${item.nama_baju}" dari order ini?`, [
      { text: 'Batal', style: 'cancel' },
      { text: 'Keluarkan', style: 'destructive', onPress: () => { removeItemFromOrder(item.id); load(); } },
    ]);
  }

  function handleDeleteOrder() {
    Alert.alert('Hapus Order', 'Hapus order ini beserta seluruh baju di dalamnya?', [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Hapus',
        style: 'destructive',
        onPress: async () => {
          await cancelForOrder(order!);
          const { deletedStrukUri } = deleteOrder(order!.id);
          await deletePhoto(deletedStrukUri);
          router.replace('/');
        },
      },
    ]);
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.card}>
        <View style={styles.headerRow}>
          <Text style={styles.place}>{order.nama_tempat}</Text>
          <StatusBadge status={order.status} />
        </View>
        <Text style={styles.meta}>Mulai: {order.tanggal_mulai}</Text>
        {order.tanggal_selesai ? <Text style={styles.meta}>Estimasi selesai: {order.tanggal_selesai}</Text> : null}
        <Text style={styles.meta}>Harga: Rp {order.harga_total.toLocaleString('id-ID')}</Text>
        {order.catatan ? <Text style={styles.meta}>Catatan: {order.catatan}</Text> : null}
        {order.foto_struk_uri ? <Image source={{ uri: order.foto_struk_uri }} style={styles.struk} /> : null}

        <View style={styles.actionsRow}>
          <TouchableOpacity style={styles.editBtn} onPress={() => router.push(`/order/${order.id}/edit`)}>
            <Text style={styles.editBtnText}>Edit Order</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.deleteBtn} onPress={handleDeleteOrder}>
            <Text style={styles.deleteBtnText}>Hapus Order</Text>
          </TouchableOpacity>
        </View>

        {order.status !== 'sudah_diambil' && (
          <TouchableOpacity style={styles.statusBtn} onPress={handleAdvanceStatus}>
            <Text style={styles.statusBtnText}>
              {order.status === 'diproses' ? 'Tandai Siap Diambil' : 'Tandai Sudah Diambil'}
            </Text>
          </TouchableOpacity>
        )}
      </View>

      <View style={styles.itemsHeader}>
        <Text style={styles.sectionTitle}>Baju ({items.length})</Text>
        <TouchableOpacity onPress={() => router.push(`/order/${order.id}/item/pilih`)}>
          <Ionicons name="add-circle-outline" size={24} color={colors.accent} />
        </TouchableOpacity>
      </View>

      {items.map((item) => (
        <TouchableOpacity
          key={item.id}
          style={styles.itemRow}
          onPress={() => router.push(`/order/${order.id}/item/${item.id}`)}
          onLongPress={() => handleRemoveItem(item)}
        >
          {item.foto_uri ? (
            <Image source={{ uri: item.foto_uri }} style={styles.itemThumb} />
          ) : (
            <View style={[styles.itemThumb, styles.itemThumbPlaceholder]}>
              <Ionicons name="shirt-outline" size={18} color={colors.subtext} />
            </View>
          )}
          <View style={styles.itemInfo}>
            <Text style={styles.itemNama}>{item.nama_baju}</Text>
            <Text style={styles.itemKategori}>{item.nama_kategori}</Text>
          </View>
          {item.status_pengambilan === 'hilang' && (
            <View style={styles.lostBadge}>
              <Text style={styles.lostBadgeText}>Hilang</Text>
            </View>
          )}
        </TouchableOpacity>
      ))}

      <PickupChecklistModal
        visible={checklistVisible}
        order={order}
        items={items}
        onClose={() => setChecklistVisible(false)}
        onDone={() => { setChecklistVisible(false); load(); }}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, gap: spacing.md },
  card: { backgroundColor: colors.card, borderRadius: radius.md, padding: spacing.md, gap: spacing.xs },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  place: { fontSize: 18, fontWeight: '700', color: colors.text },
  meta: { fontSize: 13, color: colors.subtext },
  struk: { width: '100%', height: 160, borderRadius: radius.md, marginTop: spacing.sm },
  actionsRow: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm },
  editBtn: { flex: 1, backgroundColor: colors.background, borderRadius: radius.sm, padding: spacing.sm, alignItems: 'center' },
  editBtnText: { color: colors.text, fontWeight: '600' },
  deleteBtn: { flex: 1, backgroundColor: colors.background, borderRadius: radius.sm, padding: spacing.sm, alignItems: 'center' },
  deleteBtnText: { color: colors.danger, fontWeight: '600' },
  statusBtn: { backgroundColor: colors.accent, borderRadius: radius.sm, padding: spacing.md, alignItems: 'center', marginTop: spacing.sm },
  statusBtnText: { color: '#FFFFFF', fontWeight: '700' },
  itemsHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: colors.text },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.card,
    borderRadius: radius.md,
    padding: spacing.sm,
  },
  itemThumb: { width: 44, height: 44, borderRadius: radius.sm },
  itemThumbPlaceholder: { alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background },
  itemInfo: { flex: 1 },
  itemNama: { fontSize: 14, fontWeight: '600', color: colors.text },
  itemKategori: { fontSize: 12, color: colors.subtext },
  lostBadge: { backgroundColor: `${colors.danger}22`, borderRadius: radius.sm, paddingHorizontal: spacing.sm, paddingVertical: 4 },
  lostBadgeText: { color: colors.danger, fontSize: 12, fontWeight: '700' },
});
