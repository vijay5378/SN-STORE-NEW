import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/admin-guard';
import { createCoupon, listCoupons } from '@/lib/repo/admin';

export async function GET() {
  const auth = await requireAdmin('coupons');
  if (auth.error) return auth.error;
  const coupons = listCoupons();
  return NextResponse.json({ coupons });
}

export async function POST(req: NextRequest) {
  const auth = await requireAdmin('coupons');
  if (auth.error) return auth.error;

  try {
    const body = (await req.json()) as {
      code?: string;
      description?: string;
      discount_type?: 'percent' | 'fixed';
      discount_value?: number;
      min_order_amount?: number;
      max_discount_amount?: number | null;
      usage_limit?: number | null;
      expires_at?: string | null;
      is_active?: boolean;
    };

    if (!body.code?.trim() || !body.discount_value) {
      return NextResponse.json(
        { error: 'Coupon code and discount value are required.' },
        { status: 400 }
      );
    }

    const coupon = createCoupon({
      code: body.code,
      description: body.description || '',
      discount_type: body.discount_type === 'fixed' ? 'fixed' : 'percent',
      discount_value: Number(body.discount_value),
      min_order_amount: Number(body.min_order_amount || 0),
      max_discount_amount: body.max_discount_amount ? Number(body.max_discount_amount) : null,
      usage_limit: body.usage_limit ? Number(body.usage_limit) : null,
      expires_at: body.expires_at || null,
      is_active: body.is_active !== false,
    });
    return NextResponse.json({ coupon }, { status: 201 });
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Failed to create coupon.';
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
