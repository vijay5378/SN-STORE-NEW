import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/admin-guard';
import { getDashboardAnalytics, type AnalyticsRange } from '@/lib/repo/admin';

export async function GET(req: NextRequest) {
  const auth = await requireAdmin('analytics');
  if (auth.error) return auth.error;

  const raw = req.nextUrl.searchParams.get('range') || '30d';
  const validRanges: AnalyticsRange[] = ['today', 'yesterday', '7d', '30d', 'all'];
  const range: AnalyticsRange = validRanges.includes(raw as AnalyticsRange)
    ? (raw as AnalyticsRange)
    : '30d';

  const data = getDashboardAnalytics(range);
  return NextResponse.json(data);
}
