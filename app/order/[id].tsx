// app/order/[id].tsx
import { useCallback, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
  Alert,
  StyleSheet,
} from 'react-native';
import { useFocusEffect, useLocalSearchParams, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { radius, spacing } from '../../constants/theme';
import { useTheme } from '../../context/ThemeContext';
import { getOrderById, updateOrderStatus, deleteOrder, Order } from '../../db/orders';
import { getItemsByOrder, removeItemFromOrder, OrderItem } from '../../db/items';
import { cancelForOrder } from '../../lib/notifications';
import { deletePhoto } from '../../lib/photos';
import { StatusBadge } from '../../components/StatusBadge';
import { PickupChecklistModal } from '../../components/PickupChecklistModal';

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

export default function DetailOrderScreen() {
  const { colors, isDark } = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const orderId = Number(id);
  const [order, setOrder] = useState<Order | null>(null);
  const [items, setItems] = useState<OrderItem[]>([]);
  const [checklistVisible, setChecklistVisible] = useState(false);

  const load = useCallback(() => {
    setOrder(getOrderById(orderId));
    setItems(getItemsByOrder(orderId));
  }, [orderId]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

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
      {
        text: 'Keluarkan',
        style: 'destructive',
        onPress: () => {
          removeItemFromOrder(item.id);
          load();
        },
      },
    ]);
  }

  function handleDeleteOrder() {
    Alert.alert('Hapus Order', 'Hapus order ini beserta seluruh riwayat baju di dalamnya?', [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Hapus',
        style: 'destructive',
        onPress: async () => {
          await cancelForOrder(order!);
          const { deletedStrukUri } = deleteOrder(order!.id);
          if (deletedStrukUri) {
            await deletePhoto(deletedStrukUri);
          }
          router.replace('/');
        },
      },
    ]);
  }

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
    >
      {/* Header Card Order */}
      <View
        style={[
          styles.card,
          {
            backgroundColor: colors.card,
            borderColor: colors.border,
          },
        ]}
      >
        <View style={styles.headerRow}>
          <View style={styles.placeHeaderInfo}>
            <Text style={[styles.placeLabel, { color: colors.subtext }]}>Tempat Laundry</Text>
            <Text style={[styles.placeName, { color: colors.text }]}>{order.nama_tempat}</Text>
          </View>
          <StatusBadge status={order.status} />
        </View>

        <View style={[styles.divider, { backgroundColor: colors.border }]} />

        <View style={styles.metaGrid}>
          <View style={styles.metaItem}>
            <Ionicons name="calendar-outline" size={16} color={colors.subtext} />
            <View>
              <Text style={[styles.metaLabel, { color: colors.subtext }]}>Tanggal Masuk</Text>
              <Text style={[styles.metaValue, { color: colors.text }]}>
                {formatDateDisplay(order.tanggal_mulai)}
              </Text>
            </View>
          </View>

          <View style={styles.metaItem}>
            <Ionicons name="time-outline" size={16} color={colors.subtext} />
            <View>
              <Text style={[styles.metaLabel, { color: colors.subtext }]}>Estimasi Selesai</Text>
              <Text style={[styles.metaValue, { color: colors.text }]}>
                {order.tanggal_selesai ? formatDateDisplay(order.tanggal_selesai) : 'Tidak ditentukan'}
              </Text>
            </View>
          </View>

          <View style={styles.metaItem}>
            <Ionicons name="cash-outline" size={16} color={colors.subtext} />
            <View>
              <Text style={[styles.metaLabel, { color: colors.subtext }]}>Total Biaya</Text>
              <Text style={[styles.metaValue, { fontWeight: '700', color: colors.accent }]}>
                Rp {order.harga_total.toLocaleString('id-ID')}
              </Text>
            </View>
          </View>

          {order.catatan ? (
            <View style={[styles.metaItem, { width: '100%' }]}>
              <Ionicons name="document-text-outline" size={16} color={colors.subtext} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.metaLabel, { color: colors.subtext }]}>Catatan</Text>
                <Text style={[styles.metaValue, { color: colors.text }]}>{order.catatan}</Text>
              </View>
            </View>
          ) : null}
        </View>

        {order.foto_struk_uri ? (
          <View style={styles.strukContainer}>
            <Text style={[styles.strukLabel, { color: colors.subtext }]}>Foto Nota / Struk:</Text>
            <Image source={{ uri: order.foto_struk_uri }} style={styles.struk} />
          </View>
        ) : null}

        {/* Action Status Button */}
        {order.status === 'diproses' && (
          <TouchableOpacity
            style={[styles.statusBtn, { backgroundColor: colors.accent }]}
            onPress={handleAdvanceStatus}
            activeOpacity={0.8}
          >
            <Ionicons name="checkmark-circle-outline" size={18} color="#FFFFFF" />
            <Text style={styles.statusBtnText}>Tandai Siap Diambil</Text>
          </TouchableOpacity>
        )}

        {order.status === 'siap_diambil' && (
          <TouchableOpacity
            style={[styles.statusBtn, { backgroundColor: colors.accent }]}
            onPress={handleAdvanceStatus}
            activeOpacity={0.8}
          >
            <Ionicons name="checkbox-outline" size={18} color="#FFFFFF" />
            <Text style={styles.statusBtnText}>Ambil Cucian (Checklist Baju)</Text>
          </TouchableOpacity>
        )}

        {order.status === 'sudah_diambil' && (
          <View
            style={[
              styles.completedBadgeBox,
              { backgroundColor: colors.successLight },
            ]}
          >
            <Ionicons name="checkmark-done-circle" size={20} color={colors.success} />
            <Text style={[styles.completedBadgeText, { color: colors.success }]}>
              Order Selesai & Telah Diambil
            </Text>
          </View>
        )}

        <View style={styles.actionsRow}>
          <TouchableOpacity
            style={[
              styles.editBtn,
              {
                backgroundColor: colors.background,
                borderColor: colors.border,
              },
            ]}
            onPress={() => router.push(`/order/${order.id}/edit`)}
          >
            <Ionicons name="pencil-outline" size={16} color={colors.text} />
            <Text style={[styles.editBtnText, { color: colors.text }]}>Edit Order</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.deleteBtn,
              {
                backgroundColor: colors.background,
                borderColor: colors.danger,
              },
            ]}
            onPress={handleDeleteOrder}
          >
            <Ionicons name="trash-outline" size={16} color={colors.danger} />
            <Text style={[styles.deleteBtnText, { color: colors.danger }]}>Hapus Order</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Bagian Baju dalam Order */}
      <View style={styles.itemsSection}>
        <View style={styles.itemsHeader}>
          <View style={styles.itemsHeaderTitle}>
            <Ionicons name="shirt-outline" size={20} color={colors.text} />
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              Daftar Baju Dicuci ({items.length})
            </Text>
          </View>
          {order.status !== 'sudah_diambil' && (
            <TouchableOpacity
              style={[styles.addClothesSmallBtn, { backgroundColor: colors.accentLight }]}
              onPress={() => router.push(`/order/${order.id}/item/pilih`)}
            >
              <Ionicons name="add" size={16} color={colors.accent} />
              <Text style={[styles.addClothesSmallText, { color: colors.accent }]}>Tambah</Text>
            </TouchableOpacity>
          )}
        </View>

        {items.length === 0 ? (
          <View
            style={[
              styles.emptyItemsBox,
              {
                backgroundColor: colors.card,
                borderColor: colors.border,
              },
            ]}
          >
            <Ionicons name="shirt-outline" size={32} color={colors.subtext} />
            <Text style={[styles.emptyItemsTitle, { color: colors.subtext }]}>
              Belum ada baju dalam order ini
            </Text>
            <TouchableOpacity
              style={[styles.addFirstClothesBtn, { backgroundColor: colors.accent }]}
              onPress={() => router.push(`/order/${order.id}/item/pilih`)}
            >
              <Text style={styles.addFirstClothesText}>Pilih Baju dari Lemari</Text>
            </TouchableOpacity>
          </View>
        ) : (
          items.map((item) => (
            <TouchableOpacity
              key={item.id}
              style={[
                styles.itemRow,
                {
                  backgroundColor: colors.card,
                  borderColor: colors.border,
                },
              ]}
              activeOpacity={0.7}
              onPress={() => router.push(`/order/${order.id}/item/${item.id}`)}
              onLongPress={() => handleRemoveItem(item)}
            >
              {item.foto_uri ? (
                <Image source={{ uri: item.foto_uri }} style={styles.itemThumb} />
              ) : (
                <View
                  style={[
                    styles.itemThumb,
                    styles.itemThumbPlaceholder,
                    { backgroundColor: isDark ? '#334155' : '#F3F4F6' },
                  ]}
                >
                  <Ionicons name="shirt-outline" size={18} color={colors.subtext} />
                </View>
              )}
              <View style={styles.itemInfo}>
                <Text style={[styles.itemNama, { color: colors.text }]}>{item.nama_baju}</Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                  <Text style={[styles.itemKategori, { color: colors.subtext }]}>
                    {item.nama_kategori}
                  </Text>
                  {item.merk ? (
                    <Text style={{ fontSize: 11, color: '#0284C7', fontWeight: '600' }}>
                      • {item.merk}
                    </Text>
                  ) : null}
                </View>
              </View>

              {item.status_pengambilan === 'ada' && (
                <View style={[styles.adaBadge, { backgroundColor: colors.successLight }]}>
                  <Ionicons name="checkmark" size={12} color={colors.success} />
                  <Text style={[styles.adaBadgeText, { color: colors.success }]}>Diterima</Text>
                </View>
              )}

              {item.status_pengambilan === 'hilang' && (
                <View style={[styles.lostBadge, { backgroundColor: colors.dangerLight }]}>
                  <Ionicons name="alert-circle" size={12} color={colors.danger} />
                  <Text style={[styles.lostBadgeText, { color: colors.danger }]}>Hilang</Text>
                </View>
              )}

              <Ionicons name="chevron-forward" size={16} color={colors.subtext} />
            </TouchableOpacity>
          ))
        )}
      </View>

      <PickupChecklistModal
        visible={checklistVisible}
        order={order}
        items={items}
        onClose={() => setChecklistVisible(false)}
        onDone={() => {
          setChecklistVisible(false);
          load();
        }}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: spacing.md, gap: spacing.md, paddingBottom: 110 },
  card: {
    borderRadius: radius.lg,
    padding: spacing.md,
    gap: spacing.sm,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOpacity: 0.03,
    shadowRadius: 6,
    elevation: 2,
  },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  placeHeaderInfo: { flex: 1, marginRight: spacing.sm },
  placeLabel: { fontSize: 11, textTransform: 'uppercase', fontWeight: '600' },
  placeName: { fontSize: 18, fontWeight: '700', marginTop: 2 },
  divider: { height: 1, marginVertical: 4 },
  metaGrid: { gap: 10 },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  metaLabel: { fontSize: 11 },
  metaValue: { fontSize: 13, fontWeight: '600', marginTop: 1 },
  strukContainer: { marginTop: spacing.xs },
  strukLabel: { fontSize: 12, fontWeight: '600', marginBottom: 4 },
  struk: { width: '100%', height: 160, borderRadius: radius.md, backgroundColor: '#94A3B8' },
  statusBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: radius.md,
    paddingVertical: 14,
    marginTop: spacing.sm,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 3,
  },
  statusBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 15 },
  completedBadgeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: radius.md,
    marginTop: spacing.xs,
  },
  completedBadgeText: { fontWeight: '700', fontSize: 13 },
  actionsRow: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.xs },
  editBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    borderRadius: radius.sm,
    paddingVertical: 10,
    borderWidth: 1,
  },
  editBtnText: { fontWeight: '600', fontSize: 13 },
  deleteBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    borderRadius: radius.sm,
    paddingVertical: 10,
    borderWidth: 1,
  },
  deleteBtnText: { fontWeight: '600', fontSize: 13 },
  itemsSection: { gap: spacing.sm },
  itemsHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  itemsHeaderTitle: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  sectionTitle: { fontSize: 16, fontWeight: '700' },
  addClothesSmallBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.sm,
  },
  addClothesSmallText: { fontSize: 12, fontWeight: '600' },
  emptyItemsBox: {
    borderRadius: radius.md,
    padding: spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    borderWidth: 1,
  },
  emptyItemsTitle: { fontSize: 14, fontWeight: '500' },
  addFirstClothesBtn: {
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderRadius: radius.sm,
    marginTop: spacing.xs,
  },
  addFirstClothesText: { color: '#FFFFFF', fontWeight: '600', fontSize: 13 },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderRadius: radius.md,
    padding: spacing.sm,
    borderWidth: 1,
  },
  itemThumb: { width: 44, height: 44, borderRadius: radius.sm, backgroundColor: '#94A3B8' },
  itemThumbPlaceholder: { alignItems: 'center', justifyContent: 'center' },
  itemInfo: { flex: 1 },
  itemNama: { fontSize: 14, fontWeight: '600' },
  itemKategori: { fontSize: 12 },
  adaBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    borderRadius: radius.sm,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  adaBadgeText: { fontSize: 11, fontWeight: '700' },
  lostBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    borderRadius: radius.sm,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  lostBadgeText: { fontSize: 11, fontWeight: '700' },
});
