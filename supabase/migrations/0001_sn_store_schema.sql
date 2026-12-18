-- SN STORE — Initial PostgreSQL Schema, RLS Policies & Storage Buckets
-- Compatible with Supabase (Postgres 15+)

-- 1. Categories (Main categories & subcategories via parent_category_id)
create table if not exists public.categories (
  id bigint generated always as identity primary key,
  name text not null,
  slug text not null unique,
  description text not null default '',
  image text not null default '',
  parent_category_id bigint references public.categories(id) on delete set null,
  parent_slug text not null default '',
  starting_price integer not null default 0,
  display_order integer not null default 0,
  status text not null default 'active' check (status in ('active', 'inactive')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_categories_slug on public.categories(slug);
create index if not exists idx_categories_parent on public.categories(parent_category_id);

-- 2. Products
create table if not exists public.products (
  id bigint generated always as identity primary key,
  name text not null,
  slug text not null unique,
  sku text not null unique,
  description text not null default '',
  short_description text not null default '',
  regular_price integer not null check (regular_price >= 0),
  sale_price integer check (sale_price is null or sale_price >= 0),
  category_id bigint not null references public.categories(id) on delete restrict,
  subcategory_id bigint references public.categories(id) on delete set null,
  stock_quantity integer not null default 0 check (stock_quantity >= 0),
  low_stock_threshold integer not null default 5,
  product_images jsonb not null default '[]'::jsonb,
  featured_image text not null default '',
  materials text not null default '',
  dimensions text not null default '',
  care_instructions text not null default '',
  badge text not null default '',
  product_status text not null default 'published' check (product_status in ('draft', 'published', 'out_of_stock', 'archived')),
  is_featured boolean not null default false,
  is_bestseller boolean not null default false,
  is_new_arrival boolean not null default false,
  is_personalisable boolean not null default false,
  is_gift_box_eligible boolean not null default true,
  is_demo_inventory boolean not null default false,
  sales_count integer not null default 0,
  seo_title text not null default '',
  seo_description text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_products_slug on public.products(slug);
create index if not exists idx_products_category on public.products(category_id);
create index if not exists idx_products_subcategory on public.products(subcategory_id);
create index if not exists idx_products_status on public.products(product_status);

-- 3. Product Variants
create table if not exists public.product_variants (
  id bigint generated always as identity primary key,
  product_id bigint not null references public.products(id) on delete cascade,
  variant_name text not null,
  variant_value text not null,
  color_hex text not null default '#D4A564',
  sku text not null,
  price integer not null default 0 check (price >= 0),
  stock_quantity integer not null default 0 check (stock_quantity >= 0),
  status text not null default 'active' check (status in ('active', 'inactive')),
  created_at timestamptz not null default now()
);

create index if not exists idx_variants_product on public.product_variants(product_id);

-- 4. Customers
create table if not exists public.customers (
  id bigint generated always as identity primary key,
  auth_user_id uuid unique,
  name text not null,
  phone text not null,
  email text not null unique,
  city text not null default '',
  state text not null default '',
  total_orders integer not null default 0,
  total_spent integer not null default 0,
  last_order_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_customers_email on public.customers(email);
create index if not exists idx_customers_phone on public.customers(phone);

-- 5. Orders
create table if not exists public.orders (
  id bigint generated always as identity primary key,
  order_number text not null unique,
  customer_id bigint references public.customers(id) on delete set null,
  customer_name text not null,
  phone text not null,
  email text not null default '',
  address text not null,
  address_line2 text not null default '',
  locality text not null default '',
  city text not null,
  state text not null,
  pincode text not null,
  landmark text not null default '',
  delivery_instructions text not null default '',
  idempotency_key text unique,
  subtotal integer not null default 0,
  delivery_charge integer not null default 0,
  discount integer not null default 0,
  coupon_code text,
  total_amount integer not null default 0,
  payment_method text not null default 'cod' check (payment_method in ('cod', 'pending_payment', 'razorpay')),
  payment_status text not null default 'pending' check (payment_status in ('pending', 'unpaid', 'paid', 'failed', 'refunded')),
  razorpay_order_id text,
  razorpay_payment_id text unique,
  order_status text not null default 'new' check (order_status in ('new', 'pending', 'order_placed', 'confirmed', 'processing', 'packed', 'shipped', 'out_for_delivery', 'delivered', 'cancelled', 'returned')),
  gift_message text not null default '',
  courier_name text not null default '',
  tracking_number text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_orders_number on public.orders(order_number);
create index if not exists idx_orders_customer on public.orders(customer_id);
create index if not exists idx_orders_status on public.orders(order_status);
create index if not exists idx_orders_created on public.orders(created_at desc);

-- 6. Order Items (preserves snapshot even if product is later deleted)
create table if not exists public.order_items (
  id bigint generated always as identity primary key,
  order_id bigint not null references public.orders(id) on delete cascade,
  product_id bigint references public.products(id) on delete set null,
  item_type text not null default 'product' check (item_type in ('product', 'custom_gift_box')),
  product_name_snapshot text not null,
  product_image_snapshot text not null default '',
  sku_snapshot text not null default '',
  quantity integer not null check (quantity > 0),
  selected_variant text not null default '',
  unit_price integer not null default 0,
  total_price integer not null default 0,
  personalisation_note text not null default '',
  custom_box_json jsonb
);

create index if not exists idx_order_items_order on public.order_items(order_id);

-- 7. Order Status History
create table if not exists public.order_status_history (
  id bigint generated always as identity primary key,
  order_id bigint not null references public.orders(id) on delete cascade,
  status text not null,
  note text not null default '',
  updated_by text not null default 'System',
  created_at timestamptz not null default now()
);

create index if not exists idx_order_history_order on public.order_status_history(order_id);

-- 8. Gift Hamper Orders ("Build Your Own Gift Hamper")
create table if not exists public.gift_hamper_orders (
  id bigint generated always as identity primary key,
  order_number text not null default '',
  customer_name text not null,
  phone text not null,
  email text not null default '',
  selected_products jsonb not null default '[]'::jsonb,
  custom_message text not null default '',
  packaging_preference text not null default '',
  total_amount integer not null default 0,
  order_status text not null default 'new' check (order_status in ('new', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_gift_hamper_orders_status on public.gift_hamper_orders(order_status);

-- 9. Inventory Logs
create table if not exists public.inventory_logs (
  id bigint generated always as identity primary key,
  product_id bigint not null references public.products(id) on delete cascade,
  previous_stock integer not null,
  new_stock integer not null,
  change_reason text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists idx_inventory_logs_product on public.inventory_logs(product_id);

-- 10. Coupons, Reviews, Support Messages, Newsletter
create table if not exists public.coupons (
  id bigint generated always as identity primary key,
  code text not null unique,
  description text not null default '',
  discount_type text not null check (discount_type in ('percent', 'fixed')),
  discount_value integer not null,
  min_order_amount integer not null default 0,
  max_discount_amount integer,
  usage_limit integer,
  used_count integer not null default 0,
  expires_at timestamptz,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.reviews (
  id bigint generated always as identity primary key,
  product_id bigint not null references public.products(id) on delete cascade,
  order_number text not null default '',
  customer_name text not null,
  customer_city text not null default '',
  rating integer not null check (rating between 1 and 5),
  title text not null default '',
  comment text not null default '',
  is_verified_purchase boolean not null default false,
  is_approved boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.support_messages (
  id bigint generated always as identity primary key,
  name text not null,
  email text not null,
  phone text not null default '',
  subject text not null default '',
  order_number text not null default '',
  message text not null,
  status text not null default 'open' check (status in ('open', 'in_progress', 'resolved')),
  admin_reply text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 11. Store Settings & Site Content
create table if not exists public.store_settings (
  id bigint generated always as identity primary key,
  store_name text not null default 'SN STORE',
  tagline text not null default 'Discover Things You''ll Love.',
  contact_email text not null default 'care@snstore.in',
  contact_number text not null default '+91 96500 57634',
  whatsapp_number text not null default '9650057634',
  instagram_username text not null default '@sn_store59',
  instagram_url text not null default 'https://www.instagram.com/sn_store59/',
  announcement_bar jsonb not null default '{}'::jsonb,
  delivery_settings jsonb not null default '{}'::jsonb,
  extra_settings jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.site_content (
  key text primary key,
  value_json jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- 12. Admin Users & Security Audit Logs
create table if not exists public.admin_users (
  id bigint generated always as identity primary key,
  auth_user_id uuid unique,
  name text not null,
  email text not null unique,
  role text not null default 'admin' check (role in ('super_admin', 'admin', 'catalog_manager', 'order_manager', 'support_agent')),
  permissions jsonb not null default '[]'::jsonb,
  is_active boolean not null default true,
  last_login_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.security_audit_logs (
  id bigint generated always as identity primary key,
  event_type text not null,
  actor_type text not null,
  actor_id bigint,
  actor_email text not null default '',
  ip text not null default '',
  target text not null default '',
  details jsonb not null default '{}'::jsonb,
  status text not null default 'success',
  created_at timestamptz not null default now()
);

-- ==========================================================
-- ROW LEVEL SECURITY (RLS)
-- ==========================================================
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.product_variants enable row level security;
alter table public.customers enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.order_status_history enable row level security;
alter table public.gift_hamper_orders enable row level security;
alter table public.inventory_logs enable row level security;
alter table public.coupons enable row level security;
alter table public.reviews enable row level security;
alter table public.support_messages enable row level security;
alter table public.store_settings enable row level security;
alter table public.site_content enable row level security;
alter table public.admin_users enable row level security;
alter table public.security_audit_logs enable row level security;

-- Helper function checking active admin mapped to Supabase Auth UID (stored in private schema)
create schema if not exists private;
revoke all on schema private from public;

create or replace function private.is_active_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.admin_users au
    where au.auth_user_id = (select auth.uid())
      and au.is_active = true
  );
$$;

-- Public catalog read policies (active categories, published products, active variants, approved reviews, storefront settings)
create policy "Public read active categories" on public.categories
  for select to anon, authenticated
  using (status = 'active');

create policy "Public read published products" on public.products
  for select to anon, authenticated
  using (product_status in ('published', 'out_of_stock'));

create policy "Public read active variants" on public.product_variants
  for select to anon, authenticated
  using (status = 'active');

create policy "Public read approved reviews" on public.reviews
  for select to anon, authenticated
  using (is_approved = true);

create policy "Public read store settings" on public.store_settings
  for select to anon, authenticated
  using (true);

create policy "Public read site content" on public.site_content
  for select to anon, authenticated
  using (true);

-- Authenticated admin full management policies
create policy "Admins manage categories" on public.categories
  for all to authenticated using (private.is_active_admin()) with check (private.is_active_admin());

create policy "Admins manage products" on public.products
  for all to authenticated using (private.is_active_admin()) with check (private.is_active_admin());

create policy "Admins manage variants" on public.product_variants
  for all to authenticated using (private.is_active_admin()) with check (private.is_active_admin());

create policy "Admins manage customers" on public.customers
  for all to authenticated using (private.is_active_admin()) with check (private.is_active_admin());

create policy "Admins manage orders" on public.orders
  for all to authenticated using (private.is_active_admin()) with check (private.is_active_admin());

create policy "Admins manage order items" on public.order_items
  for all to authenticated using (private.is_active_admin()) with check (private.is_active_admin());

create policy "Admins manage order history" on public.order_status_history
  for all to authenticated using (private.is_active_admin()) with check (private.is_active_admin());

create policy "Admins manage gift hampers" on public.gift_hamper_orders
  for all to authenticated using (private.is_active_admin()) with check (private.is_active_admin());

create policy "Admins manage inventory logs" on public.inventory_logs
  for all to authenticated using (private.is_active_admin()) with check (private.is_active_admin());

create policy "Admins manage coupons" on public.coupons
  for all to authenticated using (private.is_active_admin()) with check (private.is_active_admin());

create policy "Admins manage reviews" on public.reviews
  for all to authenticated using (private.is_active_admin()) with check (private.is_active_admin());

create policy "Admins manage support messages" on public.support_messages
  for all to authenticated using (private.is_active_admin()) with check (private.is_active_admin());

create policy "Admins manage store settings" on public.store_settings
  for all to authenticated using (private.is_active_admin()) with check (private.is_active_admin());

create policy "Admins manage site content" on public.site_content
  for all to authenticated using (private.is_active_admin()) with check (private.is_active_admin());

create policy "Admins read own admin record" on public.admin_users
  for select to authenticated using (auth_user_id = (select auth.uid()) or private.is_active_admin());

create policy "Admins read security logs" on public.security_audit_logs
  for select to authenticated using (private.is_active_admin());

-- Customers can read only their own customer & order rows when signed in via Supabase Auth
create policy "Customers read own profile" on public.customers
  for select to authenticated using (auth_user_id = (select auth.uid()));

create policy "Customers read own orders" on public.orders
  for select to authenticated using (
    customer_id in (select id from public.customers where auth_user_id = (select auth.uid()))
  );

-- ==========================================================
-- STORAGE BUCKETS & POLICIES
-- ==========================================================
insert into storage.buckets (id, name, public)
values
  ('product-images', 'product-images', true),
  ('category-images', 'category-images', true),
  ('website-banners', 'website-banners', true),
  ('gift-hamper-images', 'gift-hamper-images', true)
on conflict (id) do update set public = excluded.public;

create policy "Public read store buckets" on storage.objects
  for select to anon, authenticated
  using (bucket_id in ('product-images', 'category-images', 'website-banners', 'gift-hamper-images'));

create policy "Admins insert store buckets" on storage.objects
  for insert to authenticated
  with check (
    bucket_id in ('product-images', 'category-images', 'website-banners', 'gift-hamper-images')
    and private.is_active_admin()
  );

create policy "Admins update store buckets" on storage.objects
  for update to authenticated
  using (
    bucket_id in ('product-images', 'category-images', 'website-banners', 'gift-hamper-images')
    and private.is_active_admin()
  )
  with check (
    bucket_id in ('product-images', 'category-images', 'website-banners', 'gift-hamper-images')
    and private.is_active_admin()
  );

create policy "Admins delete store buckets" on storage.objects
  for delete to authenticated
  using (
    bucket_id in ('product-images', 'category-images', 'website-banners', 'gift-hamper-images')
    and private.is_active_admin()
  );
