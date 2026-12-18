import { NextResponse } from 'next/server';
import { getAdminSession, hasPermission } from './auth';
import { getAdminSecurityState } from './repo/admin';
import type { AdminPermission, AdminSessionPayload } from './types';

export async function requireAdmin(
  permission?: AdminPermission
): Promise<{ session: AdminSessionPayload; error?: never } | { session?: never; error: NextResponse }> {
  const session = await getAdminSession();
  if (!session) {
    return {
      error: NextResponse.json({ error: 'Authentication required.' }, { status: 401 }),
    };
  }

  const dbState = getAdminSecurityState(session.userId);
  if (!dbState || !dbState.isActive || (session.tokenVersion ?? 1) !== dbState.tokenVersion) {
    return {
      error: NextResponse.json(
        { error: 'Session expired or invalidated. Please sign in again.' },
        { status: 401 }
      ),
    };
  }

  const liveSession: AdminSessionPayload = {
    ...session,
    role: dbState.role,
    permissions: dbState.permissions,
  };

  if (permission && !hasPermission(liveSession, permission)) {
    return {
      error: NextResponse.json({ error: 'Insufficient permissions.' }, { status: 403 }),
    };
  }
  return { session: liveSession };
}
