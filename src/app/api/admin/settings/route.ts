import { revalidatePath } from 'next/cache';
import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/admin-guard';
import { getRazorpayConfig } from '@/lib/razorpay';
import { createAdminUser, listAdminUsers, updateAdminUser } from '@/lib/repo/admin';
import { getStoreSettings, updateStoreSettings } from '@/lib/repo/catalog';
import { getClientIp, logSecurityEvent, validatePasswordStrength, verifyCsrfOrigin } from '@/lib/security';
import { validateSocialSettingsInput } from '@/lib/social';
import { syncStoreSettingsToSupabase } from '@/lib/supabase-sync';
import type { AdminPermission, AdminRole, StoreSettings } from '@/lib/types';

export async function GET() {
  const auth = await requireAdmin('settings');
  if (auth.error) return auth.error;

  return NextResponse.json({
    settings: getStoreSettings(),
    razorpay: getRazorpayConfig(),
    admins: auth.session.role === 'super_admin' ? listAdminUsers() : [],
    currentAdminRole: auth.session.role,
  });
}

export async function PUT(req: NextRequest) {
  if (!verifyCsrfOrigin(req)) {
    return NextResponse.json({ error: 'Cross-origin request rejected.' }, { status: 403 });
  }
  const auth = await requireAdmin('settings');
  if (auth.error) return auth.error;

  try {
    const body = (await req.json()) as { settings?: Partial<StoreSettings> };
    if (!body.settings || typeof body.settings !== 'object') {
      return NextResponse.json({ error: 'Settings payload required.' }, { status: 400 });
    }
    const current = getStoreSettings();
    const merged: StoreSettings = {
      ...current,
      ...body.settings,
    };
    const validation = validateSocialSettingsInput(merged);
    if (!validation.valid) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }
    const updated = updateStoreSettings({
      ...merged,
      ...validation.normalized,
    });
    void syncStoreSettingsToSupabase(updated);
    logSecurityEvent({
      eventType: 'store_settings_updated',
      actorType: 'admin',
      actorId: auth.session.userId,
      actorEmail: auth.session.email,
      ip: getClientIp(req),
      target: 'store_settings',
      status: 'success',
    });
    revalidatePath('/', 'layout');
    return NextResponse.json({ settings: updated });
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Failed to save settings.';
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}

export async function POST(req: NextRequest) {
  if (!verifyCsrfOrigin(req)) {
    return NextResponse.json({ error: 'Cross-origin request rejected.' }, { status: 403 });
  }
  const auth = await requireAdmin('settings');
  if (auth.error) return auth.error;

  if (auth.session.role !== 'super_admin') {
    logSecurityEvent({
      eventType: 'admin_create_forbidden',
      actorType: 'admin',
      actorId: auth.session.userId,
      actorEmail: auth.session.email,
      ip: getClientIp(req),
      target: 'admin_users',
      status: 'blocked',
    });
    return NextResponse.json(
      { error: 'Only Super Admin can create administrator accounts.' },
      { status: 403 }
    );
  }

  try {
    const body = (await req.json()) as {
      name?: string;
      email?: string;
      password?: string;
      role?: AdminRole;
      permissions?: AdminPermission[];
    };

    if (!body.name?.trim() || !body.email?.trim() || !body.password) {
      return NextResponse.json(
        { error: 'Name, valid email, and strong password are required.' },
        { status: 400 }
      );
    }

    const strength = validatePasswordStrength(body.password);
    if (!strength.valid) {
      return NextResponse.json({ error: strength.error }, { status: 400 });
    }

    const admin = createAdminUser({
      name: body.name,
      email: body.email,
      password: body.password,
      role: body.role || 'catalog_manager',
      permissions: body.permissions ?? ['analytics', 'products', 'orders'],
    });
    logSecurityEvent({
      eventType: 'admin_user_created',
      actorType: 'admin',
      actorId: auth.session.userId,
      actorEmail: auth.session.email,
      ip: getClientIp(req),
      target: admin.email,
      details: { role: admin.role, permissions: admin.permissions },
      status: 'success',
    });
    return NextResponse.json({ admin }, { status: 201 });
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Failed to create admin user.';
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}

export async function PATCH(req: NextRequest) {
  if (!verifyCsrfOrigin(req)) {
    return NextResponse.json({ error: 'Cross-origin request rejected.' }, { status: 403 });
  }
  const auth = await requireAdmin('settings');
  if (auth.error) return auth.error;

  if (auth.session.role !== 'super_admin') {
    logSecurityEvent({
      eventType: 'admin_modify_forbidden',
      actorType: 'admin',
      actorId: auth.session.userId,
      actorEmail: auth.session.email,
      ip: getClientIp(req),
      target: 'admin_users',
      status: 'blocked',
    });
    return NextResponse.json(
      { error: 'Only Super Admin can modify administrator accounts or permissions.' },
      { status: 403 }
    );
  }

  try {
    const body = (await req.json()) as {
      id?: number;
      name?: string;
      role?: AdminRole;
      permissions?: AdminPermission[];
      is_active?: boolean;
      password?: string;
    };
    if (!body.id) {
      return NextResponse.json({ error: 'Admin user ID required.' }, { status: 400 });
    }
    if (body.id === auth.session.userId && body.is_active === false) {
      return NextResponse.json(
        { error: 'Super Admin cannot deactivate their own active account.' },
        { status: 400 }
      );
    }
    updateAdminUser(body.id, body);
    logSecurityEvent({
      eventType: 'admin_user_updated',
      actorType: 'admin',
      actorId: auth.session.userId,
      actorEmail: auth.session.email,
      ip: getClientIp(req),
      target: `admin:${body.id}`,
      details: {
        roleChanged: body.role !== undefined,
        permissionsChanged: body.permissions !== undefined,
        activeChanged: body.is_active !== undefined,
        passwordReset: Boolean(body.password?.trim()),
      },
      status: 'success',
    });
    return NextResponse.json({ updated: true, admins: listAdminUsers() });
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Failed to update admin user.';
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
