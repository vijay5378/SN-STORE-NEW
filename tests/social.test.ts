import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as nodeModule from 'node:module';
import os from 'node:os';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

const testDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(testDir, '..');

// Isolated temporary SQLite database so ./data/snstore.db is never mutated.
const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sn-store-social-test-'));
const tempDbPath = path.join(tempDir, 'snstore-test.db');
process.env.DATABASE_PATH = tempDbPath;

// Register Node ESM loader hooks before importing app modules so extensionless
// relative imports, `@/` path aliases, and Next.js server-only stubs resolve under
// `node --experimental-strip-types --test` (compatible with Node.js v22.14.0+).
nodeModule.register('./esm-loader.mjs', import.meta.url, {
  data: { repoRoot, stubMode: 'social' },
});

let socialMod: typeof import('../src/lib/social');
let seedMod: typeof import('../src/lib/seed');
let catalogMod: typeof import('../src/lib/repo/catalog');
let dbMod: typeof import('../src/lib/db');

before(async () => {
  socialMod = await import('../src/lib/social');
  seedMod = await import('../src/lib/seed');
  catalogMod = await import('../src/lib/repo/catalog');
  dbMod = await import('../src/lib/db');
});

after(() => {
  try {
    const g = globalThis as unknown as { __snStoreDb?: { close?: () => void }; __snStoreDbInitialized?: boolean };
    g.__snStoreDb?.close?.();
    g.__snStoreDb = undefined;
    g.__snStoreDbInitialized = false;
  } catch {
    // ignore close errors
  }
  fs.rmSync(tempDir, { recursive: true, force: true });
});

