import { hashPassword, verifyPassword } from '../auth';
import { getDb, runInTransaction } from '../db';
import '../seed';
import { slugify } from '../format';
import { logSecurityEvent, validatePasswordStrength } from '../security';
import { getOrderItemsAndHistory, mapOrderRow } from './orders';
import type {
  AdminPermission,
  AdminRole,
  AdminUser,
  Category,
  Coupon,
  Customer,
  Order,
  OrderStatus,
  Product,
  ProductVariant,
  Review,
  SupportMessage,
} from '../types';

export type AnalyticsRange = 'today' | 'yesterday' | '7d' | '30d' | 'all';

export interface DashboardAnalytics {
  range: AnalyticsRange;
  kpis: {
    totalRevenue: number;
    totalOrders: number;
    totalCustomers: number;
    totalProducts: number;
    pendingOrders: number;
    completedOrders: number;
    lowStockProductsCount: number;
    avgOrderValue: number;
  };
  revenueSeries: { label: string; revenue: number; orders: number }[];
  categorySales: { category: string; revenue: number; units: number }[];
  lowStockProducts: { id: number; name: string; sku: string; stock: number; threshold: number; isDemo: boolean }[];
  recentOrders: Order[];
}

function getDateWindow(range: AnalyticsRange): { startIso: string | null; endIso: string | null } {
  const now = new Date();
  const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0);

  switch (range) {
    case 'today':
      return { startIso: startOfDay(now).toISOString(), endIso: null };
    case 'yesterday': {
      const todayStart = startOfDay(now);
      const yestStart = new Date(todayStart.getTime() - 24 * 60 * 60 * 1000);
      return { startIso: yestStart.toISOString(), endIso: todayStart.toISOString() };
    }
    case '7d':
      return { startIso: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString(), endIso: null };
    case '30d':
      return { startIso: new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString(), endIso: null };
    case 'all':
    default:
      return { startIso: null, endIso: null };
  }
}

export function getDashboardAnalytics(range: AnalyticsRange = '30d'): DashboardAnalytics {
  const db = getDb();
  const { startIso, endIso } = getDateWindow(range);
  const clauses: string[] = ["status != 'cancelled'"];
  const params: string[] = [];

  if (startIso) {
    clauses.push('created_at >= ?');
    params.push(startIso);
  }
  if (endIso) {
    clauses.push('created_at < ?');
    params.push(endIso);
  }

  const where = `WHERE ${clauses.join(' AND ')}`;

  const agg = db
    .prepare(
      `SELECT COUNT(*) AS cnt
       FROM orders ${where}`
    )
    .get(...params) as { cnt: number };

  const paidClauses: string[] = [
    "payment_status = 'paid'",
    "status NOT IN ('cancelled', 'returned')",
  ];
  if (startIso) paidClauses.push('created_at >= ?');
  if (endIso) paidClauses.push('created_at < ?');
  const paidWhere = `WHERE ${paidClauses.join(' AND ')}`;

  const paidAgg = db
    .prepare(
      `SELECT COALESCE(SUM(total), 0) AS rev, COALESCE(AVG(total), 0) AS aov
       FROM orders ${paidWhere}`
    )
    .get(...params) as { rev: number; aov: number };

  const pendingRow = db
    .prepare("SELECT COUNT(*) AS cnt FROM orders WHERE status IN ('pending', 'confirmed', 'processing')")
    .get() as { cnt: number };
  const completedRow = db
    .prepare("SELECT COUNT(*) AS cnt FROM orders WHERE status = 'delivered'")
    .get() as { cnt: number };
  const custRow = db.prepare('SELECT COUNT(*) AS cnt FROM customers').get() as { cnt: number };
  const prodRow = db.prepare('SELECT COUNT(*) AS cnt FROM products WHERE is_active = 1').get() as {
    cnt: number;
  };
  const lowStockRows = db
    .prepare(
      `SELECT id, name, sku, stock, low_stock_threshold, is_demo_inventory
       FROM products
       WHERE is_active = 1 AND stock <= low_stock_threshold
       ORDER BY stock ASC, id ASC`
    )
    .all() as Record<string, unknown>[];

  // Daily trend series
  const orderRowsForChart = db
    .prepare(`SELECT created_at, total FROM orders ${where} ORDER BY created_at ASC`)
    .all(...params) as { created_at: string; total: number }[];

  const bucketMap = new Map<string, { revenue: number; orders: number }>();
  const bucketDays = range === 'today' || range === 'yesterday' ? 1 : range === '7d' ? 7 : 14;
  for (let i = bucketDays - 1; i >= 0; i--) {
    const d = new Date(Date.now() - i * 24 * 60 * 60 * 1000);
    const key = d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
    bucketMap.set(key, { revenue: 0, orders: 0 });
  }
  for (const r of orderRowsForChart) {
    const key = new Date(r.created_at).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
    });
    const prev = bucketMap.get(key) ?? { revenue: 0, orders: 0 };
    bucketMap.set(key, { revenue: prev.revenue + Number(r.total), orders: prev.orders + 1 });
  }

  const revenueSeries = Array.from(bucketMap.entries()).map(([label, val]) => ({
    label,
    revenue: val.revenue,
    orders: val.orders,
  }));

  const catSalesRows = db
    .prepare(
      `SELECT COALESCE(c.name, 'Custom Gift Hampers') AS category,
              COALESCE(SUM(oi.line_total), 0) AS revenue,
              COALESCE(SUM(oi.quantity), 0) AS units
       FROM order_items oi
       JOIN orders o ON oi.order_id = o.id
       LEFT JOIN products p ON oi.product_id = p.id
       LEFT JOIN categories c ON p.category_id = c.id
       WHERE o.status != 'cancelled'
       GROUP BY category
       ORDER BY revenue DESC`
    )
    .all() as { category: string; revenue: number; units: number }[];

  const recentOrderRows = db
    .prepare('SELECT * FROM orders ORDER BY created_at DESC LIMIT 8')
    .all() as Record<string, unknown>[];

  const recentOrders = recentOrderRows.map((row) => mapOrderRow(row));

  return {
    range,
    kpis: {
      totalRevenue: Math.round(Number(paidAgg.rev || 0)),
      totalOrders: Number(agg.cnt || 0),
      totalCustomers: Number(custRow.cnt || 0),
      totalProducts: Number(prodRow.cnt || 0),
      pendingOrders: Number(pendingRow.cnt || 0),
      completedOrders: Number(completedRow.cnt || 0),
      lowStockProductsCount: lowStockRows.length,
      avgOrderValue: Math.round(Number(paidAgg.aov || 0)),
    },
    revenueSeries,
    categorySales: catSalesRows.map((r) => ({
      category: String(r.category),
      revenue: Number(r.revenue),
      units: Number(r.units),
    })),
    lowStockProducts: lowStockRows.map((r) => ({
      id: Number(r.id),
      name: String(r.name),
      sku: String(r.sku),
      stock: Number(r.stock),
      threshold: Number(r.low_stock_threshold),
      isDemo: Boolean(r.is_demo_inventory),
    })),
    recentOrders,
  };
}

