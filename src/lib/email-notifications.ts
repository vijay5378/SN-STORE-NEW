export interface OrderEmailItem {
  name: string;
  quantity: number;
  unitPrice: number;
}

export interface OrderEmailPayload {
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  items: OrderEmailItem[];
  totalAmount: number;
  paymentMethod: string;
  paymentStatus: string;
  deliveryAddress: string;
  createdAt: string;
  eventType: 'order_created' | 'payment_verified';
}

export interface EmailNotificationRecord {
  id: string;
  orderNumber: string;
  eventType: string;
  recipient: string;
  status: 'sent' | 'failed';
  messageId?: string;
  error?: string;
  createdAt: string;
  payload: OrderEmailPayload;
}

const OWNER_EMAIL = 'snstore590@gmail.com';
const sentKeys = new Set<string>();
const notificationHistory: EmailNotificationRecord[] = [];

export function listEmailNotifications(): EmailNotificationRecord[] {
  return [...notificationHistory].reverse();
}

export async function sendOwnerOrderEmail(
  payload: OrderEmailPayload,
  forceRetry = false
): Promise<EmailNotificationRecord> {
  const dedupKey = `${payload.eventType}:${payload.orderNumber}`;
  if (!forceRetry && sentKeys.has(dedupKey)) {
    const existing = notificationHistory.find(
      (r) => r.orderNumber === payload.orderNumber && r.eventType === payload.eventType
    );
    if (existing) return existing;
  }

  const apiKey = process.env.RESEND_API_KEY?.trim();
  const fromEmail = process.env.RESEND_FROM_EMAIL?.trim() || 'SN STORE <onboarding@resend.dev>';

  const itemsHtml = payload.items
    .map((i) => `<li>${i.name} × ${i.quantity} — ₹${i.unitPrice * i.quantity}</li>`)
    .join('');

  const html = `
    <h2>SN STORE — ${payload.eventType === 'payment_verified' ? 'Razorpay Payment Verified' : 'New Order Received'}</h2>
    <p><strong>Order ID:</strong> ${payload.orderNumber}</p>
    <p><strong>Customer Name:</strong> ${payload.customerName}</p>
    <p><strong>Phone Number:</strong> ${payload.customerPhone}</p>
    <p><strong>Total Amount:</strong> ₹${payload.totalAmount}</p>
    <p><strong>Payment Method &amp; Status:</strong> ${payload.paymentMethod} (${payload.paymentStatus})</p>
    <p><strong>Delivery Address:</strong> ${payload.deliveryAddress}</p>
    <p><strong>Order Date &amp; Time:</strong> ${payload.createdAt}</p>
    <h3>Products</h3>
    <ul>${itemsHtml}</ul>
  `;

  const record: EmailNotificationRecord = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    orderNumber: payload.orderNumber,
    eventType: payload.eventType,
    recipient: OWNER_EMAIL,
    status: 'failed',
    createdAt: new Date().toISOString(),
    payload,
  };

  if (!apiKey) {
    record.error = 'RESEND_API_KEY is not configured in server environment variables.';
    notificationHistory.push(record);
    return record;
  }

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [OWNER_EMAIL],
        subject: `[SN STORE] Order ${payload.orderNumber} — ₹${payload.totalAmount} (${payload.paymentMethod})`,
        html,
      }),
    });
    const data = (await res.json()) as { id?: string; message?: string };
    if (!res.ok) {
      record.error = data.message || `Resend API error (${res.status})`;
    } else {
      record.status = 'sent';
      record.messageId = data.id;
      sentKeys.add(dedupKey);
    }
  } catch (err) {
    record.error = err instanceof Error ? err.message : 'Email delivery failed';
  }

  notificationHistory.push(record);
  return record;
}

export async function retryEmailNotification(id: string): Promise<EmailNotificationRecord | null> {
  const existing = notificationHistory.find((r) => r.id === id);
  if (!existing) return null;
  return sendOwnerOrderEmail(existing.payload, true);
}
