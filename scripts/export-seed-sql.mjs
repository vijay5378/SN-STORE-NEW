import fs from 'node:fs';
import { register } from 'node:module';
register(new URL('../tests/esm-loader.mjs', import.meta.url));
const { getDb } = await import('../src/lib/db.ts');
await import('../src/lib/seed.ts');

const db = getDb();
const esc = (v) =>
  v === null || v === undefined ? 'null' : `'${String(v).replace(/'/g, "''")}'`;

const cats = db.prepare('SELECT * FROM categories ORDER BY sort_order ASC, id ASC').all();
const prods = db
  .prepare(
    'SELECT p.*, c.slug as cat_slug FROM products p JOIN categories c ON p.category_id = c.id ORDER BY p.id ASC'
  )
  .all();
const coupons = db.prepare('SELECT * FROM coupons').all();
const siteRows = db.prepare('SELECT * FROM site_content').all();
const admins = db.prepare('SELECT name, email, role, permissions_json, is_active FROM admin_users').all();

let sql = '-- Seed existing SN STORE catalog into Supabase\n';

for (const c of cats) {
  sql += `INSERT INTO public.categories (name, slug, description, image, parent_slug, starting_price, display_order, status) VALUES (${esc(c.name)}, ${esc(c.slug)}, ${esc(c.description)}, ${esc(c.image)}, ${esc(c.parent_slug || '')}, ${Number(c.starting_price || 0)}, ${Number(c.sort_order || 0)}, ${c.is_visible ? "'active'" : "'inactive'"}) ON CONFLICT (slug) DO UPDATE SET name = excluded.name, description = excluded.description, image = excluded.image, parent_slug = excluded.parent_slug, display_order = excluded.display_order, status = excluded.status;\n`;
}

sql += `UPDATE public.categories c SET parent_category_id = p.id FROM public.categories p WHERE c.parent_slug <> '' AND p.slug = c.parent_slug;\n`;

for (const p of prods) {
  const imgs = JSON.parse(String(p.images_json || '[]'));
  const featured = imgs[0] || '';
  const status = !p.is_active ? 'archived' : p.stock <= 0 ? 'out_of_stock' : 'published';
  const slugLit = esc(p.cat_slug);
  sql += `INSERT INTO public.products (name, slug, sku, description, short_description, regular_price, sale_price, category_id, subcategory_id, stock_quantity, low_stock_threshold, product_images, featured_image, materials, dimensions, care_instructions, badge, product_status, is_featured, is_bestseller, is_new_arrival, is_personalisable, is_gift_box_eligible, is_demo_inventory, sales_count) SELECT ${esc(p.name)}, ${esc(p.slug)}, ${esc(p.sku)}, ${esc(p.description)}, ${esc(p.short_description)}, ${Number(p.compare_at_price || p.price)}, ${p.compare_at_price ? Number(p.price) : 'null'}, coalesce((SELECT parent_category_id FROM public.categories WHERE slug = ${slugLit}), (SELECT id FROM public.categories WHERE slug = ${slugLit})), CASE WHEN (SELECT parent_category_id FROM public.categories WHERE slug = ${slugLit}) IS NOT NULL THEN (SELECT id FROM public.categories WHERE slug = ${slugLit}) ELSE null END, ${Number(p.stock || 0)}, ${Number(p.low_stock_threshold || 5)}, ${esc(p.images_json || '[]')}::jsonb, ${esc(featured)}, ${esc(p.materials || '')}, ${esc(p.dimensions || '')}, ${esc(p.care_instructions || '')}, ${esc(p.badge || '')}, ${esc(status)}, ${Boolean(p.is_bestseller)}, ${Boolean(p.is_bestseller)}, ${Boolean(p.is_new_arrival)}, ${Boolean(p.is_personalisable)}, ${Boolean(p.is_gift_box_eligible)}, ${Boolean(p.is_demo_inventory)}, ${Number(p.sales_count || 0)} ON CONFLICT (slug) DO UPDATE SET name = excluded.name, regular_price = excluded.regular_price, sale_price = excluded.sale_price, stock_quantity = excluded.stock_quantity, product_images = excluded.product_images, featured_image = excluded.featured_image, product_status = excluded.product_status;\n`;
}

for (const cp of coupons) {
  sql += `INSERT INTO public.coupons (code, description, discount_type, discount_value, min_order_amount, max_discount_amount, usage_limit, used_count, is_active) VALUES (${esc(cp.code)}, ${esc(cp.description)}, ${esc(cp.discount_type)}, ${Number(cp.discount_value)}, ${Number(cp.min_order_amount || 0)}, ${cp.max_discount_amount ?? 'null'}, ${cp.usage_limit ?? 'null'}, ${Number(cp.used_count || 0)}, ${Boolean(cp.is_active)}) ON CONFLICT (code) DO NOTHING;\n`;
}

for (const a of admins) {
  sql += `INSERT INTO public.admin_users (name, email, role, permissions, is_active) VALUES (${esc(a.name)}, ${esc(a.email)}, ${esc(a.role)}, ${esc(a.permissions_json || '[]')}::jsonb, ${Boolean(a.is_active)}) ON CONFLICT (email) DO NOTHING;\n`;
}

for (const s of siteRows) {
  sql += `INSERT INTO public.site_content (key, value_json) VALUES (${esc(s.key)}, ${esc(s.value_json)}::jsonb) ON CONFLICT (key) DO UPDATE SET value_json = excluded.value_json;\n`;
}

sql += `INSERT INTO public.store_settings (store_name) SELECT 'SN STORE' WHERE NOT EXISTS (SELECT 1 FROM public.store_settings);\n`;

fs.writeFileSync('supabase/migrations/0003_seed_existing_catalog.sql', sql);
console.log('Generated SQL bytes:', sql.length, 'cats:', cats.length, 'prods:', prods.length);
