import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/admin-guard';
import { sendTelegramOrderNotification } from '@/lib/telegram';

export async function POST() {
  const auth = await requireAdmin('settings');
  if (auth instanceof NextResponse) return auth;

  const result = await sendTelegramOrderNotification({
    type: 'test',
    orderNumber: 'SN-TEST-ADMIN',
    customerName: 'SN STORE Admin',
    totalAmount: 100,
    paymentMethod: 'Test',
    orderStatus: 'Verified',
  });

  if (!result.ok) {
    return NextResponse.json({ error: result.error || 'Failed to send test message' }, { status: 502 });
  }
  return NextResponse.json({ ok: true });
}
