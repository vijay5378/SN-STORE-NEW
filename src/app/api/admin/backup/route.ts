import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/admin-guard';
import { getDb } from '@/lib/db';
import { getClientIp, logSecurityEvent } from '@/lib/security';

export async function GET(req: NextRequest) {
  const auth = await requireAdmin('settings');
  if (auth.error) return auth.error;

  if (auth.session.role !== 'super_admin') {
    return NextResponse.json(
      { error: 'Only Super Admin can export database backups.' },
      { status: 403 }
    );
  }

  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const tempFile = path.join(os.tmpdir(), `snstore-backup-${stamp}.db`);

  try {
    const db = getDb();
    // Safe SQLite online snapshot without locking writers or exposing raw internal paths
    const escapedPath = tempFile.replace(/'/g, "''");
    db.exec(`VACUUM INTO '${escapedPath}'`);
    const bytes = await fs.readFile(tempFile);

    logSecurityEvent({
      eventType: 'database_backup_exported',
      actorType: 'admin',
      actorId: auth.session.userId,
      actorEmail: auth.session.email,
      ip: getClientIp(req),
      target: 'snstore.db',
      details: { sizeBytes: bytes.byteLength },
      status: 'success',
    });

    return new NextResponse(bytes, {
      status: 200,
      headers: {
        'Content-Type': 'application/octet-stream',
        'Content-Disposition': `attachment; filename="snstore-backup-${stamp}.db"`,
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch (error) {
    console.error('GET /api/admin/backup error:', error);
    return NextResponse.json({ error: 'Database backup export failed.' }, { status: 500 });
  } finally {
    await fs.unlink(tempFile).catch(() => {});
  }
}
