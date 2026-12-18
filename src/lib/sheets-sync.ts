import { sanitizeSpreadsheetCell } from './security';
import type { Order, Product } from './types';

function sanitizePayloadForSheets(val: unknown): unknown {
  if (typeof val === 'string') return sanitizeSpreadsheetCell(val);
  if (Array.isArray(val)) return val.map(sanitizePayloadForSheets);
  if (val && typeof val === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(val)) {
      out[k] = sanitizePayloadForSheets(v);
    }
    return out;
  }
  return val;
}

export interface SheetsSyncStatus {
  configured: boolean;
  sheetUrl: string | null;
}

export function getSheetsSyncStatus(): SheetsSyncStatus {
  const webAppUrl = process.env.APPS_SCRIPT_WEB_APP_URL?.trim();
  const secret = process.env.APPS_SCRIPT_API_SECRET?.trim();
  const sheetUrl = process.env.GOOGLE_SHEET_URL?.trim() || null;
  return {
    configured: Boolean(webAppUrl && secret),
    sheetUrl,
  };
}

async function postToAppsScript(action: string, payload: unknown): Promise<void> {
  const webAppUrl = process.env.APPS_SCRIPT_WEB_APP_URL?.trim();
  const secret = process.env.APPS_SCRIPT_API_SECRET?.trim();
  if (!webAppUrl || !secret) return;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);

  try {
    await fetch(webAppUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        secret,
        action,
        payload: sanitizePayloadForSheets(payload),
      }),
      signal: controller.signal,
    });
  } catch (err) {
    console.warn(`Google Sheets sync (${action}) failed gracefully:`, err);
  } finally {
    clearTimeout(timer);
  }
}

export function syncOrderToGoogleSheets(order: Order): void {
  void postToAppsScript('upsertOrder', { order });
}

export function syncOrderStatusToGoogleSheets(order: Order): void {
  void postToAppsScript('updateOrderStatus', {
    orderNumber: order.order_number,
    status: order.status,
    paymentStatus: order.payment_status,
    courierName: order.courier_name,
    trackingNumber: order.tracking_number,
    updatedAt: order.updated_at,
  });
}

export function syncProductToGoogleSheets(product: Product): void {
  void postToAppsScript('upsertProduct', { product });
}
