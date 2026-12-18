import { getDb, runInTransaction } from '../db';
import '../seed';
import { syncOrderToGoogleSheets } from '../sheets-sync';
import { syncOrderToSupabase } from '../supabase-sync';
import { getStoreSettings } from './catalog';
import type {
  Coupon,
  CustomGiftBoxPayload,
  Order,
  OrderItem,
  OrderStatus,
  OrderStatusEvent,
  PaymentMethod,
} from '../types';

export interface CouponValidationResult {
  valid: boolean;
  code: string;
  discountAmount: number;
  message: string;
  coupon?: Coupon;
}

function mapCoupon(row: Record<string, unknown>): Coupon {
  return {
    id: Number(row.id),
    code: String(row.code),
    description: String(row.description || ''),
    discount_type: String(row.discount_type) as Coupon['discount_type'],
    discount_value: Number(row.discount_value),
    min_order_amount: Number(row.min_order_amount || 0),
    max_discount_amount:
      row.max_discount_amount !== null && row.max_discount_amount !== undefined
        ? Number(row.max_discount_amount)
        : null,
    usage_limit:
      row.usage_limit !== null && row.usage_limit !== undefined ? Number(row.usage_limit) : null,
    used_count: Number(row.used_count || 0),
    expires_at: row.expires_at ? String(row.expires_at) : null,
    is_active: Boolean(row.is_active),
    created_at: String(row.created_at),
  };
}

export function validateCoupon(rawCode: string, subtotal: number): CouponValidationResult {
  const code = rawCode.trim().toUpperCase();
  if (!code) {
    return { valid: false, code: '', discountAmount: 0, message: 'Enter a coupon code.' };
  }

  const db = getDb();
  const row = db
    .prepare('SELECT * FROM coupons WHERE UPPER(code) = ?')
    .get(code) as Record<string, unknown> | undefined;

  if (!row) {
    return { valid: false, code, discountAmount: 0, message: `Coupon "${code}" was not found.` };
  }

  const coupon = mapCoupon(row);

  if (!coupon.is_active) {
    return { valid: false, code, discountAmount: 0, message: `Coupon ${code} is currently paused.` };
  }
  if (coupon.expires_at && new Date(coupon.expires_at).getTime() < Date.now()) {
    return { valid: false, code, discountAmount: 0, message: `Coupon ${code} has expired.` };
  }
  if (coupon.usage_limit !== null && coupon.used_count >= coupon.usage_limit) {
    return { valid: false, code, discountAmount: 0, message: `Coupon ${code} usage limit reached.` };
  }
  if (subtotal < coupon.min_order_amount) {
    return {
      valid: false,
      code,
      discountAmount: 0,
      message: `Minimum order of ₹${coupon.min_order_amount.toLocaleString('en-IN')} required for ${code}.`,
    };
  }

  let discount =
    coupon.discount_type === 'percent'
      ? Math.round((subtotal * coupon.discount_value) / 100)
      : coupon.discount_value;

  if (coupon.max_discount_amount !== null) {
    discount = Math.min(discount, coupon.max_discount_amount);
  }
  discount = Math.min(discount, subtotal);

  return {
    valid: true,
    code: coupon.code,
    discountAmount: discount,
    message: `${coupon.code} applied — you saved ₹${discount.toLocaleString('en-IN')}.`,
    coupon,
  };
}

export interface CreateOrderInputItem {
  itemType: 'product' | 'custom_gift_box';
  productId?: number;
  variant?: string;
  quantity: number;
  personalisationNote?: string;
  customBox?: CustomGiftBoxPayload;
}

export interface CreateOrderInput {
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  addressLine1: string;
  addressLine2?: string;
  locality?: string;
  city: string;
  state: string;
  pincode: string;
  landmark?: string;
  deliveryInstructions?: string;
  idempotencyKey?: string;
  paymentMethod: PaymentMethod;
  couponCode?: string;
  giftMessage?: string;
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  items: CreateOrderInputItem[];
}

export function createOrder(input: CreateOrderInput): Order {
  const settings = getStoreSettings();
  if (!input.items || input.items.length === 0) {
    throw new Error('Your shopping bag is empty.');
  }

  return createOrderTransaction(input, settings);
}