// Product CRUD
export interface ProductInput {
  name: string;
  sku: string;
  category_id: number;
  price: number;
  compare_at_price?: number | null;
  stock: number;
  low_stock_threshold?: number;
  short_description: string;
  description: string;
  materials?: string;
  dimensions?: string;
  care_instructions?: string;
  variants?: ProductVariant[];
  images: string[];
  badge?: string;
  is_bestseller?: boolean;
  is_new_arrival?: boolean;
  is_personalisable?: boolean;
  is_gift_box_eligible?: boolean;
  is_demo_inventory?: boolean;
  is_active?: boolean;
}

export function createProduct(input: ProductInput): Product {
  const db = getDb();
  const now = new Date().toISOString();
  let baseSlug = slugify(input.name) || 'piece';
  let slug = baseSlug;
  let suffix = 1;
  while (db.prepare('SELECT id FROM products WHERE slug = ?').get(slug)) {
    suffix += 1;
    slug = `${baseSlug}-${suffix}`;
  }

  const info = db
    .prepare(
      `INSERT INTO products (
        name, slug, sku, category_id, price, compare_at_price, stock, low_stock_threshold,
        short_description, description, materials, dimensions, care_instructions,
        variants_json, images_json, badge, is_bestseller, is_new_arrival,
        is_personalisable, is_gift_box_eligible, is_demo_inventory, is_active,
        sales_count, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)`
    )
    .run(
      input.name.trim(),
      slug,
      input.sku.trim().toUpperCase(),
      input.category_id,
      Math.round(input.price),
      input.compare_at_price ? Math.round(input.compare_at_price) : null,
      Math.max(0, Math.round(input.stock)),
      Math.max(1, Math.round(input.low_stock_threshold ?? 5)),
      input.short_description.trim(),
      input.description.trim(),
      (input.materials || '').trim(),
      (input.dimensions || '').trim(),
      (input.care_instructions || '').trim(),
      JSON.stringify(input.variants ?? []),
      JSON.stringify(input.images.length > 0 ? input.images : ['/images/hero-multi-category.jpg']),
      (input.badge || '').trim(),
      input.is_bestseller ? 1 : 0,
      input.is_new_arrival ? 1 : 0,
      input.is_personalisable ? 1 : 0,
      input.is_gift_box_eligible !== false ? 1 : 0,
      input.is_demo_inventory ? 1 : 0,
      input.is_active !== false ? 1 : 0,
      now,
      now
    );

  const created = db
    .prepare(
      `SELECT p.*, c.name AS category_name, c.slug AS category_slug
       FROM products p JOIN categories c ON p.category_id = c.id WHERE p.id = ?`
    )
    .get(Number(info.lastInsertRowid)) as Record<string, unknown>;

  return {
    id: Number(created.id),
    name: String(created.name),
    slug: String(created.slug),
    sku: String(created.sku),
    category_id: Number(created.category_id),
    category_name: String(created.category_name),
    category_slug: String(created.category_slug),
    price: Number(created.price),
    compare_at_price: created.compare_at_price !== null ? Number(created.compare_at_price) : null,
    stock: Number(created.stock),
    low_stock_threshold: Number(created.low_stock_threshold),
    short_description: String(created.short_description),
    description: String(created.description),
    materials: String(created.materials || ''),
    dimensions: String(created.dimensions || ''),
    care_instructions: String(created.care_instructions || ''),
    variants: JSON.parse(String(created.variants_json || '[]')),
    images: JSON.parse(String(created.images_json || '[]')),
    badge: String(created.badge || ''),
    is_bestseller: Boolean(created.is_bestseller),
    is_new_arrival: Boolean(created.is_new_arrival),
    is_personalisable: Boolean(created.is_personalisable),
    is_gift_box_eligible: Boolean(created.is_gift_box_eligible),
    is_demo_inventory: Boolean(created.is_demo_inventory),
    is_active: Boolean(created.is_active),
    sales_count: Number(created.sales_count || 0),
    created_at: String(created.created_at),
    updated_at: String(created.updated_at),
  };
}

