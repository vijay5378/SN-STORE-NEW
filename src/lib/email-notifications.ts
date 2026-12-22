export interface OrderEmailItem {
  name: string;
  quantity: number;
  unitPrice: number;
  subtotal?: number;
  image?: string;
  sku?: string;
  productId?: number | null;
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
  siteOrigin?: string;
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
const DEFAULT_PUBLIC_ORIGIN = 'https://favored-mintcream-tarsier-61.hostingersite.com';
const sentKeys = new Set<string>();
const notificationHistory: EmailNotificationRecord[] = [];

function escapeHtml(value: string | number | undefined | null): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatInr(amount: number): string {
  return `₹${Number(amount || 0).toLocaleString('en-IN')}`;
}

export function resolveProductImageUrl(rawImage?: string | null, siteOrigin?: string): string {
  const trimmed = String(rawImage ?? '').trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;

  const envOrigin = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  const candidate = (envOrigin && !/localhost|127\.0\.0\.1/i.test(envOrigin)
    ? envOrigin
    : siteOrigin && !/localhost|127\.0\.0\.1/i.test(siteOrigin)
      ? siteOrigin
      : DEFAULT_PUBLIC_ORIGIN
  ).replace(/\/+$/, '');

  const normalizedPath = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  return `${candidate}${normalizedPath}`;
}

export function buildOwnerOrderEmailHtml(payload: OrderEmailPayload): string {
  const heading =
    payload.eventType === 'payment_verified'
      ? 'Razorpay Payment Verified'
      : 'New Order Received';

  const productCardsHtml = payload.items
    .map((item) => {
      const qty = Math.max(1, Number(item.quantity || 1));
      const unitPrice = Number(item.unitPrice || 0);
      const lineSubtotal =
        typeof item.subtotal === 'number' ? item.subtotal : unitPrice * qty;
      const safeName = escapeHtml(item.name);
      const imgUrl = resolveProductImageUrl(item.image, payload.siteOrigin);
      const imageBlock = imgUrl
        ? `<img src="${escapeHtml(imgUrl)}" alt="${safeName}" width="240" style="display:block;width:100%;max-width:240px;height:auto;border-radius:10px;border:1px solid #E8DFD5;background-color:#FAF6F0;font-family:Georgia,serif;font-size:14px;color:#3A2E2A;line-height:1.4;" />`
        : `<div style="width:100%;max-width:240px;padding:24px 16px;border-radius:10px;border:1px solid #E8DFD5;background-color:#FAF6F0;font-family:Georgia,serif;font-size:14px;color:#3A2E2A;text-align:center;box-sizing:border-box;">${safeName}</div>`;

      return `
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border:1px solid #E8DFD5;border-radius:12px;background-color:#FFFFFF;margin-bottom:16px;border-collapse:separate;overflow:hidden;">
          <tr>
            <td style="padding:16px;vertical-align:top;">
              <div style="margin-bottom:12px;">
                ${imageBlock}
              </div>
              <div style="font-family:Georgia,'Times New Roman',serif;font-size:16px;font-weight:bold;color:#2B211E;margin-bottom:8px;">
                ${safeName}
              </div>
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;font-family:Arial,Helvetica,sans-serif;font-size:14px;color:#4E3F39;border-collapse:collapse;">
                <tr>
                  <td style="padding:4px 0;color:#7A6860;">Quantity</td>
                  <td style="padding:4px 0;text-align:right;font-weight:bold;color:#2B211E;">${qty}</td>
                </tr>
                <tr>
                  <td style="padding:4px 0;color:#7A6860;">Unit Price</td>
                  <td style="padding:4px 0;text-align:right;color:#2B211E;">${formatInr(unitPrice)}</td>
                </tr>
                <tr>
                  <td style="padding:6px 0 0;border-top:1px solid #F0E8DE;color:#7A6860;font-weight:bold;">Subtotal</td>
                  <td style="padding:6px 0 0;border-top:1px solid #F0E8DE;text-align:right;font-weight:bold;color:#2B211E;">${formatInr(lineSubtotal)}</td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      `;
    })
    .join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>SN STORE Order ${escapeHtml(payload.orderNumber)}</title>
</head>
<body style="margin:0;padding:0;background-color:#F8F4EE;font-family:Arial,Helvetica,sans-serif;color:#2B211E;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;background-color:#F8F4EE;padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;background-color:#FFFDF9;border:1px solid #E8DFD5;border-radius:14px;overflow:hidden;">
          <tr>
            <td style="background-color:#2B211E;padding:20px 24px;color:#FFF9F4;">
              <div style="font-family:Georgia,'Times New Roman',serif;font-size:20px;letter-spacing:1px;">SN STORE</div>
              <div style="font-family:Arial,Helvetica,sans-serif;font-size:14px;color:#E8D8CC;margin-top:4px;">${escapeHtml(heading)}</div>
            </td>
          </tr>
          <tr>
            <td style="padding:24px;">
              <h2 style="margin:0 0 14px;font-family:Georgia,'Times New Roman',serif;font-size:18px;color:#2B211E;">Order Details</h2>
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;font-size:14px;line-height:1.5;border-collapse:collapse;margin-bottom:24px;">
                <tr>
                  <td style="padding:6px 8px 6px 0;color:#7A6860;width:38%;vertical-align:top;"><strong>Order ID</strong></td>
                  <td style="padding:6px 0;color:#2B211E;">${escapeHtml(payload.orderNumber)}</td>
                </tr>
                <tr>
                  <td style="padding:6px 8px 6px 0;color:#7A6860;vertical-align:top;"><strong>Customer Name</strong></td>
                  <td style="padding:6px 0;color:#2B211E;">${escapeHtml(payload.customerName)}</td>
                </tr>
                ${
                  payload.customerEmail
                    ? `<tr>
                  <td style="padding:6px 8px 6px 0;color:#7A6860;vertical-align:top;"><strong>Email</strong></td>
                  <td style="padding:6px 0;color:#2B211E;">${escapeHtml(payload.customerEmail)}</td>
                </tr>`
                    : ''
                }
                <tr>
                  <td style="padding:6px 8px 6px 0;color:#7A6860;vertical-align:top;"><strong>Phone</strong></td>
                  <td style="padding:6px 0;color:#2B211E;">${escapeHtml(payload.customerPhone)}</td>
                </tr>
                <tr>
                  <td style="padding:6px 8px 6px 0;color:#7A6860;vertical-align:top;"><strong>Delivery Address</strong></td>
                  <td style="padding:6px 0;color:#2B211E;">${escapeHtml(payload.deliveryAddress)}</td>
                </tr>
                <tr>
                  <td style="padding:6px 8px 6px 0;color:#7A6860;vertical-align:top;"><strong>Payment Method</strong></td>
                  <td style="padding:6px 0;color:#2B211E;">${escapeHtml(payload.paymentMethod)}</td>
                </tr>
                <tr>
                  <td style="padding:6px 8px 6px 0;color:#7A6860;vertical-align:top;"><strong>Payment Status</strong></td>
                  <td style="padding:6px 0;color:#2B211E;">${escapeHtml(payload.paymentStatus)}</td>
                </tr>
                <tr>
                  <td style="padding:6px 8px 6px 0;color:#7A6860;vertical-align:top;"><strong>Order Date</strong></td>
                  <td style="padding:6px 0;color:#2B211E;">${escapeHtml(payload.createdAt)}</td>
                </tr>
                <tr>
                  <td style="padding:10px 8px 6px 0;border-top:2px solid #E8DFD5;color:#2B211E;font-size:15px;"><strong>Total Amount</strong></td>
                  <td style="padding:10px 0 6px;border-top:2px solid #E8DFD5;color:#2B211E;font-size:16px;"><strong>${formatInr(payload.totalAmount)}</strong></td>
                </tr>
              </table>

              <h3 style="margin:0 0 14px;font-family:Georgia,'Times New Roman',serif;font-size:17px;color:#2B211E;">Purchased Products (${payload.items.length})</h3>
              ${productCardsHtml}
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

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
  const html = buildOwnerOrderEmailHtml(payload);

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
