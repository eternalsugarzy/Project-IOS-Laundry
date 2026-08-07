import { useLocalSearchParams, router } from 'expo-router';
import { createOrder } from '../../db/orders';
import { scheduleForOrder } from '../../lib/notifications';
import { OrderForm } from '../../components/OrderForm';

export default function NewOrderScreen() {
  const { placeId } = useLocalSearchParams<{ placeId: string }>();

  return (
    <OrderForm
      submitLabel="Buat Order"
      onSubmit={async (values) => {
        const order = createOrder({ place_id: Number(placeId), ...values });
        await scheduleForOrder(order);
        router.replace(`/order/${order.id}`);
      }}
    />
  );
}
