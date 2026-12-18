import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as nodeModule from 'node:module';
import os from 'node:os';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

const testDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(testDir, '..');

// Isolated temporary SQLite database copy so ./data/snstore.db is never mutated.
const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sn-store-challenger-'));
const tempDbPath = path.join(tempDir, 'snstore-challenger.db');
const sourceDbPath = path.join(repoRoot, 'data', 'snstore.db');
if (fs.existsSync(sourceDbPath)) {
  fs.copyFileSync(sourceDbPath, tempDbPath);
}
process.env.DATABASE_PATH = tempDbPath;

// Mutable test state shared with ESM loader stubs for next/headers and next/cache.
const globalTestState = globalThis as unknown as {
  __challengerAdminCookie?: string;
  __challengerRevalidatedPaths?: Array<{ path: string; type?: string }>;
};
globalTestState.__challengerAdminCookie = undefined;
globalTestState.__challengerRevalidatedPaths = [];

// Register Node ESM loader hooks before importing app modules (compatible with Node.js v22.14.0+).
nodeModule.register('./esm-loader.mjs', import.meta.url, {
  data: { repoRoot, stubMode: 'challenger' },
});

let socialMod: typeof import('../src/lib/social');
let seedMod: typeof import('../src/lib/seed');
let catalogMod: typeof import('../src/lib/repo/catalog');
let dbMod: typeof import('../src/lib/db');
let authMod: typeof import('../src/lib/auth');
let settingsRouteMod: typeof import('../src/app/api/admin/settings/route');
let orderButtonMod: typeof import('../src/components/store/OrderWhatsAppSupportButton');
let nextServerMod: typeof import('next/server');
let reactMod: typeof import('react');
let reactDomServerMod: typeof import('react-dom/server');

before(async () => {
  socialMod = await import('../src/lib/social');
  seedMod = await import('../src/lib/seed');
  catalogMod = await import('../src/lib/repo/catalog');
  dbMod = await import('../src/lib/db');
  authMod = await import('../src/lib/auth');
  settingsRouteMod = await import('../src/app/api/admin/settings/route');
  orderButtonMod = await import('../src/components/store/OrderWhatsAppSupportButton');
  nextServerMod = await import('next/server');
  reactMod = await import('react');
  reactDomServerMod = await import('react-dom/server');
});

after(() => {
  try {
    const g = globalThis as unknown as {
      __snStoreDb?: { close?: () => void };
      __snStoreDbInitialized?: boolean;
    };
    g.__snStoreDb?.close?.();
    g.__snStoreDb = undefined;
    g.__snStoreDbInitialized = false;
  } catch {
    // ignore close errors
  }
  fs.rmSync(tempDir, { recursive: true, force: true });
});

function walkFiles(dir: string): string[] {
  const results: string[] = [];
  if (!fs.existsSync(dir)) return results;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(fullPath));
    } else if (entry.isFile()) {
      results.push(fullPath);
    }
  }
  return results;
}

