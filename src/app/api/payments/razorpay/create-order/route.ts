import { NextRequest, NextResponse } from 'next/server';
import { createRazorpayOrder, getRazorpayConfig } from '@/lib/razorpay';
import { getStoreSettings } from '@/lib/repo/catalog';

export async function GET() {
  const cfg = getRazorpayConfig();
  const settings = getStoreSettings();
  return NextResponse.json({
    configured: cfg.configured,
    keyId: cfg.keyId,
    razorpayEnabled: settings.razorpayEnabled,
  });
}

export async function POST(req: NextRequest) {
  try {
    const cfg = getRazorpayConfig();
    if (!cfg.configured) {
      return NextResponse.json(
        {
          error:
            'Online payment gateway is currently inactive. Complete your order request directly at checkout.',
          razorpayConfigured: false,
        },
        { status: 503 }
      );
    }

    const body = (await req.json()) as { amountInr?: number; receipt?: string };
    const amount = Number(body.amountInr || 0);
    if (!Number.isFinite(amount) || amount <= 0) {
      return NextResponse.json({ error: 'Invalid payment amount.' }, { status: 400 });
    }

    const rzpOrder = await createRazorpayOrder({
      amountInr: amount,
      receipt: body.receipt || `SN-RCPT-${Date.now()}`,
    });

    return NextResponse.json({
      razorpayOrderId: rzpOrder.id,
      amount: rzpOrder.amount,
      currency: rzpOrder.currency,
      keyId: cfg.keyId,
    });
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Unable to initiate Razorpay checkout.';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
