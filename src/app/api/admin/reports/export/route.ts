import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/admin-guard';
import { toCsv } from '@/lib/format';
import { listAdminOrders, listCustomers } from '@/lib/repo/admin';
import { listProducts } from '@/lib/repo/catalog';

export async function GET(req: NextRequest) {
  const auth = await requireAdmin('reports');
  if (auth.error) return auth.error;

  const type = req.nextUrl.searchParams.get('type') || 'orders';

  if (type === 'products') {
    const products = listProducts({ includeInactive: true, sort: 'bestselling' });
    const csv = toCsv(
      ['ID', 'SKU', 'Name', 'Category', 'Price (INR)', 'Stock', 'Sales Count', 'Status', 'Tag'],
      products.map((p) => [
        p.id,
        p.sku,
        p.name,
        p.category_name || '',
        p.price,
        p.stock,
        p.sales_count,
        p.is_active ? 'Active' : 'Inactive',
        p.is_demo_inventory ? 'Demo Inventory' : 'Live Inventory',
      ])
    );
    return new NextResponse(csv, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': 'attachment; filename="sn-store-products-report.csv"',
      },
    });
  }

  if (type === 'customers') {
    const customers = listCustomers();
    const csv = toCsv(
      ['ID', 'Name', 'Email', 'Phone', 'City', 'State', 'Total Orders', 'Lifetime Spend (INR)', 'Last Order'],
      customers.map((c) => [
        c.id,
        c.name,
        c.email,
        c.phone,
        c.city,
        c.state,
        c.total_orders,
        c.total_spent,
        c.last_order_at || '',
      ])
    );
    return new NextResponse(csv, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': 'attachment; filename="sn-store-customers-report.csv"',
      },
    });
  }

  const orders = listAdminOrders();
  const csv = toCsv(
    [
      'Order Number',
      'Date',
      'Customer',
      'Phone',
      'Email',
      'City',
      'State',
      'PIN Code',
      'Payment Method',
      'Payment Status',
      'Order Status',
      'Coupon',
      'Subtotal (INR)',
      'Discount (INR)',
      'Shipping (INR)',
      'Total (INR)',
      'Gift Message',
    ],
    orders.map((o) => [
      o.order_number,
      o.created_at,
      o.customer_name,
      o.customer_phone,
      o.customer_email,
      o.city,
      o.state,
      o.pincode,
      o.payment_method.toUpperCase(),
      o.payment_status,
      o.status,
      o.coupon_code || '',
      o.subtotal,
      o.discount_amount,
      o.shipping_fee,
      o.total,
      o.gift_message,
    ])
  );

  return new NextResponse(csv, {
    status: 200,
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="sn-store-sales-orders-report.csv"',
    },
  });
}
