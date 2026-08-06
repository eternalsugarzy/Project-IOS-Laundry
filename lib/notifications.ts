// lib/notifications.ts
import * as Notifications from 'expo-notifications';
import { Order, setOrderNotificationId } from '../db/orders';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export async function requestNotificationPermission(): Promise<void> {
  const { status } = await Notifications.getPermissionsAsync();
  if (status !== 'granted') {
    await Notifications.requestPermissionsAsync();
  }
}

export async function cancelForOrder(order: Order): Promise<void> {
  if (order.notification_id) {
    await Notifications.cancelScheduledNotificationAsync(order.notification_id);
    setOrderNotificationId(order.id, null);
  }
}

export async function scheduleForOrder(order: Order): Promise<void> {
  await cancelForOrder(order);

  if (!order.tanggal_selesai || order.status === 'sudah_diambil') return;

  const [year, month, day] = order.tanggal_selesai.split('-').map(Number);
  const trigger = new Date(year, month - 1, day, 9, 0, 0);
  if (trigger.getTime() <= Date.now()) return;

  const id = await Notifications.scheduleNotificationAsync({
    content: {
      title: 'Laundry siap diambil',
      body: `Laundry di ${order.nama_tempat} sudah waktunya diambil!`,
    },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: trigger },
  });
  setOrderNotificationId(order.id, id);
}
