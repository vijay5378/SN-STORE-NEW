import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/admin-guard';
import { hasPermission } from '@/lib/auth';
import { getClientIp, logSecurityEvent, verifyCsrfOrigin, verifyImageMagicBytes } from '@/lib/security';
import { getSupabaseAdminClient, SUPABASE_BUCKETS, type SupabaseBucketName } from '@/lib/supabase';

const ALLOWED_EXT: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/avif': '.avif',
};

const MAX_BYTES = 5 * 1024 * 1024; // 5MB

export async function POST(req: NextRequest) {
  if (!verifyCsrfOrigin(req)) {
    return NextResponse.json({ error: 'Cross-origin request rejected.' }, { status: 403 });
  }
  const auth = await requireAdmin();
  if (auth.error) return auth.error;
  if (
    !hasPermission(auth.session, 'products') &&
    !hasPermission(auth.session, 'content') &&
    !hasPermission(auth.session, 'categories')
  ) {
    return NextResponse.json({ error: 'Permission denied.' }, { status: 403 });
  }

  try {
    const formData = await req.formData();
    const file = formData.get('file');
    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'No image file provided.' }, { status: 400 });
    }
    if (file.size > MAX_BYTES) {
      return NextResponse.json({ error: 'Image must be smaller than 5 MB.' }, { status: 400 });
    }

    const ext = ALLOWED_EXT[file.type.toLowerCase()];
    if (!ext) {
      return NextResponse.json(
        { error: 'Supported formats: JPEG, PNG, WebP, AVIF.' },
        { status: 400 }
      );
    }

    const bytes = Buffer.from(await file.arrayBuffer());
    if (!verifyImageMagicBytes(bytes, file.type)) {
      logSecurityEvent({
        eventType: 'upload_magic_mismatch',
        actorType: 'admin',
        actorId: auth.session.userId,
        actorEmail: auth.session.email,
        ip: getClientIp(req),
        target: file.name || 'upload',
        details: { declaredMime: file.type },
        status: 'blocked',
      });
      return NextResponse.json(
        { error: 'File contents do not match a valid image header.' },
        { status: 400 }
      );
    }
    const safeName = `sn-${Date.now()}-${crypto.randomBytes(4).toString('hex')}${ext}`;
    const rawBucket = String(formData.get('bucket') || 'product-images').trim();
    const bucket: SupabaseBucketName = (SUPABASE_BUCKETS as readonly string[]).includes(rawBucket)
      ? (rawBucket as SupabaseBucketName)
      : 'product-images';

    let publicUrl = `/api/uploads/${safeName}`;
    let storageTarget = 'local';

    const sb = getSupabaseAdminClient();
    if (sb) {
      const { error: uploadErr } = await sb.storage
        .from(bucket)
        .upload(safeName, bytes, { contentType: file.type, upsert: false });
      if (!uploadErr) {
        const { data } = sb.storage.from(bucket).getPublicUrl(safeName);
        if (data?.publicUrl) {
          publicUrl = data.publicUrl;
          storageTarget = `supabase:${bucket}`;
        }
      }
    }

    if (storageTarget === 'local') {
      const uploadDir = path.join(process.cwd(), 'data', 'uploads');
      await fs.mkdir(uploadDir, { recursive: true });
      await fs.writeFile(path.join(uploadDir, safeName), bytes);
    }

    logSecurityEvent({
      eventType: 'file_uploaded',
      actorType: 'admin',
      actorId: auth.session.userId,
      actorEmail: auth.session.email,
      ip: getClientIp(req),
      target: safeName,
      details: { sizeBytes: bytes.byteLength, mime: file.type, storage: storageTarget },
      status: 'success',
    });

    return NextResponse.json({ url: publicUrl, storage: storageTarget }, { status: 201 });
  } catch (error) {
    console.error('Upload error:', error);
    return NextResponse.json({ error: 'Image upload failed.' }, { status: 500 });
  }
}
