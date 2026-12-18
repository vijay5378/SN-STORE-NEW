import { getSupabaseAdminClient } from './supabase';
import type { Category, Order, Product, StoreSettings } from './types';

export async function syncProductToSupabase(
  product: Product,
  categorySlug?: string
): Promise<void> {
  const sb = getSupabaseAdminClient();
  if (!sb) return;
  try {
    let catId: number | null = null;
    let subId: number | null = null;
    if (categorySlug) {
      const { data: catRow } = await sb
        .from('categories')
        .select('id, parent_category_id')
        .eq('slug', categorySlug)
        .maybeSingle();
      if (catRow) {
        catId = catRow.parent_category_id ?? catRow.id;
        subId = catRow.parent_category_id ? catRow.id : null;
      }
    }
    const status = !product.is_active
      ? 'archived'
      : product.stock <= 0
        ? 'out_of_stock'
        : 'published';

    await sb.from('products').upsert(
      {
        name: product.name,
        slug: product.slug,
        sku: product.sku,
        description: product.description,
        short_description: product.short_description,
        regular_price: product.compare_at_price || product.price,
        sale_price: product.compare_at_price ? product.price : null,
        ...(catId ? { category_id: catId, subcategory_id: subId } : {}),
        stock_quantity: product.stock,
        low_stock_threshold: product.low_stock_threshold,
        product_images: product.images,
        featured_image: product.images[0] || '',
        materials: product.materials,
        dimensions: product.dimensions,
        care_instructions: product.care_instructions,
        badge: product.badge,
        product_status: status,
        is_featured: product.is_bestseller,
        is_bestseller: product.is_bestseller,
        is_new_arrival: product.is_new_arrival,
        is_personalisable: product.is_personalisable,
        is_gift_box_eligible: product.is_gift_box_eligible,
        is_demo_inventory: product.is_demo_inventory,
        sales_count: product.sales_count,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'slug' }
    );
  } catch (err) {
    console.warn('Supabase product sync skipped/warn:', err);
  }
}

export async function deleteProductFromSupabase(skuOrSlug: string): Promise<void> {
  const sb = getSupabaseAdminClient();
  if (!sb) return;
  try {
    await sb.from('products').delete().or(`slug.eq.${skuOrSlug},sku.eq.${skuOrSlug}`);
  } catch (err) {
    console.warn('Supabase product delete warn:', err);
  }
}

export async function syncCategoryToSupabase(category: Category): Promise<void> {
  const sb = getSupabaseAdminClient();
  if (!sb) return;
  try {
    await sb.from('categories').upsert(
      {
        name: category.name,
        slug: category.slug,
        description: category.description,
        image: category.image,
        parent_slug: category.parent_slug || '',
        starting_price: category.starting_price,
        display_order: category.sort_order,
        status: category.is_visible ? 'active' : 'inactive',
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'slug' }
    );
  } catch (err) {
    console.warn('Supabase category sync warn:', err);
  }
}

export async function syncOrderToSupabase(order: Order): Promise<void> {
  const sb = getSupabaseAdminClient();
  if (!sb) return;
  try {
    const { data: existing } = await sb
      .from('orders')
      .select('id')
      .eq('order_number', order.order_number)
      .maybeSingle();
    if (existing) return;

    const { data: prodRows } = await sb.from('products').select('id, sku');
    const prodIdBySku = new Map<string, number>();
    for (const r of prodRows || []) {
      prodIdBySku.set(String(r.sku), Number(r.id));
    }

    const itemsPayload = (order.items || []).map((it) => ({
      product_id: it.sku ? (prodIdBySku.get(it.sku) ?? null) : null,
      item_type: it.item_type,
      name: it.name,
      image: it.image,
      sku: it.sku,
      quantity: it.quantity,
      variant: it.variant,
      unit_price: it.unit_price,
      personalisation_note: it.personalisation_note,
      custom_box: it.custom_box,
    }));

    await sb.rpc('create_sn_order_tx', {
      p_order_number: order.order_number,
      p_customer_name: order.customer_name,
      p_phone: order.customer_phone,
      p_email: order.customer_email || '',
      p_address: order.address_line1,
      p_address_line2: order.address_line2 || '',
      p_locality: order.locality || '',
      p_city: order.city,
      p_state: order.state,
      p_pincode: order.pincode,
      p_landmark: order.landmark || '',
      p_delivery_instructions: order.delivery_instructions || '',
      p_idempotency_key: '',
      p_payment_method: order.payment_method,
      p_payment_status: order.payment_status,
      p_order_status: order.status,
      p_subtotal: order.subtotal,
      p_delivery_charge: order.shipping_fee,
      p_discount: order.discount_amount,
      p_coupon_code: order.coupon_code || '',
      p_total_amount: order.total,
      p_gift_message: order.gift_message || '',
      p_items: itemsPayload,
    });

    // Record custom gift hamper items in gift_hamper_orders table as well
    for (const it of order.items || []) {
      if (it.item_type === 'custom_gift_box' && it.custom_box) {
        await sb.from('gift_hamper_orders').insert({
          order_number: order.order_number,
          customer_name: order.customer_name,
          phone: order.customer_phone,
          email: order.customer_email || '',
          selected_products: it.custom_box.items || [],
          custom_message: it.custom_box.giftMessage || order.gift_message || '',
          packaging_preference: `${it.custom_box.boxName} · ${it.custom_box.packagingName}`,
          total_amount: it.line_total,
          order_status: 'new',
        });
      }
    }
  } catch (err) {
    console.warn('Supabase order sync warn:', err);
  }
}

export async function syncOrderStatusToSupabase(order: Order): Promise<void> {
  const sb = getSupabaseAdminClient();
  if (!sb) return;
  try {
    await sb
      .from('orders')
      .update({
        order_status: order.status,
        payment_status: order.payment_status,
        courier_name: order.courier_name,
        tracking_number: order.tracking_number,
        updated_at: new Date().toISOString(),
      })
      .eq('order_number', order.order_number);
  } catch (err) {
    console.warn('Supabase order status sync warn:', err);
  }
}

export async function syncStoreSettingsToSupabase(settings: StoreSettings): Promise<void> {
  const sb = getSupabaseAdminClient();
  if (!sb) return;
  try {
    const { data: firstRow } = await sb.from('store_settings').select('id').limit(1).maybeSingle();
    const payload = {
      store_name: settings.storeName,
      tagline: settings.tagline,
      contact_email: settings.supportEmail,
      contact_number: settings.supportPhone,
      whatsapp_number: settings.whatsappNumber,
      instagram_username: settings.instagramUsername,
      instagram_url: settings.instagramUrl,
      delivery_settings: {
        freeShippingThreshold: settings.freeShippingThreshold,
        standardShippingFee: settings.standardShippingFee,
      },
      updated_at: new Date().toISOString(),
    };
    if (firstRow) {
      await sb.from('store_settings').update(payload).eq('id', firstRow.id);
    } else {
      await sb.from('store_settings').insert(payload);
    }
  } catch (err) {
    console.warn('Supabase store_settings sync warn:', err);
  }
}
