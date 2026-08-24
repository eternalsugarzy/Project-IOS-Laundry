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

export interface SpendingSummary {
  totalSpent: number;
  orderCount: number;
  avgPerOrder: number;
}

export interface PlaceSpendingStat {
  place_id: number;
  nama_tempat: string;
  order_count: number;
  total_spent: number;
  rating: number;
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
      '(p.nama_tempat LIKE ? OR EXISTS (SELECT 1 FROM laundry_items i WHERE i.order_id = o.id AND (i.nama_baju LIKE ? OR i.merk LIKE ?)))'
    );
    params.push(`%${filter.search}%`, `%${filter.search}%`, `%${filter.search}%`);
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

// Perhitungan Pengeluaran Mingguan untuk Home Tab
export function getWeeklySpendingSummary(): SpendingSummary {
  const now = new Date();
  const day = now.getDay(); // 0 is Sunday
  const diff = now.getDate() - day + (day === 0 ? -6 : 1); // Monday
  const monday = new Date(now.setDate(diff));
  const startISO = `${monday.getFullYear()}-${String(monday.getMonth() + 1).padStart(2, '0')}-${String(monday.getDate()).padStart(2, '0')}`;

  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  const endISO = `${sunday.getFullYear()}-${String(sunday.getMonth() + 1).padStart(2, '0')}-${String(sunday.getDate()).padStart(2, '0')}`;

  const row = db.getFirstSync<{ total: number | null; count: number }>(
    `SELECT SUM(harga_total) as total, COUNT(*) as count
     FROM laundry_orders
     WHERE tanggal_mulai BETWEEN ? AND ?`,
    [startISO, endISO]
  );

  const totalSpent = row?.total ?? 0;
  const orderCount = row?.count ?? 0;
  const avgPerOrder = orderCount > 0 ? Math.round(totalSpent / orderCount) : 0;

  return { totalSpent, orderCount, avgPerOrder };
}

// Perhitungan Pengeluaran Fleksibel untuk Pengaturan Tab
export function getFilteredSpendingSummary(
  filterType: 'hari_ini' | 'minggu_ini' | 'bulan_ini' | 'tahun_ini' | 'semua',
  targetDate?: Date
): SpendingSummary {
  const ref = targetDate ?? new Date();
  let whereClause = '';
  const params: string[] = [];

  if (filterType === 'hari_ini') {
    const iso = `${ref.getFullYear()}-${String(ref.getMonth() + 1).padStart(2, '0')}-${String(ref.getDate()).padStart(2, '0')}`;
    whereClause = 'WHERE tanggal_mulai = ?';
    params.push(iso);
  } else if (filterType === 'minggu_ini') {
    const d = new Date(ref);
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1);
    const monday = new Date(d.setDate(diff));
    const startISO = `${monday.getFullYear()}-${String(monday.getMonth() + 1).padStart(2, '0')}-${String(monday.getDate()).padStart(2, '0')}`;

    const sunday = new Date(monday);
    sunday.setDate(monday.getDate() + 6);
    const endISO = `${sunday.getFullYear()}-${String(sunday.getMonth() + 1).padStart(2, '0')}-${String(sunday.getDate()).padStart(2, '0')}`;

    whereClause = 'WHERE tanggal_mulai BETWEEN ? AND ?';
    params.push(startISO, endISO);
  } else if (filterType === 'bulan_ini') {
    const monthPrefix = `${ref.getFullYear()}-${String(ref.getMonth() + 1).padStart(2, '0')}%`;
    whereClause = 'WHERE tanggal_mulai LIKE ?';
    params.push(monthPrefix);
  } else if (filterType === 'tahun_ini') {
    const yearPrefix = `${ref.getFullYear()}%`;
    whereClause = 'WHERE tanggal_mulai LIKE ?';
    params.push(yearPrefix);
  }

  const row = db.getFirstSync<{ total: number | null; count: number }>(
    `SELECT SUM(harga_total) as total, COUNT(*) as count FROM laundry_orders ${whereClause}`,
    params
  );

  const totalSpent = row?.total ?? 0;
  const orderCount = row?.count ?? 0;
  const avgPerOrder = orderCount > 0 ? Math.round(totalSpent / orderCount) : 0;

  return { totalSpent, orderCount, avgPerOrder };
}

export function getTopPlacesBySpending(): PlaceSpendingStat[] {
  return db.getAllSync<PlaceSpendingStat>(`
    SELECT p.id as place_id, p.nama_tempat, p.rating, COUNT(o.id) as order_count, SUM(o.harga_total) as total_spent
    FROM laundry_places p
    JOIN laundry_orders o ON o.place_id = p.id
    GROUP BY p.id
    ORDER BY total_spent DESC
    LIMIT 4
  `);
}