export function updateProduct(id: number, input: Partial<ProductInput>): void {
  const db = getDb();
  const existing = db.prepare('SELECT * FROM products WHERE id = ?').get(id) as
    | Record<string, unknown>
    | undefined;
  if (!existing) throw new Error('Product not found.');

  const now = new Date().toISOString();
  db.prepare(
    `UPDATE products SET
      name = ?, sku = ?, category_id = ?, price = ?, compare_at_price = ?,
      stock = ?, low_stock_threshold = ?, short_description = ?, description = ?,
      materials = ?, dimensions = ?, care_instructions = ?,
      variants_json = ?, images_json = ?, badge = ?,
      is_bestseller = ?, is_new_arrival = ?, is_personalisable = ?,
      is_gift_box_eligible = ?, is_demo_inventory = ?, is_active = ?, updated_at = ?
    WHERE id = ?`
  ).run(
    input.name !== undefined ? input.name.trim() : String(existing.name),
    input.sku !== undefined ? input.sku.trim().toUpperCase() : String(existing.sku),
    input.category_id !== undefined ? input.category_id : Number(existing.category_id),
    input.price !== undefined ? Math.round(input.price) : Number(existing.price),
    input.compare_at_price !== undefined
      ? input.compare_at_price
        ? Math.round(input.compare_at_price)
        : null
      : existing.compare_at_price !== null && existing.compare_at_price !== undefined
        ? Number(existing.compare_at_price)
        : null,
    input.stock !== undefined ? Math.max(0, Math.round(input.stock)) : Number(existing.stock),
    input.low_stock_threshold !== undefined
      ? Math.max(1, Math.round(input.low_stock_threshold))
      : Number(existing.low_stock_threshold),
    input.short_description !== undefined
      ? input.short_description.trim()
      : String(existing.short_description),
    input.description !== undefined ? input.description.trim() : String(existing.description),
    input.materials !== undefined ? input.materials.trim() : String(existing.materials),
    input.dimensions !== undefined ? input.dimensions.trim() : String(existing.dimensions),
    input.care_instructions !== undefined
      ? input.care_instructions.trim()
      : String(existing.care_instructions),
    input.variants !== undefined ? JSON.stringify(input.variants) : String(existing.variants_json),
    input.images !== undefined ? JSON.stringify(input.images) : String(existing.images_json),
    input.badge !== undefined ? input.badge.trim() : String(existing.badge),
    input.is_bestseller !== undefined ? (input.is_bestseller ? 1 : 0) : Number(existing.is_bestseller),
    input.is_new_arrival !== undefined ? (input.is_new_arrival ? 1 : 0) : Number(existing.is_new_arrival),
    input.is_personalisable !== undefined
      ? (input.is_personalisable ? 1 : 0)
      : Number(existing.is_personalisable),
    input.is_gift_box_eligible !== undefined
      ? (input.is_gift_box_eligible ? 1 : 0)
      : Number(existing.is_gift_box_eligible),
    input.is_demo_inventory !== undefined
      ? (input.is_demo_inventory ? 1 : 0)
      : Number(existing.is_demo_inventory),
    input.is_active !== undefined ? (input.is_active ? 1 : 0) : Number(existing.is_active),
    now,
    id
  );
}

