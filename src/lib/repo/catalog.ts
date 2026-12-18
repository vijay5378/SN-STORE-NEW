import { expandCategorySlugs, getParentCategoryForSlug } from '../categories';
import { getDb } from '../db';
import { DEFAULT_SITE_CONTENT, DEFAULT_STORE_SETTINGS } from '../seed';
import { normalizeStoreSettings } from '../social';
import type {
  Category,
  GiftBoxOption,
  Product,
  ProductVariant,
  Review,
  SiteContent,
  StoreSettings,
} from '../types';

function mapProductRow(row: Record<string, unknown>): Product {
  let variants: ProductVariant[] = [];
  let images: string[] = [];
  try {
    variants = JSON.parse(String(row.variants_json || '[]'));
  } catch {
    variants = [];
  }
  try {
    images = JSON.parse(String(row.images_json || '[]'));
  } catch {
    images = [];
  }
  const categorySlug = row.category_slug ? String(row.category_slug) : undefined;
  const parentCat = getParentCategoryForSlug(categorySlug);
  return {
    id: Number(row.id),
    name: String(row.name),
    slug: String(row.slug),
    sku: String(row.sku),
    category_id: Number(row.category_id),
    category_name: row.category_name ? String(row.category_name) : undefined,
    category_slug: categorySlug,
    parent_category_name: parentCat?.name,
    parent_category_slug: parentCat?.slug,
    price: Number(row.price),
    compare_at_price: row.compare_at_price !== null && row.compare_at_price !== undefined ? Number(row.compare_at_price) : null,
    stock: Number(row.stock),
    low_stock_threshold: Number(row.low_stock_threshold),
    short_description: String(row.short_description),
    description: String(row.description),
    materials: String(row.materials || ''),
    dimensions: String(row.dimensions || ''),
    care_instructions: String(row.care_instructions || ''),
    variants,
    images,
    badge: String(row.badge || ''),
    is_bestseller: Boolean(row.is_bestseller),
    is_new_arrival: Boolean(row.is_new_arrival),
    is_personalisable: Boolean(row.is_personalisable),
    is_gift_box_eligible: Boolean(row.is_gift_box_eligible),
    is_demo_inventory: Boolean(row.is_demo_inventory),
    is_active: Boolean(row.is_active),
    sales_count: Number(row.sales_count || 0),
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
  };
}

export function listCategories(options?: { includeHidden?: boolean }): Category[] {
  const db = getDb();
  const where = options?.includeHidden ? '' : 'WHERE c.is_visible = 1';
  const rows = db
    .prepare(
      `SELECT c.*,
        (SELECT COUNT(*) FROM products p WHERE p.category_id = c.id AND p.is_active = 1) AS product_count
       FROM categories c
       ${where}
       ORDER BY c.sort_order ASC, c.id ASC`
    )
    .all() as Record<string, unknown>[];

  return rows.map((r) => ({
    id: Number(r.id),
    name: String(r.name),
    slug: String(r.slug),
    parent_slug: String(r.parent_slug || ''),
    description: String(r.description || ''),
    image: String(r.image || ''),
    starting_price: Number(r.starting_price || 0),
    sort_order: Number(r.sort_order || 0),
    is_visible: Boolean(r.is_visible),
    product_count: Number(r.product_count || 0),
    created_at: String(r.created_at),
  }));
}

export interface ProductQueryFilters {
  search?: string;
  category?: string; // comma-separated slugs or single slug
  minPrice?: number;
  maxPrice?: number;
  bestseller?: boolean;
  newArrival?: boolean;
  personalisable?: boolean;
  inStockOnly?: boolean;
  giftBoxEligible?: boolean;
  sort?: 'featured' | 'bestselling' | 'price-asc' | 'price-desc' | 'newest';
  includeInactive?: boolean;
}

