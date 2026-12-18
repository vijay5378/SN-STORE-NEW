import { NextRequest, NextResponse } from 'next/server';
import { ADMIN_COOKIE_NAME, getAdminSession } from '@/lib/auth';
import { getClientIp, isHttpsRequest, logSecurityEvent } from '@/lib/security';

export async function POST(req: NextRequest) {
  const session = await getAdminSession();
  if (session) {
    logSecurityEvent({
      eventType: 'admin_logout',
      actorType: 'admin',
      actorId: session.userId,
      actorEmail: session.email,
      ip: getClientIp(req),
      target: 'admin_auth',
      status: 'success',
    });
  }

  const res = NextResponse.json({ loggedOut: true });
  res.cookies.set(ADMIN_COOKIE_NAME, '', {
    httpOnly: true,
    sameSite: 'lax',
    secure: isHttpsRequest(req),
    path: '/',
    maxAge: 0,
  });
  return res;
}
