import { NextRequest, NextResponse } from 'next/server';
import { sendTelegramOrderNotification } from '@/lib/telegram';
import { sendOwnerOrderEmail } from '@/lib/email-notifications';
import { ORDER_ACCESS_COOKIE_NAME, signOrderReceiptToken } from '@/lib/auth';
import { isValidIndianPhone, isValidIndianPin } from '@/lib/format';
import { createOrder, type CreateOrderInput } from '@/lib/repo/orders';
import { checkRateLimit, getClientIp, isHttpsRequest, verifyCsrfOrigin } from '@/lib/security';

export async function POST(req: NextRequest) {
  if (!verifyCsrfOrigin(req)) {
    return NextResponse.json({ error: 'Cross-origin request rejected.' }, { status: 403 });
  }
  const ip = getClientIp(req);
  const rl = checkRateLimit(`checkout:${ip}`, 15, 10 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Too many order attempts. Please wait a few minutes before trying again.' },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfterSeconds) } }
    );
  }

  try {
    const body = (await req.json()) as Partial<CreateOrderInput>;

    if (!body.customerName?.trim()) {
      return NextResponse.json({ error: 'Please enter your full name.' }, { status: 400 });
    }
    if (!body.customerPhone?.trim() || !isValidIndianPhone(body.customerPhone)) {
      return NextResponse.json(
        { error: 'Please enter a valid 10-digit Indian mobile number.' },
        { status: 400 }
      );
    }
    if (body.customerEmail?.trim() && !body.customerEmail.includes('@')) {
      return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 });
    }
    if (!body.addressLine1?.trim() || !body.city?.trim() || !body.state?.trim()) {
      return NextResponse.json(
        { error: 'Please complete your house number, city, and state.' },
        { status: 400 }
      );
    }
    if (!body.pincode?.trim() || !isValidIndianPin(body.pincode)) {
      return NextResponse.json(
        { error: 'Please enter a valid 6-digit Indian PIN code.' },
        { status: 400 }
      );
    }
    if (!body.items || body.items.length === 0) {
      return NextResponse.json({ error: 'Your shopping bag is empty.' }, { status: 400 });
    }

    const paymentMethod = body.paymentMethod === 'razorpay' ? 'razorpay' : 'pending_payment';
    if (paymentMethod === 'razorpay' && !body.razorpayPaymentId) {
      return NextResponse.json(
        { error: 'Online payment verification is required before completing online orders.' },
        { status: 400 }
      );
    }

    const order = createOrder({
      customerName: body.customerName,
      customerEmail: body.customerEmail || '',
      customerPhone: body.customerPhone,
      addressLine1: body.addressLine1,
      addressLine2: body.addressLine2,
      locality: body.locality,
      city: body.city,
      state: body.state,
      pincode: body.pincode,
      landmark: body.landmark,
      deliveryInstructions: body.deliveryInstructions,
      idempotencyKey: body.idempotencyKey,
      paymentMethod,
      couponCode: body.couponCode,
      giftMessage: body.giftMessage,
      razorpayOrderId: body.razorpayOrderId,
      razorpayPaymentId: body.razorpayPaymentId,
      items: body.items,
    });

    void sendTelegramOrderNotification({
      type: 'order_created',
      orderNumber: order.order_number,
      customerName: order.customer_name,
      totalAmount: order.total,
      paymentMethod: order.payment_method,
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
      paymentMethod: order.payment_method,
      paymentStatus: order.payment_status,
      deliveryAddress: `${order.address_line1}, ${order.city}, ${order.state} - ${order.pincode}`,
      createdAt: order.created_at,
      eventType: 'order_created',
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
    const message = error instanceof Error ? error.message : 'Unable to place order.';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
