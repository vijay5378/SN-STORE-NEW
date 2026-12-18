import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/admin-guard';
import { listSecurityAuditLogs } from '@/lib/security';

export async function GET(req: NextRequest) {
  const auth = await requireAdmin('settings');
  if (auth.error) return auth.error;

  const limitParam = Number(req.nextUrl.searchParams.get('limit') || '100');
  const logs = listSecurityAuditLogs(Number.isFinite(limitParam) ? limitParam : 100);
  return NextResponse.json({ logs });
}
