import { NextRequest, NextResponse } from 'next/server';
import { ORDER_ACCESS_COOKIE_NAME, signOrderReceiptToken } from '@/lib/auth';
import { trackOrder } from '@/lib/repo/orders';
import { checkRateLimit, getClientIp, isHttpsRequest, logSecurityEvent } from '@/lib/security';

export async function GET(req: NextRequest) {
  const ip = getClientIp(req);
  const rl = checkRateLimit(`order-track:${ip}`, 25, 10 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Too many order lookup requests. Please try again shortly.' },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfterSeconds) } }
    );
  }

  try {
    const orderNumber = req.nextUrl.searchParams.get('orderNumber') || '';
    const contact = req.nextUrl.searchParams.get('contact') || '';
    if (!orderNumber.trim() || !contact.trim()) {
      return NextResponse.json(
        { error: 'Both order number and registered email or mobile number are required.' },
        { status: 400 }
      );
    }

    const order = trackOrder(orderNumber, contact);
    if (!order) {
      logSecurityEvent({
        eventType: 'order_track_mismatch',
        actorType: 'anonymous',
        ip,
        target: orderNumber.trim().toUpperCase(),
        status: 'failure',
      });
      return NextResponse.json(
        { error: 'No matching order found. Please check your order number and contact details.' },
        { status: 404 }
      );
    }

    const res = NextResponse.json({ order });
    res.cookies.set(ORDER_ACCESS_COOKIE_NAME, signOrderReceiptToken(order.order_number), {
      httpOnly: true,
      sameSite: 'lax',
      secure: isHttpsRequest(req),
      path: '/',
      maxAge: 60 * 60 * 24 * 3,
    });
    return res;
  } catch (error) {
    console.error('GET /api/orders/track error:', error);
    return NextResponse.json({ error: 'Unable to track order.' }, { status: 500 });
  }
}
