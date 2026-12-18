import type { NextRequest } from 'next/server';
import { getDb } from './db';
import { sanitizeSpreadsheetCell } from './format';
import type { SecurityAuditLog } from './types';

const SENSITIVE_KEYS = new Set([
  'password',
  'password_hash',
  'secret',
  'token',
  'cvv',
  'pin',
  'apiKey',
  'keySecret',
  'key_secret',
  'razorpay_signature',
]);

export function getClientIp(req: NextRequest): string {
  const fwd = req.headers.get('x-forwarded-for');
  if (fwd) {
    const first = fwd.split(',')[0]?.trim();
    if (first) return first.slice(0, 64);
  }
  const realIp = req.headers.get('x-real-ip')?.trim();
  if (realIp) return realIp.slice(0, 64);
  return 'local';
}

export function isHttpsRequest(req: NextRequest): boolean {
  return (
    req.nextUrl.protocol === 'https:' ||
    req.headers.get('x-forwarded-proto') === 'https'
  );
}

/**
 * SQLite-backed fixed-window rate limiter so limits survive across requests.
 */
export function checkRateLimit(
  key: string,
  maxAttempts: number,
  windowMs: number
): { allowed: boolean; remaining: number; retryAfterSeconds: number } {
  const db = getDb();
  const now = Date.now();
  const existing = db
    .prepare('SELECT count, reset_at FROM rate_limits WHERE key = ?')
    .get(key) as { count: number; reset_at: number } | undefined;

  if (!existing || now >= existing.reset_at) {
    const resetAt = now + windowMs;
    db.prepare(
      `INSERT INTO rate_limits (key, count, reset_at)
       VALUES (?, 1, ?)
       ON CONFLICT(key) DO UPDATE SET count = 1, reset_at = excluded.reset_at`
    ).run(key, resetAt);
    return {
      allowed: true,
      remaining: Math.max(0, maxAttempts - 1),
      retryAfterSeconds: Math.ceil(windowMs / 1000),
    };
  }

  if (existing.count >= maxAttempts) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.max(1, Math.ceil((existing.reset_at - now) / 1000)),
    };
  }

  const nextCount = existing.count + 1;
  db.prepare('UPDATE rate_limits SET count = ? WHERE key = ?').run(nextCount, key);
  return {
    allowed: true,
    remaining: Math.max(0, maxAttempts - nextCount),
    retryAfterSeconds: Math.max(1, Math.ceil((existing.reset_at - now) / 1000)),
  };
}

/**
 * Verifies same-origin for mutating browser requests to protect against CSRF.
 */
export function verifyCsrfOrigin(req: NextRequest): boolean {
  const fetchSite = req.headers.get('sec-fetch-site')?.toLowerCase();
  if (fetchSite === 'cross-site') return false;

  const host = (req.headers.get('x-forwarded-host') || req.headers.get('host') || '').toLowerCase();
  const origin = req.headers.get('origin');
  if (origin) {
    try {
      const parsed = new URL(origin);
      if (host && parsed.host.toLowerCase() !== host) return false;
      return true;
    } catch {
      return false;
    }
  }

  const referer = req.headers.get('referer');
  if (referer) {
    try {
      const parsed = new URL(referer);
      if (host && parsed.host.toLowerCase() !== host) return false;
      return true;
    } catch {
      return false;
    }
  }

  // Non-browser API clients without Origin/Referer/Sec-Fetch-Site=cross-site
  return true;
}

export function validatePasswordStrength(password: string): { valid: boolean; error?: string } {
  if (!password || password.length < 8) {
    return { valid: false, error: 'Password must be at least 8 characters long.' };
  }
  if (password.length > 128) {
    return { valid: false, error: 'Password must not exceed 128 characters.' };
  }
  if (!/[A-Z]/.test(password)) {
    return { valid: false, error: 'Password must contain at least one uppercase letter.' };
  }
  if (!/[a-z]/.test(password)) {
    return { valid: false, error: 'Password must contain at least one lowercase letter.' };
  }
  if (!/[0-9]/.test(password)) {
    return { valid: false, error: 'Password must contain at least one number.' };
  }
  if (!/[^A-Za-z0-9]/.test(password)) {
    return { valid: false, error: 'Password must contain at least one special character.' };
  }
  return { valid: true };
}

