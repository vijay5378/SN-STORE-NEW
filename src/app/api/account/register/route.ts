import { NextRequest, NextResponse } from 'next/server';
import { CUSTOMER_COOKIE_NAME, registerCustomerAccount } from '@/lib/repo/customer-accounts';
import { checkRateLimit, getClientIp, isHttpsRequest, verifyCsrfOrigin } from '@/lib/security';

export async function POST(req: NextRequest) {
  if (!verifyCsrfOrigin(req)) {
    return NextResponse.json({ error: 'Cross-origin request rejected.' }, { status: 403 });
  }
  const ip = getClientIp(req);
  const rl = checkRateLimit(`customer-register:${ip}`, 10, 15 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Too many registration attempts. Please wait a few minutes.' },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfterSeconds) } }
    );
  }

  try {
    const body = (await req.json()) as {
      name?: string;
      email?: string;
      phone?: string;
      password?: string;
    };
    const { account, token } = registerCustomerAccount({
      name: body.name || '',
      email: body.email || '',
      phone: body.phone || '',
      password: body.password || '',
    });

    const res = NextResponse.json({ account }, { status: 201 });
    res.cookies.set(CUSTOMER_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: isHttpsRequest(req),
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
    });
    return res;
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Unable to register account.';
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