describe('Gate 2 Challenger Probes', () => {
  describe('1. Security & Normalization Probes', () => {
    it('rejects XSS, data URI, and domain-spoofed Instagram URLs and falls back safely', () => {
      const { isValidInstagramUrl, normalizeInstagramUrl, DEFAULT_INSTAGRAM_URL } = socialMod;

      const maliciousOrSpoofed = [
        'javascript:alert(1)',
        'JAVASCRIPT:alert(document.cookie)',
        'data:text/html,<script>alert(1)</script>',
        'vbscript:msgbox(1)',
        'file:///etc/passwd',
        'https://evil.com/instagram.com',
        'https://evil.com?next=instagram.com',
        'https://instagram.com.evil.com/sn_store59',
        'https://evilinstagram.com/sn_store59',
        'https://not-instagr.am/sn_store59',
        'https://evil.com/instagr.am/sn_store59',
        'ftp://instagram.com/sn_store59',
      ];

      for (const candidate of maliciousOrSpoofed) {
        assert.equal(
          isValidInstagramUrl(candidate),
          false,
          `Expected isValidInstagramUrl to reject "${candidate}"`
        );
        assert.equal(
          normalizeInstagramUrl(candidate),
          DEFAULT_INSTAGRAM_URL,
          `Expected normalizeInstagramUrl("${candidate}") to fall back to default URL`
        );
      }
    });

    it('normalizes schemeless instagr.am / instagram.com URLs, uppercase handles, and multiple @ prefixes', () => {
      const {
        isValidInstagramUrl,
        normalizeInstagramUrl,
        isValidInstagramUsername,
        normalizeInstagramUsername,
      } = socialMod;

      assert.equal(isValidInstagramUrl('instagr.am/sn_store59'), true);
      assert.equal(
        normalizeInstagramUrl('instagr.am/sn_store59'),
        'https://instagr.am/sn_store59'
      );

      assert.equal(isValidInstagramUrl('instagram.com/sn_store59'), true);
      assert.equal(
        normalizeInstagramUrl('instagram.com/sn_store59'),
        'https://instagram.com/sn_store59'
      );

      assert.equal(isValidInstagramUrl('  www.instagram.com/SN_Store59/  '), true);
      assert.equal(
        normalizeInstagramUrl('  www.instagram.com/SN_Store59/  '),
        'https://www.instagram.com/SN_Store59/'
      );

      // Uppercase handles & multiple @ prefixes
      assert.equal(normalizeInstagramUsername('SN_Store59'), '@SN_Store59');
      assert.equal(isValidInstagramUsername('SN_Store59'), true);

      assert.equal(normalizeInstagramUsername('@@@sn_store59'), '@sn_store59');
      assert.equal(isValidInstagramUsername('@@@sn_store59'), true);

      assert.equal(normalizeInstagramUsername('  @@@SN.Store_59  '), '@SN.Store_59');
      assert.equal(isValidInstagramUsername('  @@@SN.Store_59  '), true);

      // Pure '@' signs or invalid handle lengths/characters
      assert.equal(normalizeInstagramUsername('@@@'), '@sn_store59');
      assert.equal(isValidInstagramUsername('@@@'), false);
      assert.equal(isValidInstagramUsername('a'.repeat(30)), true);
      assert.equal(isValidInstagramUsername('a'.repeat(31)), false);
      assert.equal(isValidInstagramUsername('sn-store59'), false);
      assert.equal(normalizeInstagramUrl('', '@@@SN_Store59'), 'https://www.instagram.com/SN_Store59/');
    });

    it('preserves unicode and emoji in WhatsApp URLs and enforces 500-char limit in validation', () => {
      const { buildWhatsAppUrl, validateSocialSettingsInput } = socialMod;

      const unicodeMsg = 'Namaste 🙏✨ Welcome to SN STORE — 18k gold & keepsake hampers 💛';
      const url = buildWhatsAppUrl('8882753576', unicodeMsg);
      assert.ok(url.startsWith('https://wa.me/918882753576?text='));
      assert.equal(new URL(url).searchParams.get('text'), unicodeMsg);

      const validEmojiSettings = validateSocialSettingsInput({
        instagramUsername: '@sn_store59',
        instagramUrl: 'instagram.com/sn_store59',
        whatsappNumber: '+91-96500-57634',
        whatsappWelcomeMessage: unicodeMsg,
        whatsappSupportMessage: 'Order help 💬✨',
      });
      assert.equal(validEmojiSettings.valid, true);

      const tooLong = validateSocialSettingsInput({
        instagramUsername: '@sn_store59',
        instagramUrl: 'https://www.instagram.com/sn_store59/',
        whatsappNumber: '8882753576',
        whatsappWelcomeMessage: 'x'.repeat(501),
        whatsappSupportMessage: 'Support',
      });
      assert.equal(tooLong.valid, false);
    });

    it('normalizes valid Indian WhatsApp numbers and rejects non-Indian, short, and too-long numbers', () => {
      const {
        isValidIndianWhatsAppNumber,
        normalizeIndianWhatsAppNumber,
        formatWhatsAppE164Digits,
        formatWhatsAppDisplayNumber,
        buildWhatsAppUrl,
      } = socialMod;

      for (const validIndian of ['+91-88827-53576', '08882753576', '918882753576', '8882753576']) {
        assert.equal(
          isValidIndianWhatsAppNumber(validIndian),
          true,
          `Expected valid Indian number for "${validIndian}"`
        );
        assert.equal(normalizeIndianWhatsAppNumber(validIndian), '8882753576');
        assert.equal(formatWhatsAppE164Digits(validIndian), '918882753576');
        assert.equal(formatWhatsAppDisplayNumber(validIndian), '+91 88827 53576');
        assert.equal(buildWhatsAppUrl(validIndian), 'https://wa.me/918882753576');
      }

      const invalidNumbers = [
        '',
        '   ',
        '12345',
        '965005763', // 9 digits (short)
        '91965005763', // 11 digits not starting with 0
        '9188827535760', // 13 digits (too long)
        '00918882753576', // 14 digits (too long)
        '+1-415-555-2671', // US 11 digits starting with 1
        '+44 7700 900077', // UK 12 digits starting with 44
        '+971 50 123 4567', // UAE 12 digits starting with 97
        'not-a-number',
      ];

      for (const invalid of invalidNumbers) {
        assert.equal(
          isValidIndianWhatsAppNumber(invalid),
          false,
          `Expected isValidIndianWhatsAppNumber to reject "${invalid}"`
        );
        assert.equal(normalizeIndianWhatsAppNumber(invalid), '8882753576');
      }
    });
  });

  describe('2. PII-Safety Probes', () => {
    it('OrderWhatsAppSupportButton and buildOrderSupportWhatsAppMessage never leak PII even with extra runtime props', () => {
      const { OrderWhatsAppSupportButton } = orderButtonMod;
      const { buildOrderSupportWhatsAppMessage } = socialMod;

      const piiPayload = {
        customerName: 'Ananya Sharma',
        customer_name: 'Ananya Sharma',
        address: 'Flat 402, Gulmohar Heights',
        address_line1: 'Flat 402, Gulmohar Heights',
        address_line2: 'Pali Hill Annex',
        locality: 'Bandra West',
        landmark: 'Near Pali Naka',
        city: 'Mumbai',
        state: 'Maharashtra',
        pincode: '400050',
        email: 'ananya.sharma@example.in',
        customer_email: 'ananya.sharma@example.in',
        phone: '+91 98201 44510',
        customer_phone: '9820144510',
        giftMessage: 'Happy Birthday Tara!',
        gift_message: 'Happy Birthday Tara!',
        razorpayOrderId: 'order_SecretRzp99',
        razorpay_order_id: 'order_SecretRzp99',
        razorpayPaymentId: 'pay_SecretPay88',
        razorpay_payment_id: 'pay_SecretPay88',
      };

      const msgWithOrder = buildOrderSupportWhatsAppMessage({
        orderNumber: 'sn-2049',
        supportMessage: 'Hello SN STORE Support! Please check my shipment.',
        ...piiPayload,
      } as Parameters<typeof buildOrderSupportWhatsAppMessage>[0]);

      assert.ok(msgWithOrder.includes('#SN-2049'));

      const renderedWithOrder = reactDomServerMod.renderToStaticMarkup(
        reactMod.createElement(OrderWhatsAppSupportButton, {
          whatsappNumber: '+91-88827-53576',
          supportMessage: 'Hello SN STORE Support! Please check my shipment.',
          orderNumber: 'SN-2049',
          ...piiPayload,
        } as React.ComponentProps<typeof OrderWhatsAppSupportButton>)
      );

      const hrefMatch = renderedWithOrder.match(/href="([^"]+)"/);
      assert.ok(hrefMatch, 'Expected rendered OrderWhatsAppSupportButton to contain an href');
      const renderedHref = hrefMatch[1].replace(/&amp;/g, '&');
      assert.ok(renderedHref.startsWith('https://wa.me/918882753576?text='));

      const decodedText = new URL(renderedHref).searchParams.get('text') || '';
      assert.ok(decodedText.includes('#SN-2049'));

      const renderedWithoutOrder = reactDomServerMod.renderToStaticMarkup(
        reactMod.createElement(OrderWhatsAppSupportButton, {
          whatsappNumber: '8882753576',
          supportMessage: 'General order enquiry',
          ...piiPayload,
        } as React.ComponentProps<typeof OrderWhatsAppSupportButton>)
      );
      const hrefMatchNoOrder = renderedWithoutOrder.match(/href="([^"]+)"/);
      assert.ok(hrefMatchNoOrder);
      const decodedNoOrder = new URL(hrefMatchNoOrder[1].replace(/&amp;/g, '&')).searchParams.get('text') || '';
      assert.equal(decodedNoOrder, 'General order enquiry');
      assert.equal(decodedNoOrder.includes('#'), false);

      const forbiddenPiiTokens = [
        'Ananya',
        'Sharma',
        'Flat 402',
        'Gulmohar',
        'Pali Hill',
        'Bandra',
        'Pali Naka',
        'Mumbai',
        'Maharashtra',
        '400050',
        'ananya.sharma',
        'example.in',
        '98201',
        '44510',
        'Happy Birthday',
        'Tara',
        'order_SecretRzp99',
        'pay_SecretPay88',
      ];

      for (const token of forbiddenPiiTokens) {
        assert.equal(
          msgWithOrder.toLowerCase().includes(token.toLowerCase()),
          false,
          `buildOrderSupportWhatsAppMessage leaked PII token "${token}"`
        );
        assert.equal(
          decodedText.toLowerCase().includes(token.toLowerCase()),
          false,
          `Rendered OrderWhatsAppSupportButton href leaked PII token "${token}"`
        );
        assert.equal(
          renderedWithOrder.toLowerCase().includes(token.toLowerCase()),
          false,
          `Rendered OrderWhatsAppSupportButton HTML leaked PII token "${token}"`
        );
        assert.equal(
          decodedNoOrder.toLowerCase().includes(token.toLowerCase()),
          false,
          `Rendered OrderWhatsAppSupportButton (no order) leaked PII token "${token}"`
        );
      }
    });

    it('order confirmation and track-order sources pass zero PII props to OrderWhatsAppSupportButton', () => {
      const orderPageSrc = fs.readFileSync(
        path.join(repoRoot, 'src', 'app', 'order', '[orderNumber]', 'page.tsx'),
        'utf8'
      );
      const trackOrderSrc = fs.readFileSync(
        path.join(repoRoot, 'src', 'components', 'store', 'TrackOrderClient.tsx'),
        'utf8'
      );
      const supportBtnSrc = fs.readFileSync(
        path.join(repoRoot, 'src', 'components', 'store', 'OrderWhatsAppSupportButton.tsx'),
        'utf8'
      );

      const buttonUsages = [
        ...(orderPageSrc.match(/<OrderWhatsAppSupportButton[\s\S]*?\/>/g) || []),
        ...(trackOrderSrc.match(/<OrderWhatsAppSupportButton[\s\S]*?\/>/g) || []),
      ];
      assert.ok(
        buttonUsages.length >= 3,
        `Expected >=3 OrderWhatsAppSupportButton usages across order & track-order pages, got ${buttonUsages.length}`
      );

      const forbiddenPropRefs = [
        'customer_name',
        'customer_email',
        'customer_phone',
        'address_line1',
        'address_line2',
        'locality',
        'landmark',
        'city',
        'state',
        'pincode',
        'gift_message',
        'razorpay_order_id',
        'razorpay_payment_id',
        '...order',
      ];

      for (const jsx of buttonUsages) {
        for (const ref of forbiddenPropRefs) {
          assert.equal(
            jsx.includes(ref),
            false,
            `OrderWhatsAppSupportButton usage must not reference "${ref}":\n${jsx}`
          );
        }
      }

      assert.equal(
        supportBtnSrc.includes('buildOrderSupportWhatsAppMessage({ orderNumber, supportMessage })'),
        true,
        'OrderWhatsAppSupportButton must forward only { orderNumber, supportMessage }'
      );
    });
  });

  describe('3. API & Legacy DB Probes', () => {
    it('migrates legacy store_settings missing all 5 social keys, enforces auth/validation, and supports partial PUT updates without clobbering', async () => {
      const { getDb, getDbPath } = dbMod;
      const { DEFAULT_STORE_SETTINGS } = seedMod;
      const { getStoreSettings } = catalogMod;
      const { signSessionToken } = authMod;
      const { GET, PUT } = settingsRouteMod;
      const { NextRequest } = nextServerMod;

      assert.equal(path.resolve(getDbPath()), path.resolve(tempDbPath));

      // Seed legacy store_settings missing all 5 social keys in isolated temp DB
      const db = getDb();
      const legacyRow = {
        storeName: 'SN STORE Legacy',
        tagline: 'Discover Things You\'ll Love.',
        supportEmail: 'snstore42@gmail.com',
        supportPhone: '+91 98204 11220',
        supportHours: 'Mon–Sat, 10 AM – 7 PM IST',
        studioAddress: 'Studio 14, Mumbai',
        freeShippingThreshold: 799,
        standardShippingFee: 59,
        razorpayEnabled: false,
        razorpaySandboxMode: false,
        gstIncludedNote: 'Inclusive of all taxes',
      };
      db.prepare(
        `INSERT INTO site_content (key, value_json, updated_at)
         VALUES ('store_settings', ?, ?)
         ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = excluded.updated_at`
      ).run(JSON.stringify(legacyRow), new Date().toISOString());

      const legacyRead = getStoreSettings();
      assert.equal(legacyRead.storeName, 'SN STORE Legacy');
      assert.equal(legacyRead.freeShippingThreshold, 799);
      assert.equal(legacyRead.instagramUsername, '@sn_store59');
      assert.equal(legacyRead.instagramUrl, 'https://www.instagram.com/sn_store59/');
      assert.equal(legacyRead.whatsappNumber, '8882753576');
      assert.equal(legacyRead.whatsappWelcomeMessage, DEFAULT_STORE_SETTINGS.whatsappWelcomeMessage);
      assert.equal(legacyRead.whatsappSupportMessage, DEFAULT_STORE_SETTINGS.whatsappSupportMessage);

      const makePutReq = (body: unknown) =>
        new NextRequest('http://127.0.0.1:3000/api/admin/settings', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        });

      // 3a. Unauthenticated PUT -> 401
      globalTestState.__challengerAdminCookie = undefined;
      globalTestState.__challengerRevalidatedPaths = [];
      const unauthRes = await PUT(makePutReq({ settings: { whatsappNumber: '9876543210' } }));
      assert.equal(unauthRes.status, 401);
      assert.equal(globalTestState.__challengerRevalidatedPaths.length, 0);

      // 3b. Authenticated without 'settings' permission -> 403
      globalTestState.__challengerAdminCookie = signSessionToken({
        userId: 2,
        email: 'curator@snstore.in',
        name: 'Sanya Verma (Curator)',
        role: 'catalog_manager',
        permissions: ['products'],
      });
      const forbiddenRes = await PUT(makePutReq({ settings: { whatsappNumber: '9876543210' } }));
      assert.equal(forbiddenRes.status, 403);
      assert.equal(globalTestState.__challengerRevalidatedPaths.length, 0);

      // 3c. Super admin with invalid payloads -> 400 and no DB mutation
      globalTestState.__challengerAdminCookie = signSessionToken({
        userId: 1,
        email: 'atelier@snstore.in',
        name: 'Super Admin',
        role: 'super_admin',
        permissions: ['settings'],
      });

      const invalidPayloads: Array<{ label: string; body: unknown }> = [
        { label: 'missing settings wrapper', body: {} },
        { label: 'null settings', body: { settings: null } },
        { label: 'javascript: URL', body: { settings: { instagramUrl: 'javascript:alert(1)' } } },
        { label: 'data: URL', body: { settings: { instagramUrl: 'data:text/html,<script>alert(1)</script>' } } },
        { label: 'spoofed domain URL', body: { settings: { instagramUrl: 'https://evil.com/instagram.com' } } },
        { label: 'invalid username', body: { settings: { instagramUsername: 'bad handle!' } } },
        { label: 'short phone', body: { settings: { whatsappNumber: '12345' } } },
        { label: 'non-Indian phone', body: { settings: { whatsappNumber: '+1-415-555-2671' } } },
        { label: 'blank welcome message', body: { settings: { whatsappWelcomeMessage: '   ' } } },
        { label: 'blank support message', body: { settings: { whatsappSupportMessage: '' } } },
        { label: 'oversized message', body: { settings: { whatsappWelcomeMessage: 'a'.repeat(501) } } },
      ];

      for (const probe of invalidPayloads) {
        globalTestState.__challengerRevalidatedPaths = [];
        const res = await PUT(makePutReq(probe.body));
        assert.equal(
          res.status,
          400,
          `Expected 400 for invalid PUT payload (${probe.label}), got ${res.status}`
        );
        const json = (await res.json()) as { error?: string };
        assert.ok(json.error && json.error.length > 0, `Expected error message for ${probe.label}`);
        assert.equal(
          globalTestState.__challengerRevalidatedPaths.length,
          0,
          `Should not revalidate on failed PUT (${probe.label})`
        );
      }

      // Verify legacy DB row remained intact after rejected probes
      assert.equal(getStoreSettings().whatsappNumber, '8882753576');

      // 3d. Partial PUT updating ONLY whatsappNumber without clobbering anything
      globalTestState.__challengerRevalidatedPaths = [];
      const partialPhoneRes = await PUT(
        makePutReq({ settings: { whatsappNumber: '+91-98765-43210' } })
      );
      assert.equal(partialPhoneRes.status, 200);
      const partialPhoneData = (await partialPhoneRes.json()) as { settings: typeof legacyRead };
      assert.equal(partialPhoneData.settings.whatsappNumber, '9876543210');
      assert.equal(partialPhoneData.settings.storeName, 'SN STORE Legacy');
      assert.equal(partialPhoneData.settings.freeShippingThreshold, 799);
      assert.equal(partialPhoneData.settings.standardShippingFee, 59);
      assert.equal(partialPhoneData.settings.instagramUsername, '@sn_store59');
      assert.equal(partialPhoneData.settings.instagramUrl, 'https://www.instagram.com/sn_store59/');
      assert.equal(
        partialPhoneData.settings.whatsappWelcomeMessage,
        DEFAULT_STORE_SETTINGS.whatsappWelcomeMessage
      );
      assert.deepEqual(globalTestState.__challengerRevalidatedPaths, [
        { path: '/', type: 'layout' },
      ]);

      // 3e. Partial PUT updating Instagram fields (@@@ prefix + schemeless instagr.am) without clobbering whatsappNumber
      globalTestState.__challengerRevalidatedPaths = [];
      const partialIgRes = await PUT(
        makePutReq({
          settings: {
            instagramUsername: '@@@SN_Boutique',
            instagramUrl: 'instagr.am/SN_Boutique',
          },
        })
      );
      assert.equal(partialIgRes.status, 200);
      const partialIgData = (await partialIgRes.json()) as { settings: typeof legacyRead };
      assert.equal(partialIgData.settings.instagramUsername, '@SN_Boutique');
      assert.equal(partialIgData.settings.instagramUrl, 'https://instagr.am/SN_Boutique');
      assert.equal(partialIgData.settings.whatsappNumber, '9876543210');
      assert.equal(partialIgData.settings.storeName, 'SN STORE Legacy');

      // 3f. GET route reflects persisted normalized settings
      const getRes = await GET();
      assert.equal(getRes.status, 200);
      const getData = (await getRes.json()) as { settings: typeof legacyRead };
      assert.equal(getData.settings.instagramUsername, '@SN_Boutique');
      assert.equal(getData.settings.instagramUrl, 'https://instagr.am/SN_Boutique');
      assert.equal(getData.settings.whatsappNumber, '9876543210');
    });
  });

  describe('4. Storefront Hardcoding & Dynamic Rendering Audit', () => {
    it('ensures no storefront component or page hardcodes @snstore.india, @sn_store59, or 8882753576', () => {
      const storeDir = path.join(repoRoot, 'src', 'components', 'store');
      const appDir = path.join(repoRoot, 'src', 'app');

      const filesToAudit = [
        ...walkFiles(storeDir),
        ...walkFiles(appDir).filter(
          (f) => !f.includes(`${path.sep}admin${path.sep}`) && !f.includes(`${path.sep}api${path.sep}`)
        ),
      ].filter((f) => /\.(ts|tsx)$/.test(f));

      assert.ok(filesToAudit.length > 0, 'Expected storefront files to audit');

      for (const file of filesToAudit) {
        const content = fs.readFileSync(file, 'utf8');
        const relPath = path.relative(repoRoot, file);

        assert.equal(
          /snstore\.india/i.test(content),
          false,
          `Stale hardcoded handle "snstore.india" found in ${relPath}`
        );
        assert.equal(
          /sn_store59/i.test(content),
          false,
          `Hardcoded "sn_store59" literal found in ${relPath}; must read StoreSettings (or import DEFAULT_* fallback only)`
        );
        assert.equal(
          /8882753576/.test(content),
          false,
          `Hardcoded WhatsApp number "8882753576" literal found in ${relPath}; must read StoreSettings`
        );
        assert.equal(
          /siteContent\.gallery\.handle/.test(content),
          false,
          `Stale siteContent.gallery.handle reference found in ${relPath}; must use StoreSettings.instagramUsername`
        );
      }
    });

    it('ensures all customer storefront page.tsx routes export dynamic = "force-dynamic"', () => {
      const appDir = path.join(repoRoot, 'src', 'app');
      const customerPages = walkFiles(appDir).filter(
        (f) =>
          path.basename(f) === 'page.tsx' &&
          !f.includes(`${path.sep}admin${path.sep}`)
      );

      assert.ok(customerPages.length >= 10, 'Expected customer storefront pages');
      for (const pageFile of customerPages) {
        const content = fs.readFileSync(pageFile, 'utf8');
        const relPath = path.relative(repoRoot, pageFile);
        assert.match(
          content,
          /export\s+const\s+dynamic\s*=\s*['"]force-dynamic['"]/,
          `Customer page ${relPath} must export dynamic = 'force-dynamic' so StoreSettings updates propagate immediately`
        );
      }
    });
  });
});
