import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import '@/lib/seed';
import { checkRateLimit, getClientIp, verifyCsrfOrigin } from '@/lib/security';

export async function POST(req: NextRequest) {
  if (!verifyCsrfOrigin(req)) {
    return NextResponse.json({ error: 'Cross-origin request rejected.' }, { status: 403 });
  }
  const ip = getClientIp(req);
  const rl = checkRateLimit(`newsletter:${ip}`, 10, 15 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json({ error: 'Too many requests. Please try again later.' }, { status: 429 });
  }

  try {
    const body = (await req.json()) as { email?: string };
    const email = (body.email || '').trim().toLowerCase();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 });
    }
    const db = getDb();
    db.prepare(
      `INSERT INTO newsletter_subscribers (email, created_at)
       VALUES (?, ?)
       ON CONFLICT(email) DO NOTHING`
    ).run(email, new Date().toISOString());

    return NextResponse.json({
      subscribed: true,
      message: 'Welcome to the SN STORE Journal. Look out for festive hampers and notes.',
    });
  } catch (error) {
    console.error('POST /api/newsletter error:', error);
    return NextResponse.json({ error: 'Subscription failed.' }, { status: 500 });
  }
}