export function deleteProduct(id: number): void {
  const db = getDb();
  db.prepare('DELETE FROM products WHERE id = ?').run(id);
}

// Category CRUD
export function createCategory(input: {
  name: string;
  description: string;
  image: string;
  starting_price: number;
  sort_order: number;
  is_visible?: boolean;
}): Category {
  const db = getDb();
  const baseSlug = slugify(input.name) || 'collection';
  let slug = baseSlug;
  let i = 1;
  while (db.prepare('SELECT id FROM categories WHERE slug = ?').get(slug)) {
    i += 1;
    slug = `${baseSlug}-${i}`;
  }
  const now = new Date().toISOString();
  const info = db
    .prepare(
      `INSERT INTO categories (name, slug, description, image, starting_price, sort_order, is_visible, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      input.name.trim(),
      slug,
      input.description.trim(),
      input.image.trim() || '/images/hero-editorial.png',
      Math.max(0, Math.round(input.starting_price || 0)),
      Math.round(input.sort_order || 0),
      input.is_visible !== false ? 1 : 0,
      now
    );

  return {
    id: Number(info.lastInsertRowid),
    name: input.name.trim(),
    slug,
    parent_slug: '',
    description: input.description.trim(),
    image: input.image.trim() || '/images/hero-editorial.png',
    starting_price: Math.max(0, Math.round(input.starting_price || 0)),
    sort_order: Math.round(input.sort_order || 0),
    is_visible: input.is_visible !== false,
    product_count: 0,
    created_at: now,
  };
}

export function updateCategory(
  id: number,
  input: Partial<{
    name: string;
    description: string;
    image: string;
    starting_price: number;
    sort_order: number;
    is_visible: boolean;
  }>
): void {
  const db = getDb();
  const existing = db.prepare('SELECT * FROM categories WHERE id = ?').get(id) as
    | Record<string, unknown>
    | undefined;
  if (!existing) throw new Error('Category not found.');

  db.prepare(
    `UPDATE categories
     SET name = ?, description = ?, image = ?, starting_price = ?, sort_order = ?, is_visible = ?
     WHERE id = ?`
  ).run(
    input.name !== undefined ? input.name.trim() : String(existing.name),
    input.description !== undefined ? input.description.trim() : String(existing.description),
    input.image !== undefined ? input.image.trim() : String(existing.image),
    input.starting_price !== undefined ? Math.round(input.starting_price) : Number(existing.starting_price),
    input.sort_order !== undefined ? Math.round(input.sort_order) : Number(existing.sort_order),
    input.is_visible !== undefined ? (input.is_visible ? 1 : 0) : Number(existing.is_visible),
    id
  );
}

export function deleteCategory(id: number): void {
  const db = getDb();
  const countRow = db
    .prepare('SELECT COUNT(*) AS cnt FROM products WHERE category_id = ?')
    .get(id) as { cnt: number };
  if (countRow.cnt > 0) {
    throw new Error('Cannot delete a category that still has products. Move or delete its products first.');
  }
  db.prepare('DELETE FROM categories WHERE id = ?').run(id);
}

// Orders management
export function listAdminOrders(filters?: { status?: string; search?: string }): Order[] {
  const db = getDb();
  const clauses: string[] = [];
  const params: string[] = [];

  if (filters?.status && filters.status !== 'all') {
    clauses.push('status = ?');
    params.push(filters.status);
  }
  if (filters?.search?.trim()) {
    const q = `%${filters.search.trim().toLowerCase()}%`;
    clauses.push(
      '(LOWER(order_number) LIKE ? OR LOWER(customer_name) LIKE ? OR LOWER(customer_phone) LIKE ? OR LOWER(customer_email) LIKE ?)'
    );
    params.push(q, q, q, q);
  }

  const where = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
  const rows = db
    .prepare(`SELECT * FROM orders ${where} ORDER BY created_at DESC`)
    .all(...params) as Record<string, unknown>[];

  return rows.map((row) => {
    const { items, history } = getOrderItemsAndHistory(Number(row.id));
    return mapOrderRow(row, items, history);
  });
}

export function updateOrderStatus(params: {
  orderId: number;
  status: OrderStatus;
  courierName?: string;
  trackingNumber?: string;
  note?: string;
  updatedBy: string;
}): Order {
  return runInTransaction((db) => {
    const row = db.prepare('SELECT * FROM orders WHERE id = ?').get(params.orderId) as
      | Record<string, unknown>
      | undefined;
    if (!row) throw new Error('Order not found.');

    const now = new Date().toISOString();
    const prevStatus = String(row.status) as OrderStatus;
    const paymentStatus = String(row.payment_status);

    // Restore stock when transitioning into cancelled or returned for the first time
    if (
      (params.status === 'cancelled' || params.status === 'returned') &&
      prevStatus !== 'cancelled' &&
      prevStatus !== 'returned'
    ) {
      const items = db
        .prepare('SELECT product_id, quantity, custom_box_json FROM order_items WHERE order_id = ?')
        .all(params.orderId) as { product_id: number | null; quantity: number; custom_box_json: string | null }[];

      const restoreStmt = db.prepare(
        'UPDATE products SET stock = stock + ?, sales_count = MAX(0, sales_count - ?), updated_at = ? WHERE id = ?'
      );

      for (const item of items) {
        if (item.product_id) {
          restoreStmt.run(item.quantity, item.quantity, now, item.product_id);
        } else if (item.custom_box_json) {
          try {
            const box = JSON.parse(item.custom_box_json) as { items?: { productId: number }[] };
            for (const sub of box.items ?? []) {
              restoreStmt.run(item.quantity, item.quantity, now, sub.productId);
            }
          } catch {
            // ignore malformed custom box
          }
        }
      }
    }

    db.prepare(
      `UPDATE orders
       SET status = ?,
           payment_status = ?,
           courier_name = COALESCE(NULLIF(?, ''), courier_name),
           tracking_number = COALESCE(NULLIF(?, ''), tracking_number),
           updated_at = ?
       WHERE id = ?`
    ).run(
      params.status,
      paymentStatus,
      (params.courierName || '').trim(),
      (params.trackingNumber || '').trim(),
      now,
      params.orderId
    );

    db.prepare(
      `INSERT INTO order_status_history (order_id, status, note, updated_by, created_at)
       VALUES (?, ?, ?, ?, ?)`
    ).run(
      params.orderId,
      params.status,
      (params.note || `Order status updated to ${params.status}`).trim(),
      params.updatedBy,
      now
    );

    const updated = db.prepare('SELECT * FROM orders WHERE id = ?').get(params.orderId) as Record<
      string,
      unknown
    >;
    const { items, history } = getOrderItemsAndHistory(params.orderId);
    return mapOrderRow(updated, items, history);
  });
}

// Customers
export function listCustomers(search?: string): Customer[] {
  const db = getDb();
  let rows: Record<string, unknown>[];
  if (search?.trim()) {
    const q = `%${search.trim().toLowerCase()}%`;
    rows = db
      .prepare(
        `SELECT * FROM customers
         WHERE LOWER(name) LIKE ? OR LOWER(email) LIKE ? OR LOWER(phone) LIKE ? OR LOWER(city) LIKE ?
         ORDER BY total_spent DESC, id DESC`
      )
      .all(q, q, q, q) as Record<string, unknown>[];
  } else {
    rows = db
      .prepare('SELECT * FROM customers ORDER BY last_order_at DESC, id DESC')
      .all() as Record<string, unknown>[];
  }

  return rows.map((r) => ({
    id: Number(r.id),
    name: String(r.name),
    email: String(r.email),
    phone: String(r.phone),
    city: String(r.city || ''),
    state: String(r.state || ''),
    total_orders: Number(r.total_orders || 0),
    total_spent: Number(r.total_spent || 0),
    last_order_at: r.last_order_at ? String(r.last_order_at) : null,
    created_at: String(r.created_at),
  }));
}

// Coupons
export function listCoupons(): Coupon[] {
  const db = getDb();
  const rows = db
    .prepare('SELECT * FROM coupons ORDER BY created_at DESC, id DESC')
    .all() as Record<string, unknown>[];
  return rows.map((r) => ({
    id: Number(r.id),
    code: String(r.code),
    description: String(r.description || ''),
    discount_type: String(r.discount_type) as Coupon['discount_type'],
    discount_value: Number(r.discount_value),
    min_order_amount: Number(r.min_order_amount || 0),
    max_discount_amount: r.max_discount_amount !== null ? Number(r.max_discount_amount) : null,
    usage_limit: r.usage_limit !== null ? Number(r.usage_limit) : null,
    used_count: Number(r.used_count || 0),
    expires_at: r.expires_at ? String(r.expires_at) : null,
    is_active: Boolean(r.is_active),
    created_at: String(r.created_at),
  }));
}

export function createCoupon(input: {
  code: string;
  description: string;
  discount_type: 'percent' | 'fixed';
  discount_value: number;
  min_order_amount: number;
  max_discount_amount: number | null;
  usage_limit: number | null;
  expires_at: string | null;
  is_active: boolean;
}): Coupon {
  const db = getDb();
  const now = new Date().toISOString();
  const code = input.code.trim().toUpperCase().replace(/\s+/g, '');
  const info = db
    .prepare(
      `INSERT INTO coupons (
        code, description, discount_type, discount_value, min_order_amount,
        max_discount_amount, usage_limit, used_count, expires_at, is_active, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?)`
    )
    .run(
      code,
      input.description.trim(),
      input.discount_type,
      Math.max(1, Math.round(input.discount_value)),
      Math.max(0, Math.round(input.min_order_amount || 0)),
      input.max_discount_amount ? Math.round(input.max_discount_amount) : null,
      input.usage_limit ? Math.round(input.usage_limit) : null,
      input.expires_at || null,
      input.is_active ? 1 : 0,
      now
    );

  return {
    id: Number(info.lastInsertRowid),
    code,
    description: input.description.trim(),
    discount_type: input.discount_type,
    discount_value: Math.max(1, Math.round(input.discount_value)),
    min_order_amount: Math.max(0, Math.round(input.min_order_amount || 0)),
    max_discount_amount: input.max_discount_amount ? Math.round(input.max_discount_amount) : null,
    usage_limit: input.usage_limit ? Math.round(input.usage_limit) : null,
    used_count: 0,
    expires_at: input.expires_at || null,
    is_active: input.is_active,
    created_at: now,
  };
}

export function updateCoupon(
  id: number,
  input: Partial<{
    description: string;
    discount_type: 'percent' | 'fixed';
    discount_value: number;
    min_order_amount: number;
    max_discount_amount: number | null;
    usage_limit: number | null;
    expires_at: string | null;
    is_active: boolean;
  }>
): void {
  const db = getDb();
  const existing = db.prepare('SELECT * FROM coupons WHERE id = ?').get(id) as
    | Record<string, unknown>
    | undefined;
  if (!existing) throw new Error('Coupon not found.');

  db.prepare(
    `UPDATE coupons SET
      description = ?, discount_type = ?, discount_value = ?, min_order_amount = ?,
      max_discount_amount = ?, usage_limit = ?, expires_at = ?, is_active = ?
     WHERE id = ?`
  ).run(
    input.description !== undefined ? input.description.trim() : String(existing.description),
    input.discount_type !== undefined ? input.discount_type : String(existing.discount_type),
    input.discount_value !== undefined ? Math.round(input.discount_value) : Number(existing.discount_value),
    input.min_order_amount !== undefined ? Math.round(input.min_order_amount) : Number(existing.min_order_amount),
    input.max_discount_amount !== undefined
      ? input.max_discount_amount
      : existing.max_discount_amount !== null && existing.max_discount_amount !== undefined
        ? Number(existing.max_discount_amount)
        : null,
    input.usage_limit !== undefined
      ? input.usage_limit
      : existing.usage_limit !== null && existing.usage_limit !== undefined
        ? Number(existing.usage_limit)
        : null,
    input.expires_at !== undefined
      ? input.expires_at
      : existing.expires_at
        ? String(existing.expires_at)
        : null,
    input.is_active !== undefined ? (input.is_active ? 1 : 0) : Number(existing.is_active),
    id
  );
}

export function deleteCoupon(id: number): void {
  const db = getDb();
  db.prepare('DELETE FROM coupons WHERE id = ?').run(id);
}

// Reviews & Support
export function listAllReviews(): Review[] {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT r.*, p.name AS product_name
       FROM reviews r
       JOIN products p ON r.product_id = p.id
       ORDER BY r.created_at DESC`
    )
    .all() as Record<string, unknown>[];

  return rows.map((r) => ({
    id: Number(r.id),
    product_id: Number(r.product_id),
    product_name: String(r.product_name),
    order_number: String(r.order_number || ''),
    customer_name: String(r.customer_name),
    customer_city: String(r.customer_city || ''),
    rating: Number(r.rating),
    title: String(r.title || ''),
    comment: String(r.comment),
    is_verified_purchase: Boolean(r.is_verified_purchase),
    is_approved: Boolean(r.is_approved),
    created_at: String(r.created_at),
  }));
}

