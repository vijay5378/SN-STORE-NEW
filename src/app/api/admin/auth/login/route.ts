import { NextRequest, NextResponse } from 'next/server';
import { ADMIN_COOKIE_NAME, signSessionToken } from '@/lib/auth';
import { authenticateAdminWithResult } from '@/lib/repo/admin';
import { getDb } from '@/lib/db';
import { checkRateLimit, getClientIp, isHttpsRequest, logSecurityEvent, verifyCsrfOrigin } from '@/lib/security';
import { getSupabaseAdminClient, getSupabasePublicClient } from '@/lib/supabase';

export async function POST(req: NextRequest) {
  if (!verifyCsrfOrigin(req)) {
    return NextResponse.json({ error: 'Cross-origin request rejected.' }, { status: 403 });
  }

  const ip = getClientIp(req);
  const rl = checkRateLimit(`admin-login:${ip}`, 12, 15 * 60 * 1000);
  if (!rl.allowed) {
    logSecurityEvent({
      eventType: 'admin_login_rate_limited',
      actorType: 'anonymous',
      ip,
      target: 'admin_auth',
      details: { retryAfterSeconds: rl.retryAfterSeconds },
      status: 'blocked',
    });
    return NextResponse.json(
      { error: 'Too many login attempts. Please try again later.' },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfterSeconds) } }
    );
  }

  try {
    const body = (await req.json()) as { email?: string; password?: string };
    if (!body.email?.trim() || !body.password) {
      return NextResponse.json({ error: 'Email and password are required.' }, { status: 400 });
    }

    let result = authenticateAdminWithResult(body.email, body.password, ip);

    // Also support Supabase Auth admin login when user authenticates via Supabase Auth
    if (!result.ok && !result.locked) {
      const sbPublic = getSupabasePublicClient();
      const sbAdmin = getSupabaseAdminClient();
      if (sbPublic && sbAdmin) {
        const { data: authData } = await sbPublic.auth.signInWithPassword({
          email: body.email.trim().toLowerCase(),
          password: body.password,
        });
        if (authData?.user) {
          const { data: sbAdminRow } = await sbAdmin
            .from('admin_users')
            .select('id, name, email, role, permissions, is_active')
            .eq('email', body.email.trim().toLowerCase())
            .maybeSingle();

          if (sbAdminRow && sbAdminRow.is_active) {
            await sbAdmin
              .from('admin_users')
              .update({
                auth_user_id: authData.user.id,
                last_login_at: new Date().toISOString(),
              })
              .eq('id', sbAdminRow.id);

            const localRow = getDb()
              .prepare('SELECT id, token_version FROM admin_users WHERE LOWER(email) = ?')
              .get(body.email.trim().toLowerCase()) as
              | { id: number; token_version?: number }
              | undefined;

            result = {
              ok: true,
              admin: {
                id: localRow ? Number(localRow.id) : Number(sbAdminRow.id),
                name: String(sbAdminRow.name),
                email: String(sbAdminRow.email),
                role: sbAdminRow.role as 'super_admin' | 'admin' | 'catalog_manager' | 'order_manager' | 'support_agent',
                permissions: Array.isArray(sbAdminRow.permissions) ? sbAdminRow.permissions : [],
                is_active: true,
                last_login_at: new Date().toISOString(),
                created_at: new Date().toISOString(),
              },
              tokenVersion: Number(localRow?.token_version ?? 1),
            };
          }
        }
      }
    }

    if (!result.ok) {
      if (result.locked) {
        return NextResponse.json(
          {
            error: `Account temporarily locked after repeated failed attempts. Try again in ${result.retryAfterMinutes || 15} minutes.`,
          },
          { status: 429 }
        );
      }
      return NextResponse.json(
        { error: 'Invalid email or password, or account disabled.' },
        { status: 401 }
      );
    }

    const { admin, tokenVersion } = result;
    const token = signSessionToken({
      userId: admin.id,
      email: admin.email,
      name: admin.name,
      role: admin.role,
      permissions: admin.permissions,
      tokenVersion,
    });

    const res = NextResponse.json({ admin });
    res.cookies.set(ADMIN_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: isHttpsRequest(req),
      path: '/',
      maxAge: 60 * 60 * 2,
    });
    return res;
  } catch (error) {
    console.error('POST /api/admin/auth/login error:', error);
    return NextResponse.json({ error: 'Login failed.' }, { status: 500 });
  }
}
