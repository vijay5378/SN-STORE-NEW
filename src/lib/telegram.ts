export interface TelegramOrderNotificationPayload {
  type: 'order_created' | 'payment_verified' | 'payment_failed' | 'order_cancelled' | 'test';
  orderNumber: string;
  customerName?: string;
  totalAmount?: number;
  paymentMethod?: string;
  orderStatus?: string;
  reason?: string;
}

const DEFAULT_EDGE_URL = 'https://hvudttxfzkbfiuvqnbdb.supabase.co/functions/v1/telegram-order-notify';

export async function sendTelegramOrderNotification(
  payload: TelegramOrderNotificationPayload
): Promise<{ ok: boolean; error?: string }> {
  const baseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const edgeUrl = baseUrl ? `${baseUrl.replace(/\/$/, '')}/functions/v1/telegram-order-notify` : DEFAULT_EDGE_URL;

  try {
    const res = await fetch(edgeUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      return { ok: false, error: `Edge function returned ${res.status}` };
    }
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Telegram notification failed' };
  }
}
