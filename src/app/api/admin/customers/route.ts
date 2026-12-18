import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/admin-guard';
import { listCustomers } from '@/lib/repo/admin';

export async function GET(req: NextRequest) {
  const auth = await requireAdmin('customers');
  if (auth.error) return auth.error;

  const search = req.nextUrl.searchParams.get('search') || undefined;
  const customers = listCustomers(search);
  return NextResponse.json({ customers });
}
