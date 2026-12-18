import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/admin-guard';
import { listAdminOrders } from '@/lib/repo/admin';

export async function GET(req: NextRequest) {
  const auth = await requireAdmin('orders');
  if (auth.error) return auth.error;

  const status = req.nextUrl.searchParams.get('status') || 'all';
  const search = req.nextUrl.searchParams.get('search') || '';
  const orders = listAdminOrders({ status, search });
  return NextResponse.json({ orders });
}
