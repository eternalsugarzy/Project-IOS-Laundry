// app/order/new.tsx
import { useLocalSearchParams, router } from 'expo-router';
import { createOrder } from '../../db/orders';
import { getPlaceById } from '../../db/places';
import { addItemsToOrder } from '../../db/items';
import { scheduleForOrder } from '../../lib/notifications';
import { OrderForm } from '../../components/OrderForm';

export default function NewOrderScreen() {
  const { placeId } = useLocalSearchParams<{ placeId: string }>();
  const place = placeId ? getPlaceById(Number(placeId)) : null;

  return (
    <OrderForm
      submitLabel="Buat Order Laundry"
      placeName={place?.nama_tempat ?? 'Tempat Laundry'}
      onChangePlace={() => router.replace('/order/pilih-tempat')}
      showWardrobePicker={true}
      onSubmit={async (values) => {
        const order = createOrder({
          place_id: Number(placeId),
          tanggal_mulai: values.tanggal_mulai,
          tanggal_selesai: values.tanggal_selesai,
          harga_total: values.harga_total,
          catatan: values.catatan,
          foto_struk_uri: values.foto_struk_uri,
        });

        // Simpan baju yang dipilih ke dalam laundry_items
        if (values.selected_wardrobe_ids && values.selected_wardrobe_ids.length > 0) {
          addItemsToOrder(order.id, values.selected_wardrobe_ids);
        }

        await scheduleForOrder(order);
        router.replace(`/order/${order.id}`);
      }}
    />
  );
}
