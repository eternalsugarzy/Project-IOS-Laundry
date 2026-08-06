# Laundry Tracker Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the Laundry Tracker iOS personal app (Expo + TypeScript + expo-router + expo-sqlite) per `docs/superpowers/specs/2026-08-06-laundry-tracker-design.md`.

**Architecture:** Expo managed app, all data local (SQLite + FileSystem, no backend). Layered as `db/*` (SQLite access, one module per table) → `lib/*` (photos, notifications, periods, export — framework glue and pure logic) → `app/*` (expo-router screens, thin, call db/lib only) with small shared `components/*`.

**Tech Stack:** Expo SDK latest, TypeScript, expo-router, expo-sqlite, expo-image-picker, expo-file-system, expo-notifications, expo-sharing, react-native-chart-kit + react-native-svg, @react-native-community/datetimepicker, @expo/vector-icons. Package manager: npm.

## Global Constraints

- UI language: Bahasa Indonesia throughout (labels, buttons, alerts).
- iOS-only, personal use — test via Expo Go on a physical iPhone; no Android-specific code needed, no App Store concerns.
- No backend/server. `expo-sqlite` is the single source of truth; photos live under `FileSystem.documentDirectory + 'photos/'`.
- Use the **synchronous** expo-sqlite API (`openDatabaseSync`, `execSync`, `runSync`, `getAllSync`, `getFirstSync`) — no async DB calls. Must run `PRAGMA foreign_keys = ON;` once at startup or `ON DELETE CASCADE`/`SET NULL` silently do nothing.
- `db/*` modules never leak SQLite types out of their file — every exported function has a plain TS interface return type.
- Screens/components never call `expo-sqlite` directly — always through a `db/*` function.
- Photo file deletion ownership (this matters, see Task 9's note): `laundry_items.foto_uri` and `laundry_wardrobe.foto_uri` can point at the **same physical file** (snapshot-by-reference, not by copy). Only delete a photo file when the function doing the delete has confirmed nothing else still references that path. The precise rules are spelled out per-module in Tasks 4–7; do not "helpfully" add extra `deletePhoto` calls beyond what each task specifies.
- Tasks 1–10 and 12 (db/lib layer, no UI yet) are verified with `npx tsc --noEmit` — expo-sqlite/expo-file-system/expo-notifications are native modules that don't run under plain Jest, so behavioral verification happens once screens wire them up (Task 15 onward) and in the Task 29 end-to-end pass. Task 11 (`lib/periods.ts`) has zero native dependencies and gets a real Jest unit test — this is the one task with automated tests.
- Theme constants (colors, spacing, radius) live in `constants/theme.ts` (Task 2) — every screen imports from there, never hardcodes a hex color inline.
- Commit after every task with `git add` + `git commit` (this repo was `git init`'d during brainstorming).

---

### Task 1: Scaffold Expo project & install dependencies

**Files:**
- Create: entire Expo project (via CLI) at repo root
- Modify: `app.json` (permissions + plugins)

**Interfaces:**
- Produces: a running Expo Router app skeleton (`app/_layout.tsx`, `app/(tabs)/`) that later tasks rewrite; `package.json` with all dependencies installed.

- [ ] **Step 1: Scaffold the project**

Run in the repo root (`D:\Coolyeah!\Project IOS Laundry`):

```bash
npx create-expo-app@latest . --yes
```

This downloads Expo's default template (already wired for `expo-router`, TypeScript, and a `(tabs)` example) directly into the current folder. `--yes` skips the "use default template?" prompt.

- [ ] **Step 2: Remove the example content we don't need**

```bash
rm -rf app-example
rm -f app/(tabs)/explore.tsx
```

Keep `app/_layout.tsx` and `app/(tabs)/_layout.tsx` and `app/(tabs)/index.tsx` — they get fully rewritten in Tasks 13–15, no need to delete them now.

- [ ] **Step 3: Install runtime dependencies**

```bash
npx expo install expo-sqlite expo-image-picker expo-file-system expo-notifications expo-sharing @react-native-community/datetimepicker react-native-svg
npm install react-native-chart-kit
```

`expo install` (not plain `npm install`) picks the exact version of each package that matches the installed Expo SDK — this avoids native-module version mismatches, which is the #1 cause of Expo Go crashes. `react-native-chart-kit` is pure JS (just draws with `react-native-svg`), so it's fine to install with plain `npm install`.

- [ ] **Step 4: Add required permission strings & plugins to `app.json`**

Open `app.json` and merge these keys into the existing `expo` object:

```json
{
  "expo": {
    "ios": {
      "supportsTablet": false,
      "infoPlist": {
        "NSCameraUsageDescription": "Dipakai untuk memfoto baju, struk, dan tempat laundry.",
        "NSPhotoLibraryUsageDescription": "Dipakai untuk memilih foto baju, struk, dan tempat laundry dari galeri."
      }
    },
    "plugins": [
      "expo-router",
      "expo-sqlite",
      "expo-notifications",
      [
        "expo-image-picker",
        {
          "cameraPermission": "Dipakai untuk memfoto baju, struk, dan tempat laundry.",
          "photosPermission": "Dipakai untuk memilih foto dari galeri."
        }
      ]
    ]
  }
}
```

(Keep whatever `"expo-router"` plugin entry the template already generated — just make sure the final `plugins` array has all four entries above, no duplicates.)

- [ ] **Step 5: Verify it boots with no errors**

```bash
npx tsc --noEmit
npx expo start
```

Expected: `tsc` prints nothing (clean exit code 0). `expo start` prints a QR code with no red error text above it. Press `Ctrl+C` to stop it once you see the QR code — we don't have screens to test yet.

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "chore: scaffold Expo app, install dependencies"
```

---

### Task 2: Theme constants + DB client/schema/migration

**Files:**
- Create: `constants/theme.ts`
- Create: `db/client.ts`
- Create: `db/schema.ts`

**Interfaces:**
- Produces: `colors`, `spacing`, `radius` (from `constants/theme.ts`); `db` (SQLiteDatabase instance, from `db/client.ts`); `initDatabase(): void` (from `db/schema.ts`, called once in Task 13's root layout).

- [ ] **Step 1: Write the theme constants**

```typescript
// constants/theme.ts
export const colors = {
  background: '#F7F8FA',
  card: '#FFFFFF',
  accent: '#2DB6A3',
  text: '#1A1A1A',
  subtext: '#8A8F98',
  border: '#ECEEF1',
  danger: '#EF4444',
  statusDiproses: '#F5A623',
  statusSiap: '#3B82F6',
  statusSelesai: '#22C55E',
  statusHilang: '#EF4444',
} as const;

export const spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 } as const;
export const radius = { sm: 8, md: 12, lg: 16 } as const;
```

- [ ] **Step 2: Write the DB client**

```typescript
// db/client.ts
import * as SQLite from 'expo-sqlite';

export const db = SQLite.openDatabaseSync('laundry.db');
```

- [ ] **Step 3: Write the schema/migration module**

```typescript
// db/schema.ts
import { db } from './client';

const CURRENT_VERSION = 1;
const SEED_CATEGORIES = ['Baju', 'Celana', 'Jaket', 'Lainnya'];

export function initDatabase(): void {
  db.execSync('PRAGMA foreign_keys = ON;');

  const row = db.getFirstSync<{ user_version: number }>('PRAGMA user_version');
  const version = row?.user_version ?? 0;

  if (version < CURRENT_VERSION) {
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
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS laundry_wardrobe (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        nama_baju TEXT NOT NULL,
        category_id INTEGER NOT NULL REFERENCES laundry_categories(id),
        foto_uri TEXT,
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

    db.execSync(`PRAGMA user_version = ${CURRENT_VERSION};`);
  }
}
```

- [ ] **Step 4: Verify it compiles**

```bash
npx tsc --noEmit
```

Expected: no errors.

- [ ] **Step 5: Commit**

```bash
git add constants/theme.ts db/client.ts db/schema.ts
git commit -m "feat: add theme constants and SQLite schema/migration"
```

---

### Task 3: Categories CRUD module

**Files:**
- Create: `db/categories.ts`

**Interfaces:**
- Consumes: `db` from `db/client.ts`.
- Produces: `Category { id: number; nama_kategori: string }`, `getAllCategories(): Category[]`, `createCategory(nama: string): Category`, `updateCategory(id: number, nama: string): void`, `deleteCategory(id: number): void` (reassigns dependents to "Lainnya", throws if deleting "Lainnya" itself or if "Lainnya" is missing).

- [ ] **Step 1: Write the module**

```typescript
// db/categories.ts
import { db } from './client';

export interface Category {
  id: number;
  nama_kategori: string;
}

const FALLBACK_NAME = 'Lainnya';

export function getAllCategories(): Category[] {
  return db.getAllSync<Category>('SELECT * FROM laundry_categories ORDER BY nama_kategori');
}

export function createCategory(nama: string): Category {
  const result = db.runSync('INSERT INTO laundry_categories (nama_kategori) VALUES (?)', [nama]);
  return { id: result.lastInsertRowId, nama_kategori: nama };
}

export function updateCategory(id: number, nama: string): void {
  db.runSync('UPDATE laundry_categories SET nama_kategori = ? WHERE id = ?', [nama, id]);
}

export function deleteCategory(id: number): void {
  const fallback = db.getFirstSync<Category>(
    'SELECT * FROM laundry_categories WHERE nama_kategori = ?',
    [FALLBACK_NAME]
  );
  if (!fallback) {
    throw new Error(`Kategori "${FALLBACK_NAME}" tidak ditemukan, tidak bisa hapus kategori.`);
  }
  if (fallback.id === id) {
    throw new Error(`Kategori "${FALLBACK_NAME}" tidak boleh dihapus.`);
  }
  db.runSync('UPDATE laundry_wardrobe SET category_id = ? WHERE category_id = ?', [fallback.id, id]);
  db.runSync('UPDATE laundry_items SET category_id = ? WHERE category_id = ?', [fallback.id, id]);
  db.runSync('DELETE FROM laundry_categories WHERE id = ?', [id]);
}
```

- [ ] **Step 2: Verify it compiles**

```bash
npx tsc --noEmit
```

- [ ] **Step 3: Commit**

```bash
git add db/categories.ts
git commit -m "feat: add categories CRUD module"
```

---

### Task 4: Places CRUD module

**Files:**
- Create: `db/places.ts`

**Interfaces:**
- Consumes: `db` from `db/client.ts`.
- Produces: `Place` type, `getAllPlaces(): Place[]`, `getPlaceById(id: number): Place | null`, `createPlace(input): Place`, `updatePlace(id, input): void`, `deletePlace(id: number): { deletedPhotoUri: string | null }` (throws if the place still has orders; a place's photo is never shared elsewhere, so once delete succeeds it's always safe to remove the file).

- [ ] **Step 1: Write the module**

```typescript
// db/places.ts
import { db } from './client';

export interface Place {
  id: number;
  nama_tempat: string;
  alamat: string | null;
  jam_buka: string | null;
  jam_tutup: string | null;
  foto_uri: string | null;
  created_at: string;
}

export interface PlaceInput {
  nama_tempat: string;
  alamat: string | null;
  jam_buka: string | null;
  jam_tutup: string | null;
  foto_uri: string | null;
}

export function getAllPlaces(): Place[] {
  return db.getAllSync<Place>('SELECT * FROM laundry_places ORDER BY nama_tempat');
}

export function getPlaceById(id: number): Place | null {
  return db.getFirstSync<Place>('SELECT * FROM laundry_places WHERE id = ?', [id]);
}

export function createPlace(input: PlaceInput): Place {
  const created_at = new Date().toISOString();
  const result = db.runSync(
    `INSERT INTO laundry_places (nama_tempat, alamat, jam_buka, jam_tutup, foto_uri, created_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [input.nama_tempat, input.alamat, input.jam_buka, input.jam_tutup, input.foto_uri, created_at]
  );
  return { id: result.lastInsertRowId, created_at, ...input };
}

export function updatePlace(id: number, input: PlaceInput): void {
  db.runSync(
    `UPDATE laundry_places SET nama_tempat = ?, alamat = ?, jam_buka = ?, jam_tutup = ?, foto_uri = ?
     WHERE id = ?`,
    [input.nama_tempat, input.alamat, input.jam_buka, input.jam_tutup, input.foto_uri, id]
  );
}

export function deletePlace(id: number): { deletedPhotoUri: string | null } {
  const place = getPlaceById(id);
  if (!place) throw new Error('Tempat tidak ditemukan.');

  const usage = db.getFirstSync<{ count: number }>(
    'SELECT COUNT(*) as count FROM laundry_orders WHERE place_id = ?',
    [id]
  );
  if ((usage?.count ?? 0) > 0) {
    throw new Error('Tempat ini masih punya riwayat order, tidak bisa dihapus.');
  }

  db.runSync('DELETE FROM laundry_places WHERE id = ?', [id]);
  return { deletedPhotoUri: place.foto_uri };
}

export function searchPlaces(query: string): Place[] {
  return db.getAllSync<Place>(
    'SELECT * FROM laundry_places WHERE nama_tempat LIKE ? ORDER BY nama_tempat',
    [`%${query}%`]
  );
}
```

- [ ] **Step 2: Verify it compiles**

```bash
npx tsc --noEmit
```

- [ ] **Step 3: Commit**

```bash
git add db/places.ts
git commit -m "feat: add places CRUD module"
```

---

### Task 5: Wardrobe CRUD module

**Files:**
- Create: `db/wardrobe.ts`

**Interfaces:**
- Consumes: `db` from `db/client.ts`.
- Produces: `WardrobeItem` type (includes joined `nama_kategori`), `getAllWardrobe(): WardrobeItem[]`, `searchWardrobe(query: string): WardrobeItem[]`, `getWardrobeById(id): WardrobeItem | null`, `createWardrobeItem(input): WardrobeItem`, `updateWardrobeItem(id, input): void`, `deleteWardrobeItem(id): { deletedPhotoUri: string | null }` (photo is only safe to delete if no `laundry_items` row still references this wardrobe entry — see Global Constraints).

- [ ] **Step 1: Write the module**

```typescript
// db/wardrobe.ts
import { db } from './client';

export interface WardrobeItem {
  id: number;
  nama_baju: string;
  category_id: number;
  nama_kategori: string;
  foto_uri: string | null;
  created_at: string;
}

export interface WardrobeInput {
  nama_baju: string;
  category_id: number;
  foto_uri: string | null;
}

const SELECT = `
  SELECT w.*, c.nama_kategori as nama_kategori
  FROM laundry_wardrobe w
  JOIN laundry_categories c ON c.id = w.category_id
`;

export function getAllWardrobe(): WardrobeItem[] {
  return db.getAllSync<WardrobeItem>(`${SELECT} ORDER BY w.nama_baju`);
}

export function searchWardrobe(query: string): WardrobeItem[] {
  return db.getAllSync<WardrobeItem>(
    `${SELECT} WHERE w.nama_baju LIKE ? ORDER BY w.nama_baju`,
    [`%${query}%`]
  );
}

export function getWardrobeById(id: number): WardrobeItem | null {
  return db.getFirstSync<WardrobeItem>(`${SELECT} WHERE w.id = ?`, [id]);
}

export function createWardrobeItem(input: WardrobeInput): WardrobeItem {
  const created_at = new Date().toISOString();
  const result = db.runSync(
    'INSERT INTO laundry_wardrobe (nama_baju, category_id, foto_uri, created_at) VALUES (?, ?, ?, ?)',
    [input.nama_baju, input.category_id, input.foto_uri, created_at]
  );
  const created = getWardrobeById(result.lastInsertRowId);
  if (!created) throw new Error('Gagal membuat baju baru.');
  return created;
}

export function updateWardrobeItem(id: number, input: WardrobeInput): void {
  db.runSync(
    'UPDATE laundry_wardrobe SET nama_baju = ?, category_id = ?, foto_uri = ? WHERE id = ?',
    [input.nama_baju, input.category_id, input.foto_uri, id]
  );
}

export function deleteWardrobeItem(id: number): { deletedPhotoUri: string | null } {
  const item = getWardrobeById(id);
  if (!item) throw new Error('Baju tidak ditemukan.');

  const usage = db.getFirstSync<{ count: number }>(
    'SELECT COUNT(*) as count FROM laundry_items WHERE wardrobe_id = ?',
    [id]
  );
  db.runSync('DELETE FROM laundry_wardrobe WHERE id = ?', [id]);

  const stillReferenced = (usage?.count ?? 0) > 0;
  return { deletedPhotoUri: stillReferenced ? null : item.foto_uri };
}
```

- [ ] **Step 2: Verify it compiles**

```bash
npx tsc --noEmit
```

- [ ] **Step 3: Commit**

```bash
git add db/wardrobe.ts
git commit -m "feat: add wardrobe catalog CRUD module"
```

---

### Task 6: Orders CRUD module

**Files:**
- Create: `db/orders.ts`

**Interfaces:**
- Consumes: `db` from `db/client.ts`.
- Produces: `OrderStatus = 'diproses' | 'siap_diambil' | 'sudah_diambil'`, `Order` type (includes joined `nama_tempat`), `getOrderById(id): Order | null`, `queryOrders(filter?: { search?: string; status?: OrderStatus }): Order[]` (Home screen's list/search/filter, all in one), `getOrdersByDateRange(startISO, endISO): Order[]` (Laporan), `getOrdersByPlace(placeId): Order[]` (riwayat tempat), `createOrder(input): Order`, `updateOrder(id, input): void`, `updateOrderStatus(id, status): void`, `setOrderNotificationId(id, notificationId: string | null): void`, `deleteOrder(id): { deletedStrukUri: string | null }` (cascades `laundry_items` at the DB level; never touches item photo files — see Global Constraints).

- [ ] **Step 1: Write the module**

```typescript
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
```

- [ ] **Step 2: Verify it compiles**

```bash
npx tsc --noEmit
```

- [ ] **Step 3: Commit**

```bash
git add db/orders.ts
git commit -m "feat: add orders CRUD module"
```

---

### Task 7: Items CRUD module

**Files:**
- Create: `db/items.ts`

**Interfaces:**
- Consumes: `db` from `db/client.ts`; reads `laundry_wardrobe` rows to build snapshots.
- Produces: `PickupStatus = 'belum_dicek' | 'ada' | 'hilang'`, `OrderItem` type (includes joined `nama_kategori`), `LostItem` type, `getItemsByOrder(orderId): OrderItem[]`, `getItemById(id): OrderItem | null`, `addItemsToOrder(orderId, wardrobeIds: number[]): void` (snapshots nama/kategori/foto from wardrobe at insert time), `updateItem(id, input): void` (edits the snapshot only, never touches `laundry_wardrobe`), `removeItemFromOrder(id): void` (deliberately never deletes a photo file — see Global Constraints), `setPickupResult(orderId, keptItemIds: number[]): void` (kept → `ada`, rest → `hilang`), `getAllLostItems(): LostItem[]`.

- [ ] **Step 1: Write the module**

```typescript
// db/items.ts
import { db } from './client';

export type PickupStatus = 'belum_dicek' | 'ada' | 'hilang';

export interface OrderItem {
  id: number;
  order_id: number;
  wardrobe_id: number | null;
  nama_baju: string;
  category_id: number;
  nama_kategori: string;
  foto_uri: string | null;
  status_pengambilan: PickupStatus;
}

export interface ItemEditInput {
  nama_baju: string;
  category_id: number;
  foto_uri: string | null;
}

export interface LostItem {
  id: number;
  nama_baju: string;
  nama_kategori: string;
  foto_uri: string | null;
  tanggal_mulai: string;
  nama_tempat: string;
}

const SELECT = `
  SELECT i.*, c.nama_kategori as nama_kategori
  FROM laundry_items i
  JOIN laundry_categories c ON c.id = i.category_id
`;

export function getItemsByOrder(orderId: number): OrderItem[] {
  return db.getAllSync<OrderItem>(`${SELECT} WHERE i.order_id = ? ORDER BY i.id`, [orderId]);
}

export function getItemById(id: number): OrderItem | null {
  return db.getFirstSync<OrderItem>(`${SELECT} WHERE i.id = ?`, [id]);
}

export function addItemsToOrder(orderId: number, wardrobeIds: number[]): void {
  for (const wardrobeId of wardrobeIds) {
    const wardrobe = db.getFirstSync<{ nama_baju: string; category_id: number; foto_uri: string | null }>(
      'SELECT nama_baju, category_id, foto_uri FROM laundry_wardrobe WHERE id = ?',
      [wardrobeId]
    );
    if (!wardrobe) continue;
    db.runSync(
      `INSERT INTO laundry_items (order_id, wardrobe_id, nama_baju, category_id, foto_uri, status_pengambilan)
       VALUES (?, ?, ?, ?, ?, 'belum_dicek')`,
      [orderId, wardrobeId, wardrobe.nama_baju, wardrobe.category_id, wardrobe.foto_uri]
    );
  }
}

export function updateItem(id: number, input: ItemEditInput): void {
  db.runSync('UPDATE laundry_items SET nama_baju = ?, category_id = ?, foto_uri = ? WHERE id = ?', [
    input.nama_baju,
    input.category_id,
    input.foto_uri,
    id,
  ]);
}

export function removeItemFromOrder(id: number): void {
  // foto_uri sengaja TIDAK dihapus di sini: path yang sama masih mungkin
  // dipakai laundry_wardrobe atau order lain yang snapshot baju yang sama.
  db.runSync('DELETE FROM laundry_items WHERE id = ?', [id]);
}

export function setPickupResult(orderId: number, keptItemIds: number[]): void {
  const items = getItemsByOrder(orderId);
  for (const item of items) {
    const status: PickupStatus = keptItemIds.includes(item.id) ? 'ada' : 'hilang';
    db.runSync('UPDATE laundry_items SET status_pengambilan = ? WHERE id = ?', [status, item.id]);
  }
}

export function getAllLostItems(): LostItem[] {
  return db.getAllSync<LostItem>(`
    SELECT i.id, i.nama_baju, c.nama_kategori as nama_kategori, i.foto_uri,
           o.tanggal_mulai, p.nama_tempat as nama_tempat
    FROM laundry_items i
    JOIN laundry_categories c ON c.id = i.category_id
    JOIN laundry_orders o ON o.id = i.order_id
    JOIN laundry_places p ON p.id = o.place_id
    WHERE i.status_pengambilan = 'hilang'
    ORDER BY o.tanggal_mulai DESC
  `);
}
```

- [ ] **Step 2: Verify it compiles**

```bash
npx tsc --noEmit
```

- [ ] **Step 3: Commit**

```bash
git add db/items.ts
git commit -m "feat: add order items CRUD module"
```

---

### Task 8: Settings module

**Files:**
- Create: `db/settings.ts`

**Interfaces:**
- Consumes: `db` from `db/client.ts`.
- Produces: `getSetting(key: string): string | null`, `setSetting(key: string, value: string): void`.

- [ ] **Step 1: Write the module**

```typescript
// db/settings.ts
import { db } from './client';

export function getSetting(key: string): string | null {
  const row = db.getFirstSync<{ value: string }>('SELECT value FROM app_settings WHERE key = ?', [key]);
  return row ? row.value : null;
}

export function setSetting(key: string, value: string): void {
  db.runSync(
    `INSERT INTO app_settings (key, value) VALUES (?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
    [key, value]
  );
}
```

- [ ] **Step 2: Verify it compiles**

```bash
npx tsc --noEmit
```

- [ ] **Step 3: Commit**

```bash
git add db/settings.ts
git commit -m "feat: add app_settings key-value module"
```

---

### Task 9: Photos lib

**Files:**
- Create: `lib/photos.ts`

**Interfaces:**
- Consumes: `expo-image-picker`, `expo-file-system`, `react-native` `Alert`.
- Produces: `pickAndSavePhoto(source: 'camera' | 'gallery'): Promise<string | null>`, `deletePhoto(uri: string | null): Promise<void>` (unconditional — callers only pass a URI when it's already confirmed safe to delete, per each `db/*` module's delete function), `promptAndPickPhoto(): Promise<string | null>` (shows a Kamera/Galeri/Batal action sheet, used by every form that has an optional photo field).

- [ ] **Step 1: Write the module**

```typescript
// lib/photos.ts
import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system';
import { Alert } from 'react-native';

const PHOTOS_DIR = FileSystem.documentDirectory + 'photos/';

async function ensurePhotosDir(): Promise<void> {
  const info = await FileSystem.getInfoAsync(PHOTOS_DIR);
  if (!info.exists) {
    await FileSystem.makeDirectoryAsync(PHOTOS_DIR, { intermediates: true });
  }
}

export async function pickAndSavePhoto(source: 'camera' | 'gallery'): Promise<string | null> {
  const permission =
    source === 'camera'
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permission.granted) return null;

  const result =
    source === 'camera'
      ? await ImagePicker.launchCameraAsync({ quality: 0.7 })
      : await ImagePicker.launchImageLibraryAsync({ quality: 0.7 });

  if (result.canceled || !result.assets?.[0]) return null;

  await ensurePhotosDir();
  const ext = result.assets[0].uri.split('.').pop() ?? 'jpg';
  const filename = `${Date.now()}-${Math.round(Math.random() * 1e6)}.${ext}`;
  const dest = PHOTOS_DIR + filename;
  await FileSystem.copyAsync({ from: result.assets[0].uri, to: dest });
  return dest;
}

export async function deletePhoto(uri: string | null): Promise<void> {
  if (!uri) return;
  const info = await FileSystem.getInfoAsync(uri);
  if (info.exists) {
    await FileSystem.deleteAsync(uri, { idempotent: true });
  }
}

export function promptAndPickPhoto(): Promise<string | null> {
  return new Promise((resolve) => {
    Alert.alert('Ambil Foto', 'Pilih sumber foto', [
      { text: 'Kamera', onPress: () => pickAndSavePhoto('camera').then(resolve) },
      { text: 'Galeri', onPress: () => pickAndSavePhoto('gallery').then(resolve) },
      { text: 'Batal', style: 'cancel', onPress: () => resolve(null) },
    ]);
  });
}
```

- [ ] **Step 2: Verify it compiles**

```bash
npx tsc --noEmit
```

- [ ] **Step 3: Commit**

```bash
git add lib/photos.ts
git commit -m "feat: add photo picker/save/delete lib"
```

---

### Task 10: Notifications lib

**Files:**
- Create: `lib/notifications.ts`

**Interfaces:**
- Consumes: `expo-notifications`; `Order` type and `setOrderNotificationId` from `db/orders.ts`.
- Produces: `requestNotificationPermission(): Promise<void>` (called once from Task 13's root layout), `scheduleForOrder(order: Order): Promise<void>` (cancels any existing notification, then schedules a new one for 09:00 on `tanggal_selesai` if that date is in the future and status isn't `sudah_diambil`), `cancelForOrder(order: Order): Promise<void>`.

- [ ] **Step 1: Write the module**

```typescript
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
```

- [ ] **Step 2: Verify it compiles**

```bash
npx tsc --noEmit
```

- [ ] **Step 3: Commit**

```bash
git add lib/notifications.ts
git commit -m "feat: add local notification scheduling lib"
```

---

### Task 11: Periods lib + Jest setup (real unit tests)

**Files:**
- Create: `lib/periods.ts`
- Create: `lib/periods.test.ts`
- Modify: `package.json` (add `jest-expo`, `jest`, `@types/jest`, `test` script, `jest` config block)

**Interfaces:**
- Produces: `PeriodType = 'mingguan' | 'bulanan' | 'tahunan'`, `PeriodBucket { label: string; startISO: string; endISO: string }`, `getPeriodRange(type: PeriodType, ref: Date): { startISO: string; endISO: string }`, `getBuckets(type: PeriodType, ref: Date): PeriodBucket[]` — both used by Task 27's Laporan screen.

This is the one module in the whole app with zero native dependencies (pure `Date` math), so it's the one place Jest can actually exercise the logic without a running app.

- [ ] **Step 1: Install Jest and configure it**

```bash
npx expo install jest-expo jest @types/jest --dev
```

Add to `package.json` (merge into the existing top-level object):

```json
{
  "scripts": {
    "test": "jest"
  },
  "jest": {
    "preset": "jest-expo"
  }
}
```

- [ ] **Step 2: Write the failing tests**

```typescript
// lib/periods.test.ts
import { getPeriodRange, getBuckets } from './periods';

describe('getPeriodRange', () => {
  it('mingguan returns Monday-Sunday of the reference week', () => {
    const ref = new Date(2026, 7, 6); // Thu 6 Aug 2026
    expect(getPeriodRange('mingguan', ref)).toEqual({ startISO: '2026-08-03', endISO: '2026-08-09' });
  });

  it('bulanan returns first-to-last day of the reference month', () => {
    const ref = new Date(2026, 7, 6);
    expect(getPeriodRange('bulanan', ref)).toEqual({ startISO: '2026-08-01', endISO: '2026-08-31' });
  });

  it('tahunan returns Jan 1-Dec 31 of the reference year', () => {
    const ref = new Date(2026, 7, 6);
    expect(getPeriodRange('tahunan', ref)).toEqual({ startISO: '2026-01-01', endISO: '2026-12-31' });
  });
});

describe('getBuckets', () => {
  it('mingguan returns 7 daily buckets', () => {
    const ref = new Date(2026, 7, 6);
    const buckets = getBuckets('mingguan', ref);
    expect(buckets).toHaveLength(7);
    expect(buckets[0]).toEqual({ label: 'Sen', startISO: '2026-08-03', endISO: '2026-08-03' });
    expect(buckets[6]).toEqual({ label: 'Min', startISO: '2026-08-09', endISO: '2026-08-09' });
  });

  it('bulanan returns weekly buckets covering the whole month with no gaps', () => {
    const ref = new Date(2026, 7, 6);
    const buckets = getBuckets('bulanan', ref);
    expect(buckets[0].startISO).toBe('2026-08-01');
    expect(buckets[buckets.length - 1].endISO).toBe('2026-08-31');
  });

  it('tahunan returns 12 monthly buckets', () => {
    const ref = new Date(2026, 7, 6);
    const buckets = getBuckets('tahunan', ref);
    expect(buckets).toHaveLength(12);
    expect(buckets[0]).toEqual({ label: 'Jan', startISO: '2026-01-01', endISO: '2026-01-31' });
    expect(buckets[11]).toEqual({ label: 'Des', startISO: '2026-12-01', endISO: '2026-12-31' });
  });
});
```

- [ ] **Step 3: Run tests to verify they fail**

```bash
npx jest lib/periods.test.ts
```

Expected: FAIL — `Cannot find module './periods'`.

- [ ] **Step 4: Write the implementation**

```typescript
// lib/periods.ts
export type PeriodType = 'mingguan' | 'bulanan' | 'tahunan';

export interface PeriodBucket {
  label: string;
  startISO: string;
  endISO: string;
}

function pad(n: number): string {
  return n.toString().padStart(2, '0');
}

function toISO(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function startOfPeriod(type: PeriodType, ref: Date): Date {
  if (type === 'mingguan') {
    const day = ref.getDay(); // 0 = Sunday
    const diffToMonday = day === 0 ? -6 : 1 - day;
    const start = new Date(ref.getFullYear(), ref.getMonth(), ref.getDate() + diffToMonday);
    return start;
  }
  if (type === 'bulanan') {
    return new Date(ref.getFullYear(), ref.getMonth(), 1);
  }
  return new Date(ref.getFullYear(), 0, 1);
}

function endOfPeriod(type: PeriodType, ref: Date): Date {
  if (type === 'mingguan') {
    const start = startOfPeriod(type, ref);
    return new Date(start.getFullYear(), start.getMonth(), start.getDate() + 6);
  }
  if (type === 'bulanan') {
    return new Date(ref.getFullYear(), ref.getMonth() + 1, 0);
  }
  return new Date(ref.getFullYear(), 11, 31);
}

export function getPeriodRange(type: PeriodType, ref: Date): { startISO: string; endISO: string } {
  return { startISO: toISO(startOfPeriod(type, ref)), endISO: toISO(endOfPeriod(type, ref)) };
}

export function getBuckets(type: PeriodType, ref: Date): PeriodBucket[] {
  const start = startOfPeriod(type, ref);
  const end = endOfPeriod(type, ref);

  if (type === 'mingguan') {
    const days = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
    return days.map((label, i) => {
      const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
      const iso = toISO(d);
      return { label, startISO: iso, endISO: iso };
    });
  }

  if (type === 'bulanan') {
    const buckets: PeriodBucket[] = [];
    let cursorStart = new Date(start);
    let week = 1;
    while (cursorStart <= end) {
      let cursorEnd = new Date(cursorStart.getFullYear(), cursorStart.getMonth(), cursorStart.getDate() + 6);
      if (cursorEnd > end) cursorEnd = new Date(end);
      buckets.push({ label: `Mg ${week}`, startISO: toISO(cursorStart), endISO: toISO(cursorEnd) });
      cursorStart = new Date(cursorStart.getFullYear(), cursorStart.getMonth(), cursorStart.getDate() + 7);
      week++;
    }
    return buckets;
  }

  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  return months.map((label, i) => {
    const monthStart = new Date(ref.getFullYear(), i, 1);
    const monthEnd = new Date(ref.getFullYear(), i + 1, 0);
    return { label, startISO: toISO(monthStart), endISO: toISO(monthEnd) };
  });
}
```

- [ ] **Step 5: Run tests to verify they pass**

```bash
npx jest lib/periods.test.ts
```

Expected: PASS, all 6 tests green.

- [ ] **Step 6: Commit**

```bash
git add package.json lib/periods.ts lib/periods.test.ts
git commit -m "feat: add period bucketing lib with unit tests"
```

---

### Task 12: Export lib

**Files:**
- Create: `lib/export.ts`

**Interfaces:**
- Consumes: `getAllCategories` (`db/categories.ts`), `getAllPlaces` (`db/places.ts`), `getAllWardrobe` (`db/wardrobe.ts`), `queryOrders` + `Order` (`db/orders.ts`), `getItemsByOrder` + `OrderItem` (`db/items.ts`), `getSetting` (`db/settings.ts`), `expo-file-system`, `expo-sharing`.
- Produces: `buildExportData(): ExportData` (pure aggregation, no file I/O — kept separate so it's easy to eyeball/log), `exportAndShare(): Promise<void>` (writes the JSON file and opens the iOS share sheet).

- [ ] **Step 1: Write the module**

```typescript
// lib/export.ts
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { getAllCategories, Category } from '../db/categories';
import { getAllPlaces, Place } from '../db/places';
import { getAllWardrobe, WardrobeItem } from '../db/wardrobe';
import { queryOrders, Order } from '../db/orders';
import { getItemsByOrder, OrderItem } from '../db/items';
import { getSetting } from '../db/settings';

export interface ExportData {
  exported_at: string;
  owner_name: string | null;
  categories: Category[];
  places: Place[];
  wardrobe: WardrobeItem[];
  orders: Array<Order & { items: OrderItem[] }>;
}

export function buildExportData(): ExportData {
  const orders = queryOrders().map((order) => ({
    ...order,
    items: getItemsByOrder(order.id),
  }));
  return {
    exported_at: new Date().toISOString(),
    owner_name: getSetting('owner_name'),
    categories: getAllCategories(),
    places: getAllPlaces(),
    wardrobe: getAllWardrobe(),
    orders,
  };
}

export async function exportAndShare(): Promise<void> {
  const data = buildExportData();
  const path = FileSystem.documentDirectory + `laundry-export-${Date.now()}.json`;
  await FileSystem.writeAsStringAsync(path, JSON.stringify(data, null, 2));

  const available = await Sharing.isAvailableAsync();
  if (!available) throw new Error('Fitur share tidak tersedia di perangkat ini.');

  await Sharing.shareAsync(path, { mimeType: 'application/json' });
}
```

- [ ] **Step 2: Verify it compiles**

```bash
npx tsc --noEmit
```

- [ ] **Step 3: Commit**

```bash
git add lib/export.ts
git commit -m "feat: add JSON export/share lib"
```

---

### Task 13: Root layout — DB init, notification permission, root Stack

**Files:**
- Modify: `app/_layout.tsx`

**Interfaces:**
- Consumes: `initDatabase` (`db/schema.ts`), `requestNotificationPermission` (`lib/notifications.ts`).
- Produces: the root `Stack` navigator that every screen in `app/` renders inside. Runs DB migration and asks for notification permission exactly once, before the first screen paints.

- [ ] **Step 1: Write the root layout**

```tsx
// app/_layout.tsx
import { useEffect, useState } from 'react';
import { Stack } from 'expo-router';
import { View, ActivityIndicator } from 'react-native';
import { initDatabase } from '../db/schema';
import { requestNotificationPermission } from '../lib/notifications';
import { colors } from '../constants/theme';

export default function RootLayout() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    initDatabase();
    requestNotificationPermission().finally(() => setReady(true));
  }, []);

  if (!ready) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background }}>
        <ActivityIndicator color={colors.accent} />
      </View>
    );
  }

  return (
    <Stack screenOptions={{ headerStyle: { backgroundColor: colors.background }, headerShadowVisible: false }}>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
    </Stack>
  );
}
```

- [ ] **Step 2: Verify it compiles and boots**

```bash
npx tsc --noEmit
npx expo start
```

Expected: `tsc` clean. Scan the QR code with Expo Go on your iPhone (see Task 29 for the full first-run instructions) — the app should show a brief spinner then a blank tab screen (Task 14 hasn't built the tab bar content yet, so an empty/default screen is expected here). No red error screen.

- [ ] **Step 3: Commit**

```bash
git add app/_layout.tsx
git commit -m "feat: init DB and request notification permission in root layout"
```

---

### Task 14: Tab layout — 5 tabs with custom center "+" button

**Files:**
- Modify: `app/(tabs)/_layout.tsx`
- Create: `app/(tabs)/kelola-pakaian.tsx` (placeholder, filled in by Task 17)
- Create: `app/(tabs)/tambah.tsx` (placeholder — tab press is intercepted, this screen never actually renders)
- Modify: `app/(tabs)/index.tsx`, `app/(tabs)/laporan.tsx`, `app/(tabs)/pengaturan.tsx` (placeholders, filled in by later tasks)

**Interfaces:**
- Produces: the 5-tab bottom bar (Home · Kelola Pakaian · + Tambah Order · Laporan · Pengaturan). Tab 3 is not a real content screen — its `tabPress` listener calls `preventDefault()` and navigates to `/order/pilih-tempat` instead.

- [ ] **Step 1: Write minimal placeholder screens for tabs not yet built**

```tsx
// app/(tabs)/index.tsx (temporary — Task 15 replaces this)
import { View, Text } from 'react-native';
export default function HomeScreen() {
  return (
    <View style={{ flex: 1 }}>
      <Text>Home</Text>
    </View>
  );
}
```

Do the same (swap the label) for `app/(tabs)/laporan.tsx` ("Laporan"), `app/(tabs)/pengaturan.tsx` ("Pengaturan"), and create `app/(tabs)/kelola-pakaian.tsx` ("Kelola Pakaian"). Create `app/(tabs)/tambah.tsx` with the same trivial content — it's never shown, but expo-router requires a file for every tab route.

- [ ] **Step 2: Write the tab layout**

```tsx
// app/(tabs)/_layout.tsx
import { Tabs, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { View, StyleSheet } from 'react-native';
import { colors } from '../../constants/theme';

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: colors.background },
        headerShadowVisible: false,
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.subtext,
        tabBarStyle: { backgroundColor: colors.card, borderTopColor: colors.border },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          tabBarIcon: ({ color, size }) => <Ionicons name="home-outline" size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="kelola-pakaian"
        options={{
          title: 'Pakaian',
          tabBarIcon: ({ color, size }) => <Ionicons name="shirt-outline" size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="tambah"
        options={{
          title: '',
          tabBarIcon: () => (
            <View style={styles.addButton}>
              <Ionicons name="add" size={28} color="#FFFFFF" />
            </View>
          ),
        }}
        listeners={{
          tabPress: (e) => {
            e.preventDefault();
            router.push('/order/pilih-tempat');
          },
        }}
      />
      <Tabs.Screen
        name="laporan"
        options={{
          title: 'Laporan',
          tabBarIcon: ({ color, size }) => <Ionicons name="bar-chart-outline" size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="pengaturan"
        options={{
          title: 'Pengaturan',
          tabBarIcon: ({ color, size }) => <Ionicons name="settings-outline" size={size} color={color} />,
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  addButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
  },
});
```

- [ ] **Step 3: Verify manually in Expo Go**

```bash
npx expo start
```

Scan the QR with Expo Go. Expected: 5 tabs at the bottom (Home, Pakaian, a raised teal "+" circle in the middle, Laporan, Pengaturan). Tapping Home/Pakaian/Laporan/Pengaturan switches screens showing their placeholder label. Tapping the "+" does nothing yet (it'll navigate once `/order/pilih-tempat` exists in Task 19) but must NOT crash and must NOT visually select that tab.

- [ ] **Step 4: Commit**

```bash
git add app/\(tabs\)
git commit -m "feat: add 5-tab bottom bar with custom add-order button"
```

---

### Task 15: Home screen — order list, search, status filter

**Files:**
- Create: `components/StatusBadge.tsx`
- Create: `components/OrderCard.tsx`
- Create: `components/EmptyState.tsx`
- Modify: `app/(tabs)/index.tsx`

**Interfaces:**
- Consumes: `queryOrders`, `Order`, `OrderStatus` (`db/orders.ts`); `getItemsByOrder` (`db/items.ts`, for item count).
- Produces: `StatusBadge({ status: OrderStatus })`, `OrderCard({ order, itemCount, onPress })`, `EmptyState({ icon, title, subtitle })` — all three are reused by later screens (Detail Order, Riwayat per Tempat, Barang Hilang).

- [ ] **Step 1: Write `StatusBadge`**

```tsx
// components/StatusBadge.tsx
import { View, Text, StyleSheet } from 'react-native';
import { colors, radius, spacing } from '../constants/theme';
import { OrderStatus } from '../db/orders';

const LABELS: Record<OrderStatus, string> = {
  diproses: 'Diproses',
  siap_diambil: 'Siap Diambil',
  sudah_diambil: 'Sudah Diambil',
};

const BADGE_COLORS: Record<OrderStatus, string> = {
  diproses: colors.statusDiproses,
  siap_diambil: colors.statusSiap,
  sudah_diambil: colors.statusSelesai,
};

export function StatusBadge({ status }: { status: OrderStatus }) {
  const color = BADGE_COLORS[status];
  return (
    <View style={[styles.badge, { backgroundColor: `${color}22` }]}>
      <Text style={[styles.text, { color }]}>{LABELS[status]}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: { paddingHorizontal: spacing.sm, paddingVertical: 4, borderRadius: radius.sm, alignSelf: 'flex-start' },
  text: { fontSize: 12, fontWeight: '600' },
});
```

- [ ] **Step 2: Write `EmptyState`**

```tsx
// components/EmptyState.tsx
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing } from '../constants/theme';

export function EmptyState({
  icon,
  title,
  subtitle,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle?: string;
}) {
  return (
    <View style={styles.container}>
      <Ionicons name={icon} size={40} color={colors.subtext} />
      <Text style={styles.title}>{title}</Text>
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', justifyContent: 'center', paddingVertical: spacing.xl * 2, gap: spacing.sm },
  title: { fontSize: 16, fontWeight: '600', color: colors.text },
  subtitle: { fontSize: 13, color: colors.subtext, textAlign: 'center', paddingHorizontal: spacing.xl },
});
```

- [ ] **Step 3: Write `OrderCard`**

```tsx
// components/OrderCard.tsx
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { colors, radius, spacing } from '../constants/theme';
import { Order } from '../db/orders';
import { StatusBadge } from './StatusBadge';

function formatDate(iso: string): string {
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}

export function OrderCard({
  order,
  itemCount,
  onPress,
}: {
  order: Order;
  itemCount: number;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity style={styles.card} onPress={onPress}>
      <View style={styles.headerRow}>
        <Text style={styles.place}>{order.nama_tempat}</Text>
        <StatusBadge status={order.status} />
      </View>
      <Text style={styles.dates}>
        {formatDate(order.tanggal_mulai)}
        {order.tanggal_selesai ? ` – ${formatDate(order.tanggal_selesai)}` : ''}
      </Text>
      <View style={styles.footerRow}>
        <Text style={styles.price}>Rp {order.harga_total.toLocaleString('id-ID')}</Text>
        <Text style={styles.itemCount}>{itemCount} baju</Text>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.md,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  place: { fontSize: 16, fontWeight: '700', color: colors.text },
  dates: { fontSize: 13, color: colors.subtext, marginTop: spacing.xs },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: spacing.sm,
    alignItems: 'center',
  },
  price: { fontSize: 15, fontWeight: '600', color: colors.text },
  itemCount: { fontSize: 13, color: colors.subtext },
});
```

- [ ] **Step 4: Write the Home screen**

```tsx
// app/(tabs)/index.tsx
import { useCallback, useState } from 'react';
import { View, Text, TextInput, FlatList, StyleSheet } from 'react-native';
import { useFocusEffect, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, radius } from '../../constants/theme';
import { queryOrders, Order, OrderStatus } from '../../db/orders';
import { getItemsByOrder } from '../../db/items';
import { OrderCard } from '../../components/OrderCard';
import { EmptyState } from '../../components/EmptyState';

const FILTERS: { label: string; value: OrderStatus | 'semua' }[] = [
  { label: 'Semua', value: 'semua' },
  { label: 'Diproses', value: 'diproses' },
  { label: 'Siap Diambil', value: 'siap_diambil' },
  { label: 'Sudah Diambil', value: 'sudah_diambil' },
];

export default function HomeScreen() {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<OrderStatus | 'semua'>('semua');
  const [orders, setOrders] = useState<Order[]>([]);
  const [counts, setCounts] = useState<Record<number, number>>({});

  const load = useCallback(() => {
    const result = queryOrders({
      search: search.trim() || undefined,
      status: filter === 'semua' ? undefined : filter,
    });
    setOrders(result);
    const nextCounts: Record<number, number> = {};
    for (const order of result) {
      nextCounts[order.id] = getItemsByOrder(order.id).length;
    }
    setCounts(nextCounts);
  }, [search, filter]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  return (
    <View style={styles.container}>
      <View style={styles.searchBox}>
        <Ionicons name="search-outline" size={18} color={colors.subtext} />
        <TextInput
          style={styles.searchInput}
          placeholder="Cari tempat atau nama baju..."
          placeholderTextColor={colors.subtext}
          value={search}
          onChangeText={setSearch}
        />
      </View>

      <FlatList
        horizontal
        data={FILTERS}
        keyExtractor={(f) => f.value}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterRow}
        renderItem={({ item }) => (
          <Text
            onPress={() => setFilter(item.value)}
            style={[styles.filterChip, filter === item.value && styles.filterChipActive]}
          >
            {item.label}
          </Text>
        )}
      />

      <FlatList
        data={orders}
        keyExtractor={(o) => String(o.id)}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <EmptyState
            icon="shirt-outline"
            title="Belum ada laundry"
            subtitle="Tap tombol + di tab bar untuk bikin order baru."
          />
        }
        renderItem={({ item }) => (
          <OrderCard
            order={item}
            itemCount={counts[item.id] ?? 0}
            onPress={() => router.push(`/order/${item.id}`)}
          />
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, paddingHorizontal: spacing.md },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.card,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    marginTop: spacing.md,
  },
  searchInput: { flex: 1, paddingVertical: spacing.sm, color: colors.text },
  filterRow: { gap: spacing.sm, paddingVertical: spacing.md },
  filterChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.lg,
    backgroundColor: colors.card,
    color: colors.subtext,
    fontSize: 13,
    overflow: 'hidden',
  },
  filterChipActive: { backgroundColor: colors.accent, color: '#FFFFFF', fontWeight: '600' },
  list: { paddingBottom: spacing.xl },
});
```

- [ ] **Step 5: Verify manually in Expo Go**

Since there's no data yet (no places/orders exist), expected: Home shows the search bar, filter chips, and the "Belum ada laundry" empty state. No crash. Full data-flow verification happens once Tasks 19–21 let you actually create an order.

- [ ] **Step 6: Commit**

```bash
git add components/StatusBadge.tsx components/OrderCard.tsx components/EmptyState.tsx app/\(tabs\)/index.tsx
git commit -m "feat: build Home screen with search and status filter"
```

---

### Task 16: Kelola Kategori screen + CategoryPicker component

**Files:**
- Create: `components/CategoryPicker.tsx`
- Create: `app/kategori/index.tsx`

**Interfaces:**
- Consumes: `getAllCategories`, `createCategory`, `updateCategory`, `deleteCategory`, `Category` (`db/categories.ts`).
- Produces: `CategoryPicker({ categories, selectedId, onChange, onCategoryCreated })` — a tap-to-open bottom sheet with a list + "+ Tambah kategori baru" row, reused by Task 17's `WardrobeForm`. `app/kategori/index.tsx` is reachable from Pengaturan (wired in Task 28).

- [ ] **Step 1: Write `CategoryPicker`**

```tsx
// components/CategoryPicker.tsx
import { useState } from 'react';
import { View, Text, TouchableOpacity, Modal, FlatList, Alert, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, spacing } from '../constants/theme';
import { Category, createCategory } from '../db/categories';

export function CategoryPicker({
  categories,
  selectedId,
  onChange,
  onCategoryCreated,
}: {
  categories: Category[];
  selectedId: number | null;
  onChange: (id: number) => void;
  onCategoryCreated: (category: Category) => void;
}) {
  const [visible, setVisible] = useState(false);
  const selected = categories.find((c) => c.id === selectedId);

  function handleAddNew() {
    Alert.prompt('Kategori Baru', 'Nama kategori', (text) => {
      const nama = text?.trim();
      if (!nama) return;
      const created = createCategory(nama);
      onCategoryCreated(created);
      onChange(created.id);
      setVisible(false);
    });
  }

  return (
    <>
      <TouchableOpacity style={styles.field} onPress={() => setVisible(true)}>
        <Text style={selected ? styles.value : styles.placeholder}>
          {selected ? selected.nama_kategori : 'Pilih kategori'}
        </Text>
        <Ionicons name="chevron-down-outline" size={18} color={colors.subtext} />
      </TouchableOpacity>
      <Modal visible={visible} animationType="slide" transparent onRequestClose={() => setVisible(false)}>
        <View style={styles.overlay}>
          <View style={styles.sheet}>
            <FlatList
              data={categories}
              keyExtractor={(c) => String(c.id)}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={styles.row}
                  onPress={() => {
                    onChange(item.id);
                    setVisible(false);
                  }}
                >
                  <Text style={styles.rowText}>{item.nama_kategori}</Text>
                  {item.id === selectedId && <Ionicons name="checkmark" size={18} color={colors.accent} />}
                </TouchableOpacity>
              )}
            />
            <TouchableOpacity style={styles.addRow} onPress={handleAddNew}>
              <Ionicons name="add-circle-outline" size={18} color={colors.accent} />
              <Text style={styles.addText}>Tambah kategori baru</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.closeRow} onPress={() => setVisible(false)}>
              <Text style={styles.closeText}>Tutup</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  field: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: radius.sm,
    padding: spacing.md,
  },
  value: { color: colors.text, fontSize: 16 },
  placeholder: { color: colors.subtext, fontSize: 16 },
  overlay: { flex: 1, backgroundColor: '#00000055', justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: colors.card,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    padding: spacing.md,
    maxHeight: '70%',
  },
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: spacing.sm },
  rowText: { fontSize: 16, color: colors.text },
  addRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.sm, gap: spacing.xs },
  addText: { color: colors.accent, fontSize: 15, fontWeight: '600' },
  closeRow: { alignItems: 'center', paddingTop: spacing.sm },
  closeText: { color: colors.subtext },
});
```

- [ ] **Step 2: Write the Kelola Kategori screen**

```tsx
// app/kategori/index.tsx
import { useCallback, useState } from 'react';
import { View, Text, FlatList, TouchableOpacity, Alert, StyleSheet } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, radius } from '../../constants/theme';
import { getAllCategories, createCategory, updateCategory, deleteCategory, Category } from '../../db/categories';

export default function KategoriScreen() {
  const [categories, setCategories] = useState<Category[]>([]);

  const load = useCallback(() => setCategories(getAllCategories()), []);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  function handleAdd() {
    Alert.prompt('Kategori Baru', 'Nama kategori', (text) => {
      const nama = text?.trim();
      if (!nama) return;
      createCategory(nama);
      load();
    });
  }

  function handleEdit(category: Category) {
    Alert.prompt('Ubah Kategori', 'Nama kategori', (text) => {
      const nama = text?.trim();
      if (!nama) return;
      updateCategory(category.id, nama);
      load();
    }, 'plain-text', category.nama_kategori);
  }

  function handleDelete(category: Category) {
    Alert.alert('Hapus Kategori', `Hapus "${category.nama_kategori}"?`, [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Hapus',
        style: 'destructive',
        onPress: () => {
          try {
            deleteCategory(category.id);
            load();
          } catch (err) {
            Alert.alert('Tidak bisa hapus', (err as Error).message);
          }
        },
      },
    ]);
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={categories}
        keyExtractor={(c) => String(c.id)}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <View style={styles.row}>
            <Text style={styles.rowText}>{item.nama_kategori}</Text>
            <View style={styles.actions}>
              <TouchableOpacity onPress={() => handleEdit(item)}>
                <Ionicons name="pencil-outline" size={18} color={colors.subtext} />
              </TouchableOpacity>
              <TouchableOpacity onPress={() => handleDelete(item)}>
                <Ionicons name="trash-outline" size={18} color={colors.danger} />
              </TouchableOpacity>
            </View>
          </View>
        )}
      />
      <TouchableOpacity style={styles.addButton} onPress={handleAdd}>
        <Ionicons name="add" size={20} color="#FFFFFF" />
        <Text style={styles.addButtonText}>Tambah Kategori</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, padding: spacing.md },
  list: { gap: spacing.sm },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  rowText: { fontSize: 16, color: colors.text },
  actions: { flexDirection: 'row', gap: spacing.md },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    backgroundColor: colors.accent,
    borderRadius: radius.md,
    paddingVertical: spacing.md,
    marginTop: spacing.md,
  },
  addButtonText: { color: '#FFFFFF', fontWeight: '600' },
});
```

- [ ] **Step 3: Verify manually in Expo Go**

Navigate to `app/kategori/index.tsx` directly by temporarily changing `app/(tabs)/pengaturan.tsx`'s placeholder text to a link (`router.push('/kategori')`) if Task 28 hasn't run yet — or just wait and verify this screen as part of Task 28's manual check. For now, confirm `npx tsc --noEmit` is clean and the 4 seeded categories (Baju, Celana, Jaket, Lainnya) plus add/edit/delete logic reads correctly by inspection. Full interactive verification happens in Task 28.

- [ ] **Step 4: Commit**

```bash
git add components/CategoryPicker.tsx app/kategori/index.tsx
git commit -m "feat: add Kelola Kategori screen and CategoryPicker component"
```

---

### Task 17: Kelola Pakaian screen + WardrobeForm

**Files:**
- Create: `components/WardrobeForm.tsx`
- Modify: `app/(tabs)/kelola-pakaian.tsx`
- Create: `app/baju/new.tsx`
- Create: `app/baju/[id].tsx`

**Interfaces:**
- Consumes: `getAllWardrobe`, `getWardrobeById`, `createWardrobeItem`, `updateWardrobeItem`, `deleteWardrobeItem`, `WardrobeItem`, `WardrobeInput` (`db/wardrobe.ts`); `getAllCategories` (`db/categories.ts`); `promptAndPickPhoto`, `deletePhoto` (`lib/photos.ts`); `CategoryPicker` (Task 16).
- Produces: `WardrobeForm({ initial?, onSubmit })` — shared by `baju/new.tsx` and `baju/[id].tsx`.

- [ ] **Step 1: Write `WardrobeForm`**

```tsx
// components/WardrobeForm.tsx
import { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, Image, StyleSheet, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, spacing } from '../constants/theme';
import { Category, getAllCategories, createCategory } from '../db/categories';
import { WardrobeInput } from '../db/wardrobe';
import { promptAndPickPhoto } from '../lib/photos';
import { CategoryPicker } from './CategoryPicker';

export function WardrobeForm({
  initial,
  onSubmit,
  submitLabel,
}: {
  initial?: WardrobeInput;
  onSubmit: (input: WardrobeInput) => void;
  submitLabel: string;
}) {
  const [categories, setCategories] = useState<Category[]>(() => getAllCategories());
  const [nama, setNama] = useState(initial?.nama_baju ?? '');
  const [categoryId, setCategoryId] = useState<number | null>(initial?.category_id ?? categories[0]?.id ?? null);
  const [fotoUri, setFotoUri] = useState<string | null>(initial?.foto_uri ?? null);

  async function handlePickPhoto() {
    const uri = await promptAndPickPhoto();
    if (uri) setFotoUri(uri);
  }

  function handleSubmit() {
    if (!nama.trim() || !categoryId) return;
    onSubmit({ nama_baju: nama.trim(), category_id: categoryId, foto_uri: fotoUri });
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.label}>Nama Baju</Text>
      <TextInput style={styles.input} value={nama} onChangeText={setNama} placeholder="Kemeja putih kotak-kotak" />

      <Text style={styles.label}>Kategori</Text>
      <CategoryPicker
        categories={categories}
        selectedId={categoryId}
        onChange={setCategoryId}
        onCategoryCreated={(c) => setCategories((prev) => [...prev, c])}
      />

      <Text style={styles.label}>Foto</Text>
      <TouchableOpacity style={styles.photoBox} onPress={handlePickPhoto}>
        {fotoUri ? (
          <Image source={{ uri: fotoUri }} style={styles.photoPreview} />
        ) : (
          <View style={styles.photoPlaceholder}>
            <Ionicons name="camera-outline" size={28} color={colors.subtext} />
            <Text style={styles.photoText}>Tambah foto</Text>
          </View>
        )}
      </TouchableOpacity>

      <TouchableOpacity style={styles.submitButton} onPress={handleSubmit}>
        <Text style={styles.submitText}>{submitLabel}</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: spacing.md, gap: spacing.sm },
  label: { fontSize: 13, color: colors.subtext, marginTop: spacing.sm },
  input: { backgroundColor: colors.card, borderRadius: radius.sm, padding: spacing.md, fontSize: 16, color: colors.text },
  photoBox: { marginTop: spacing.xs },
  photoPreview: { width: '100%', height: 180, borderRadius: radius.md },
  photoPlaceholder: {
    height: 180,
    borderRadius: radius.md,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
  },
  photoText: { color: colors.subtext, fontSize: 13 },
  submitButton: {
    backgroundColor: colors.accent,
    borderRadius: radius.md,
    paddingVertical: spacing.md,
    alignItems: 'center',
    marginTop: spacing.lg,
  },
  submitText: { color: '#FFFFFF', fontWeight: '600', fontSize: 16 },
});
```

- [ ] **Step 2: Write the Kelola Pakaian list screen**

```tsx
// app/(tabs)/kelola-pakaian.tsx
import { useCallback, useState } from 'react';
import { View, Text, FlatList, TouchableOpacity, Image, Alert, StyleSheet } from 'react-native';
import { useFocusEffect, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, radius } from '../../constants/theme';
import { getAllWardrobe, deleteWardrobeItem, WardrobeItem } from '../../db/wardrobe';
import { deletePhoto } from '../../lib/photos';
import { EmptyState } from '../../components/EmptyState';

export default function KelolaPakaianScreen() {
  const [items, setItems] = useState<WardrobeItem[]>([]);

  const load = useCallback(() => setItems(getAllWardrobe()), []);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  function handleDelete(item: WardrobeItem) {
    Alert.alert('Hapus Baju', `Hapus "${item.nama_baju}" dari katalog?`, [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Hapus',
        style: 'destructive',
        onPress: async () => {
          const { deletedPhotoUri } = deleteWardrobeItem(item.id);
          await deletePhoto(deletedPhotoUri);
          load();
        },
      },
    ]);
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={items}
        keyExtractor={(i) => String(i.id)}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <EmptyState icon="shirt-outline" title="Katalog baju kosong" subtitle="Tambah baju pertamamu." />
        }
        renderItem={({ item }) => (
          <TouchableOpacity style={styles.row} onPress={() => router.push(`/baju/${item.id}`)}>
            {item.foto_uri ? (
              <Image source={{ uri: item.foto_uri }} style={styles.thumb} />
            ) : (
              <View style={[styles.thumb, styles.thumbPlaceholder]}>
                <Ionicons name="shirt-outline" size={20} color={colors.subtext} />
              </View>
            )}
            <View style={styles.info}>
              <Text style={styles.nama}>{item.nama_baju}</Text>
              <Text style={styles.kategori}>{item.nama_kategori}</Text>
            </View>
            <TouchableOpacity onPress={() => handleDelete(item)}>
              <Ionicons name="trash-outline" size={18} color={colors.danger} />
            </TouchableOpacity>
          </TouchableOpacity>
        )}
      />
      <TouchableOpacity style={styles.addButton} onPress={() => router.push('/baju/new')}>
        <Ionicons name="add" size={20} color="#FFFFFF" />
        <Text style={styles.addButtonText}>Tambah Baju</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, padding: spacing.md },
  list: { gap: spacing.sm },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.card,
    borderRadius: radius.md,
    padding: spacing.sm,
  },
  thumb: { width: 48, height: 48, borderRadius: radius.sm },
  thumbPlaceholder: { alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background },
  info: { flex: 1 },
  nama: { fontSize: 15, fontWeight: '600', color: colors.text },
  kategori: { fontSize: 12, color: colors.subtext },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    backgroundColor: colors.accent,
    borderRadius: radius.md,
    paddingVertical: spacing.md,
    marginTop: spacing.md,
  },
  addButtonText: { color: '#FFFFFF', fontWeight: '600' },
});
```

- [ ] **Step 3: Write the add/edit wardrobe screens**

```tsx
// app/baju/new.tsx
import { router } from 'expo-router';
import { createWardrobeItem } from '../../db/wardrobe';
import { WardrobeForm } from '../../components/WardrobeForm';

export default function NewBajuScreen() {
  return (
    <WardrobeForm
      submitLabel="Simpan Baju"
      onSubmit={(input) => {
        createWardrobeItem(input);
        router.back();
      }}
    />
  );
}
```

```tsx
// app/baju/[id].tsx
import { useLocalSearchParams, router } from 'expo-router';
import { getWardrobeById, updateWardrobeItem } from '../../db/wardrobe';
import { WardrobeForm } from '../../components/WardrobeForm';

export default function EditBajuScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const item = getWardrobeById(Number(id));
  if (!item) return null;

  return (
    <WardrobeForm
      initial={{ nama_baju: item.nama_baju, category_id: item.category_id, foto_uri: item.foto_uri }}
      submitLabel="Simpan Perubahan"
      onSubmit={(input) => {
        updateWardrobeItem(item.id, input);
        router.back();
      }}
    />
  );
}
```

- [ ] **Step 4: Verify manually in Expo Go**

Open the Pakaian tab → empty state shown. Tap "Tambah Baju" → fill nama, pick a category (including creating a brand-new category via "+ Tambah kategori baru"), attach a photo from camera or gallery, save → back on the list, the new item shows with thumbnail. Tap it → edit screen pre-filled correctly, change the name, save → list reflects the change. Delete it → confirm dialog → removed from list and file deleted (list shrinks to empty state again).

- [ ] **Step 5: Commit**

```bash
git add components/WardrobeForm.tsx app/\(tabs\)/kelola-pakaian.tsx app/baju
git commit -m "feat: build Kelola Pakaian screen with add/edit/delete"
```

---

### Task 18: Kelola Tempat screen + PlaceForm

**Files:**
- Create: `components/PlaceForm.tsx`
- Create: `app/tempat/index.tsx`
- Create: `app/tempat/new.tsx`
- Create: `app/tempat/[id].tsx`

**Interfaces:**
- Consumes: `getAllPlaces`, `getPlaceById`, `createPlace`, `updatePlace`, `deletePlace`, `Place`, `PlaceInput` (`db/places.ts`); `promptAndPickPhoto`, `deletePhoto` (`lib/photos.ts`).
- Produces: `PlaceForm({ initial?, onSubmit, submitLabel })` — reused by `tempat/new.tsx`, `tempat/[id].tsx`, and Task 19's quick-add modal in `order/pilih-tempat.tsx`.

- [ ] **Step 1: Write `PlaceForm`**

```tsx
// components/PlaceForm.tsx
import { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, Image, StyleSheet, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, spacing } from '../constants/theme';
import { PlaceInput } from '../db/places';
import { promptAndPickPhoto } from '../lib/photos';

export function PlaceForm({
  initial,
  onSubmit,
  submitLabel,
}: {
  initial?: PlaceInput;
  onSubmit: (input: PlaceInput) => void;
  submitLabel: string;
}) {
  const [nama, setNama] = useState(initial?.nama_tempat ?? '');
  const [alamat, setAlamat] = useState(initial?.alamat ?? '');
  const [jamBuka, setJamBuka] = useState(initial?.jam_buka ?? '');
  const [jamTutup, setJamTutup] = useState(initial?.jam_tutup ?? '');
  const [fotoUri, setFotoUri] = useState<string | null>(initial?.foto_uri ?? null);

  async function handlePickPhoto() {
    const uri = await promptAndPickPhoto();
    if (uri) setFotoUri(uri);
  }

  function handleSubmit() {
    if (!nama.trim()) return;
    onSubmit({
      nama_tempat: nama.trim(),
      alamat: alamat.trim() || null,
      jam_buka: jamBuka.trim() || null,
      jam_tutup: jamTutup.trim() || null,
      foto_uri: fotoUri,
    });
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.label}>Nama Tempat</Text>
      <TextInput style={styles.input} value={nama} onChangeText={setNama} placeholder="MCR Laundry" />

      <Text style={styles.label}>Alamat (opsional)</Text>
      <TextInput style={styles.input} value={alamat} onChangeText={setAlamat} placeholder="Jl. Contoh No. 1" />

      <View style={styles.row}>
        <View style={styles.half}>
          <Text style={styles.label}>Jam Buka</Text>
          <TextInput style={styles.input} value={jamBuka} onChangeText={setJamBuka} placeholder="08:00" />
        </View>
        <View style={styles.half}>
          <Text style={styles.label}>Jam Tutup</Text>
          <TextInput style={styles.input} value={jamTutup} onChangeText={setJamTutup} placeholder="20:00" />
        </View>
      </View>

      <Text style={styles.label}>Foto (opsional)</Text>
      <TouchableOpacity style={styles.photoBox} onPress={handlePickPhoto}>
        {fotoUri ? (
          <Image source={{ uri: fotoUri }} style={styles.photoPreview} />
        ) : (
          <View style={styles.photoPlaceholder}>
            <Ionicons name="camera-outline" size={28} color={colors.subtext} />
            <Text style={styles.photoText}>Tambah foto</Text>
          </View>
        )}
      </TouchableOpacity>

      <TouchableOpacity style={styles.submitButton} onPress={handleSubmit}>
        <Text style={styles.submitText}>{submitLabel}</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: spacing.md, gap: spacing.sm },
  label: { fontSize: 13, color: colors.subtext, marginTop: spacing.sm },
  input: { backgroundColor: colors.card, borderRadius: radius.sm, padding: spacing.md, fontSize: 16, color: colors.text },
  row: { flexDirection: 'row', gap: spacing.sm },
  half: { flex: 1 },
  photoBox: { marginTop: spacing.xs },
  photoPreview: { width: '100%', height: 160, borderRadius: radius.md },
  photoPlaceholder: {
    height: 160,
    borderRadius: radius.md,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
  },
  photoText: { color: colors.subtext, fontSize: 13 },
  submitButton: {
    backgroundColor: colors.accent,
    borderRadius: radius.md,
    paddingVertical: spacing.md,
    alignItems: 'center',
    marginTop: spacing.lg,
  },
  submitText: { color: '#FFFFFF', fontWeight: '600', fontSize: 16 },
});
```

- [ ] **Step 2: Write the Kelola Tempat list screen**

```tsx
// app/tempat/index.tsx
import { useCallback, useState } from 'react';
import { View, Text, FlatList, TouchableOpacity, Alert, StyleSheet } from 'react-native';
import { useFocusEffect, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, radius } from '../../constants/theme';
import { getAllPlaces, deletePlace, Place } from '../../db/places';
import { deletePhoto } from '../../lib/photos';
import { EmptyState } from '../../components/EmptyState';

export default function TempatScreen() {
  const [places, setPlaces] = useState<Place[]>([]);

  const load = useCallback(() => setPlaces(getAllPlaces()), []);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  function handleDelete(place: Place) {
    Alert.alert('Hapus Tempat', `Hapus "${place.nama_tempat}"?`, [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Hapus',
        style: 'destructive',
        onPress: async () => {
          try {
            const { deletedPhotoUri } = deletePlace(place.id);
            await deletePhoto(deletedPhotoUri);
            load();
          } catch (err) {
            Alert.alert('Tidak bisa hapus', (err as Error).message);
          }
        },
      },
    ]);
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={places}
        keyExtractor={(p) => String(p.id)}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <EmptyState icon="storefront-outline" title="Belum ada tempat laundry" />
        }
        renderItem={({ item }) => (
          <TouchableOpacity style={styles.row} onPress={() => router.push(`/tempat/${item.id}/riwayat`)}>
            <View style={styles.info}>
              <Text style={styles.nama}>{item.nama_tempat}</Text>
              {item.alamat ? <Text style={styles.alamat}>{item.alamat}</Text> : null}
            </View>
            <TouchableOpacity onPress={() => router.push(`/tempat/${item.id}`)} style={styles.actionBtn}>
              <Ionicons name="pencil-outline" size={18} color={colors.subtext} />
            </TouchableOpacity>
            <TouchableOpacity onPress={() => handleDelete(item)} style={styles.actionBtn}>
              <Ionicons name="trash-outline" size={18} color={colors.danger} />
            </TouchableOpacity>
          </TouchableOpacity>
        )}
      />
      <TouchableOpacity style={styles.addButton} onPress={() => router.push('/tempat/new')}>
        <Ionicons name="add" size={20} color="#FFFFFF" />
        <Text style={styles.addButtonText}>Tambah Tempat</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, padding: spacing.md },
  list: { gap: spacing.sm },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  info: { flex: 1 },
  nama: { fontSize: 15, fontWeight: '600', color: colors.text },
  alamat: { fontSize: 12, color: colors.subtext, marginTop: 2 },
  actionBtn: { paddingHorizontal: spacing.sm },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    backgroundColor: colors.accent,
    borderRadius: radius.md,
    paddingVertical: spacing.md,
    marginTop: spacing.md,
  },
  addButtonText: { color: '#FFFFFF', fontWeight: '600' },
});
```

- [ ] **Step 3: Write add/edit place screens**

```tsx
// app/tempat/new.tsx
import { router } from 'expo-router';
import { createPlace } from '../../db/places';
import { PlaceForm } from '../../components/PlaceForm';

export default function NewTempatScreen() {
  return (
    <PlaceForm
      submitLabel="Simpan Tempat"
      onSubmit={(input) => {
        createPlace(input);
        router.back();
      }}
    />
  );
}
```

```tsx
// app/tempat/[id].tsx
import { useLocalSearchParams, router } from 'expo-router';
import { getPlaceById, updatePlace } from '../../db/places';
import { PlaceForm } from '../../components/PlaceForm';

export default function EditTempatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const place = getPlaceById(Number(id));
  if (!place) return null;

  return (
    <PlaceForm
      initial={{
        nama_tempat: place.nama_tempat,
        alamat: place.alamat,
        jam_buka: place.jam_buka,
        jam_tutup: place.jam_tutup,
        foto_uri: place.foto_uri,
      }}
      submitLabel="Simpan Perubahan"
      onSubmit={(input) => {
        updatePlace(place.id, input);
        router.back();
      }}
    />
  );
}
```

- [ ] **Step 4: Verify manually in Expo Go**

`npx tsc --noEmit` clean. Interactive verification (list, add, edit, delete-blocked-when-referenced) happens together with Task 19 once orders can reference a place — for now confirm add/edit/delete work on a place with zero orders.

- [ ] **Step 5: Commit**

```bash
git add components/PlaceForm.tsx app/tempat/index.tsx app/tempat/new.tsx app/tempat/\[id\].tsx
git commit -m "feat: build Kelola Tempat screen with add/edit/delete"
```

---

### Task 19: Pilih Tempat screen (order-creation entry point)

**Files:**
- Create: `app/order/pilih-tempat.tsx`

**Interfaces:**
- Consumes: `searchPlaces`, `getAllPlaces`, `createPlace`, `Place` (`db/places.ts`); `PlaceForm` (Task 18).
- Produces: the screen the tab bar's "+" button navigates to — search/pick an existing place, or quick-add a new one, then continues to `/order/new?placeId=<id>`.

- [ ] **Step 1: Write the screen**

```tsx
// app/order/pilih-tempat.tsx
import { useState } from 'react';
import { View, Text, TextInput, FlatList, TouchableOpacity, Modal, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, radius } from '../../constants/theme';
import { getAllPlaces, searchPlaces, createPlace, Place } from '../../db/places';
import { PlaceForm } from '../../components/PlaceForm';
import { EmptyState } from '../../components/EmptyState';

export default function PilihTempatScreen() {
  const [search, setSearch] = useState('');
  const [places, setPlaces] = useState<Place[]>(() => getAllPlaces());
  const [showAdd, setShowAdd] = useState(false);

  function handleSearch(text: string) {
    setSearch(text);
    setPlaces(text.trim() ? searchPlaces(text.trim()) : getAllPlaces());
  }

  function selectPlace(place: Place) {
    router.push(`/order/new?placeId=${place.id}`);
  }

  return (
    <View style={styles.container}>
      <View style={styles.searchBox}>
        <Ionicons name="search-outline" size={18} color={colors.subtext} />
        <TextInput
          style={styles.searchInput}
          placeholder="Cari tempat laundry..."
          placeholderTextColor={colors.subtext}
          value={search}
          onChangeText={handleSearch}
        />
      </View>

      <FlatList
        data={places}
        keyExtractor={(p) => String(p.id)}
        contentContainerStyle={styles.list}
        ListEmptyComponent={<EmptyState icon="storefront-outline" title="Tempat tidak ditemukan" />}
        renderItem={({ item }) => (
          <TouchableOpacity style={styles.row} onPress={() => selectPlace(item)}>
            <Text style={styles.nama}>{item.nama_tempat}</Text>
            {item.alamat ? <Text style={styles.alamat}>{item.alamat}</Text> : null}
          </TouchableOpacity>
        )}
      />

      <TouchableOpacity style={styles.addButton} onPress={() => setShowAdd(true)}>
        <Ionicons name="add" size={20} color="#FFFFFF" />
        <Text style={styles.addButtonText}>Tambah Tempat Baru</Text>
      </TouchableOpacity>

      <Modal visible={showAdd} animationType="slide" onRequestClose={() => setShowAdd(false)}>
        <View style={styles.modalHeader}>
          <Text style={styles.modalTitle}>Tempat Baru</Text>
          <TouchableOpacity onPress={() => setShowAdd(false)}>
            <Ionicons name="close" size={24} color={colors.text} />
          </TouchableOpacity>
        </View>
        <PlaceForm
          submitLabel="Simpan & Lanjutkan"
          onSubmit={(input) => {
            const created = createPlace(input);
            setShowAdd(false);
            router.push(`/order/new?placeId=${created.id}`);
          }}
        />
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, padding: spacing.md },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.card,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    marginBottom: spacing.md,
  },
  searchInput: { flex: 1, paddingVertical: spacing.sm, color: colors.text },
  list: { gap: spacing.sm },
  row: { backgroundColor: colors.card, borderRadius: radius.md, padding: spacing.md },
  nama: { fontSize: 15, fontWeight: '600', color: colors.text },
  alamat: { fontSize: 12, color: colors.subtext, marginTop: 2 },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    backgroundColor: colors.accent,
    borderRadius: radius.md,
    paddingVertical: spacing.md,
    marginTop: spacing.md,
  },
  addButtonText: { color: '#FFFFFF', fontWeight: '600' },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.md,
  },
  modalTitle: { fontSize: 18, fontWeight: '700', color: colors.text },
});
```

- [ ] **Step 2: Verify manually in Expo Go**

Tap the "+" tab. Expected: this search/list screen opens (no longer a no-op). Search filters the list live. "Tambah Tempat Baru" opens a modal form; submitting it creates the place and navigates toward `/order/new?placeId=...` (Task 20 builds that screen next — expect a blank/error screen there until Task 20 lands, that's fine for now). Tapping an existing place does the same navigation.

- [ ] **Step 3: Commit**

```bash
git add app/order/pilih-tempat.tsx
git commit -m "feat: build Pilih Tempat screen as order-creation entry point"
```

---

### Task 20: Order form (create + edit)

**Files:**
- Create: `components/OrderForm.tsx`
- Create: `app/order/new.tsx`
- Create: `app/order/[id]/edit.tsx`

**Interfaces:**
- Consumes: `createOrder`, `updateOrder`, `getOrderById`, `OrderInput` (`db/orders.ts`); `scheduleForOrder` (`lib/notifications.ts`); `promptAndPickPhoto` (`lib/photos.ts`); `@react-native-community/datetimepicker`.
- Produces: `OrderForm({ placeId, initial?, onSubmit, submitLabel })`. Place is fixed at creation time — editing an order never changes `place_id` (per design doc).

- [ ] **Step 1: Write `OrderForm`**

```tsx
// components/OrderForm.tsx
import { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, Image, StyleSheet, ScrollView, Platform } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, spacing } from '../constants/theme';
import { promptAndPickPhoto } from '../lib/photos';

export interface OrderFormValues {
  tanggal_mulai: string;
  tanggal_selesai: string | null;
  harga_total: number;
  catatan: string | null;
  foto_struk_uri: string | null;
}

function toISO(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function fromISO(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function OrderForm({
  initial,
  onSubmit,
  submitLabel,
}: {
  initial?: OrderFormValues;
  onSubmit: (values: OrderFormValues) => void;
  submitLabel: string;
}) {
  const [mulai, setMulai] = useState(initial ? fromISO(initial.tanggal_mulai) : new Date());
  const [selesai, setSelesai] = useState<Date | null>(initial?.tanggal_selesai ? fromISO(initial.tanggal_selesai) : null);
  const [showMulaiPicker, setShowMulaiPicker] = useState(false);
  const [showSelesaiPicker, setShowSelesaiPicker] = useState(false);
  const [harga, setHarga] = useState(initial ? String(initial.harga_total) : '');
  const [catatan, setCatatan] = useState(initial?.catatan ?? '');
  const [strukUri, setStrukUri] = useState<string | null>(initial?.foto_struk_uri ?? null);

  async function handlePickStruk() {
    const uri = await promptAndPickPhoto();
    if (uri) setStrukUri(uri);
  }

  function handleSubmit() {
    onSubmit({
      tanggal_mulai: toISO(mulai),
      tanggal_selesai: selesai ? toISO(selesai) : null,
      harga_total: Number(harga) || 0,
      catatan: catatan.trim() || null,
      foto_struk_uri: strukUri,
    });
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.label}>Tanggal Mulai</Text>
      <TouchableOpacity style={styles.dateField} onPress={() => setShowMulaiPicker(true)}>
        <Text style={styles.dateText}>{toISO(mulai)}</Text>
      </TouchableOpacity>
      {showMulaiPicker && (
        <DateTimePicker
          value={mulai}
          mode="date"
          display={Platform.OS === 'ios' ? 'inline' : 'default'}
          onChange={(_, date) => {
            setShowMulaiPicker(Platform.OS === 'ios');
            if (date) setMulai(date);
          }}
        />
      )}

      <Text style={styles.label}>Tanggal Selesai (estimasi)</Text>
      <TouchableOpacity style={styles.dateField} onPress={() => setShowSelesaiPicker(true)}>
        <Text style={styles.dateText}>{selesai ? toISO(selesai) : 'Belum ditentukan'}</Text>
      </TouchableOpacity>
      {selesai && (
        <TouchableOpacity onPress={() => setSelesai(null)}>
          <Text style={styles.clearText}>Hapus tanggal selesai</Text>
        </TouchableOpacity>
      )}
      {showSelesaiPicker && (
        <DateTimePicker
          value={selesai ?? new Date()}
          mode="date"
          display={Platform.OS === 'ios' ? 'inline' : 'default'}
          onChange={(_, date) => {
            setShowSelesaiPicker(Platform.OS === 'ios');
            if (date) setSelesai(date);
          }}
        />
      )}

      <Text style={styles.label}>Harga Total</Text>
      <TextInput style={styles.input} value={harga} onChangeText={setHarga} keyboardType="numeric" placeholder="0" />

      <Text style={styles.label}>Catatan (opsional)</Text>
      <TextInput
        style={[styles.input, styles.multiline]}
        value={catatan}
        onChangeText={setCatatan}
        multiline
        placeholder="Catatan tambahan..."
      />

      <Text style={styles.label}>Foto Struk (opsional)</Text>
      <TouchableOpacity style={styles.photoBox} onPress={handlePickStruk}>
        {strukUri ? (
          <Image source={{ uri: strukUri }} style={styles.photoPreview} />
        ) : (
          <View style={styles.photoPlaceholder}>
            <Ionicons name="receipt-outline" size={28} color={colors.subtext} />
            <Text style={styles.photoText}>Tambah foto struk</Text>
          </View>
        )}
      </TouchableOpacity>

      <TouchableOpacity style={styles.submitButton} onPress={handleSubmit}>
        <Text style={styles.submitText}>{submitLabel}</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: spacing.md, gap: spacing.sm },
  label: { fontSize: 13, color: colors.subtext, marginTop: spacing.sm },
  input: { backgroundColor: colors.card, borderRadius: radius.sm, padding: spacing.md, fontSize: 16, color: colors.text },
  multiline: { minHeight: 80, textAlignVertical: 'top' },
  dateField: { backgroundColor: colors.card, borderRadius: radius.sm, padding: spacing.md },
  dateText: { fontSize: 16, color: colors.text },
  clearText: { color: colors.danger, fontSize: 13, marginTop: spacing.xs },
  photoBox: { marginTop: spacing.xs },
  photoPreview: { width: '100%', height: 160, borderRadius: radius.md },
  photoPlaceholder: {
    height: 160,
    borderRadius: radius.md,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
  },
  photoText: { color: colors.subtext, fontSize: 13 },
  submitButton: {
    backgroundColor: colors.accent,
    borderRadius: radius.md,
    paddingVertical: spacing.md,
    alignItems: 'center',
    marginTop: spacing.lg,
  },
  submitText: { color: '#FFFFFF', fontWeight: '600', fontSize: 16 },
});
```

- [ ] **Step 2: Write the create screen**

```tsx
// app/order/new.tsx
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
```

- [ ] **Step 3: Write the edit screen**

```tsx
// app/order/[id]/edit.tsx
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
      initial={{
        tanggal_mulai: order.tanggal_mulai,
        tanggal_selesai: order.tanggal_selesai,
        harga_total: order.harga_total,
        catatan: order.catatan,
        foto_struk_uri: order.foto_struk_uri,
      }}
      submitLabel="Simpan Perubahan"
      onSubmit={async (values) => {
        updateOrder(order.id, { place_id: order.place_id, ...values });
        const updated = getOrderById(order.id)!;
        await scheduleForOrder(updated);
        router.back();
      }}
    />
  );
}
```

- [ ] **Step 4: Verify manually in Expo Go**

From Pilih Tempat, select/create a place → order form opens. Fill tanggal mulai (date picker appears inline), leave tanggal selesai empty first (should show "Belum ditentukan"), set harga, add a struk photo, submit → navigates to `/order/[id]` (Task 21 builds that screen — expect a placeholder/blank there until then, no crash). Then go back, open the order via Home once Task 21 exists, tap Edit, change tanggal_selesai, save — confirm no crash and values persist (full check happens after Task 21).

- [ ] **Step 5: Commit**

```bash
git add components/OrderForm.tsx app/order/new.tsx app/order/\[id\]/edit.tsx
git commit -m "feat: build order create/edit form with notification scheduling"
```

---

### Task 21: Detail Order screen

**Files:**
- Create: `app/order/[id].tsx`

**Interfaces:**
- Consumes: `getOrderById`, `updateOrderStatus`, `deleteOrder`, `Order` (`db/orders.ts`); `getItemsByOrder`, `removeItemFromOrder`, `OrderItem` (`db/items.ts`); `cancelForOrder` (`lib/notifications.ts`); `deletePhoto` (`lib/photos.ts`); `StatusBadge` (Task 15).
- Produces: the main order management screen — status progression buttons, item list with per-item hilang badge, edit/delete order, links to Pilih Baju (Task 23) and Edit Item (Task 24). Diproses → Siap Diambil is a plain status update; Siap Diambil → Sudah Diambil opens Task 22's checklist modal (this task renders the button but defers the actual transition to Task 22 — for now wire the button to a `checklistVisible` state flag that Task 22 consumes).

- [ ] **Step 1: Write the screen**

```tsx
// app/order/[id].tsx
import { useCallback, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Image, Alert, StyleSheet } from 'react-native';
import { useFocusEffect, useLocalSearchParams, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, spacing } from '../../constants/theme';
import { getOrderById, updateOrderStatus, deleteOrder, Order } from '../../db/orders';
import { getItemsByOrder, removeItemFromOrder, OrderItem } from '../../db/items';
import { cancelForOrder } from '../../lib/notifications';
import { deletePhoto } from '../../lib/photos';
import { StatusBadge } from '../../components/StatusBadge';
import { PickupChecklistModal } from '../../components/PickupChecklistModal';

export default function DetailOrderScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const orderId = Number(id);
  const [order, setOrder] = useState<Order | null>(null);
  const [items, setItems] = useState<OrderItem[]>([]);
  const [checklistVisible, setChecklistVisible] = useState(false);

  const load = useCallback(() => {
    setOrder(getOrderById(orderId));
    setItems(getItemsByOrder(orderId));
  }, [orderId]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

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
      { text: 'Keluarkan', style: 'destructive', onPress: () => { removeItemFromOrder(item.id); load(); } },
    ]);
  }

  function handleDeleteOrder() {
    Alert.alert('Hapus Order', 'Hapus order ini beserta seluruh baju di dalamnya?', [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Hapus',
        style: 'destructive',
        onPress: async () => {
          await cancelForOrder(order!);
          const { deletedStrukUri } = deleteOrder(order!.id);
          await deletePhoto(deletedStrukUri);
          router.replace('/');
        },
      },
    ]);
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.card}>
        <View style={styles.headerRow}>
          <Text style={styles.place}>{order.nama_tempat}</Text>
          <StatusBadge status={order.status} />
        </View>
        <Text style={styles.meta}>Mulai: {order.tanggal_mulai}</Text>
        {order.tanggal_selesai ? <Text style={styles.meta}>Estimasi selesai: {order.tanggal_selesai}</Text> : null}
        <Text style={styles.meta}>Harga: Rp {order.harga_total.toLocaleString('id-ID')}</Text>
        {order.catatan ? <Text style={styles.meta}>Catatan: {order.catatan}</Text> : null}
        {order.foto_struk_uri ? <Image source={{ uri: order.foto_struk_uri }} style={styles.struk} /> : null}

        <View style={styles.actionsRow}>
          <TouchableOpacity style={styles.editBtn} onPress={() => router.push(`/order/${order.id}/edit`)}>
            <Text style={styles.editBtnText}>Edit Order</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.deleteBtn} onPress={handleDeleteOrder}>
            <Text style={styles.deleteBtnText}>Hapus Order</Text>
          </TouchableOpacity>
        </View>

        {order.status !== 'sudah_diambil' && (
          <TouchableOpacity style={styles.statusBtn} onPress={handleAdvanceStatus}>
            <Text style={styles.statusBtnText}>
              {order.status === 'diproses' ? 'Tandai Siap Diambil' : 'Tandai Sudah Diambil'}
            </Text>
          </TouchableOpacity>
        )}
      </View>

      <View style={styles.itemsHeader}>
        <Text style={styles.sectionTitle}>Baju ({items.length})</Text>
        <TouchableOpacity onPress={() => router.push(`/order/${order.id}/item/pilih`)}>
          <Ionicons name="add-circle-outline" size={24} color={colors.accent} />
        </TouchableOpacity>
      </View>

      {items.map((item) => (
        <TouchableOpacity
          key={item.id}
          style={styles.itemRow}
          onPress={() => router.push(`/order/${order.id}/item/${item.id}`)}
          onLongPress={() => handleRemoveItem(item)}
        >
          {item.foto_uri ? (
            <Image source={{ uri: item.foto_uri }} style={styles.itemThumb} />
          ) : (
            <View style={[styles.itemThumb, styles.itemThumbPlaceholder]}>
              <Ionicons name="shirt-outline" size={18} color={colors.subtext} />
            </View>
          )}
          <View style={styles.itemInfo}>
            <Text style={styles.itemNama}>{item.nama_baju}</Text>
            <Text style={styles.itemKategori}>{item.nama_kategori}</Text>
          </View>
          {item.status_pengambilan === 'hilang' && (
            <View style={styles.lostBadge}>
              <Text style={styles.lostBadgeText}>Hilang</Text>
            </View>
          )}
        </TouchableOpacity>
      ))}

      <PickupChecklistModal
        visible={checklistVisible}
        order={order}
        items={items}
        onClose={() => setChecklistVisible(false)}
        onDone={() => { setChecklistVisible(false); load(); }}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, gap: spacing.md },
  card: { backgroundColor: colors.card, borderRadius: radius.md, padding: spacing.md, gap: spacing.xs },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  place: { fontSize: 18, fontWeight: '700', color: colors.text },
  meta: { fontSize: 13, color: colors.subtext },
  struk: { width: '100%', height: 160, borderRadius: radius.md, marginTop: spacing.sm },
  actionsRow: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm },
  editBtn: { flex: 1, backgroundColor: colors.background, borderRadius: radius.sm, padding: spacing.sm, alignItems: 'center' },
  editBtnText: { color: colors.text, fontWeight: '600' },
  deleteBtn: { flex: 1, backgroundColor: colors.background, borderRadius: radius.sm, padding: spacing.sm, alignItems: 'center' },
  deleteBtnText: { color: colors.danger, fontWeight: '600' },
  statusBtn: { backgroundColor: colors.accent, borderRadius: radius.sm, padding: spacing.md, alignItems: 'center', marginTop: spacing.sm },
  statusBtnText: { color: '#FFFFFF', fontWeight: '700' },
  itemsHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: colors.text },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.card,
    borderRadius: radius.md,
    padding: spacing.sm,
  },
  itemThumb: { width: 44, height: 44, borderRadius: radius.sm },
  itemThumbPlaceholder: { alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background },
  itemInfo: { flex: 1 },
  itemNama: { fontSize: 14, fontWeight: '600', color: colors.text },
  itemKategori: { fontSize: 12, color: colors.subtext },
  lostBadge: { backgroundColor: `${colors.danger}22`, borderRadius: radius.sm, paddingHorizontal: spacing.sm, paddingVertical: 4 },
  lostBadgeText: { color: colors.danger, fontSize: 12, fontWeight: '700' },
});
```

Note: this imports `PickupChecklistModal` from Task 22, which doesn't exist yet — that's expected, Task 22 is the very next task and must land before this screen compiles. Treat Tasks 21 and 22 as a single reviewable unit if that's more convenient; they're kept separate here only because the modal has its own non-trivial logic worth reviewing on its own.

- [ ] **Step 2: Commit**

```bash
git add app/order/\[id\].tsx
git commit -m "feat: build Detail Order screen (status, items, edit/delete)"
```

---

### Task 22: Pickup checklist modal (Siap Diambil → Sudah Diambil)

**Files:**
- Create: `components/PickupChecklistModal.tsx`

**Interfaces:**
- Consumes: `setPickupResult` (`db/items.ts`), `updateOrderStatus` + `Order` (`db/orders.ts`), `OrderItem` (`db/items.ts`), `cancelForOrder` (`lib/notifications.ts`).
- Produces: `PickupChecklistModal({ visible, order, items, onClose, onDone })` — imported by Task 21's Detail Order screen. All items default checked; unchecked ones become `hilang` on confirm.

- [ ] **Step 1: Write the component**

```tsx
// components/PickupChecklistModal.tsx
import { useEffect, useState } from 'react';
import { View, Text, Modal, FlatList, TouchableOpacity, Image, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, spacing } from '../constants/theme';
import { Order, updateOrderStatus } from '../db/orders';
import { OrderItem, setPickupResult } from '../db/items';
import { cancelForOrder } from '../lib/notifications';

export function PickupChecklistModal({
  visible,
  order,
  items,
  onClose,
  onDone,
}: {
  visible: boolean;
  order: Order;
  items: OrderItem[];
  onClose: () => void;
  onDone: () => void;
}) {
  const [checked, setChecked] = useState<Set<number>>(new Set());

  useEffect(() => {
    if (visible) setChecked(new Set(items.map((i) => i.id)));
  }, [visible, items]);

  function toggle(id: number) {
    setChecked((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function handleConfirm() {
    setPickupResult(order.id, Array.from(checked));
    updateOrderStatus(order.id, 'sudah_diambil');
    await cancelForOrder(order);
    onDone();
  }

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={styles.header}>
        <Text style={styles.title}>Cek Baju yang Diambil</Text>
        <TouchableOpacity onPress={onClose}>
          <Ionicons name="close" size={24} color={colors.text} />
        </TouchableOpacity>
      </View>
      <Text style={styles.subtitle}>
        Centang baju yang benar-benar kamu ambil. Yang tidak dicentang akan ditandai "Hilang".
      </Text>
      <FlatList
        data={items}
        keyExtractor={(i) => String(i.id)}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <TouchableOpacity style={styles.row} onPress={() => toggle(item.id)}>
            {item.foto_uri ? (
              <Image source={{ uri: item.foto_uri }} style={styles.thumb} />
            ) : (
              <View style={[styles.thumb, styles.thumbPlaceholder]}>
                <Ionicons name="shirt-outline" size={18} color={colors.subtext} />
              </View>
            )}
            <Text style={styles.nama}>{item.nama_baju}</Text>
            <Ionicons
              name={checked.has(item.id) ? 'checkbox' : 'square-outline'}
              size={22}
              color={checked.has(item.id) ? colors.accent : colors.subtext}
            />
          </TouchableOpacity>
        )}
      />
      <TouchableOpacity style={styles.confirmBtn} onPress={handleConfirm}>
        <Text style={styles.confirmText}>Konfirmasi Pengambilan</Text>
      </TouchableOpacity>
    </Modal>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: spacing.md },
  title: { fontSize: 18, fontWeight: '700', color: colors.text },
  subtitle: { fontSize: 13, color: colors.subtext, paddingHorizontal: spacing.md, marginBottom: spacing.sm },
  list: { paddingHorizontal: spacing.md, gap: spacing.sm },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.card,
    borderRadius: radius.md,
    padding: spacing.sm,
  },
  thumb: { width: 40, height: 40, borderRadius: radius.sm },
  thumbPlaceholder: { alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background },
  nama: { flex: 1, fontSize: 14, color: colors.text },
  confirmBtn: {
    backgroundColor: colors.accent,
    borderRadius: radius.md,
    padding: spacing.md,
    alignItems: 'center',
    margin: spacing.md,
  },
  confirmText: { color: '#FFFFFF', fontWeight: '700', fontSize: 16 },
});
```

- [ ] **Step 2: Verify manually in Expo Go**

`npx tsc --noEmit` clean (this resolves Task 21's forward import). Create an order, add 2-3 baju to it (once Task 23 exists — if doing these tasks strictly in order, come back to verify this after Task 23), advance status to Siap Diambil, tap "Tandai Sudah Diambil" → checklist modal opens with all items checked. Uncheck one, confirm → order status becomes "Sudah Diambil", the unchecked item shows the red "Hilang" badge on Detail Order, and the "Tandai..." button disappears (order is now terminal).

- [ ] **Step 3: Commit**

```bash
git add components/PickupChecklistModal.tsx
git commit -m "feat: add pickup checklist modal for order completion"
```

---

### Task 23: Pilih Baju screen (multi-select from catalog into an order)

**Files:**
- Create: `app/order/[id]/item/pilih.tsx`

**Interfaces:**
- Consumes: `getAllWardrobe`, `searchWardrobe`, `createWardrobeItem`, `WardrobeItem` (`db/wardrobe.ts`); `getAllCategories`, `Category` (`db/categories.ts`); `addItemsToOrder` (`db/items.ts`); `WardrobeForm` (Task 17).
- Produces: the screen Task 21's "+" (add baju) button navigates to. Search + category filter chips + multi-select checkboxes + inline "+ Tambah Baju Baru" (opens `WardrobeForm` in a modal, auto-selects the new item) + Confirm button.

- [ ] **Step 1: Write the screen**

```tsx
// app/order/[id]/item/pilih.tsx
import { useState } from 'react';
import { View, Text, TextInput, FlatList, TouchableOpacity, Image, Modal, StyleSheet } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, spacing } from '../../../../constants/theme';
import { getAllWardrobe, searchWardrobe, createWardrobeItem, WardrobeItem } from '../../../../db/wardrobe';
import { getAllCategories, Category } from '../../../../db/categories';
import { addItemsToOrder } from '../../../../db/items';
import { WardrobeForm } from '../../../../components/WardrobeForm';
import { EmptyState } from '../../../../components/EmptyState';

export default function PilihBajuScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const orderId = Number(id);

  const [categories] = useState<Category[]>(() => getAllCategories());
  const [categoryFilter, setCategoryFilter] = useState<number | null>(null);
  const [search, setSearch] = useState('');
  const [wardrobe, setWardrobe] = useState<WardrobeItem[]>(() => getAllWardrobe());
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [showAdd, setShowAdd] = useState(false);

  function refresh(query: string) {
    setWardrobe(query.trim() ? searchWardrobe(query.trim()) : getAllWardrobe());
  }

  function handleSearch(text: string) {
    setSearch(text);
    refresh(text);
  }

  const visible = wardrobe.filter((w) => !categoryFilter || w.category_id === categoryFilter);

  function toggle(itemId: number) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(itemId)) next.delete(itemId);
      else next.add(itemId);
      return next;
    });
  }

  function handleConfirm() {
    addItemsToOrder(orderId, Array.from(selected));
    router.back();
  }

  return (
    <View style={styles.container}>
      <View style={styles.searchBox}>
        <Ionicons name="search-outline" size={18} color={colors.subtext} />
        <TextInput
          style={styles.searchInput}
          placeholder="Cari baju..."
          placeholderTextColor={colors.subtext}
          value={search}
          onChangeText={handleSearch}
        />
      </View>

      <FlatList
        horizontal
        data={[{ id: 0, nama_kategori: 'Semua' } as Category, ...categories]}
        keyExtractor={(c) => String(c.id)}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipRow}
        renderItem={({ item }) => (
          <Text
            onPress={() => setCategoryFilter(item.id === 0 ? null : item.id)}
            style={[
              styles.chip,
              (item.id === 0 ? categoryFilter === null : categoryFilter === item.id) && styles.chipActive,
            ]}
          >
            {item.nama_kategori}
          </Text>
        )}
      />

      <FlatList
        data={visible}
        keyExtractor={(w) => String(w.id)}
        contentContainerStyle={styles.list}
        ListEmptyComponent={<EmptyState icon="shirt-outline" title="Tidak ada baju" />}
        renderItem={({ item }) => (
          <TouchableOpacity style={styles.row} onPress={() => toggle(item.id)}>
            {item.foto_uri ? (
              <Image source={{ uri: item.foto_uri }} style={styles.thumb} />
            ) : (
              <View style={[styles.thumb, styles.thumbPlaceholder]}>
                <Ionicons name="shirt-outline" size={18} color={colors.subtext} />
              </View>
            )}
            <View style={styles.info}>
              <Text style={styles.nama}>{item.nama_baju}</Text>
              <Text style={styles.kategori}>{item.nama_kategori}</Text>
            </View>
            <Ionicons
              name={selected.has(item.id) ? 'checkbox' : 'square-outline'}
              size={22}
              color={selected.has(item.id) ? colors.accent : colors.subtext}
            />
          </TouchableOpacity>
        )}
      />

      <View style={styles.footer}>
        <TouchableOpacity style={styles.secondaryBtn} onPress={() => setShowAdd(true)}>
          <Ionicons name="add-circle-outline" size={18} color={colors.accent} />
          <Text style={styles.secondaryBtnText}>Tambah Baju Baru</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.confirmBtn} onPress={handleConfirm}>
          <Text style={styles.confirmText}>Tambahkan ({selected.size})</Text>
        </TouchableOpacity>
      </View>

      <Modal visible={showAdd} animationType="slide" onRequestClose={() => setShowAdd(false)}>
        <View style={styles.modalHeader}>
          <Text style={styles.modalTitle}>Baju Baru</Text>
          <TouchableOpacity onPress={() => setShowAdd(false)}>
            <Ionicons name="close" size={24} color={colors.text} />
          </TouchableOpacity>
        </View>
        <WardrobeForm
          submitLabel="Simpan & Pilih"
          onSubmit={(input) => {
            const created = createWardrobeItem(input);
            setShowAdd(false);
            refresh(search);
            setSelected((prev) => new Set(prev).add(created.id));
          }}
        />
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, padding: spacing.md },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.card,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
  },
  searchInput: { flex: 1, paddingVertical: spacing.sm, color: colors.text },
  chipRow: { gap: spacing.sm, paddingVertical: spacing.md },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.lg,
    backgroundColor: colors.card,
    color: colors.subtext,
    fontSize: 13,
    overflow: 'hidden',
  },
  chipActive: { backgroundColor: colors.accent, color: '#FFFFFF', fontWeight: '600' },
  list: { gap: spacing.sm, paddingBottom: spacing.md },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.card,
    borderRadius: radius.md,
    padding: spacing.sm,
  },
  thumb: { width: 44, height: 44, borderRadius: radius.sm },
  thumbPlaceholder: { alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background },
  info: { flex: 1 },
  nama: { fontSize: 14, fontWeight: '600', color: colors.text },
  kategori: { fontSize: 12, color: colors.subtext },
  footer: { flexDirection: 'row', gap: spacing.sm, paddingTop: spacing.sm },
  secondaryBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xs },
  secondaryBtnText: { color: colors.accent, fontWeight: '600' },
  confirmBtn: { flex: 1, backgroundColor: colors.accent, borderRadius: radius.md, padding: spacing.md, alignItems: 'center' },
  confirmText: { color: '#FFFFFF', fontWeight: '700' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: spacing.md },
  modalTitle: { fontSize: 18, fontWeight: '700', color: colors.text },
});
```

- [ ] **Step 2: Verify manually in Expo Go**

On Detail Order, tap the "+" next to "Baju". Expected: catalog list with search + category chips. Select 2 items, confirm → back on Detail Order, both now listed. Repeat and use "Tambah Baju Baru" to create-and-select a brand-new wardrobe item in one flow → it also appears both here and later in the Kelola Pakaian tab.

- [ ] **Step 3: Commit**

```bash
git add app/order/\[id\]/item/pilih.tsx
git commit -m "feat: build Pilih Baju multi-select screen for orders"
```

---

### Task 24: Edit item screen (order-scoped snapshot)

**Files:**
- Create: `app/order/[id]/item/[itemId].tsx`

**Interfaces:**
- Consumes: `getItemById`, `updateItem`, `removeItemFromOrder`, `ItemEditInput` (`db/items.ts`); `getAllCategories` (`db/categories.ts`); `promptAndPickPhoto` (`lib/photos.ts`); `CategoryPicker` (Task 16).
- Produces: edits this order's snapshot of the item (name/category/photo) without touching the wardrobe master record, plus a "Keluarkan dari Order" delete action (same as Task 21's long-press shortcut, offered here too since a user landing on this screen expects a delete option).

- [ ] **Step 1: Write the screen**

```tsx
// app/order/[id]/item/[itemId].tsx
import { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, Image, Alert, StyleSheet, ScrollView } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, spacing } from '../../../../constants/theme';
import { getItemById, updateItem, removeItemFromOrder } from '../../../../db/items';
import { getAllCategories, Category } from '../../../../db/categories';
import { promptAndPickPhoto } from '../../../../lib/photos';
import { CategoryPicker } from '../../../../components/CategoryPicker';

export default function EditItemScreen() {
  const { itemId } = useLocalSearchParams<{ itemId: string }>();
  const item = getItemById(Number(itemId));

  const [categories, setCategories] = useState<Category[]>(() => getAllCategories());
  const [nama, setNama] = useState(item?.nama_baju ?? '');
  const [categoryId, setCategoryId] = useState<number | null>(item?.category_id ?? null);
  const [fotoUri, setFotoUri] = useState<string | null>(item?.foto_uri ?? null);

  if (!item) return null;

  async function handlePickPhoto() {
    const uri = await promptAndPickPhoto();
    if (uri) setFotoUri(uri);
  }

  function handleSave() {
    if (!nama.trim() || !categoryId) return;
    updateItem(item!.id, { nama_baju: nama.trim(), category_id: categoryId, foto_uri: fotoUri });
    router.back();
  }

  function handleRemove() {
    Alert.alert('Keluarkan Baju', `Keluarkan "${item!.nama_baju}" dari order ini?`, [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Keluarkan',
        style: 'destructive',
        onPress: () => {
          removeItemFromOrder(item!.id);
          router.back();
        },
      },
    ]);
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.label}>Nama Baju</Text>
      <TextInput style={styles.input} value={nama} onChangeText={setNama} />

      <Text style={styles.label}>Kategori</Text>
      <CategoryPicker
        categories={categories}
        selectedId={categoryId}
        onChange={setCategoryId}
        onCategoryCreated={(c) => setCategories((prev) => [...prev, c])}
      />

      <Text style={styles.label}>Foto</Text>
      <TouchableOpacity style={styles.photoBox} onPress={handlePickPhoto}>
        {fotoUri ? (
          <Image source={{ uri: fotoUri }} style={styles.photoPreview} />
        ) : (
          <View style={styles.photoPlaceholder}>
            <Ionicons name="camera-outline" size={28} color={colors.subtext} />
            <Text style={styles.photoText}>Tambah foto</Text>
          </View>
        )}
      </TouchableOpacity>

      <TouchableOpacity style={styles.submitButton} onPress={handleSave}>
        <Text style={styles.submitText}>Simpan Perubahan</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.removeButton} onPress={handleRemove}>
        <Text style={styles.removeText}>Keluarkan dari Order</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: spacing.md, gap: spacing.sm },
  label: { fontSize: 13, color: colors.subtext, marginTop: spacing.sm },
  input: { backgroundColor: colors.card, borderRadius: radius.sm, padding: spacing.md, fontSize: 16, color: colors.text },
  photoBox: { marginTop: spacing.xs },
  photoPreview: { width: '100%', height: 180, borderRadius: radius.md },
  photoPlaceholder: {
    height: 180,
    borderRadius: radius.md,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
  },
  photoText: { color: colors.subtext, fontSize: 13 },
  submitButton: {
    backgroundColor: colors.accent,
    borderRadius: radius.md,
    paddingVertical: spacing.md,
    alignItems: 'center',
    marginTop: spacing.lg,
  },
  submitText: { color: '#FFFFFF', fontWeight: '600', fontSize: 16 },
  removeButton: { alignItems: 'center', paddingVertical: spacing.md },
  removeText: { color: colors.danger, fontWeight: '600' },
});
```

- [ ] **Step 2: Verify manually in Expo Go**

Tap an item on Detail Order → this edit screen opens pre-filled. Change the name, save → Detail Order shows the new name; the wardrobe catalog entry (Kelola Pakaian tab) is unchanged (proves the snapshot isolation works). "Keluarkan dari Order" removes it from this order only — the catalog entry still exists in Kelola Pakaian.

- [ ] **Step 3: Commit**

```bash
git add app/order/\[id\]/item/\[itemId\].tsx
git commit -m "feat: build order item edit screen (snapshot-scoped)"
```

---

### Task 25: Riwayat per Tempat screen

**Files:**
- Create: `app/tempat/[id]/riwayat.tsx`

**Interfaces:**
- Consumes: `getPlaceById`, `Place` (`db/places.ts`); `getOrdersByPlace`, `Order` (`db/orders.ts`); `OrderCard`, `StatusBadge` (Task 15).
- Produces: the screen `app/tempat/index.tsx` (Task 18) navigates to on row-tap — total spent at this place all-time, visit count, and the full order list (reusing `OrderCard`).

- [ ] **Step 1: Write the screen**

```tsx
// app/tempat/[id]/riwayat.tsx
import { useCallback, useState } from 'react';
import { View, Text, FlatList, StyleSheet } from 'react-native';
import { useFocusEffect, useLocalSearchParams, router } from 'expo-router';
import { colors, spacing, radius } from '../../../constants/theme';
import { getPlaceById, Place } from '../../../db/places';
import { getOrdersByPlace, Order } from '../../../db/orders';
import { OrderCard } from '../../../components/OrderCard';
import { getItemsByOrder } from '../../../db/items';
import { EmptyState } from '../../../components/EmptyState';

export default function RiwayatTempatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const placeId = Number(id);
  const [place, setPlace] = useState<Place | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [counts, setCounts] = useState<Record<number, number>>({});

  useFocusEffect(
    useCallback(() => {
      setPlace(getPlaceById(placeId));
      const result = getOrdersByPlace(placeId);
      setOrders(result);
      const nextCounts: Record<number, number> = {};
      for (const order of result) nextCounts[order.id] = getItemsByOrder(order.id).length;
      setCounts(nextCounts);
    }, [placeId])
  );

  if (!place) return null;

  const total = orders.reduce((sum, o) => sum + o.harga_total, 0);

  return (
    <FlatList
      style={styles.container}
      contentContainerStyle={styles.content}
      data={orders}
      keyExtractor={(o) => String(o.id)}
      ListHeaderComponent={
        <View style={styles.summary}>
          <Text style={styles.place}>{place.nama_tempat}</Text>
          <View style={styles.statsRow}>
            <View>
              <Text style={styles.statValue}>{orders.length}</Text>
              <Text style={styles.statLabel}>Kunjungan</Text>
            </View>
            <View>
              <Text style={styles.statValue}>Rp {total.toLocaleString('id-ID')}</Text>
              <Text style={styles.statLabel}>Total Pengeluaran</Text>
            </View>
          </View>
        </View>
      }
      ListEmptyComponent={<EmptyState icon="time-outline" title="Belum ada riwayat di tempat ini" />}
      renderItem={({ item }) => (
        <OrderCard order={item} itemCount={counts[item.id] ?? 0} onPress={() => router.push(`/order/${item.id}`)} />
      )}
    />
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md },
  summary: { backgroundColor: colors.card, borderRadius: radius.md, padding: spacing.md, marginBottom: spacing.md },
  place: { fontSize: 18, fontWeight: '700', color: colors.text },
  statsRow: { flexDirection: 'row', gap: spacing.xl, marginTop: spacing.sm },
  statValue: { fontSize: 16, fontWeight: '700', color: colors.accent },
  statLabel: { fontSize: 12, color: colors.subtext },
});
```

- [ ] **Step 2: Verify manually in Expo Go**

From Pengaturan → Kelola Tempat, tap a place row with at least one order → this screen shows the place name, visit count, total spend, and the order list (tapping an order goes to its Detail Order).

- [ ] **Step 3: Commit**

```bash
git add app/tempat/\[id\]/riwayat.tsx
git commit -m "feat: build Riwayat per Tempat screen"
```

---

### Task 26: Barang Hilang screen

**Files:**
- Create: `app/barang-hilang.tsx`

**Interfaces:**
- Consumes: `getAllLostItems`, `LostItem` (`db/items.ts`).
- Produces: a flat list of every item across all orders with `status_pengambilan = 'hilang'` — photo, name, category, date, and place. Reachable from Pengaturan (wired in Task 28).

- [ ] **Step 1: Write the screen**

```tsx
// app/barang-hilang.tsx
import { useCallback, useState } from 'react';
import { View, Text, FlatList, Image, StyleSheet } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, radius } from '../constants/theme';
import { getAllLostItems, LostItem } from '../db/items';
import { EmptyState } from '../components/EmptyState';

export default function BarangHilangScreen() {
  const [items, setItems] = useState<LostItem[]>([]);

  useFocusEffect(useCallback(() => { setItems(getAllLostItems()); }, []));

  return (
    <FlatList
      style={styles.container}
      contentContainerStyle={styles.content}
      data={items}
      keyExtractor={(i) => String(i.id)}
      ListEmptyComponent={
        <EmptyState icon="checkmark-circle-outline" title="Belum ada barang hilang" subtitle="Bagus!" />
      }
      renderItem={({ item }) => (
        <View style={styles.row}>
          {item.foto_uri ? (
            <Image source={{ uri: item.foto_uri }} style={styles.thumb} />
          ) : (
            <View style={[styles.thumb, styles.thumbPlaceholder]}>
              <Ionicons name="shirt-outline" size={20} color={colors.subtext} />
            </View>
          )}
          <View style={styles.info}>
            <Text style={styles.nama}>{item.nama_baju}</Text>
            <Text style={styles.meta}>{item.nama_kategori} · {item.nama_tempat}</Text>
            <Text style={styles.meta}>{item.tanggal_mulai}</Text>
          </View>
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, gap: spacing.sm },
  row: {
    flexDirection: 'row',
    gap: spacing.sm,
    backgroundColor: colors.card,
    borderRadius: radius.md,
    padding: spacing.sm,
  },
  thumb: { width: 56, height: 56, borderRadius: radius.sm },
  thumbPlaceholder: { alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background },
  info: { flex: 1, justifyContent: 'center' },
  nama: { fontSize: 15, fontWeight: '600', color: colors.text },
  meta: { fontSize: 12, color: colors.subtext, marginTop: 2 },
});
```

- [ ] **Step 2: Verify manually in Expo Go**

With at least one order that went through the checklist with an unchecked item (Task 22), open this screen (temporarily via a direct `router.push('/barang-hilang')` if Task 28 hasn't wired the Pengaturan link yet) — confirm the lost item's photo, name, category, date, and place all show correctly.

- [ ] **Step 3: Commit**

```bash
git add app/barang-hilang.tsx
git commit -m "feat: build Barang Hilang screen"
```

---

### Task 27: Laporan screen

**Files:**
- Modify: `app/(tabs)/laporan.tsx`

**Interfaces:**
- Consumes: `getPeriodRange`, `getBuckets`, `PeriodType` (`lib/periods.ts`); `getOrdersByDateRange`, `Order` (`db/orders.ts`); `react-native-chart-kit`'s `BarChart`.
- Produces: the Laporan tab — period type switch (Mingguan/Bulanan/Tahunan), prev/next navigation over the reference date, total spend, visit count, bar chart per bucket, and a ranking list of places by spend within the period.

- [ ] **Step 1: Write the screen**

```tsx
// app/(tabs)/laporan.tsx
import { useMemo, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Dimensions, StyleSheet } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { BarChart } from 'react-native-chart-kit';
import { colors, spacing, radius } from '../../constants/theme';
import { getPeriodRange, getBuckets, PeriodType } from '../../lib/periods';
import { getOrdersByDateRange, Order } from '../../db/orders';

const PERIOD_LABELS: Record<PeriodType, string> = {
  mingguan: 'Mingguan',
  bulanan: 'Bulanan',
  tahunan: 'Tahunan',
};

function shiftRef(type: PeriodType, ref: Date, direction: 1 | -1): Date {
  if (type === 'mingguan') return new Date(ref.getFullYear(), ref.getMonth(), ref.getDate() + 7 * direction);
  if (type === 'bulanan') return new Date(ref.getFullYear(), ref.getMonth() + direction, 1);
  return new Date(ref.getFullYear() + direction, ref.getMonth(), 1);
}

function periodTitle(type: PeriodType, ref: Date): string {
  if (type === 'mingguan') {
    const { startISO, endISO } = getPeriodRange(type, ref);
    return `${startISO} – ${endISO}`;
  }
  if (type === 'bulanan') {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
    return `${months[ref.getMonth()]} ${ref.getFullYear()}`;
  }
  return String(ref.getFullYear());
}

export default function LaporanScreen() {
  const [periodType, setPeriodType] = useState<PeriodType>('bulanan');
  const [refDate, setRefDate] = useState(new Date());
  const [orders, setOrders] = useState<Order[]>([]);

  const load = useCallback(() => {
    const { startISO, endISO } = getPeriodRange(periodType, refDate);
    setOrders(getOrdersByDateRange(startISO, endISO));
  }, [periodType, refDate]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const total = useMemo(() => orders.reduce((sum, o) => sum + o.harga_total, 0), [orders]);

  const chartData = useMemo(() => {
    const buckets = getBuckets(periodType, refDate);
    return {
      labels: buckets.map((b) => b.label),
      datasets: [
        {
          data: buckets.map((b) =>
            orders
              .filter((o) => o.tanggal_mulai >= b.startISO && o.tanggal_mulai <= b.endISO)
              .reduce((sum, o) => sum + o.harga_total, 0)
          ),
        },
      ],
    };
  }, [orders, periodType, refDate]);

  const ranking = useMemo(() => {
    const byPlace = new Map<number, { nama_tempat: string; total: number; count: number }>();
    for (const order of orders) {
      const entry = byPlace.get(order.place_id) ?? { nama_tempat: order.nama_tempat, total: 0, count: 0 };
      entry.total += order.harga_total;
      entry.count += 1;
      byPlace.set(order.place_id, entry);
    }
    return Array.from(byPlace.values()).sort((a, b) => b.total - a.total);
  }, [orders]);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.switcher}>
        {(Object.keys(PERIOD_LABELS) as PeriodType[]).map((type) => (
          <Text
            key={type}
            onPress={() => setPeriodType(type)}
            style={[styles.switchChip, periodType === type && styles.switchChipActive]}
          >
            {PERIOD_LABELS[type]}
          </Text>
        ))}
      </View>

      <View style={styles.navRow}>
        <TouchableOpacity onPress={() => setRefDate((d) => shiftRef(periodType, d, -1))}>
          <Ionicons name="chevron-back" size={22} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.navTitle}>{periodTitle(periodType, refDate)}</Text>
        <TouchableOpacity onPress={() => setRefDate((d) => shiftRef(periodType, d, 1))}>
          <Ionicons name="chevron-forward" size={22} color={colors.text} />
        </TouchableOpacity>
      </View>

      <View style={styles.summaryRow}>
        <View style={styles.summaryCard}>
          <Text style={styles.summaryValue}>Rp {total.toLocaleString('id-ID')}</Text>
          <Text style={styles.summaryLabel}>Total Pengeluaran</Text>
        </View>
        <View style={styles.summaryCard}>
          <Text style={styles.summaryValue}>{orders.length}</Text>
          <Text style={styles.summaryLabel}>Kunjungan</Text>
        </View>
      </View>

      {orders.length > 0 && (
        <BarChart
          data={chartData}
          width={Dimensions.get('window').width - spacing.md * 2}
          height={220}
          yAxisLabel="Rp"
          yAxisSuffix=""
          fromZero
          chartConfig={{
            backgroundColor: colors.card,
            backgroundGradientFrom: colors.card,
            backgroundGradientTo: colors.card,
            decimalPlaces: 0,
            color: () => colors.accent,
            labelColor: () => colors.subtext,
          }}
          style={{ borderRadius: radius.md, marginVertical: spacing.md }}
        />
      )}

      <Text style={styles.sectionTitle}>Ranking Tempat</Text>
      {ranking.map((r) => (
        <View key={r.nama_tempat} style={styles.rankRow}>
          <Text style={styles.rankNama}>{r.nama_tempat}</Text>
          <Text style={styles.rankMeta}>{r.count}x · Rp {r.total.toLocaleString('id-ID')}</Text>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md },
  switcher: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md },
  switchChip: {
    flex: 1,
    textAlign: 'center',
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    backgroundColor: colors.card,
    color: colors.subtext,
    fontSize: 13,
    overflow: 'hidden',
  },
  switchChipActive: { backgroundColor: colors.accent, color: '#FFFFFF', fontWeight: '600' },
  navRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.md, marginBottom: spacing.md },
  navTitle: { fontSize: 15, fontWeight: '600', color: colors.text },
  summaryRow: { flexDirection: 'row', gap: spacing.sm },
  summaryCard: { flex: 1, backgroundColor: colors.card, borderRadius: radius.md, padding: spacing.md },
  summaryValue: { fontSize: 16, fontWeight: '700', color: colors.text },
  summaryLabel: { fontSize: 12, color: colors.subtext, marginTop: 2 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: colors.text, marginTop: spacing.sm, marginBottom: spacing.sm },
  rankRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: colors.card,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  rankNama: { fontSize: 14, fontWeight: '600', color: colors.text },
  rankMeta: { fontSize: 13, color: colors.subtext },
});
```

- [ ] **Step 2: Verify manually in Expo Go**

With a few orders spread across different weeks/months, open the Laporan tab. Switch Mingguan/Bulanan/Tahunan — total, visit count, chart, and ranking all update. Use the chevrons to move to a previous period with orders and confirm the numbers change accordingly (and to an empty period — chart should just not render, no crash, per the `orders.length > 0` guard).

- [ ] **Step 3: Commit**

```bash
git add app/\(tabs\)/laporan.tsx
git commit -m "feat: build Laporan dashboard with period filter and chart"
```

---

### Task 28: Pengaturan screen

**Files:**
- Modify: `app/(tabs)/pengaturan.tsx`

**Interfaces:**
- Consumes: `getSetting`, `setSetting` (`db/settings.ts`); `exportAndShare` (`lib/export.ts`); navigates to `/kategori`, `/tempat`, `/barang-hilang`.
- Produces: owner name field (persisted on blur), Export Data button, and links to Kelola Kategori / Kelola Tempat / Riwayat Barang Hilang.

- [ ] **Step 1: Write the screen**

```tsx
// app/(tabs)/pengaturan.tsx
import { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, Alert, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, spacing } from '../../constants/theme';
import { getSetting, setSetting } from '../../db/settings';
import { exportAndShare } from '../../lib/export';

const MENU: { label: string; icon: keyof typeof Ionicons.glyphMap; href: string }[] = [
  { label: 'Kelola Kategori', icon: 'pricetags-outline', href: '/kategori' },
  { label: 'Kelola Tempat', icon: 'storefront-outline', href: '/tempat' },
  { label: 'Riwayat Barang Hilang', icon: 'alert-circle-outline', href: '/barang-hilang' },
];

export default function PengaturanScreen() {
  const [ownerName, setOwnerName] = useState(() => getSetting('owner_name') ?? '');

  async function handleExport() {
    try {
      await exportAndShare();
    } catch (err) {
      Alert.alert('Export gagal', (err as Error).message);
    }
  }

  return (
    <View style={styles.container}>
      <Text style={styles.label}>Nama Pemilik</Text>
      <TextInput
        style={styles.input}
        value={ownerName}
        onChangeText={setOwnerName}
        onBlur={() => setSetting('owner_name', ownerName.trim())}
        placeholder="Nama kamu"
      />

      {MENU.map((item) => (
        <TouchableOpacity key={item.href} style={styles.menuRow} onPress={() => router.push(item.href as any)}>
          <Ionicons name={item.icon} size={20} color={colors.text} />
          <Text style={styles.menuLabel}>{item.label}</Text>
          <Ionicons name="chevron-forward" size={18} color={colors.subtext} />
        </TouchableOpacity>
      ))}

      <TouchableOpacity style={styles.exportButton} onPress={handleExport}>
        <Ionicons name="share-outline" size={20} color="#FFFFFF" />
        <Text style={styles.exportText}>Export Data</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, padding: spacing.md, gap: spacing.sm },
  label: { fontSize: 13, color: colors.subtext, marginBottom: spacing.xs },
  input: {
    backgroundColor: colors.card,
    borderRadius: radius.sm,
    padding: spacing.md,
    fontSize: 16,
    color: colors.text,
    marginBottom: spacing.md,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.card,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  menuLabel: { flex: 1, fontSize: 15, color: colors.text },
  exportButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    backgroundColor: colors.accent,
    borderRadius: radius.md,
    paddingVertical: spacing.md,
    marginTop: spacing.lg,
  },
  exportText: { color: '#FFFFFF', fontWeight: '600', fontSize: 16 },
});
```

- [ ] **Step 2: Verify manually in Expo Go**

Type an owner name, tab away (blur) → reopen the app, confirm it persisted. Tap Kelola Kategori/Kelola Tempat/Riwayat Barang Hilang → each navigates correctly (this is also the point where Tasks 16, 18, 26 get their first real interactive verification, not just `tsc`). Tap Export Data with at least one order in the DB → iOS share sheet opens; save the JSON somewhere (e.g. Files app) and open it — confirm it contains `categories`, `places`, `wardrobe`, `orders` (with nested `items`), and `owner_name`, and does NOT contain any photo binary data (only `foto_uri` path strings).

- [ ] **Step 3: Commit**

```bash
git add app/\(tabs\)/pengaturan.tsx
git commit -m "feat: build Pengaturan screen with export and settings links"
```

---

### Task 29: End-to-end smoke test + Expo Go usage instructions

**Files:**
- None (manual verification pass only — this task produces no code).

**Interfaces:**
- Consumes: the entire app.
- Produces: confidence that the golden path works end-to-end on a real iPhone via Expo Go.

- [ ] **Step 1: Start the dev server**

```bash
npx expo start
```

Leave this running in its own terminal (a split terminal in VS Code works well — one pane for this, one for Claude Code).

- [ ] **Step 2: Open on iPhone**

1. Install **Expo Go** from the App Store if not already installed.
2. Make sure the iPhone and the Windows machine are on the **same WiFi network**.
3. Open the iPhone's Camera app and point it at the QR code printed in the terminal — tap the notification banner that appears to open it in Expo Go. (Alternatively, open Expo Go directly and use its built-in QR scanner.)
4. The app loads. Every time a code file is saved during development, Expo Go Fast-Refreshes automatically — no manual reload needed.

- [ ] **Step 3: Walk the full golden path manually**

Run through this checklist on the device, in order, and confirm each step works with no crash and no red error screen:

1. First launch → iOS asks for notification permission → allow it.
2. Home tab → empty state.
3. Tap the "+" tab → Pilih Tempat → "Tambah Tempat Baru" → fill nama/alamat/jam → save → lands on order form.
4. Fill tanggal mulai, tanggal selesai (pick tomorrow's date to get a real notification scheduled), harga, catatan, struk photo → "Buat Order" → lands on Detail Order.
5. Tap "+" next to Baju → pick/create 2-3 baju across at least 2 categories → confirm → back on Detail Order, items listed with thumbnails.
6. Edit one item's name → confirm it changes on Detail Order but not in the Pakaian tab's catalog entry.
7. Tap "Tandai Siap Diambil" → badge updates to blue.
8. Tap "Tandai Sudah Diambil" → checklist modal → uncheck one item → confirm → badge turns green, unchecked item shows red "Hilang" badge.
9. Pengaturan → Riwayat Barang Hilang → the item from step 8 appears with correct photo/name/tempat/date.
10. Pengaturan → Kelola Tempat → tap the place row → Riwayat per Tempat shows 1 kunjungan and the correct total.
11. Pengaturan → Kelola Kategori → try deleting a category that's in use → items using it should still be fine (reassigned to "Lainnya"), no crash.
12. Laporan tab → switch Mingguan/Bulanan/Tahunan → totals and chart reflect the one order created above.
13. Home tab → search for part of the place name and part of a baju name → the order shows up both times.
14. Pengaturan → set a nama pemilik → Export Data → share sheet opens → save to Files → open the JSON and confirm it's well-formed and contains the order with its items.
15. Back on Detail Order → Hapus Order → confirm → Home is empty again; check `FileSystem.documentDirectory + 'photos/'` isn't required to be inspected manually, but no crash should occur.

- [ ] **Step 4: Fix anything broken**

If any step in the checklist fails, fix the root cause in the relevant task's file (not a workaround), re-verify that single step, then re-run the full checklist from step 1 — a fix in a shared module (e.g. `db/items.ts`) can affect steps far from where the bug was first noticed.

- [ ] **Step 5: Commit**

If Step 4 required fixes:

```bash
git add -A
git commit -m "fix: address issues found in end-to-end smoke test"
```

If no fixes were needed, there's nothing to commit — the app is done for v1 (import JSON and EAS Build/sideload are explicitly out of scope per the design doc's Non-Goals, and are separate follow-up efforts to take up later if wanted).

---

## Self-Review Notes

**Spec coverage:** every screen in the design doc's navigation tree has a task (Home #15, Kelola Pakaian #17, + Tambah Order #19-20, Laporan #27, Pengaturan #28, Kelola Kategori #16, Kelola Tempat #18, Detail Order #21, checklist #22, Pilih/Edit Baju #23-24, Riwayat per Tempat #25, Barang Hilang #26). Notification scheduling (#10, wired in #20/#21/#22), export (#12, wired in #28), snapshot/photo-ownership rules (#5-7, #9) are all covered. Import JSON is intentionally excluded — it's an explicit Non-Goal in the approved design doc.

**Type consistency:** `Order`/`OrderInput`, `OrderItem`/`ItemEditInput`, `WardrobeItem`/`WardrobeInput`, `Place`/`PlaceInput`, `Category` are defined once each (Tasks 3-7) and reused verbatim by every later task — no renamed duplicates.

**Photo-deletion correctness:** double-checked that `removeItemFromOrder` (Task 7) and `deleteOrder` (Task 6) never delete `laundry_items.foto_uri`, since that path can be shared with `laundry_wardrobe` or other orders' snapshots of the same wardrobe entry — only `deleteWardrobeItem` (Task 5, guarded by a usage-count check) and `deletePlace`/order-struk deletion (never shared) remove files.