function createOrderTransaction(input: CreateOrderInput, settings: ReturnType<typeof getStoreSettings>): Order {
  const createdOrder = runInTransaction((db) => {
    const now = new Date().toISOString();

    if (input.idempotencyKey?.trim()) {
      const existingOrd = db
        .prepare('SELECT order_number FROM orders WHERE idempotency_key = ?')
        .get(input.idempotencyKey.trim()) as { order_number: string } | undefined;
      if (existingOrd) {
        const loaded = getOrderByNumber(existingOrd.order_number);
        if (loaded) return loaded;
      }
    }

    const prodSelect = db.prepare(
      'SELECT id, name, sku, price, stock, variants_json, images_json, is_active FROM products WHERE id = ?'
    );
    const giftOptSelect = db.prepare(
      'SELECT id, option_type, name, price, image, is_active FROM gift_box_options WHERE id = ?'
    );
    const decrementStock = db.prepare(
      'UPDATE products SET stock = stock - ?, sales_count = sales_count + ?, updated_at = ? WHERE id = ? AND stock >= ?'
    );

    const verifiedLines: {
      productId: number | null;
      itemType: 'product' | 'custom_gift_box';
      name: string;
      sku: string;
      variant: string;
      image: string;
      unitPrice: number;
      quantity: number;
      lineTotal: number;
      personalisationNote: string;
      customBoxJson: string | null;
    }[] = [];

    let subtotal = 0;

    for (const reqItem of input.items) {
      const qty = Math.max(1, Math.min(20, Math.round(reqItem.quantity || 1)));

      if (reqItem.itemType === 'custom_gift_box' && reqItem.customBox) {
        const boxRow = giftOptSelect.get(reqItem.customBox.boxId) as
          | { id: number; name: string; price: number; image: string; is_active: number }
          | undefined;
        if (!boxRow || !boxRow.is_active) {
          throw new Error('Selected gift hamper style is unavailable.');
        }

        const packRow = giftOptSelect.get(reqItem.customBox.packagingId) as
          | { id: number; name: string; price: number; is_active: number }
          | undefined;
        const packPrice = packRow && packRow.is_active ? Number(packRow.price) : 0;
        const packName = packRow ? packRow.name : 'Blush Silk Ribbon';

        let boxUnitPrice = Number(boxRow.price) + packPrice;
        const verifiedSubItems: CustomGiftBoxPayload['items'] = [];

        if (!reqItem.customBox.items || reqItem.customBox.items.length === 0) {
          throw new Error('Please choose at least one item inside your custom gift hamper.');
        }

        for (const sub of reqItem.customBox.items) {
          const p = prodSelect.get(sub.productId) as
            | { id: number; name: string; price: number; stock: number; images_json: string; is_active: number }
            | undefined;
          if (!p || !p.is_active) {
            throw new Error(`One of the items in your gift hamper (${sub.name}) is no longer available.`);
          }
          const stockRes = decrementStock.run(qty, qty, now, p.id, qty);
          if (stockRes.changes === 0) {
            throw new Error(`Insufficient stock for "${p.name}". Only ${p.stock} left.`);
          }
          const imgs = JSON.parse(p.images_json || '[]') as string[];
          boxUnitPrice += Number(p.price);
          verifiedSubItems.push({
            productId: p.id,
            name: p.name,
            price: Number(p.price),
            image: imgs[0] ?? '/images/gift-hamper-studio.jpg',
          });
        }

        const verifiedExtras: CustomGiftBoxPayload['extras'] = [];
        for (const ext of reqItem.customBox.extras ?? []) {
          const eRow = giftOptSelect.get(ext.optionId) as
            | { id: number; name: string; price: number; is_active: number }
            | undefined;
          if (eRow && eRow.is_active) {
            boxUnitPrice += Number(eRow.price);
            verifiedExtras.push({
              optionId: eRow.id,
              name: eRow.name,
              price: Number(eRow.price),
            });
          }
        }

        const sanitizedCustomBox: CustomGiftBoxPayload = {
          boxId: boxRow.id,
          boxName: boxRow.name,
          boxPrice: Number(boxRow.price),
          items: verifiedSubItems,
          extras: verifiedExtras,
          packagingId: packRow?.id ?? reqItem.customBox.packagingId,
          packagingName: packName,
          packagingPrice: packPrice,
          cardStyle: reqItem.customBox.cardStyle ? String(reqItem.customBox.cardStyle).trim() : undefined,
          giftMessage: (reqItem.customBox.giftMessage || '').trim(),
        };

        const lineTotal = boxUnitPrice * qty;
        subtotal += lineTotal;
        verifiedLines.push({
          productId: null,
          itemType: 'custom_gift_box',
          name: `Custom ${boxRow.name} (${verifiedSubItems.length} items)`,
          sku: `SN-HMP-${boxRow.id}`,
          variant: packName,
          image: boxRow.image || '/images/gift-hamper-studio.jpg',
          unitPrice: boxUnitPrice,
          quantity: qty,
          lineTotal,
          personalisationNote: sanitizedCustomBox.giftMessage,
          customBoxJson: JSON.stringify(sanitizedCustomBox),
        });
      } else {
        if (!reqItem.productId) {
          throw new Error('Invalid cart item missing product ID.');
        }
        const p = prodSelect.get(reqItem.productId) as
          | {
              id: number;
              name: string;
              sku: string;
              price: number;
              stock: number;
              variants_json: string;
              images_json: string;
              is_active: number;
            }
          | undefined;
        if (!p || !p.is_active) {
          throw new Error('A product in your bag is no longer available.');
        }
        const stockRes = decrementStock.run(qty, qty, now, p.id, qty);
        if (stockRes.changes === 0) {
          throw new Error(`Insufficient stock for "${p.name}". Only ${p.stock} left.`);
        }
        const imgs = JSON.parse(p.images_json || '[]') as string[];
        const unitPrice = Number(p.price);
        const lineTotal = unitPrice * qty;
        subtotal += lineTotal;

        verifiedLines.push({
          productId: p.id,
          itemType: 'product',
          name: p.name,
          sku: p.sku,
          variant: (reqItem.variant || '').trim(),
          image: imgs[0] ?? '/images/hero-multi-category.jpg',
          unitPrice,
          quantity: qty,
          lineTotal,
          personalisationNote: (reqItem.personalisationNote || '').trim(),
          customBoxJson: null,
        });
      }
    }

    // Coupon validation inside transaction
    let discountAmount = 0;
    let appliedCouponCode: string | null = null;
    if (input.couponCode?.trim()) {
      const couponRes = validateCoupon(input.couponCode, subtotal);
      if (!couponRes.valid || !couponRes.coupon) {
        throw new Error(couponRes.message);
      }
      discountAmount = couponRes.discountAmount;
      appliedCouponCode = couponRes.code;
      db.prepare('UPDATE coupons SET used_count = used_count + 1 WHERE id = ?').run(couponRes.coupon.id);
    }

    const netAfterDiscount = Math.max(0, subtotal - discountAmount);
    const shippingFee =
      netAfterDiscount >= settings.freeShippingThreshold ? 0 : settings.standardShippingFee;
    const total = netAfterDiscount + shippingFee;

    // Upsert Customer (supporting optional email by falling back to phone match)
    const emailNorm = (input.customerEmail || '').trim().toLowerCase();
    const phoneDigits = input.customerPhone.replace(/\D/g, '').slice(-10);
    let existingCustomer = emailNorm
      ? (db.prepare('SELECT id FROM customers WHERE LOWER(email) = ?').get(emailNorm) as
          | { id: number }
          | undefined)
      : undefined;

    if (!existingCustomer && phoneDigits.length >= 10) {
      existingCustomer = db
        .prepare("SELECT id FROM customers WHERE REPLACE(REPLACE(phone, '+91', ''), ' ', '') LIKE ? LIMIT 1")
        .get(`%${phoneDigits}`) as { id: number } | undefined;
    }

    const customerRecordEmail = emailNorm || `guest-${phoneDigits || Date.now()}@no-email.snstore.local`;

    let customerId: number;
    if (existingCustomer) {
      customerId = existingCustomer.id;
      db.prepare(
        `UPDATE customers
         SET name = ?, phone = ?, city = ?, state = ?,
             total_orders = total_orders + 1,
             total_spent = total_spent + ?,
             last_order_at = ?
         WHERE id = ?`
      ).run(
        input.customerName.trim(),
        input.customerPhone.trim(),
        input.city.trim(),
        input.state.trim(),
        total,
        now,
        customerId
      );
    } else {
      const custRes = db
        .prepare(
          `INSERT INTO customers (name, email, phone, city, state, total_orders, total_spent, last_order_at, created_at)
           VALUES (?, ?, ?, ?, ?, 1, ?, ?, ?)`
        )
        .run(
          input.customerName.trim(),
          customerRecordEmail,
          input.customerPhone.trim(),
          input.city.trim(),
          input.state.trim(),
          total,
          now,
          now
        );
      customerId = Number(custRes.lastInsertRowid);
    }

    // Generate next order number SN-XXXX
    const lastOrd = db
      .prepare('SELECT id FROM orders ORDER BY id DESC LIMIT 1')
      .get() as { id: number } | undefined;
    const nextNum = 2050 + (lastOrd ? lastOrd.id : 0);
    const orderNumber = `SN-${nextNum}`;

    const isPaidOnline = input.paymentMethod === 'razorpay' && Boolean(input.razorpayPaymentId);
    const paymentStatus = isPaidOnline ? 'paid' : 'unpaid';
    const initialStatus: OrderStatus = isPaidOnline ? 'confirmed' : 'pending';

    const ordRes = db
      .prepare(
        `INSERT INTO orders (
          order_number, customer_id, customer_name, customer_email, customer_phone,
          address_line1, address_line2, locality, city, state, pincode, landmark,
          delivery_instructions, idempotency_key,
          payment_method, payment_status, razorpay_order_id, razorpay_payment_id,
          status, subtotal, shipping_fee, discount_amount, coupon_code, total,
          gift_message, courier_name, tracking_number, is_demo, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '', '', 0, ?, ?)`
      )
      .run(
        orderNumber,
        customerId,
        input.customerName.trim(),
        emailNorm,
        input.customerPhone.trim(),
        input.addressLine1.trim(),
        (input.addressLine2 || '').trim(),
        (input.locality || '').trim(),
        input.city.trim(),
        input.state.trim(),
        input.pincode.trim(),
        (input.landmark || '').trim(),
        (input.deliveryInstructions || '').trim(),
        input.idempotencyKey?.trim() || null,
        input.paymentMethod,
        paymentStatus,
        input.razorpayOrderId ?? null,
        input.razorpayPaymentId ?? null,
        initialStatus,
        subtotal,
        shippingFee,
        discountAmount,
        appliedCouponCode,
        total,
        (input.giftMessage || '').trim(),
        now,
        now
      );

    const orderId = Number(ordRes.lastInsertRowid);

    const insertItemStmt = db.prepare(
      `INSERT INTO order_items (
        order_id, product_id, item_type, name, sku, variant, image,
        unit_price, quantity, line_total, personalisation_note, custom_box_json
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );

    for (const line of verifiedLines) {
      insertItemStmt.run(
        orderId,
        line.productId,
        line.itemType,
        line.name,
        line.sku,
        line.variant,
        line.image,
        line.unitPrice,
        line.quantity,
        line.lineTotal,
        line.personalisationNote,
        line.customBoxJson
      );
    }

    db.prepare(
      `INSERT INTO order_status_history (order_id, status, note, updated_by, created_at)
       VALUES (?, ?, ?, 'Customer', ?)`
    ).run(
      orderId,
      initialStatus,
      isPaidOnline
        ? 'Online payment verified & order confirmed'
        : 'Order placed online (payment pending)',
      now
    );

    const created = getOrderByNumber(orderNumber);
    if (!created) {
      throw new Error('Failed to load created order.');
    }
    return created;
  });

  syncOrderToGoogleSheets(createdOrder);
  void syncOrderToSupabase(createdOrder);
  return createdOrder;
}

export function mapOrderRow(
  row: Record<string, unknown>,
  items?: OrderItem[],
  history?: OrderStatusEvent[]
): Order {
  return {
    id: Number(row.id),
    order_number: String(row.order_number),
    customer_id: row.customer_id !== null ? Number(row.customer_id) : null,
    customer_name: String(row.customer_name),
    customer_email: String(row.customer_email),
    customer_phone: String(row.customer_phone),
    address_line1: String(row.address_line1),
    address_line2: String(row.address_line2 || ''),
    locality: String(row.locality || ''),
    city: String(row.city),
    state: String(row.state),
    pincode: String(row.pincode),
    landmark: String(row.landmark || ''),
    payment_method: String(row.payment_method) as Order['payment_method'],
    payment_status: String(row.payment_status) as Order['payment_status'],
    razorpay_order_id: row.razorpay_order_id ? String(row.razorpay_order_id) : null,
    razorpay_payment_id: row.razorpay_payment_id ? String(row.razorpay_payment_id) : null,
    status: String(row.status) as OrderStatus,
    subtotal: Number(row.subtotal),
    shipping_fee: Number(row.shipping_fee || 0),
    discount_amount: Number(row.discount_amount || 0),
    coupon_code: row.coupon_code ? String(row.coupon_code) : null,
    total: Number(row.total),
    gift_message: String(row.gift_message || ''),
    delivery_instructions: row.delivery_instructions ? String(row.delivery_instructions) : '',
    courier_name: String(row.courier_name || ''),
    tracking_number: String(row.tracking_number || ''),
    is_demo: Boolean(row.is_demo),
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
    items,
    history,
  };
}

export function getOrderItemsAndHistory(orderId: number): {
  items: OrderItem[];
  history: OrderStatusEvent[];
} {
  const db = getDb();
  const itemRows = db
    .prepare('SELECT * FROM order_items WHERE order_id = ? ORDER BY id ASC')
    .all(orderId) as Record<string, unknown>[];

  const items: OrderItem[] = itemRows.map((r) => {
    let customBox: CustomGiftBoxPayload | null = null;
    if (r.custom_box_json) {
      try {
        customBox = JSON.parse(String(r.custom_box_json)) as CustomGiftBoxPayload;
      } catch {
        customBox = null;
      }
    }
    return {
      id: Number(r.id),
      order_id: Number(r.order_id),
      product_id: r.product_id !== null ? Number(r.product_id) : null,
      item_type: String(r.item_type) as OrderItem['item_type'],
      name: String(r.name),
      sku: String(r.sku || ''),
      variant: String(r.variant || ''),
      image: String(r.image || ''),
      unit_price: Number(r.unit_price),
      quantity: Number(r.quantity),
      line_total: Number(r.line_total),
      personalisation_note: String(r.personalisation_note || ''),
      custom_box: customBox,
    };
  });

  const histRows = db
    .prepare('SELECT * FROM order_status_history WHERE order_id = ? ORDER BY created_at ASC, id ASC')
    .all(orderId) as Record<string, unknown>[];

  const history: OrderStatusEvent[] = histRows.map((h) => ({
    id: Number(h.id),
    order_id: Number(h.order_id),
    status: String(h.status) as OrderStatus,
    note: String(h.note || ''),
    updated_by: String(h.updated_by || 'System'),
    created_at: String(h.created_at),
  }));

  return { items, history };
}

export function getOrderByNumber(orderNumber: string): Order | null {
  const db = getDb();
  const clean = orderNumber.trim().toUpperCase().replace(/^#/, '');
  const row = db
    .prepare("SELECT * FROM orders WHERE UPPER(REPLACE(order_number, '#', '')) = ?")
    .get(clean) as Record<string, unknown> | undefined;
  if (!row) return null;
  const { items, history } = getOrderItemsAndHistory(Number(row.id));
  return mapOrderRow(row, items, history);
}

export function trackOrder(orderNumber: string, contact?: string): Order | null {
  if (!orderNumber?.trim() || !contact?.trim()) return null;
  const order = getOrderByNumber(orderNumber);
  if (!order) return null;

  const q = contact.trim().toLowerCase();
  const qDigits = q.replace(/\D/g, '').slice(-10);
  const phoneDigits = order.customer_phone.replace(/\D/g, '').slice(-10);

  if (order.customer_email.toLowerCase() === q || (qDigits.length >= 8 && phoneDigits === qDigits)) {
    return order;
  }
  return null;
}
