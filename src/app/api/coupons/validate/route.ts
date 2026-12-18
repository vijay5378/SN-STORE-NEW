import { NextRequest, NextResponse } from 'next/server';
import { validateCoupon } from '@/lib/repo/orders';

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { code?: string; subtotal?: number };
    const result = validateCoupon(body.code || '', Number(body.subtotal || 0));
    return NextResponse.json(result, { status: result.valid ? 200 : 400 });
  } catch (error) {
    console.error('POST /api/coupons/validate error:', error);
    return NextResponse.json({ valid: false, message: 'Failed to validate coupon.' }, { status: 500 });
  }
}
