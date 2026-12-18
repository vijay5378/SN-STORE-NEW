export type OrderStatus =
  | 'pending'
  | 'order_placed'
  | 'new'
  | 'confirmed'
  | 'processing'
  | 'packed'
  | 'shipped'
  | 'out_for_delivery'
  | 'delivered'
  | 'cancelled'
  | 'returned';

export type PaymentMethod = 'pending_payment' | 'razorpay';
export type PaymentStatus = 'unpaid' | 'paid' | 'failed' | 'refunded';

export interface CustomerSessionPayload {
  customerAccountId: number;
  customerId: number;
  email: string;
  name: string;
  phone: string;
  scope: 'customer';
  exp: number;
}

export type AdminRole =
  | 'super_admin'
  | 'admin'
  | 'catalog_manager'
  | 'order_manager'
  | 'support_agent';

export type AdminPermission =
  | 'analytics'
  | 'products'
  | 'categories'
  | 'orders'
  | 'customers'
  | 'coupons'
  | 'reports'
  | 'content'
  | 'support'
  | 'settings';

export interface AdminSessionPayload {
  userId: number;
  email: string;
  name: string;
  role: AdminRole;
  permissions: AdminPermission[];
  tokenVersion?: number;
  iat?: number;
  exp: number;
}

export interface SecurityAuditLog {
  id: number;
  event_type: string;
  actor_type: 'admin' | 'customer' | 'system' | 'anonymous';
  actor_id: number | null;
  actor_email: string;
  ip: string;
  target: string;
  details: Record<string, unknown>;
  status: 'success' | 'failure' | 'blocked';
  created_at: string;
}

export const ALL_PERMISSIONS: { key: AdminPermission; label: string }[] = [
  { key: 'analytics', label: 'Dashboard & Sales Analytics' },
  { key: 'products', label: 'Product Catalog & Image Upload' },
  { key: 'categories', label: 'Category Management' },
  { key: 'orders', label: 'Orders & Status Updates' },
  { key: 'customers', label: 'Customer Directory' },
  { key: 'coupons', label: 'Coupons & Discounts' },
  { key: 'reports', label: 'Sales Reports & CSV Export' },
  { key: 'content', label: 'Homepage Banner & CMS' },
  { key: 'support', label: 'Support Inquiries & Reviews' },
  { key: 'settings', label: 'Store Settings & Admin Permissions' },
];

export interface ProductVariant {
  name: string;
  colorHex: string;
  skuSuffix?: string;
  priceDelta?: number;
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  parent_slug: string;
  description: string;
  image: string;
  starting_price: number;
  sort_order: number;
  is_visible: boolean;
  product_count?: number;
  created_at: string;
}

export interface Product {
  id: number;
  name: string;
  slug: string;
  sku: string;
  category_id: number;
  category_name?: string;
  category_slug?: string;
  parent_category_name?: string;
  parent_category_slug?: string;
  price: number;
  compare_at_price: number | null;
  stock: number;
  low_stock_threshold: number;
  short_description: string;
  description: string;
  materials: string;
  dimensions: string;
  care_instructions: string;
  variants: ProductVariant[];
  images: string[];
  badge: string;
  is_bestseller: boolean;
  is_new_arrival: boolean;
  is_personalisable: boolean;
  is_gift_box_eligible: boolean;
  is_demo_inventory: boolean;
  is_active: boolean;
  sales_count: number;
  created_at: string;
  updated_at: string;
}

export interface GiftBoxOption {
  id: number;
  option_type: 'box' | 'extra' | 'packaging';
  name: string;
  subtitle: string;
  price: number;
  image: string;
  is_active: boolean;
  sort_order: number;
}

export interface CustomGiftBoxPayload {
  boxId: number;
  boxName: string;
  boxPrice: number;
  items: {
    productId: number;
    name: string;
    price: number;
    image: string;
  }[];
  extras: {
    optionId: number;
    name: string;
    price: number;
  }[];
  packagingId: number;
  packagingName: string;
  packagingPrice: number;
  cardStyle?: string;
  giftMessage: string;
}

export interface CartItem {
  id: string; // unique client cart line ID
  itemType: 'product' | 'custom_gift_box';
  productId?: number;
  slug?: string;
  name: string;
  sku?: string;
  variant?: string;
  image: string;
  unitPrice: number;
  quantity: number;
  personalisationNote?: string;
  customBox?: CustomGiftBoxPayload;
}