export function toggleReviewApproval(id: number, isApproved: boolean): void {
  getDb()
    .prepare('UPDATE reviews SET is_approved = ? WHERE id = ?')
    .run(isApproved ? 1 : 0, id);
}

export function deleteReview(id: number): void {
  getDb().prepare('DELETE FROM reviews WHERE id = ?').run(id);
}

export function listSupportMessages(): SupportMessage[] {
  const db = getDb();
  const rows = db
    .prepare('SELECT * FROM support_messages ORDER BY created_at DESC')
    .all() as Record<string, unknown>[];

  return rows.map((r) => ({
    id: Number(r.id),
    name: String(r.name),
    email: String(r.email),
    phone: String(r.phone || ''),
    subject: String(r.subject),
    order_number: String(r.order_number || ''),
    message: String(r.message),
    status: String(r.status) as SupportMessage['status'],
    admin_reply: String(r.admin_reply || ''),
    created_at: String(r.created_at),
    updated_at: String(r.updated_at),
  }));
}

export function updateSupportMessage(
  id: number,
  status: SupportMessage['status'],
  adminReply: string
): void {
  getDb()
    .prepare('UPDATE support_messages SET status = ?, admin_reply = ?, updated_at = ? WHERE id = ?')
    .run(status, adminReply.trim(), new Date().toISOString(), id);
}

