-- Transactional Order Creation & Stock Management RPCs
create or replace function public.create_sn_order_tx(
  p_order_number text,
  p_customer_name text,
  p_phone text,
  p_email text,
  p_address text,
  p_address_line2 text,
  p_locality text,
  p_city text,
  p_state text,
  p_pincode text,
  p_landmark text,
  p_delivery_instructions text,
  p_idempotency_key text,
  p_payment_method text,
  p_payment_status text,
  p_order_status text,
  p_subtotal integer,
  p_delivery_charge integer,
  p_discount integer,
  p_coupon_code text,
  p_total_amount integer,
  p_gift_message text,
  p_items jsonb
)
returns bigint
language plpgsql
security definer
set search_path = public
as $$
declare
  v_customer_id bigint;
  v_order_id bigint;
  v_item jsonb;
  v_prod record;
  v_qty integer;
  v_unit_price integer;
  v_existing_id bigint;
begin
  if p_idempotency_key is not null and p_idempotency_key <> '' then
    select id into v_existing_id from public.orders where idempotency_key = p_idempotency_key;
    if v_existing_id is not null then
      return v_existing_id;
    end if;
  end if;

  -- Upsert customer by email
  insert into public.customers (name, phone, email, city, state, total_orders, total_spent, last_order_at)
  values (p_customer_name, p_phone, lower(trim(p_email)), p_city, p_state, 1, p_total_amount, now())
  on conflict (email) do update set
    name = excluded.name,
    phone = excluded.phone,
    city = excluded.city,
    state = excluded.state,
    total_orders = public.customers.total_orders + 1,
    total_spent = public.customers.total_spent + p_total_amount,
    last_order_at = now()
  returning id into v_customer_id;

  insert into public.orders (
    order_number, customer_id, customer_name, phone, email, address, address_line2,
    locality, city, state, pincode, landmark, delivery_instructions, idempotency_key,
    subtotal, delivery_charge, discount, coupon_code, total_amount,
    payment_method, payment_status, order_status, gift_message
  ) values (
    p_order_number, v_customer_id, p_customer_name, p_phone, lower(trim(p_email)), p_address, p_address_line2,
    p_locality, p_city, p_state, p_pincode, p_landmark, p_delivery_instructions, nullif(p_idempotency_key, ''),
    p_subtotal, p_delivery_charge, p_discount, nullif(p_coupon_code, ''), p_total_amount,
    p_payment_method, p_payment_status, p_order_status, p_gift_message
  ) returning id into v_order_id;

  for v_item in select * from jsonb_array_elements(p_items)
  loop
    v_qty := (v_item->>'quantity')::integer;
    if (v_item->>'product_id') is not null then
      select id, name, featured_image, sku, regular_price, sale_price, stock_quantity
        into v_prod
        from public.products
        where id = (v_item->>'product_id')::bigint
        for update;

      if v_prod.id is null then
        raise exception 'Product not found';
      end if;
      if v_prod.stock_quantity < v_qty then
        raise exception 'Insufficient stock for %', v_prod.name;
      end if;

      v_unit_price := coalesce(v_prod.sale_price, v_prod.regular_price);

      update public.products
        set stock_quantity = stock_quantity - v_qty,
            sales_count = sales_count + v_qty,
            product_status = case when (stock_quantity - v_qty) <= 0 then 'out_of_stock' else product_status end,
            updated_at = now()
        where id = v_prod.id;

      insert into public.inventory_logs (product_id, previous_stock, new_stock, change_reason)
      values (v_prod.id, v_prod.stock_quantity, v_prod.stock_quantity - v_qty, 'Order ' || p_order_number);

      insert into public.order_items (
        order_id, product_id, item_type, product_name_snapshot, product_image_snapshot,
        sku_snapshot, quantity, selected_variant, unit_price, total_price, personalisation_note
      ) values (
        v_order_id, v_prod.id, 'product', v_prod.name, v_prod.featured_image,
        v_prod.sku, v_qty, coalesce(v_item->>'variant', ''), v_unit_price, v_unit_price * v_qty,
        coalesce(v_item->>'personalisation_note', '')
      );
    else
      v_unit_price := coalesce((v_item->>'unit_price')::integer, 0);
      insert into public.order_items (
        order_id, product_id, item_type, product_name_snapshot, product_image_snapshot,
        sku_snapshot, quantity, selected_variant, unit_price, total_price, personalisation_note, custom_box_json
      ) values (
        v_order_id, null, coalesce(v_item->>'item_type', 'custom_gift_box'),
        coalesce(v_item->>'name', 'Custom Gift Hamper'),
        coalesce(v_item->>'image', ''),
        coalesce(v_item->>'sku', 'SN-HAMPER'),
        v_qty, coalesce(v_item->>'variant', ''), v_unit_price, v_unit_price * v_qty,
        coalesce(v_item->>'personalisation_note', ''), v_item->'custom_box'
      );
    end if;
  end loop;

  insert into public.order_status_history (order_id, status, note, updated_by)
  values (v_order_id, p_order_status, 'Order placed online', 'Customer');

  return v_order_id;
end;
$$;

revoke all on function public.create_sn_order_tx from public;
grant execute on function public.create_sn_order_tx to service_role;
