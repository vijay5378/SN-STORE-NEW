import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/admin-guard';
import { getSiteContent, updateSiteContent } from '@/lib/repo/catalog';
import type { SiteContent } from '@/lib/types';

export async function GET() {
  const auth = await requireAdmin('content');
  if (auth.error) return auth.error;
  return NextResponse.json({ content: getSiteContent() });
}

export async function PUT(req: NextRequest) {
  const auth = await requireAdmin('content');
  if (auth.error) return auth.error;

  try {
    const body = (await req.json()) as { content?: SiteContent };
    if (!body.content) {
      return NextResponse.json({ error: 'Content payload required.' }, { status: 400 });
    }
    const updated = updateSiteContent(body.content);
    return NextResponse.json({ content: updated });
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Failed to update site content.';
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
