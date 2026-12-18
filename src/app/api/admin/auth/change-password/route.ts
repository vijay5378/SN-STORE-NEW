import { NextRequest, NextResponse } from 'next/server';
import { ADMIN_COOKIE_NAME, signSessionToken } from '@/lib/auth';
import { requireAdmin } from '@/lib/admin-guard';
import { changeAdminPassword } from '@/lib/repo/admin';
import { getClientIp, isHttpsRequest, verifyCsrfOrigin } from '@/lib/security';

export async function POST(req: NextRequest) {
  if (!verifyCsrfOrigin(req)) {
    return NextResponse.json({ error: 'Cross-origin request rejected.' }, { status: 403 });
  }
  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  try {
    const body = (await req.json()) as {
      currentPassword?: string;
      newPassword?: string;
    };
    if (!body.currentPassword || !body.newPassword) {
      return NextResponse.json(
        { error: 'Current password and new password are required.' },
        { status: 400 }
      );
    }

    const { tokenVersion, admin } = changeAdminPassword(
      auth.session.userId,
      body.currentPassword,
      body.newPassword,
      getClientIp(req)
    );

    const nextToken = signSessionToken({
      userId: admin.id,
      email: admin.email,
      name: admin.name,
      role: admin.role,
      permissions: admin.permissions,
      tokenVersion,
    });

    const res = NextResponse.json({
      updated: true,
      message: 'Password updated and all other sessions invalidated.',
    });
    res.cookies.set(ADMIN_COOKIE_NAME, nextToken, {
      httpOnly: true,
      sameSite: 'lax',
      secure: isHttpsRequest(req),
      path: '/',
      maxAge: 60 * 60 * 2,
    });
    return res;
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Unable to update password.';
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
