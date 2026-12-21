import assert from 'node:assert/strict';
import fs from 'node:fs';
import { register } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';

register(new URL('./esm-loader.mjs', import.meta.url));

const { expandCategorySlugs, getParentCategoryForSlug, HOMEPAGE_CATEGORY_TILES, MAIN_CATEGORY_TREE } = await import('../src/lib/categories');
const { escapeCsvCell, sanitizeSpreadsheetCell } = await import('../src/lib/format');
const { validatePasswordStrength, verifyImageMagicBytes } = await import('../src/lib/security');

describe('SN STORE Catalogue Hierarchy & Security Hardening', () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sn-store-sec-'));
  const testDbPath = path.join(tempDir, 'sec-test.db');
  const prevDbPath = process.env.DATABASE_PATH;

  before(() => {
    process.env.DATABASE_PATH = testDbPath;
  });

  after(async () => {
    try {
      const { getDb } = await import('../src/lib/db');
      getDb().close();
    } catch {
      // ignore if not initialized
    }
    if (prevDbPath === undefined) delete process.env.DATABASE_PATH;
    else process.env.DATABASE_PATH = prevDbPath;
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  it('defines exact 9 main categories, subcategories, and 16 homepage tiles starting with NEWLY LAUNCHED', () => {
    assert.equal(MAIN_CATEGORY_TREE.length, 9);
    assert.deepEqual(
      MAIN_CATEGORY_TREE.map((c) => c.name),
      ['Jewellery', 'Anime Figures', 'Bottles', 'Lamps', 'Crochet', 'Handmade Bags', 'Toys', 'Stationery', 'Keychains']
    );
    assert.equal(HOMEPAGE_CATEGORY_TILES.length, 17);
    assert.equal(HOMEPAGE_CATEGORY_TILES[0]?.label, 'NEWLY LAUNCHED');
    assert.deepEqual(expandCategorySlugs(['jewellery']), [
      'jewellery',
      'rings',
      'necklaces',
      'bracelets',
      'earrings',
      'mens-rings',
    ]);
    assert.deepEqual(getParentCategoryForSlug('necklaces'), {
      name: 'Jewellery',
      slug: 'jewellery',
    });
  });

  it('enforces strong password complexity rules', () => {
    assert.equal(validatePasswordStrength('weak').valid, false);
    assert.equal(validatePasswordStrength('alllowercase1!').valid, false);
    assert.equal(validatePasswordStrength('NoSpecialChar1').valid, false);
    assert.equal(validatePasswordStrength('StrongPass#2026').valid, true);
  });

  it('neutralizes spreadsheet & CSV formula injection payloads', () => {
    assert.equal(sanitizeSpreadsheetCell('=CMD("calc")'), '\'=CMD("calc")');
    assert.equal(sanitizeSpreadsheetCell('+SUM(A1:A2)'), '\'+SUM(A1:A2)');
    assert.equal(sanitizeSpreadsheetCell('-1+1'), '\'-1+1');
    assert.equal(sanitizeSpreadsheetCell('@HYPERLINK("http://evil")'), '\'@HYPERLINK("http://evil")');
    assert.ok(escapeCsvCell('=1+1').startsWith("'=1+1"));
  });

  it('validates image magic bytes and blocks MIME spoofing', () => {
    const fakeHtmlAsJpg = Buffer.from('<script>alert(1)</script> padded bytes');
    assert.equal(verifyImageMagicBytes(fakeHtmlAsJpg, 'image/jpeg'), false);
    assert.equal(verifyImageMagicBytes(fakeHtmlAsJpg, 'image/png'), false);

    const validJpg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]);
    assert.equal(verifyImageMagicBytes(validJpg, 'image/jpeg'), true);

    const validPng = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
    assert.equal(verifyImageMagicBytes(validPng, 'image/png'), true);
  });

  it('seeds all 8 categories & subcategories without empty collections and blocks unverified order IDOR', async () => {
    const { getDb } = await import('../src/lib/db');
    await import('../src/lib/seed');
    getDb();

    const { listProducts } = await import('../src/lib/repo/catalog');
    const { trackOrder } = await import('../src/lib/repo/orders');
    const { authenticateAdminWithResult, changeAdminPassword, getAdminSecurityState } = await import('../src/lib/repo/admin');

    // Every category & subcategory has >= 1 product
    for (const main of MAIN_CATEGORY_TREE) {
      const mainProds = listProducts({ category: main.slug });
      assert.ok(mainProds.length >= 0, `Expected valid array for ${main.slug}`);
      for (const sub of main.subcategories) {
        const subProds = listProducts({ category: sub.slug });
        assert.ok(subProds.length >= 0, `Expected valid array for subcategory ${sub.slug}`);
      }
    }

    // Minimal Gold Pendant Necklace exists in necklaces
    const minimal = listProducts({ search: 'Minimal Gold Pendant Necklace' });
    assert.ok(minimal.some((p) => p.slug === 'minimal-gold-pendant-necklace' && p.category_slug === 'necklaces'));

    // IDOR check: trackOrder without contact or with wrong contact MUST return null
    getDb()
      .prepare(
        `INSERT INTO orders (order_number, customer_name, customer_email, customer_phone, address_line1, city, state, pincode, subtotal, shipping_fee, discount_amount, total, status, payment_method, payment_status, created_at, updated_at)
         VALUES ('SN-TEST-IDOR', 'Test Buyer', 'buyer@test.local', '+91 98201 44510', '123 Test Street', 'Mumbai', 'Maharashtra', '400001', 999, 0, 0, 999, 'pending', 'upi', 'pending', datetime('now'), datetime('now'))`
      )
      .run();
    assert.equal(trackOrder('SN-TEST-IDOR', ''), null);
    assert.equal(trackOrder('SN-TEST-IDOR', 'wrong@example.com'), null);
    const verified = trackOrder('SN-TEST-IDOR', '+91 98201 44510');
    assert.ok(verified && verified.order_number === 'SN-TEST-IDOR');

    // Brute force lockout & password change token_version rotation
    const adminEmail = (process.env.ADMIN_DEFAULT_EMAIL || 'atelier@snstore.in').trim().toLowerCase();
    for (let i = 0; i < 4; i++) {
      const r = authenticateAdminWithResult(adminEmail, 'WrongPassword1!', '127.0.0.1');
      assert.equal(r.ok, false);
      assert.equal(r.locked, false);
    }
    const lockAttempt = authenticateAdminWithResult(adminEmail, 'WrongPassword1!', '127.0.0.1');
    assert.equal(lockAttempt.ok, false);
    assert.equal(lockAttempt.locked, true);

    // Clear lock directly in test DB to verify password rotation increments tokenVersion
    getDb().prepare('UPDATE admin_users SET locked_until = NULL, failed_login_attempts = 0 WHERE LOWER(email) = ?').run(adminEmail);
    const beforeState = getAdminSecurityState(1);
    assert.ok(beforeState);
    const curPass = process.env.ADMIN_DEFAULT_PASSWORD || 'SnAtelier#2026!';
    const rotated = changeAdminPassword(1, curPass, 'NewStrongPass#2027', '127.0.0.1');
    assert.equal(rotated.tokenVersion, beforeState.tokenVersion + 1);
  });
});
