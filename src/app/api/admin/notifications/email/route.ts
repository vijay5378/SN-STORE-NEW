import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/admin-guard';
import { listEmailNotifications, retryEmailNotification } from '@/lib/email-notifications';

export async function GET() {
  const auth = await requireAdmin('orders');
  if (auth instanceof NextResponse) return auth;

  return NextResponse.json({ notifications: listEmailNotifications() });
}

export async function POST(req: NextRequest) {
  const auth = await requireAdmin('orders');
  if (auth instanceof NextResponse) return auth;

  const body = (await req.json().catch(() => ({}))) as { id?: string };
  if (!body.id) {
    return NextResponse.json({ error: 'Notification id is required.' }, { status: 400 });
  }

  const retried = await retryEmailNotification(body.id);
  if (!retried) {
    return NextResponse.json({ error: 'Notification record not found.' }, { status: 404 });
  }

  return NextResponse.json({ notification: retried });
}