export interface Coupon {
  id: number;
  code: string;
  description: string;
  discount_type: 'percent' | 'fixed';
  discount_value: number;
  min_order_amount: number;
  max_discount_amount: number | null;
  usage_limit: number | null;
  used_count: number;
  expires_at: string | null;
  is_active: boolean;
  created_at: string;
}

export interface OrderItem {
  id: number;
  order_id: number;
  product_id: number | null;
  item_type: 'product' | 'custom_gift_box';
  name: string;
  sku: string;
  variant: string;
  image: string;
  unit_price: number;
  quantity: number;
  line_total: number;
  personalisation_note: string;
  custom_box: CustomGiftBoxPayload | null;
}

export interface OrderStatusEvent {
  id: number;
  order_id: number;
  status: OrderStatus;
  note: string;
  updated_by: string;
  created_at: string;
}

export interface Order {
  id: number;
  order_number: string;
  customer_id: number | null;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  address_line1: string;
  address_line2: string;
  locality: string;
  city: string;
  state: string;
  pincode: string;
  landmark: string;
  payment_method: PaymentMethod;
  payment_status: PaymentStatus;
  razorpay_order_id: string | null;
  razorpay_payment_id: string | null;
  status: OrderStatus;
  subtotal: number;
  shipping_fee: number;
  discount_amount: number;
  coupon_code: string | null;
  total: number;
  gift_message: string;
  delivery_instructions?: string;
  courier_name: string;
  tracking_number: string;
  is_demo: boolean;
  created_at: string;
  updated_at: string;
  items?: OrderItem[];
  history?: OrderStatusEvent[];
}

export interface Customer {
  id: number;
  name: string;
  email: string;
  phone: string;
  city: string;
  state: string;
  total_orders: number;
  total_spent: number;
  last_order_at: string | null;
  created_at: string;
}

export interface Review {
  id: number;
  product_id: number;
  product_name?: string;
  order_number: string;
  customer_name: string;
  customer_city: string;
  rating: number;
  title: string;
  comment: string;
  is_verified_purchase: boolean;
  is_approved: boolean;
  created_at: string;
}

export interface SupportMessage {
  id: number;
  name: string;
  email: string;
  phone: string;
  subject: string;
  order_number: string;
  message: string;
  status: 'open' | 'in_progress' | 'resolved';
  admin_reply: string;
  created_at: string;
  updated_at: string;
}

export interface SiteContent {
  announcement: {
    leftText: string;
    promoText: string;
    promoCode: string;
  };
  hero: {
    eyebrow: string;
    headline: string;
    subtitle: string;
    primaryCtaText: string;
    primaryCtaHref: string;
    secondaryCtaText: string;
    secondaryCtaHref: string;
    image: string;
    highlights: { title: string; subtitle: string }[];
  };
  giftBoxBand: {
    eyebrow: string;
    headline: string;
    description: string;
    image: string;
    ctaText: string;
  };
  collections: {
    title: string;
    subtitle: string;
    description: string;
    ctaText: string;
    href: string;
    image: string;
    bgClass: string;
  }[];
  atelierStory: {
    eyebrow: string;
    headline: string;
    paragraph1: string;
    paragraph2: string;
    ctaText: string;
    image: string;
  };
  gallery: {
    handle: string;
    headline: string;
    subtitle: string;
    images: { src: string; alt: string; caption: string }[];
  };
}

export interface StoreSettings {
  storeName: string;
  tagline: string;
  supportEmail: string;
  supportPhone: string;
  supportHours: string;
  studioAddress: string;
  freeShippingThreshold: number;
  standardShippingFee: number;
  razorpayEnabled: boolean;
  razorpaySandboxMode: boolean;
  gstIncludedNote: string;
  // Social Media & Contact Settings
  instagramUsername: string;
  instagramUrl: string;
  whatsappNumber: string;
  whatsappWelcomeMessage: string;
  whatsappSupportMessage: string;
}

export interface AdminUser {
  id: number;
  name: string;
  email: string;
  role: AdminRole;
  permissions: AdminPermission[];
  is_active: boolean;
  last_login_at: string | null;
  created_at: string;
}
