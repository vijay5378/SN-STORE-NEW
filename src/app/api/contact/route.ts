import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import '@/lib/seed';
import { checkRateLimit, getClientIp, verifyCsrfOrigin } from '@/lib/security';

export async function POST(req: NextRequest) {
  if (!verifyCsrfOrigin(req)) {
    return NextResponse.json({ error: 'Cross-origin request rejected.' }, { status: 403 });
  }
  const ip = getClientIp(req);
  const rl = checkRateLimit(`contact:${ip}`, 10, 15 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Too many messages sent. Please try again later.' },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfterSeconds) } }
    );
  }

  try {
    const body = (await req.json()) as {
      name?: string;
      email?: string;
      phone?: string;
      subject?: string;
      orderNumber?: string;
      message?: string;
      website?: string; // honeypot
    };

    // Silently ignore bot submissions filling hidden honeypot field
    if (body.website?.trim()) {
      return NextResponse.json({
        submitted: true,
        message: 'Thank you for writing to SN STORE. Our concierge team will respond shortly.',
      });
    }

    if (!body.name?.trim() || !body.email?.trim() || !body.message?.trim()) {
      return NextResponse.json(
        { error: 'Please provide your name, email, and message.' },
        { status: 400 }
      );
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email.trim())) {
      return NextResponse.json({ error: 'Please provide a valid email address.' }, { status: 400 });
    }

    const now = new Date().toISOString();
    const db = getDb();
    db.prepare(
      `INSERT INTO support_messages (
        name, email, phone, subject, order_number, message, status, admin_reply, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, 'open', '', ?, ?)`
    ).run(
      body.name.trim().slice(0, 100),
      body.email.trim().toLowerCase().slice(0, 120),
      (body.phone || '').trim().slice(0, 20),
      (body.subject || 'General Concierge Enquiry').trim().slice(0, 120),
      (body.orderNumber || '').trim().slice(0, 32),
      body.message.trim().slice(0, 2000),
      now,
      now
    );

    return NextResponse.json({
      submitted: true,
      message:
        'Thank you for writing to SN STORE. Our concierge team replies within 4 working hours.',
    });
  } catch (error) {
    console.error('POST /api/contact error:', error);
    return NextResponse.json({ error: 'Unable to send your message.' }, { status: 500 });
  }
}