// Admin users & Auth
function mapAdminRow(r: Record<string, unknown>): AdminUser {
  let perms: AdminPermission[] = [];
  try {
    perms = JSON.parse(String(r.permissions_json || '[]')) as AdminPermission[];
  } catch {
    perms = [];
  }
  return {
    id: Number(r.id),
    name: String(r.name),
    email: String(r.email),
    role: String(r.role) as AdminRole,
    permissions: perms,
    is_active: Boolean(r.is_active),
    last_login_at: r.last_login_at ? String(r.last_login_at) : null,
    created_at: String(r.created_at),
  };
}

export function getAdminSecurityState(userId: number): {
  isActive: boolean;
  tokenVersion: number;
  role: AdminRole;
  permissions: AdminPermission[];
} | null {
  const row = getDb()
    .prepare('SELECT is_active, token_version, role, permissions_json FROM admin_users WHERE id = ?')
    .get(userId) as Record<string, unknown> | undefined;
  if (!row) return null;
  let perms: AdminPermission[] = [];
  try {
    perms = JSON.parse(String(row.permissions_json || '[]')) as AdminPermission[];
  } catch {
    perms = [];
  }
  return {
    isActive: Boolean(row.is_active),
    tokenVersion: Number(row.token_version ?? 1),
    role: String(row.role) as AdminRole,
    permissions: perms,
  };
}

