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
        title: 'Laundry siap diambil',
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
      title: 'Tes notifikasi Laundry Tracker',
      body: 'Notifikasi pengingat pengambilan cucian berfungsi dengan sangat baik di iPhone Anda!',
      sound: true,
    },
    trigger: null, // trigger langsung seketika
  });
}

// ---- Pengingat jemuran (cuci di rumah) ----

/**
 * Jadwalkan dua pengingat saat baju mulai dijemur:
 * 1) +3 jam: cek sudah kering atau belum.
 * 2) 16.30 hari yang sama (atau besok bila sudah lewat): angkat jemuran sebelum sore/malam.
 * Mengembalikan id notifikasi untuk dibatalkan saat tahap berpindah.
 */
export async function scheduleJemuran(namaBaju: string): Promise<string[]> {
  const granted = await requestNotificationPermission();
  if (!granted) return [];
  const ids: string[] = [];
  const now = new Date();

  const cekKering = new Date(now.getTime() + 3 * 60 * 60 * 1000);
  try {
    ids.push(
      await Notifications.scheduleNotificationAsync({
        content: {
          title: 'Cek jemuran',
          body: `"${namaBaju}" sudah dijemur sekitar 3 jam. Sudah kering?`,
          sound: true,
        },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: cekKering },
      })
    );
  } catch {}

  const angkat = new Date(now);
  angkat.setHours(16, 30, 0, 0);
  if (angkat.getTime() <= now.getTime() + 30 * 60 * 1000) {
    angkat.setDate(angkat.getDate() + 1);
  }
  // Hindari dua pengingat berdekatan.
  if (Math.abs(angkat.getTime() - cekKering.getTime()) > 45 * 60 * 1000) {
    try {
      ids.push(
        await Notifications.scheduleNotificationAsync({
          content: {
            title: 'Angkat jemuran',
            body: `Jangan lupa angkat "${namaBaju}" dari jemuran sebelum malam.`,
            sound: true,
          },
          trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: angkat },
        })
      );
    } catch {}
  }
  return ids;
}

export async function cancelJemuran(idsJson: string | null): Promise<void> {
  if (!idsJson) return;
  try {
    const ids = JSON.parse(idsJson) as string[];
    for (const id of ids) {
      try {
        await Notifications.cancelScheduledNotificationAsync(id);
      } catch {}
    }
  } catch {}
}
