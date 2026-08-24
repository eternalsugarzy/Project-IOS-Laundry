import { db } from './client';

const CURRENT_VERSION = 3;
const SEED_CATEGORIES = ['Baju', 'Celana', 'Jaket', 'Lainnya'];

export function initDatabase(): void {
  db.execSync('PRAGMA foreign_keys = ON;');

  const row = db.getFirstSync<{ user_version: number }>('PRAGMA user_version');
  const version = row?.user_version ?? 0;

  if (version < 1) {
    db.execSync(`
      CREATE TABLE IF NOT EXISTS laundry_categories (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        nama_kategori TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS laundry_places (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        nama_tempat TEXT NOT NULL,
        alamat TEXT,
        jam_buka TEXT,
        jam_tutup TEXT,
        foto_uri TEXT,
        rating REAL DEFAULT 0,
        is_favorite INTEGER DEFAULT 0,
        review TEXT,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS laundry_wardrobe (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        nama_baju TEXT NOT NULL,
        category_id INTEGER NOT NULL REFERENCES laundry_categories(id),
        foto_uri TEXT,
        merk TEXT,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS laundry_orders (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        place_id INTEGER NOT NULL REFERENCES laundry_places(id),
        tanggal_mulai TEXT NOT NULL,
        tanggal_selesai TEXT,
        harga_total REAL NOT NULL DEFAULT 0,
        status TEXT NOT NULL DEFAULT 'diproses',
        catatan TEXT,
        foto_struk_uri TEXT,
        notification_id TEXT,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS laundry_items (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        order_id INTEGER NOT NULL REFERENCES laundry_orders(id) ON DELETE CASCADE,
        wardrobe_id INTEGER REFERENCES laundry_wardrobe(id) ON DELETE SET NULL,
        nama_baju TEXT NOT NULL,
        category_id INTEGER NOT NULL REFERENCES laundry_categories(id),
        foto_uri TEXT,
        merk TEXT,
        status_pengambilan TEXT NOT NULL DEFAULT 'belum_dicek'
      );

      CREATE TABLE IF NOT EXISTS app_settings (
        key TEXT PRIMARY KEY,
        value TEXT
      );
    `);

    const existing = db.getFirstSync<{ count: number }>(
      'SELECT COUNT(*) as count FROM laundry_categories'
    );
    if (!existing || existing.count === 0) {
      for (const nama of SEED_CATEGORIES) {
        db.runSync('INSERT INTO laundry_categories (nama_kategori) VALUES (?)', [nama]);
      }
    }
  }

  // Migrasi Versi 2: Tambah kolom merk
  if (version < 2) {
    try {
      db.execSync(`ALTER TABLE laundry_wardrobe ADD COLUMN merk TEXT;`);
    } catch {}
    try {
      db.execSync(`ALTER TABLE laundry_items ADD COLUMN merk TEXT;`);
    } catch {}
  }

  // Migrasi Versi 3: Tambah kolom rating, is_favorite, review pada laundry_places
  if (version < 3) {
    try {
      db.execSync(`ALTER TABLE laundry_places ADD COLUMN rating REAL DEFAULT 0;`);
    } catch {}
    try {
      db.execSync(`ALTER TABLE laundry_places ADD COLUMN is_favorite INTEGER DEFAULT 0;`);
    } catch {}
    try {
      db.execSync(`ALTER TABLE laundry_places ADD COLUMN review TEXT;`);
    } catch {}
  }

  db.execSync(`PRAGMA user_version = ${CURRENT_VERSION};`);
}
