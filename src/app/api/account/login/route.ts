import { NextRequest, NextResponse } from 'next/server';
import { CUSTOMER_COOKIE_NAME, loginCustomerAccount } from '@/lib/repo/customer-accounts';
import { checkRateLimit, getClientIp, isHttpsRequest, logSecurityEvent, verifyCsrfOrigin } from '@/lib/security';

export async function POST(req: NextRequest) {
  if (!verifyCsrfOrigin(req)) {
    return NextResponse.json({ error: 'Cross-origin request rejected.' }, { status: 403 });
  }
  const ip = getClientIp(req);
  const rl = checkRateLimit(`customer-login:${ip}`, 15, 15 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Too many sign-in attempts. Please wait a few minutes.' },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfterSeconds) } }
    );
  }

  try {
    const body = (await req.json()) as { email?: string; password?: string };
    const { account, token } = loginCustomerAccount({
      email: body.email || '',
      password: body.password || '',
    });

    const res = NextResponse.json({ account }, { status: 200 });
    res.cookies.set(CUSTOMER_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: isHttpsRequest(req),
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
    });
    return res;
  } catch (error) {
    logSecurityEvent({
      eventType: 'customer_login_failed',
      actorType: 'anonymous',
      ip,
      target: 'customer_auth',
      status: 'failure',
    });
    const msg = error instanceof Error ? error.message : 'Unable to sign in.';
    return NextResponse.json({ error: msg }, { status: 401 });
  }
}