describe('SN STORE Social & Contact Settings (§6.2)', () => {
  it('exposes expected default Instagram & WhatsApp settings in DEFAULT_STORE_SETTINGS and DEFAULT_SITE_CONTENT', () => {
    const { DEFAULT_STORE_SETTINGS, DEFAULT_SITE_CONTENT } = seedMod;

    assert.equal(DEFAULT_STORE_SETTINGS.instagramUsername, '@sn_store59');
    assert.equal(DEFAULT_STORE_SETTINGS.instagramUrl, 'https://www.instagram.com/sn_store59/');
    assert.equal(DEFAULT_STORE_SETTINGS.whatsappNumber, '8882753576');
    assert.ok(
      DEFAULT_STORE_SETTINGS.whatsappWelcomeMessage.trim().length > 0,
      'Default WhatsApp welcome message should be non-empty'
    );
    assert.ok(
      DEFAULT_STORE_SETTINGS.whatsappSupportMessage.trim().length > 0,
      'Default WhatsApp support message should be non-empty'
    );
    assert.equal(DEFAULT_SITE_CONTENT.gallery.handle, '@sn_store59');
  });

  it('normalizes Indian WhatsApp numbers and formats https://wa.me/91... URLs with URI encoding', () => {
    const {
      normalizeIndianWhatsAppNumber,
      isValidIndianWhatsAppNumber,
      formatWhatsAppE164Digits,
      formatWhatsAppDisplayNumber,
      buildWhatsAppUrl,
    } = socialMod;

    const inputs = ['8882753576', '+91 88827 53576', '08882753576', '918882753576', '+91-88827-53576'];
    for (const raw of inputs) {
      assert.equal(isValidIndianWhatsAppNumber(raw), true, `Expected valid Indian number for ${raw}`);
      assert.equal(normalizeIndianWhatsAppNumber(raw), '8882753576');
      assert.equal(formatWhatsAppE164Digits(raw), '918882753576');
      assert.equal(
        buildWhatsAppUrl(raw, 'Hello SN STORE! & Welcome? #1'),
        `https://wa.me/918882753576?text=${encodeURIComponent('Hello SN STORE! & Welcome? #1')}`
      );
    }

    assert.equal(formatWhatsAppDisplayNumber('8882753576'), '+91 88827 53576');
    assert.equal(buildWhatsAppUrl('8882753576'), 'https://wa.me/918882753576');
    assert.equal(buildWhatsAppUrl('8882753576', '   '), 'https://wa.me/918882753576');

    // Invalid Indian mobile numbers
    assert.equal(isValidIndianWhatsAppNumber('12345'), false);
    assert.equal(isValidIndianWhatsAppNumber('91965005763'), false);
    assert.equal(isValidIndianWhatsAppNumber('9999999999999'), false);
    assert.equal(normalizeIndianWhatsAppNumber('bad-phone'), '8882753576');
  });

  it('builds all 4 WhatsApp quick actions using configured number and messages', () => {
    const { buildWhatsAppQuickActions } = socialMod;

    const actions = buildWhatsAppQuickActions({
      whatsappNumber: '+91 98765 43210',
      whatsappWelcomeMessage: 'Welcome to SN STORE Atelier!',
      whatsappSupportMessage: 'Need help with SN STORE order.',
    });

    assert.equal(actions.length, 4);
    assert.deepEqual(
      actions.map((a) => a.id),
      ['welcome', 'product', 'hamper', 'order-support']
    );

    for (const action of actions) {
      assert.ok(action.label.trim().length > 0);
      assert.ok(action.description.trim().length > 0);
      assert.ok(action.href.startsWith('https://wa.me/919876543210?text='));
    }

    const welcomeUrl = new URL(actions[0].href);
    assert.equal(welcomeUrl.searchParams.get('text'), 'Welcome to SN STORE Atelier!');

    const supportUrl = new URL(actions[3].href);
    assert.equal(supportUrl.searchParams.get('text'), 'Need help with SN STORE order.');
  });

  it('builds product WhatsApp messages with product name, variant, and SKU', () => {
    const { buildProductWhatsAppMessage, buildWhatsAppUrl } = socialMod;

    const msgWithVariant = buildProductWhatsAppMessage({
      productName: 'Minimal Gold Pendant Necklace',
      variant: 'Rose Gold',
      sku: 'SN-NCK-01',
    });
    assert.ok(msgWithVariant.includes('Minimal Gold Pendant Necklace'));
    assert.ok(msgWithVariant.includes('Rose Gold'));
    assert.ok(msgWithVariant.includes('SN-NCK-01'));

    const url = buildWhatsAppUrl('8882753576', msgWithVariant);
    assert.ok(url.startsWith('https://wa.me/918882753576?text='));
    assert.equal(new URL(url).searchParams.get('text'), msgWithVariant);

    const msgMinimal = buildProductWhatsAppMessage({
      productName: 'Pearl Stud Earrings',
    });
    assert.ok(msgMinimal.includes('Pearl Stud Earrings'));
    assert.equal(msgMinimal.includes('SKU:'), false);
  });

  it('builds PII-safe order support messages with order ID when provided and omits it when absent', () => {
    const { buildOrderSupportWhatsAppMessage, buildWhatsAppUrl } = socialMod;

    const withOrder = buildOrderSupportWhatsAppMessage({
      orderNumber: 'sn-2049',
      supportMessage: 'Hello SN STORE Support! I need help with my order.',
    });
    assert.ok(withOrder.includes('#SN-2049'));
    assert.ok(withOrder.startsWith('Hello SN STORE Support!'));

    const withHashOrder = buildOrderSupportWhatsAppMessage({
      orderNumber: '#SN-2049',
      supportMessage: 'Support check',
    });
    assert.ok(withHashOrder.includes('#SN-2049'));
    assert.equal(withHashOrder.includes('##'), false);

    const withoutOrder = buildOrderSupportWhatsAppMessage({
      supportMessage: 'Hello SN STORE Support! Need help.',
    });
    assert.equal(withoutOrder, 'Hello SN STORE Support! Need help.');
    assert.equal(withoutOrder.includes('#'), false);

    // Ensure runtime extra PII properties are never serialized into the support message or URL.
    const runtimeWithExtraPii = {
      orderNumber: 'SN-2049',
      supportMessage: 'Hello SN STORE Support!',
      customerName: 'Ananya Sharma',
      customerEmail: 'ananya.sharma@example.in',
      customerPhone: '+91 98201 44510',
      address: 'Flat 402, Gulmohar Heights, Bandra West, Mumbai 400050',
      giftMessage: 'Happy Birthday, Tara!',
      razorpayPaymentId: 'pay_Secret12345',
    } as Parameters<typeof buildOrderSupportWhatsAppMessage>[0];

    const safeMessage = buildOrderSupportWhatsAppMessage(runtimeWithExtraPii);
    const safeUrl = buildWhatsAppUrl('8882753576', safeMessage);
    const decoded = decodeURIComponent(safeUrl);

    for (const forbidden of [
      'Ananya',
      'ananya.sharma',
      '@',
      '98201',
      '44510',
      'Gulmohar',
      'Bandra',
      'Mumbai',
      '400050',
      'Happy Birthday',
      'pay_Secret12345',
    ]) {
      assert.equal(
        decoded.toLowerCase().includes(forbidden.toLowerCase()),
        false,
        `Order support WhatsApp URL must not expose PII (${forbidden})`
      );
    }
  });

  it('normalizes and validates Instagram handles, URLs, and admin social settings inputs', () => {
    const {
      normalizeInstagramUsername,
      isValidInstagramUsername,
      normalizeInstagramUrl,
      isValidInstagramUrl,
      validateSocialSettingsInput,
    } = socialMod;

    assert.equal(normalizeInstagramUsername('sn_store59'), '@sn_store59');
    assert.equal(normalizeInstagramUsername('@@sn.store_59'), '@sn.store_59');
    assert.equal(normalizeInstagramUsername('   '), '@sn_store59');

    assert.equal(isValidInstagramUsername('@sn_store59'), true);
    assert.equal(isValidInstagramUsername('sn.store_59'), true);
    assert.equal(isValidInstagramUsername(''), false);
    assert.equal(isValidInstagramUsername('bad handle'), false);
    assert.equal(isValidInstagramUsername('a'.repeat(31)), false);

    assert.equal(
      normalizeInstagramUrl('instagram.com/sn_store_new/'),
      'https://instagram.com/sn_store_new/'
    );
    assert.equal(
      normalizeInstagramUrl('', '@sn_store_custom'),
      'https://www.instagram.com/sn_store_custom/'
    );
    assert.equal(
      normalizeInstagramUrl('javascript:alert(1)'),
      'https://www.instagram.com/sn_store59/'
    );

    assert.equal(isValidInstagramUrl('https://www.instagram.com/sn_store59/'), true);
    assert.equal(isValidInstagramUrl('instagram.com/sn_store59'), true);
    assert.equal(isValidInstagramUrl('https://instagr.am/sn_store59'), true);
    assert.equal(isValidInstagramUrl('javascript:alert(1)'), false);
    assert.equal(isValidInstagramUrl('https://evil.example.com/sn_store59'), false);
    assert.equal(isValidInstagramUrl(''), false);

    const valid = validateSocialSettingsInput({
      instagramUsername: 'sn_store_test',
      instagramUrl: 'instagram.com/sn_store_test/',
      whatsappNumber: '+91 98765 43210',
      whatsappWelcomeMessage: 'Welcome test message',
      whatsappSupportMessage: 'Support test message',
    });
    assert.equal(valid.valid, true);
    if (valid.valid) {
      assert.equal(valid.normalized.instagramUsername, '@sn_store_test');
      assert.equal(valid.normalized.instagramUrl, 'https://instagram.com/sn_store_test/');
      assert.equal(valid.normalized.whatsappNumber, '9876543210');
      assert.equal(valid.normalized.whatsappWelcomeMessage, 'Welcome test message');
      assert.equal(valid.normalized.whatsappSupportMessage, 'Support test message');
    }

    const badUrl = validateSocialSettingsInput({
      instagramUsername: '@sn_store59',
      instagramUrl: 'javascript:alert(1)',
      whatsappNumber: '8882753576',
      whatsappWelcomeMessage: 'Hello',
      whatsappSupportMessage: 'Support',
    });
    assert.equal(badUrl.valid, false);

    const badDomain = validateSocialSettingsInput({
      instagramUsername: '@sn_store59',
      instagramUrl: 'https://example.com/sn_store59',
      whatsappNumber: '8882753576',
      whatsappWelcomeMessage: 'Hello',
      whatsappSupportMessage: 'Support',
    });
    assert.equal(badDomain.valid, false);

    const badHandle = validateSocialSettingsInput({
      instagramUsername: 'invalid handle!',
      instagramUrl: 'https://www.instagram.com/sn_store59/',
      whatsappNumber: '8882753576',
      whatsappWelcomeMessage: 'Hello',
      whatsappSupportMessage: 'Support',
    });
    assert.equal(badHandle.valid, false);

    const badPhone = validateSocialSettingsInput({
      instagramUsername: '@sn_store59',
      instagramUrl: 'https://www.instagram.com/sn_store59/',
      whatsappNumber: '12345',
      whatsappWelcomeMessage: 'Hello',
      whatsappSupportMessage: 'Support',
    });
    assert.equal(badPhone.valid, false);

    const blankMessage = validateSocialSettingsInput({
      instagramUsername: '@sn_store59',
      instagramUrl: 'https://www.instagram.com/sn_store59/',
      whatsappNumber: '8882753576',
      whatsappWelcomeMessage: '   ',
      whatsappSupportMessage: 'Support',
    });
    assert.equal(blankMessage.valid, false);
  });

  it('persists store settings in isolated SQLite and falls back cleanly on legacy rows lacking social keys', () => {
    const { getDb, getDbPath } = dbMod;
    const { DEFAULT_STORE_SETTINGS } = seedMod;
    const { getStoreSettings, updateStoreSettings } = catalogMod;

    assert.equal(path.resolve(getDbPath()), path.resolve(tempDbPath));

    const initial = getStoreSettings();
    assert.equal(initial.instagramUsername, '@sn_store59');
    assert.equal(initial.instagramUrl, 'https://www.instagram.com/sn_store59/');
    assert.equal(initial.whatsappNumber, '8882753576');

    // Simulate a pre-existing DB row from before social settings existed
    const db = getDb();
    const legacyRow = {
      storeName: 'SN STORE',
      tagline: 'Discover Things You\'ll Love.',
      supportEmail: 'snstore42@gmail.com',
      supportPhone: '+91 98204 11220',
      supportHours: 'Mon–Sat, 10 AM – 7 PM IST',
      studioAddress: 'Studio 14, Mumbai',
      freeShippingThreshold: 699,
      standardShippingFee: 69,
      razorpayEnabled: false,
      razorpaySandboxMode: false,
      gstIncludedNote: 'Inclusive of all taxes',
    };
    db.prepare(
      `INSERT INTO site_content (key, value_json, updated_at)
       VALUES ('store_settings', ?, ?)
       ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = excluded.updated_at`
    ).run(JSON.stringify(legacyRow), new Date().toISOString());

    const migrated = getStoreSettings();
    assert.equal(migrated.instagramUsername, '@sn_store59');
    assert.equal(migrated.instagramUrl, 'https://www.instagram.com/sn_store59/');
    assert.equal(migrated.whatsappNumber, '8882753576');
    assert.equal(migrated.whatsappWelcomeMessage, DEFAULT_STORE_SETTINGS.whatsappWelcomeMessage);
    assert.equal(migrated.whatsappSupportMessage, DEFAULT_STORE_SETTINGS.whatsappSupportMessage);

    // Round-trip update & normalization
    const updated = updateStoreSettings({
      ...migrated,
      instagramUsername: 'sn_store_qa',
      instagramUrl: 'instagram.com/sn_store_qa/',
      whatsappNumber: '+91 98765 43210',
      whatsappWelcomeMessage: 'QA Welcome Message',
      whatsappSupportMessage: 'QA Support Message',
    });
    assert.equal(updated.instagramUsername, '@sn_store_qa');
    assert.equal(updated.instagramUrl, 'https://instagram.com/sn_store_qa/');
    assert.equal(updated.whatsappNumber, '9876543210');

    const reread = getStoreSettings();
    assert.equal(reread.instagramUsername, '@sn_store_qa');
    assert.equal(reread.instagramUrl, 'https://instagram.com/sn_store_qa/');
    assert.equal(reread.whatsappNumber, '9876543210');
    assert.equal(reread.whatsappWelcomeMessage, 'QA Welcome Message');
    assert.equal(reread.whatsappSupportMessage, 'QA Support Message');
  });
});
