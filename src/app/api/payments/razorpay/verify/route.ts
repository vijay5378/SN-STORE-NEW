import { NextRequest, NextResponse } from 'next/server';
import { ORDER_ACCESS_COOKIE_NAME, signOrderReceiptToken } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { verifyRazorpaySignature } from '@/lib/razorpay';
import { sendTelegramOrderNotification } from '@/lib/telegram';
import { sendOwnerOrderEmail } from '@/lib/email-notifications';
import { createOrder, type CreateOrderInput } from '@/lib/repo/orders';
import {
  checkRateLimit,
  getClientIp,
  isHttpsRequest,
  logSecurityEvent,
  verifyCsrfOrigin,
} from '@/lib/security';

export async function POST(req: NextRequest) {
  if (!verifyCsrfOrigin(req)) {
    return NextResponse.json({ error: 'Cross-origin request rejected.' }, { status: 403 });
  }
  const ip = getClientIp(req);
  const rl = checkRateLimit(`razorpay-verify:${ip}`, 15, 10 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Too many payment verification attempts.' },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfterSeconds) } }
    );
  }

  try {
    const body = (await req.json()) as {
      razorpay_order_id?: string;
      razorpay_payment_id?: string;
      razorpay_signature?: string;
      orderInput?: CreateOrderInput;
    };

    if (
      !body.razorpay_order_id ||
      !body.razorpay_payment_id ||
      !body.razorpay_signature ||
      !body.orderInput
    ) {
      return NextResponse.json({ error: 'Incomplete payment verification payload.' }, { status: 400 });
    }

    const existingPayment = getDb()
      .prepare('SELECT order_number FROM orders WHERE razorpay_payment_id = ?')
      .get(body.razorpay_payment_id) as { order_number: string } | undefined;
    if (existingPayment) {
      logSecurityEvent({
        eventType: 'payment_replay_blocked',
        actorType: 'anonymous',
        ip,
        target: existingPayment.order_number,
        details: { razorpayPaymentId: body.razorpay_payment_id },
        status: 'blocked',
      });
      return NextResponse.json(
        { error: 'This payment reference has already been processed.' },
        { status: 409 }
      );
    }

    const ok = verifyRazorpaySignature({
      razorpayOrderId: body.razorpay_order_id,
      razorpayPaymentId: body.razorpay_payment_id,
      razorpaySignature: body.razorpay_signature,
    });
    if (!ok) {
      logSecurityEvent({
        eventType: 'payment_signature_invalid',
        actorType: 'anonymous',
        ip,
        target: body.razorpay_order_id,
        status: 'blocked',
      });
      void sendTelegramOrderNotification({
        type: 'payment_failed',
        orderNumber: body.razorpay_order_id,
        paymentMethod: 'razorpay',
        orderStatus: 'Failed',
        reason: 'Invalid Razorpay signature',
      });
      return NextResponse.json({ error: 'Invalid payment signature.' }, { status: 400 });
    }

    const order = createOrder({
      ...body.orderInput,
      paymentMethod: 'razorpay',
      razorpayOrderId: body.razorpay_order_id,
      razorpayPaymentId: body.razorpay_payment_id,
    });

    logSecurityEvent({
      eventType: 'payment_verified',
      actorType: 'customer',
      actorEmail: order.customer_email,
      ip,
      target: order.order_number,
      details: { total: order.total, razorpayPaymentId: body.razorpay_payment_id },
      status: 'success',
    });

    void sendTelegramOrderNotification({
      type: 'payment_verified',
      orderNumber: order.order_number,
      customerName: order.customer_name,
      totalAmount: order.total,
      paymentMethod: 'razorpay',
      orderStatus: order.status,
    });

    void sendOwnerOrderEmail({
      orderNumber: order.order_number,
      customerName: order.customer_name,
      customerPhone: order.customer_phone,
      customerEmail: order.customer_email,
      items: (order.items ?? []).map((i) => ({
        name: i.name,
        quantity: i.quantity,
        unitPrice: i.unit_price,
        subtotal: i.line_total,
        image: i.image,
        sku: i.sku,
        productId: i.product_id,
      })),
      totalAmount: order.total,
      paymentMethod: 'razorpay',
      paymentStatus: order.payment_status,
      deliveryAddress: `${order.address_line1}, ${order.city}, ${order.state} - ${order.pincode}`,
      createdAt: order.created_at,
      eventType: 'payment_verified',
    });

    const res = NextResponse.json({ order }, { status: 201 });
    res.cookies.set(ORDER_ACCESS_COOKIE_NAME, signOrderReceiptToken(order.order_number), {
      httpOnly: true,
      sameSite: 'lax',
      secure: isHttpsRequest(req),
      path: '/',
      maxAge: 60 * 60 * 24 * 3,
    });
    return res;
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Payment verification failed.';
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
