// db/orders.ts
import { db } from './client';

export type OrderStatus = 'diproses' | 'siap_diambil' | 'sudah_diambil';

export interface Order {
  id: number;
  place_id: number;
  nama_tempat: string;
  tanggal_mulai: string;
  tanggal_selesai: string | null;
  harga_total: number;
  status: OrderStatus;
  catatan: string | null;
  foto_struk_uri: string | null;
  notification_id: string | null;
  created_at: string;
}

export interface OrderInput {
  place_id: number;
  tanggal_mulai: string;
  tanggal_selesai: string | null;
  harga_total: number;
  catatan: string | null;
  foto_struk_uri: string | null;
}

const SELECT = `
  SELECT o.*, p.nama_tempat as nama_tempat
  FROM laundry_orders o
  JOIN laundry_places p ON p.id = o.place_id
`;

export function getOrderById(id: number): Order | null {
  return db.getFirstSync<Order>(`${SELECT} WHERE o.id = ?`, [id]);
}

export function queryOrders(filter: { search?: string; status?: OrderStatus } = {}): Order[] {
  const clauses: string[] = [];
  const params: (string | number)[] = [];

  if (filter.status) {
    clauses.push('o.status = ?');
    params.push(filter.status);
  }
  if (filter.search) {
    clauses.push(
      '(p.nama_tempat LIKE ? OR EXISTS (SELECT 1 FROM laundry_items i WHERE i.order_id = o.id AND i.nama_baju LIKE ?))'
    );
    params.push(`%${filter.search}%`, `%${filter.search}%`);
  }

  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  return db.getAllSync<Order>(`${SELECT} ${where} ORDER BY o.tanggal_mulai DESC`, params);
}

export function getOrdersByDateRange(startISO: string, endISO: string): Order[] {
  return db.getAllSync<Order>(
    `${SELECT} WHERE o.tanggal_mulai BETWEEN ? AND ? ORDER BY o.tanggal_mulai ASC`,
    [startISO, endISO]
  );
}

export function getOrdersByPlace(placeId: number): Order[] {
  return db.getAllSync<Order>(`${SELECT} WHERE o.place_id = ? ORDER BY o.tanggal_mulai DESC`, [placeId]);
}

export function createOrder(input: OrderInput): Order {
  const created_at = new Date().toISOString();
  const result = db.runSync(
    `INSERT INTO laundry_orders
       (place_id, tanggal_mulai, tanggal_selesai, harga_total, status, catatan, foto_struk_uri, created_at)
     VALUES (?, ?, ?, ?, 'diproses', ?, ?, ?)`,
    [
      input.place_id,
      input.tanggal_mulai,
      input.tanggal_selesai,
      input.harga_total,
      input.catatan,
      input.foto_struk_uri,
      created_at,
    ]
  );
  const created = getOrderById(result.lastInsertRowId);
  if (!created) throw new Error('Gagal membuat order baru.');
  return created;
}

export function updateOrder(id: number, input: OrderInput): void {
  db.runSync(
    `UPDATE laundry_orders
     SET place_id = ?, tanggal_mulai = ?, tanggal_selesai = ?, harga_total = ?, catatan = ?, foto_struk_uri = ?
     WHERE id = ?`,
    [
      input.place_id,
      input.tanggal_mulai,
      input.tanggal_selesai,
      input.harga_total,
      input.catatan,
      input.foto_struk_uri,
      id,
    ]
  );
}

export function updateOrderStatus(id: number, status: OrderStatus): void {
  db.runSync('UPDATE laundry_orders SET status = ? WHERE id = ?', [status, id]);
}

export function setOrderNotificationId(id: number, notificationId: string | null): void {
  db.runSync('UPDATE laundry_orders SET notification_id = ? WHERE id = ?', [notificationId, id]);
}

export function deleteOrder(id: number): { deletedStrukUri: string | null } {
  const order = getOrderById(id);
  if (!order) throw new Error('Order tidak ditemukan.');
  db.runSync('DELETE FROM laundry_orders WHERE id = ?', [id]);
  return { deletedStrukUri: order.foto_struk_uri };
}