export function authenticateAdminWithResult(
  email: string,
  password: string,
  ip = ''
):
  | { ok: true; admin: AdminUser; tokenVersion: number }
  | { ok: false; locked: boolean; retryAfterMinutes?: number } {
  const db = getDb();
  const normEmail = email.trim().toLowerCase();
  const row = db
    .prepare('SELECT * FROM admin_users WHERE LOWER(email) = ?')
    .get(normEmail) as Record<string, unknown> | undefined;

  if (!row || !row.is_active) {
    logSecurityEvent({
      eventType: 'admin_login_failed',
      actorType: 'anonymous',
      actorEmail: normEmail,
      ip,
      target: 'admin_auth',
      details: { reason: row ? 'account_disabled' : 'unknown_email' },
      status: 'failure',
    });
    return { ok: false, locked: false };
  }

  const lockedUntil = row.locked_until ? Date.parse(String(row.locked_until)) : 0;
  if (lockedUntil && Date.now() < lockedUntil) {
    const mins = Math.max(1, Math.ceil((lockedUntil - Date.now()) / 60000));
    logSecurityEvent({
      eventType: 'admin_login_locked',
      actorType: 'admin',
      actorId: Number(row.id),
      actorEmail: normEmail,
      ip,
      target: 'admin_auth',
      details: { retryAfterMinutes: mins },
      status: 'blocked',
    });
    return { ok: false, locked: true, retryAfterMinutes: mins };
  }

  if (!verifyPassword(password, String(row.password_hash))) {
    const nextFails = Number(row.failed_login_attempts || 0) + 1;
    const shouldLock = nextFails >= 5;
    const lockIso = shouldLock ? new Date(Date.now() + 15 * 60 * 1000).toISOString() : null;
    db.prepare(
      'UPDATE admin_users SET failed_login_attempts = ?, locked_until = ? WHERE id = ?'
    ).run(shouldLock ? 0 : nextFails, lockIso, Number(row.id));

    logSecurityEvent({
      eventType: shouldLock ? 'admin_account_locked' : 'admin_login_failed',
      actorType: 'admin',
      actorId: Number(row.id),
      actorEmail: normEmail,
      ip,
      target: 'admin_auth',
      details: { failedAttempts: nextFails, locked15Min: shouldLock },
      status: shouldLock ? 'blocked' : 'failure',
    });
    return {
      ok: false,
      locked: shouldLock,
      retryAfterMinutes: shouldLock ? 15 : undefined,
    };
  }

  const now = new Date().toISOString();
  db.prepare(
    'UPDATE admin_users SET last_login_at = ?, failed_login_attempts = 0, locked_until = NULL WHERE id = ?'
  ).run(now, Number(row.id));

  const admin = mapAdminRow({ ...row, last_login_at: now });
  logSecurityEvent({
    eventType: 'admin_login_success',
    actorType: 'admin',
    actorId: admin.id,
    actorEmail: admin.email,
    ip,
    target: 'admin_auth',
    details: { role: admin.role },
    status: 'success',
  });
  return { ok: true, admin, tokenVersion: Number(row.token_version ?? 1) };
}

