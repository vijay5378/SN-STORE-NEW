import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/admin-guard';
import { updateOrderStatus } from '@/lib/repo/admin';
import { getClientIp, logSecurityEvent, verifyCsrfOrigin } from '@/lib/security';
import { syncOrderStatusToGoogleSheets } from '@/lib/sheets-sync';
import { syncOrderStatusToSupabase } from '@/lib/supabase-sync';
import type { OrderStatus } from '@/lib/types';

const VALID_STATUSES: OrderStatus[] = [
  'pending',
  'order_placed',
  'new',
  'confirmed',
  'processing',
  'packed',
  'shipped',
  'out_for_delivery',
  'delivered',
  'cancelled',
  'returned',
];

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!verifyCsrfOrigin(req)) {
    return NextResponse.json({ error: 'Cross-origin request rejected.' }, { status: 403 });
  }
  const auth = await requireAdmin('orders');
  if (auth.error) return auth.error;

  try {
    const { id } = await context.params;
    const body = (await req.json()) as {
      status?: OrderStatus;
      courierName?: string;
      trackingNumber?: string;
      note?: string;
    };

    if (!body.status || !VALID_STATUSES.includes(body.status)) {
      return NextResponse.json({ error: 'Invalid order status.' }, { status: 400 });
    }

    const order = updateOrderStatus({
      orderId: Number(id),
      status: body.status,
      courierName: body.courierName,
      trackingNumber: body.trackingNumber,
      note: body.note,
      updatedBy: auth.session.name,
    });

    syncOrderStatusToGoogleSheets(order);
    void syncOrderStatusToSupabase(order);
    logSecurityEvent({
      eventType: 'order_status_updated',
      actorType: 'admin',
      actorId: auth.session.userId,
      actorEmail: auth.session.email,
      ip: getClientIp(req),
      target: order.order_number,
      details: { status: body.status },
      status: 'success',
    });

    return NextResponse.json({ order });
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Failed to update order.';
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
