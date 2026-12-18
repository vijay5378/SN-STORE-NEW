import { NextResponse } from 'next/server';
import { getAuthenticatedCustomerData } from '@/lib/repo/customer-accounts';

export async function GET() {
  const data = await getAuthenticatedCustomerData();
  if (!data) {
    return NextResponse.json({ account: null, orders: [] }, { status: 200 });
  }
  return NextResponse.json({
    account: {
      id: data.session.customerAccountId,
      customer_id: data.session.customerId,
      name: data.session.name,
      email: data.session.email,
      phone: data.session.phone,
    },
    orders: data.orders,
  });
}
