import { useLocalSearchParams, router } from 'expo-router';
import { getOrderById, updateOrder } from '../../../db/orders';
import { scheduleForOrder } from '../../../lib/notifications';
import { OrderForm } from '../../../components/OrderForm';

export default function EditOrderScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const order = getOrderById(Number(id));
  if (!order) return null;

  return (
    <OrderForm
      placeName={order.nama_tempat}
      initial={{
        tanggal_mulai: order.tanggal_mulai,
        tanggal_selesai: order.tanggal_selesai,
        harga_total: order.harga_total,
        catatan: order.catatan,
        foto_struk_uri: order.foto_struk_uri,
      }}
      submitLabel="Simpan Perubahan"
      onSubmit={async (values) => {
        updateOrder(order.id, {
          place_id: order.place_id,
          tanggal_mulai: values.tanggal_mulai,
          tanggal_selesai: values.tanggal_selesai,
          harga_total: values.harga_total,
          catatan: values.catatan,
          foto_struk_uri: values.foto_struk_uri,
        });
        const updated = getOrderById(order.id)!;
        await scheduleForOrder(updated);
        router.back();
      }}
    />
  );
}