/**
 * Verifies magic-byte file headers for uploaded images so MIME spoofing is blocked.
 */
export function verifyImageMagicBytes(buf: Buffer, declaredMime: string): boolean {
  if (buf.length < 12) return false;
  const mime = declaredMime.toLowerCase();

  // JPEG: FF D8 FF
  if (mime === 'image/jpeg' || mime === 'image/jpg') {
    return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (mime === 'image/png') {
    return (
      buf[0] === 0x89 &&
      buf[1] === 0x50 &&
      buf[2] === 0x4e &&
      buf[3] === 0x47 &&
      buf[4] === 0x0d &&
      buf[5] === 0x0a &&
      buf[6] === 0x1a &&
      buf[7] === 0x0a
    );
  }

  // WebP: RIFF....WEBP
  if (mime === 'image/webp') {
    return (
      buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buf.subarray(8, 12).toString('ascii') === 'WEBP'
    );
  }

  // AVIF: ....ftypavif or ....ftypavis
  if (mime === 'image/avif') {
    const ftyp = buf.subarray(4, 12).toString('ascii');
    return ftyp === 'ftypavif' || ftyp === 'ftypavis' || ftyp.startsWith('ftypmif1');
  }

  return false;
}

function scrubDetails(obj: Record<string, unknown>): Record<string, unknown> {
  const clean: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (SENSITIVE_KEYS.has(k) || /password|secret|token|cvv|pin/i.test(k)) {
      clean[k] = '[REDACTED]';
    } else if (typeof v === 'string') {
      clean[k] = v.slice(0, 300);
    } else {
      clean[k] = v;
    }
  }
  return clean;
}

export function logSecurityEvent(input: {
  eventType: string;
  actorType: SecurityAuditLog['actor_type'];
  actorId?: number | null;
  actorEmail?: string;
  ip?: string;
  target?: string;
  details?: Record<string, unknown>;
  status?: SecurityAuditLog['status'];
}): void {
  try {
    const db = getDb();
    const safeDetails = input.details ? scrubDetails(input.details) : {};
    db.prepare(
      `INSERT INTO security_audit_logs (
        event_type, actor_type, actor_id, actor_email, ip, target, details_json, status, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      input.eventType,
      input.actorType,
      input.actorId ?? null,
      (input.actorEmail || '').slice(0, 120),
      (input.ip || '').slice(0, 64),
      (input.target || '').slice(0, 120),
      JSON.stringify(safeDetails),
      input.status || 'success',
      new Date().toISOString()
    );
  } catch {
    // Audit logging must never crash primary request handling
  }
}

export function listSecurityAuditLogs(limit = 100): SecurityAuditLog[] {
  const db = getDb();
  const safeLimit = Math.min(Math.max(1, Math.floor(limit)), 500);
  const rows = db
    .prepare('SELECT * FROM security_audit_logs ORDER BY id DESC LIMIT ?')
    .all(safeLimit) as Record<string, unknown>[];

  return rows.map((r) => {
    let details: Record<string, unknown> = {};
    try {
      details = JSON.parse(String(r.details_json || '{}')) as Record<string, unknown>;
    } catch {
      details = {};
    }
    return {
      id: Number(r.id),
      event_type: String(r.event_type),
      actor_type: String(r.actor_type) as SecurityAuditLog['actor_type'],
      actor_id: r.actor_id !== null ? Number(r.actor_id) : null,
      actor_email: String(r.actor_email || ''),
      ip: String(r.ip || ''),
      target: String(r.target || ''),
      details,
      status: String(r.status) as SecurityAuditLog['status'],
      created_at: String(r.created_at),
    };
  });
}

export { sanitizeSpreadsheetCell };