export function listProducts(filters: ProductQueryFilters = {}): Product[] {
  const db = getDb();
  const clauses: string[] = [];
  const params: (string | number)[] = [];

  if (!filters.includeInactive) {
    clauses.push('p.is_active = 1');
  }

  if (filters.search?.trim()) {
    const q = `%${filters.search.trim().toLowerCase()}%`;
    clauses.push(
      '(LOWER(p.name) LIKE ? OR LOWER(p.short_description) LIKE ? OR LOWER(p.sku) LIKE ? OR LOWER(c.name) LIKE ?)'
    );
    params.push(q, q, q, q);
  }

  if (filters.category?.trim() && filters.category !== 'all') {
    const rawSlugs = filters.category
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);
    const slugs = expandCategorySlugs(rawSlugs);
    if (slugs.length > 0) {
      clauses.push(`c.slug IN (${slugs.map(() => '?').join(',')})`);
      params.push(...slugs);
    }
  }

  if (typeof filters.minPrice === 'number' && !Number.isNaN(filters.minPrice)) {
    clauses.push('p.price >= ?');
    params.push(filters.minPrice);
  }

  if (typeof filters.maxPrice === 'number' && !Number.isNaN(filters.maxPrice)) {
    clauses.push('p.price <= ?');
    params.push(filters.maxPrice);
  }

  if (filters.bestseller) clauses.push('p.is_bestseller = 1');
  if (filters.newArrival) clauses.push('p.is_new_arrival = 1');
  if (filters.personalisable) clauses.push('p.is_personalisable = 1');
  if (filters.inStockOnly) clauses.push('p.stock > 0');
  if (filters.giftBoxEligible) clauses.push('p.is_gift_box_eligible = 1');

  const whereSql = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';

  let orderSql = 'p.is_bestseller DESC, p.sales_count DESC, p.id ASC';
  switch (filters.sort) {
    case 'bestselling':
      orderSql = 'p.sales_count DESC, p.id ASC';
      break;
    case 'price-asc':
      orderSql = 'p.price ASC, p.id ASC';
      break;
    case 'price-desc':
      orderSql = 'p.price DESC, p.id ASC';
      break;
    case 'newest':
      orderSql = 'p.is_new_arrival DESC, p.created_at DESC, p.id DESC';
      break;
  }

  const rows = db
    .prepare(
      `SELECT p.*, c.name AS category_name, c.slug AS category_slug
       FROM products p
       JOIN categories c ON p.category_id = c.id
       ${whereSql}
       ORDER BY ${orderSql}`
    )
    .all(...params) as Record<string, unknown>[];

  return rows.map(mapProductRow);
}

export function getProductBySlug(slug: string): Product | null {
  const db = getDb();
  const row = db
    .prepare(
      `SELECT p.*, c.name AS category_name, c.slug AS category_slug
       FROM products p
       JOIN categories c ON p.category_id = c.id
       WHERE p.slug = ?`
    )
    .get(slug) as Record<string, unknown> | undefined;
  return row ? mapProductRow(row) : null;
}

export function getProductById(id: number): Product | null {
  const db = getDb();
  const row = db
    .prepare(
      `SELECT p.*, c.name AS category_name, c.slug AS category_slug
       FROM products p
       JOIN categories c ON p.category_id = c.id
       WHERE p.id = ?`
    )
    .get(id) as Record<string, unknown> | undefined;
  return row ? mapProductRow(row) : null;
}

export function getRelatedProducts(product: Product, limit = 4): Product[] {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT p.*, c.name AS category_name, c.slug AS category_slug
       FROM products p
       JOIN categories c ON p.category_id = c.id
       WHERE p.is_active = 1 AND p.id != ?
       ORDER BY
         CASE WHEN p.category_id = ? THEN 0 ELSE 1 END,
         p.is_bestseller DESC,
         p.sales_count DESC
       LIMIT ?`
    )
    .all(product.id, product.category_id, limit) as Record<string, unknown>[];

  return rows.map(mapProductRow);
}

export function listGiftBoxOptions(): GiftBoxOption[] {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT * FROM gift_box_options
       WHERE is_active = 1
       ORDER BY option_type ASC, sort_order ASC, id ASC`
    )
    .all() as Record<string, unknown>[];

  return rows.map((r) => ({
    id: Number(r.id),
    option_type: String(r.option_type) as GiftBoxOption['option_type'],
    name: String(r.name),
    subtitle: String(r.subtitle || ''),
    price: Number(r.price || 0),
    image: String(r.image || ''),
    is_active: Boolean(r.is_active),
    sort_order: Number(r.sort_order || 0),
  }));
}

