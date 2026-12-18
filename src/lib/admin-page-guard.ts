import { redirect } from 'next/navigation';
import { getAdminSession, hasPermission } from './auth';
import { getAdminSecurityState } from './repo/admin';
import type { AdminPermission, AdminSessionPayload } from './types';

export async function requireAdminPage(permission?: AdminPermission): Promise<AdminSessionPayload> {
  const session = await getAdminSession();
  if (!session) {
    redirect('/admin/login');
  }
  const dbState = getAdminSecurityState(session.userId);
  if (!dbState || !dbState.isActive || (session.tokenVersion ?? 1) !== dbState.tokenVersion) {
    redirect('/admin/login');
  }
  const liveSession: AdminSessionPayload = {
    ...session,
    role: dbState.role,
    permissions: dbState.permissions,
  };
  if (permission && !hasPermission(liveSession, permission)) {
    redirect('/admin');
  }
  return liveSession;
}
