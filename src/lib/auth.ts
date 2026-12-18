import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { cookies } from 'next/headers';
import type { AdminPermission, AdminSessionPayload, CustomerSessionPayload } from './types';

export const ADMIN_COOKIE_NAME = 'sn_admin_session';
export const CUSTOMER_COOKIE_NAME = 'sn_customer_session';
export const ORDER_ACCESS_COOKIE_NAME = 'sn_order_access';
const ADMIN_SESSION_TTL_MS = 1000 * 60 * 60 * 2; // 2 hours
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

let cachedSecret: string | null = null;

function getSessionSecret(): string {
  if (cachedSecret) return cachedSecret;
  const envSecret = process.env.SESSION_SECRET?.trim();
  if (envSecret && envSecret.length >= 24 && !envSecret.includes('replace-with')) {
    cachedSecret = envSecret;
    return cachedSecret;
  }
  // Auto-generate and persist an instance secret in data/.session_secret
  const dataDir = path.join(process.cwd(), 'data');
  const secretFile = path.join(dataDir, '.session_secret');
  try {
    fs.mkdirSync(dataDir, { recursive: true });
    if (fs.existsSync(secretFile)) {
      const stored = fs.readFileSync(secretFile, 'utf8').trim();
      if (stored.length >= 32) {
        cachedSecret = stored;
        return cachedSecret;
      }
    }
    const generated = crypto.randomBytes(32).toString('hex');
    fs.writeFileSync(secretFile, generated, { mode: 0o600 });
    cachedSecret = generated;
    return cachedSecret;
  } catch {
    cachedSecret = crypto.randomBytes(32).toString('hex');
    return cachedSecret;
  }
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt:${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const [, salt, originalHex] = parts;
  if (!salt || !originalHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const original = Buffer.from(originalHex, 'hex');
  if (derived.length !== original.length) return false;
  return crypto.timingSafeEqual(derived, original);
}

export function signSessionToken(payload: Omit<AdminSessionPayload, 'exp' | 'iat'>): string {
  const now = Date.now();
  const fullPayload: AdminSessionPayload = {
    ...payload,
    tokenVersion: payload.tokenVersion ?? 1,
    iat: now,
    exp: now + ADMIN_SESSION_TTL_MS,
  };
  const encoded = Buffer.from(JSON.stringify(fullPayload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token: string | undefined): AdminSessionPayload | null {
  if (!token) return null;
  const dotIdx = token.indexOf('.');
  if (dotIdx <= 0) return null;
  const encoded = token.slice(0, dotIdx);
  const sig = token.slice(dotIdx + 1);
  if (!encoded || !sig) return null;

  const expectedSig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(encoded)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;

  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as AdminSessionPayload;
    if (!parsed || typeof parsed.userId !== 'number' || typeof parsed.exp !== 'number') {
      return null;
    }
    if (Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function getAdminSession(): Promise<AdminSessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  return verifySessionToken(token);
}

export function hasPermission(
  session: AdminSessionPayload | null,
  permission: AdminPermission
): boolean {
  if (!session) return false;
  if (session.role === 'super_admin') return true;
  return session.permissions.includes(permission);
}

export function signCustomerToken(
  payload: Omit<CustomerSessionPayload, 'exp' | 'scope'>
): string {
  const fullPayload: CustomerSessionPayload = {
    ...payload,
    scope: 'customer',
    exp: Date.now() + SESSION_TTL_MS,
  };
  const encoded = Buffer.from(JSON.stringify(fullPayload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifyCustomerToken(token: string | undefined): CustomerSessionPayload | null {
  if (!token) return null;
  const dotIdx = token.indexOf('.');
  if (dotIdx <= 0) return null;
  const encoded = token.slice(0, dotIdx);
  const sig = token.slice(dotIdx + 1);
  if (!encoded || !sig) return null;

  const expectedSig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(encoded)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, 'base64url').toString('utf8')
    ) as CustomerSessionPayload;
    if (
      !parsed ||
      parsed.scope !== 'customer' ||
      typeof parsed.customerAccountId !== 'number' ||
      typeof parsed.customerId !== 'number' ||
      typeof parsed.exp !== 'number'
    ) {
      return null;
    }
    if (Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function signOrderReceiptToken(orderNumber: string): string {
  const clean = orderNumber.trim().toUpperCase().replace(/^#/, '');
  const exp = Date.now() + 1000 * 60 * 60 * 24 * 3; // 3 days
  const encoded = Buffer.from(JSON.stringify({ orderNumber: clean, exp }), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(`order:${encoded}`)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifyOrderReceiptToken(token: string | undefined, orderNumber: string): boolean {
  if (!token) return false;
  const clean = orderNumber.trim().toUpperCase().replace(/^#/, '');
  const dotIdx = token.indexOf('.');
  if (dotIdx <= 0) return false;
  const encoded = token.slice(0, dotIdx);
  const sig = token.slice(dotIdx + 1);
  if (!encoded || !sig) return false;

  const expectedSig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(`order:${encoded}`)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length) return false;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return false;

  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as {
      orderNumber?: string;
      exp?: number;
    };
    if (!parsed || typeof parsed.exp !== 'number' || Date.now() > parsed.exp) return false;
    return parsed.orderNumber === clean;
  } catch {
    return false;
  }
}

export async function getCustomerSession(): Promise<CustomerSessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(CUSTOMER_COOKIE_NAME)?.value;
  return verifyCustomerToken(token);
}