export function authenticateAdmin(email: string, password: string): AdminUser | null {
  const res = authenticateAdminWithResult(email, password);
  return res.ok ? res.admin : null;
}

export function listAdminUsers(): AdminUser[] {
  const rows = getDb()
    .prepare('SELECT * FROM admin_users ORDER BY id ASC')
    .all() as Record<string, unknown>[];
  return rows.map(mapAdminRow);
}

export function createAdminUser(input: {
  name: string;
  email: string;
  password: string;
  role: AdminRole;
  permissions: AdminPermission[];
}): AdminUser {
  const strength = validatePasswordStrength(input.password);
  if (!strength.valid) {
    throw new Error(strength.error || 'Weak password.');
  }
  const db = getDb();
  const now = new Date().toISOString();
  const email = input.email.trim().toLowerCase();
  const info = db
    .prepare(
      `INSERT INTO admin_users (name, email, password_hash, role, permissions_json, is_active, token_version, created_at)
       VALUES (?, ?, ?, ?, ?, 1, 1, ?)`
    )
    .run(
      input.name.trim(),
      email,
      hashPassword(input.password),
      input.role,
      JSON.stringify(input.permissions),
      now
    );

  const row = db
    .prepare('SELECT * FROM admin_users WHERE id = ?')
    .get(Number(info.lastInsertRowid)) as Record<string, unknown>;
  return mapAdminRow(row);
}

export function updateAdminUser(
  id: number,
  input: Partial<{
    name: string;
    role: AdminRole;
    permissions: AdminPermission[];
    is_active: boolean;
    password: string;
  }>
): void {
  const db = getDb();
  const existing = db.prepare('SELECT * FROM admin_users WHERE id = ?').get(id) as
    | Record<string, unknown>
    | undefined;
  if (!existing) throw new Error('Admin user not found.');

  if (input.password?.trim()) {
    const strength = validatePasswordStrength(input.password.trim());
    if (!strength.valid) {
      throw new Error(strength.error || 'Weak password.');
    }
  }

  const newHash = input.password?.trim()
    ? hashPassword(input.password.trim())
    : String(existing.password_hash);

  const shouldRotateSession =
    Boolean(input.password?.trim()) ||
    input.role !== undefined ||
    input.permissions !== undefined ||
    input.is_active !== undefined;
  const nextVersion = Number(existing.token_version ?? 1) + (shouldRotateSession ? 1 : 0);

  db.prepare(
    `UPDATE admin_users
     SET name = ?, role = ?, permissions_json = ?, is_active = ?, password_hash = ?, token_version = ?
     WHERE id = ?`
  ).run(
    input.name !== undefined ? input.name.trim() : String(existing.name),
    input.role !== undefined ? input.role : String(existing.role),
    input.permissions !== undefined
      ? JSON.stringify(input.permissions)
      : String(existing.permissions_json),
    input.is_active !== undefined ? (input.is_active ? 1 : 0) : Number(existing.is_active),
    newHash,
    nextVersion,
    id
  );
}

export function changeAdminPassword(
  userId: number,
  currentPassword: string,
  newPassword: string,
  ip = ''
): { tokenVersion: number; admin: AdminUser } {
  const db = getDb();
  const row = db.prepare('SELECT * FROM admin_users WHERE id = ?').get(userId) as
    | Record<string, unknown>
    | undefined;
  if (!row || !row.is_active) {
    throw new Error('Admin account not found or disabled.');
  }
  if (!verifyPassword(currentPassword, String(row.password_hash))) {
    logSecurityEvent({
      eventType: 'admin_password_change_failed',
      actorType: 'admin',
      actorId: userId,
      actorEmail: String(row.email),
      ip,
      target: 'admin_auth',
      details: { reason: 'incorrect_current_password' },
      status: 'failure',
    });
    throw new Error('Current password is incorrect.');
  }
  const strength = validatePasswordStrength(newPassword);
  if (!strength.valid) {
    throw new Error(strength.error || 'New password does not meet complexity requirements.');
  }
  const nextVersion = Number(row.token_version ?? 1) + 1;
  db.prepare('UPDATE admin_users SET password_hash = ?, token_version = ? WHERE id = ?').run(
    hashPassword(newPassword),
    nextVersion,
    userId
  );
  logSecurityEvent({
    eventType: 'admin_password_changed',
    actorType: 'admin',
    actorId: userId,
    actorEmail: String(row.email),
    ip,
    target: `admin:${userId}`,
    details: { tokenVersion: nextVersion },
    status: 'success',
  });
  return { tokenVersion: nextVersion, admin: mapAdminRow(row) };
}
