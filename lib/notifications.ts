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

export async function requestNotificationPermission(): Promise<boolean> {
  const { status } = await Notifications.getPermissionsAsync();
  if (status !== 'granted') {
    const res = await Notifications.requestPermissionsAsync();
    return res.status === 'granted';
  }
  return true;
}

export async function cancelForOrder(order: Order): Promise<void> {
  if (order.notification_id) {
    try {
      await Notifications.cancelScheduledNotificationAsync(order.notification_id);
    } catch {}
    setOrderNotificationId(order.id, null);
  }
}

export async function scheduleForOrder(order: Order): Promise<void> {
  await cancelForOrder(order);

  if (!order.tanggal_selesai || order.status === 'sudah_diambil') return;

  const [year, month, day] = order.tanggal_selesai.split('-').map(Number);
  const trigger = new Date(year, month - 1, day, 9, 0, 0);
  if (trigger.getTime() <= Date.now()) return;

  try {
    const id = await Notifications.scheduleNotificationAsync({
      content: {
        title: '🧺 Laundry Siap Diambil!',
        body: `Cucian Anda di "${order.nama_tempat}" estimasi selesai hari ini. Jangan lupa diambil ya!`,
        sound: true,
      },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: trigger },
    });
    setOrderNotificationId(order.id, id);
  } catch {
    // ignore
  }
}

export async function sendTestNotification(): Promise<void> {
  await requestNotificationPermission();
  await Notifications.scheduleNotificationAsync({
    content: {
      title: '🧺 Tes Notifikasi Laundry Tracker',
      body: 'Notifikasi pengingat pengambilan cucian berfungsi dengan sangat baik di iPhone Anda!',
      sound: true,
    },
    trigger: null, // trigger langsung seketika
  });
}