export function getProductReviews(productId: number, includeUnapproved = false): Review[] {
  const db = getDb();
  const where = includeUnapproved
    ? 'WHERE r.product_id = ?'
    : 'WHERE r.product_id = ? AND r.is_approved = 1';
  const rows = db
    .prepare(
      `SELECT r.*, p.name AS product_name
       FROM reviews r
       JOIN products p ON r.product_id = p.id
       ${where}
       ORDER BY r.created_at DESC`
    )
    .all(productId) as Record<string, unknown>[];

  return rows.map((r) => ({
    id: Number(r.id),
    product_id: Number(r.product_id),
    product_name: r.product_name ? String(r.product_name) : undefined,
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

export function listRecentVerifiedReviews(limit = 6): (Review & { product_slug?: string })[] {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT r.*, p.name AS product_name, p.slug AS product_slug
       FROM reviews r
       JOIN products p ON r.product_id = p.id
       WHERE r.is_verified_purchase = 1 AND r.is_approved = 1
       ORDER BY r.created_at DESC
       LIMIT ?`
    )
    .all(limit) as Record<string, unknown>[];

  return rows.map((r) => ({
    id: Number(r.id),
    product_id: Number(r.product_id),
    product_name: r.product_name ? String(r.product_name) : undefined,
    product_slug: r.product_slug ? String(r.product_slug) : undefined,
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

export function createReview(input: {
  productId: number;
  orderNumber?: string;
  customerName: string;
  customerCity?: string;
  rating: number;
  title?: string;
  comment: string;
}): Review {
  const db = getDb();
  const normalizedOrder = (input.orderNumber || '').trim().toUpperCase().replace(/^#/, '');
  if (!normalizedOrder) {
    throw new Error(
      'Please enter your delivered Order Number (e.g. SN-2050) to submit a verified review.'
    );
  }

  const deliveredMatch = db
    .prepare(
      `SELECT o.id
       FROM orders o
       JOIN order_items oi ON oi.order_id = o.id
       WHERE UPPER(REPLACE(o.order_number, '#', '')) = ?
         AND o.status = 'delivered'
         AND (oi.product_id = ? OR oi.item_type = 'custom_gift_box')
       LIMIT 1`
    )
    .get(normalizedOrder, input.productId) as { id: number } | undefined;

  if (!deliveredMatch) {
    throw new Error(
      `Order #${normalizedOrder} was not found as a delivered order containing this item.`
    );
  }

  const isVerified = 1;

  const now = new Date().toISOString();
  const info = db
    .prepare(
      `INSERT INTO reviews (
        product_id, order_number, customer_name, customer_city,
        rating, title, comment, is_verified_purchase, is_approved, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`
    )
    .run(
      input.productId,
      normalizedOrder,
      input.customerName.trim(),
      (input.customerCity || '').trim(),
      Math.min(5, Math.max(1, Math.round(input.rating))),
      (input.title || '').trim(),
      input.comment.trim(),
      isVerified,
      now
    );

  const row = db
    .prepare('SELECT * FROM reviews WHERE id = ?')
    .get(Number(info.lastInsertRowid)) as Record<string, unknown>;

  return {
    id: Number(row.id),
    product_id: Number(row.product_id),
    order_number: String(row.order_number || ''),
    customer_name: String(row.customer_name),
    customer_city: String(row.customer_city || ''),
    rating: Number(row.rating),
    title: String(row.title || ''),
    comment: String(row.comment),
    is_verified_purchase: Boolean(row.is_verified_purchase),
    is_approved: Boolean(row.is_approved),
    created_at: String(row.created_at),
  };
}

export function getSiteContent(): SiteContent {
  const db = getDb();
  const row = db.prepare("SELECT value_json FROM site_content WHERE key = 'site_content'").get() as
    | { value_json: string }
    | undefined;
  if (!row) return DEFAULT_SITE_CONTENT;
  try {
    return { ...DEFAULT_SITE_CONTENT, ...(JSON.parse(row.value_json) as Partial<SiteContent>) };
  } catch {
    return DEFAULT_SITE_CONTENT;
  }
}

export function updateSiteContent(content: SiteContent): SiteContent {
  const db = getDb();
  const now = new Date().toISOString();
  db.prepare(
    `INSERT INTO site_content (key, value_json, updated_at)
     VALUES ('site_content', ?, ?)
     ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = excluded.updated_at`
  ).run(JSON.stringify(content), now);
  return content;
}

export function getStoreSettings(): StoreSettings {
  const db = getDb();
  const row = db.prepare("SELECT value_json FROM site_content WHERE key = 'store_settings'").get() as
    | { value_json: string }
    | undefined;
  if (!row) return normalizeStoreSettings(DEFAULT_STORE_SETTINGS);
  try {
    const parsed = JSON.parse(row.value_json) as Record<string, unknown>;
    delete parsed.codEnabled;
    delete parsed.codMaxAmount;
    return normalizeStoreSettings({ ...DEFAULT_STORE_SETTINGS, ...(parsed as Partial<StoreSettings>) });
  } catch {
    return normalizeStoreSettings(DEFAULT_STORE_SETTINGS);
  }
}

export function updateStoreSettings(settings: StoreSettings): StoreSettings {
  const db = getDb();
  const sanitized = { ...(settings as unknown as Record<string, unknown>) };
  delete sanitized.codEnabled;
  delete sanitized.codMaxAmount;
  const normalized = normalizeStoreSettings(sanitized as unknown as StoreSettings);
  const now = new Date().toISOString();
  db.prepare(
    `INSERT INTO site_content (key, value_json, updated_at)
     VALUES ('store_settings', ?, ?)
     ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = excluded.updated_at`
  ).run(JSON.stringify(normalized), now);
  return normalized;
}
