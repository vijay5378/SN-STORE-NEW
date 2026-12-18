import assert from 'node:assert/strict';
import { execSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, '..');

const DEFAULT_SOCIAL = {
  instagramUsername: '@sn_store59',
  instagramUrl: 'https://www.instagram.com/sn_store59/',
  whatsappNumber: '8882753576',
  whatsappWelcomeMessage:
    'Hello SN STORE! I would love to explore your anime collectibles, jewellery, accessories and curated gift hampers.',
  whatsappSupportMessage: 'Hello SN STORE Support! I need help with my order or enquiry.',
};

const UPDATED_SOCIAL = {
  instagramUsername: '@sn_store_test',
  instagramUrl: 'https://www.instagram.com/sn_store_test/',
  whatsappNumber: '9876543210',
  whatsappWelcomeMessage: 'Hello Test Welcome from SN STORE E2E!',
  whatsappSupportMessage: 'Hello Test Support from SN STORE E2E!',
};

const ADMIN_EMAIL = process.env.ADMIN_DEFAULT_EMAIL || 'atelier@snstore.in';
const ADMIN_PASSWORD = process.env.ADMIN_DEFAULT_PASSWORD || 'SnAtelier#2026!';

function findChromePath() {
  const candidates = [
    process.env.CHROME_PATH,
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
  ].filter(Boolean);
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  throw new Error('Could not locate Chrome executable. Set CHROME_PATH env var.');
}

function getFreePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.unref();
    srv.on('error', reject);
    srv.listen(0, '127.0.0.1', () => {
      const addr = srv.address();
      const port = typeof addr === 'object' && addr ? addr.port : 0;
      srv.close(() => resolve(port));
    });
  });
}

async function waitForHttp(url, timeoutMs = 45000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(url);
      if (res.ok || res.status < 500) return true;
    } catch {
      // keep polling
    }
    await new Promise((r) => setTimeout(r, 300));
  }
  return false;
}

async function isServerAlive(baseUrl) {
  try {
    const res = await fetch(baseUrl);
    return res.status < 500;
  } catch {
    return false;
  }
}

class CDPClient {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.nextId = 1;
    this.pending = new Map();
    this.listeners = new Map();
    this.ready = new Promise((resolve, reject) => {
      this.ws.addEventListener('open', () => resolve());
      this.ws.addEventListener('error', (err) => reject(err));
    });
    this.ws.addEventListener('message', (event) => {
      const msg = JSON.parse(String(event.data));
      if (msg.id) {
        const entry = this.pending.get(msg.id);
        if (entry) {
          this.pending.delete(msg.id);
          if (msg.error) {
            entry.reject(new Error(`CDP ${entry.method}: ${msg.error.message}`));
          } else {
            entry.resolve(msg.result);
          }
        }
      } else if (msg.method) {
        const set = this.listeners.get(msg.method);
        if (set) {
          for (const cb of set) cb(msg.params);
        }
      }
    });
  }

  on(method, cb) {
    if (!this.listeners.has(method)) this.listeners.set(method, new Set());
    this.listeners.get(method).add(cb);
    return () => this.listeners.get(method)?.delete(cb);
  }

  send(method, params = {}) {
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject, method });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  async init() {
    await this.ready;
    await this.send('Page.enable');
    await this.send('Runtime.enable');
    await this.send('DOM.enable');
  }

  async setViewport(width, height, isMobile) {
    await this.send('Emulation.setDeviceMetricsOverride', {
      width,
      height,
      deviceScaleFactor: isMobile ? 2 : 1,
      mobile: Boolean(isMobile),
    });
    await this.send('Emulation.setTouchEmulationEnabled', {
      enabled: Boolean(isMobile),
    });
  }

  async evalExpr(expression) {
    const res = await this.send('Runtime.evaluate', {
      expression,
      awaitPromise: true,
      returnByValue: true,
    });
    if (res.exceptionDetails) {
      const text =
        res.exceptionDetails.exception?.description ||
        res.exceptionDetails.text ||
        'Runtime evaluation error';
      throw new Error(text);
    }
    return res.result?.value;
  }

  async waitFor(fnString, timeoutMs = 15000, label = 'condition') {
    const deadline = Date.now() + timeoutMs;
    while (Date.now() < deadline) {
      const ok = await this.evalExpr(`Boolean((${fnString})())`);
      if (ok) return;
      await new Promise((r) => setTimeout(r, 120));
    }
    throw new Error(`Timed out waiting for ${label}`);
  }

  async goto(url) {
    const loadPromise = new Promise((resolve) => {
      const off = this.on('Page.loadEventFired', () => {
        off();
        resolve();
      });
      setTimeout(() => {
        off();
        resolve();
      }, 15000);
    });
    await this.send('Page.navigate', { url });
    await loadPromise;
    await this.waitFor(
      `() => document.readyState === 'complete' && Boolean(document.body)`,
      15000,
      `navigation to ${url}`
    );
    // Allow React hydration to settle cleanly
    await new Promise((r) => setTimeout(r, 250));
  }

  async close() {
    try {
      this.ws.close();
    } catch {
      // ignore
    }
  }
}

function killProcessTree(proc) {
  if (!proc || !proc.pid) return;
  try {
    if (process.platform === 'win32') {
      execSync(`taskkill /PID ${proc.pid} /T /F`, { stdio: 'ignore' });
    } else {
      proc.kill('SIGTERM');
    }
  } catch {
    try {
      proc.kill();
    } catch {
      // ignore
    }
  }
}

async function launchBrowser() {
  const chromePath = findChromePath();
  const cdpPort = await getFreePort();
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sn-store-chrome-'));

  const proc = spawn(
    chromePath,
    [
      '--headless=new',
      '--disable-gpu',
      '--no-sandbox',
      '--disable-dev-shm-usage',
      '--no-first-run',
      '--no-default-browser-check',
      `--remote-debugging-port=${cdpPort}`,
      `--user-data-dir=${userDataDir}`,
      'about:blank',
    ],
    { stdio: 'ignore' }
  );

  const ok = await waitForHttp(`http://127.0.0.1:${cdpPort}/json/version`, 20000);
  if (!ok) {
    killProcessTree(proc);
    throw new Error('Headless Chrome CDP endpoint did not start in time.');
  }

  const targets = await (await fetch(`http://127.0.0.1:${cdpPort}/json/list`)).json();
  const pageTarget = targets.find((t) => t.type === 'page') || targets[0];
  if (!pageTarget?.webSocketDebuggerUrl) {
    killProcessTree(proc);
    throw new Error('No CDP page target found.');
  }

  const client = new CDPClient(pageTarget.webSocketDebuggerUrl);
  await client.init();

  return {
    client,
    async dispose() {
      await client.close();
      killProcessTree(proc);
      await new Promise((r) => setTimeout(r, 300));
      try {
        fs.rmSync(userDataDir, { recursive: true, force: true });
      } catch {
        // ignore transient Windows file lock on headless Chrome profile cleanup
      }
    },
  };
}

async function ensureServer() {
  const configuredUrl = process.env.BASE_URL?.trim();
  if (configuredUrl) {
    const alive = await isServerAlive(configuredUrl);
    if (!alive) {
      throw new Error(`Configured BASE_URL (${configuredUrl}) is not reachable.`);
    }
    return { baseUrl: configuredUrl.replace(/\/$/, ''), dispose: async () => {} };
  }

  const defaultUrl = 'http://127.0.0.1:3000';
  if (await isServerAlive(defaultUrl)) {
    return { baseUrl: defaultUrl, dispose: async () => {} };
  }

  // Spawn an isolated Next.js server against a temporary DB copy so ./data/snstore.db is untouched.
  const port = await getFreePort();
  const tempDbDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sn-store-e2e-db-'));
  const tempDbPath = path.join(tempDbDir, 'snstore-e2e.db');
  const sourceDb = path.join(repoRoot, 'data', 'snstore.db');
  if (fs.existsSync(sourceDb)) {
    fs.copyFileSync(sourceDb, tempDbPath);
  }

  const nextBin = path.join(repoRoot, 'node_modules', 'next', 'dist', 'bin', 'next');
  const hasBuild = fs.existsSync(path.join(repoRoot, '.next', 'BUILD_ID'));
  const subcommand = hasBuild ? 'start' : 'dev';

  const serverProc = spawn(
    process.execPath,
    [nextBin, subcommand, '--port', String(port), '--hostname', '127.0.0.1'],
    {
      cwd: repoRoot,
      env: {
        ...process.env,
        DATABASE_PATH: tempDbPath,
      },
      stdio: ['ignore', 'pipe', 'pipe'],
    }
  );

  let serverLogs = '';
  serverProc.stdout?.on('data', (d) => {
    serverLogs += d.toString();
  });
  serverProc.stderr?.on('data', (d) => {
    serverLogs += d.toString();
  });

  const baseUrl = `http://127.0.0.1:${port}`;
  const ready = await waitForHttp(baseUrl, 60000);
  if (!ready) {
    killProcessTree(serverProc);
    throw new Error(`Next.js ${subcommand} server failed to start on ${baseUrl}.\n${serverLogs}`);
  }

  return {
    baseUrl,
    async dispose() {
      killProcessTree(serverProc);
      await new Promise((r) => setTimeout(r, 400));
      try {
        fs.rmSync(tempDbDir, { recursive: true, force: true });
      } catch {
        // ignore transient SQLite WAL lock on Windows temp cleanup
      }
    },
  };
}

async function assertNoHorizontalOverflow(cdp, routeLabel, viewportLabel) {
  const metrics = await cdp.evalExpr(`({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth
  })`);
  assert.ok(
    metrics.scrollWidth <= metrics.innerWidth,
    `Horizontal overflow on ${routeLabel} (${viewportLabel}): scrollWidth=${metrics.scrollWidth} > innerWidth=${metrics.innerWidth}`
  );
}

async function checkFloatingWhatsApp(cdp, expectedNumber10, viewportLabel, isMobile) {
  const triggerInfo = await cdp.evalExpr(`(() => {
    const btn = document.querySelector('button[aria-controls="whatsapp-quick-menu"]')
      || document.querySelector('button[aria-label*="WhatsApp" i]');
    if (!btn) return null;
    const rect = btn.getBoundingClientRect();
    const mobileNav = document.querySelector('nav[aria-label="Mobile quick navigation"]');
    const navRect = mobileNav ? mobileNav.getBoundingClientRect() : null;
    return {
      visible: rect.width > 0 && rect.height > 0 && getComputedStyle(btn).visibility !== 'hidden',
      rect: { top: rect.top, bottom: rect.bottom, left: rect.left, right: rect.right, width: rect.width, height: rect.height },
      navRect: navRect && navRect.height > 0 ? { top: navRect.top, bottom: navRect.bottom } : null,
      innerWidth: window.innerWidth,
      innerHeight: window.innerHeight
    };
  })()`);

  assert.ok(triggerInfo && triggerInfo.visible, `Floating WhatsApp trigger missing/hidden on ${viewportLabel}`);
  assert.ok(triggerInfo.rect.right <= triggerInfo.innerWidth + 1, `Floating WhatsApp clipped right on ${viewportLabel}`);
  assert.ok(triggerInfo.rect.top >= 0, `Floating WhatsApp clipped top on ${viewportLabel}`);

  if (isMobile && triggerInfo.navRect) {
    assert.ok(
      triggerInfo.rect.bottom <= triggerInfo.navRect.top + 1,
      `Floating WhatsApp (${triggerInfo.rect.bottom}) overlaps mobile bottom nav (${triggerInfo.navRect.top}) on ${viewportLabel}`
    );
  }

  // Open quick-action menu and verify 4 links
  await cdp.evalExpr(`(() => {
    const btn = document.querySelector('button[aria-controls="whatsapp-quick-menu"]')
      || document.querySelector('button[aria-label*="WhatsApp" i]');
    btn.click();
  })()`);

  await cdp.waitFor(
    `() => Boolean(document.getElementById('whatsapp-quick-menu'))`,
    5000,
    `WhatsApp quick menu open (${viewportLabel})`
  );

  const menuLinks = await cdp.evalExpr(`(() => {
    const menu = document.getElementById('whatsapp-quick-menu');
    return Array.from(menu.querySelectorAll('a[href]')).map(a => ({
      text: a.innerText.trim(),
      href: a.getAttribute('href') || ''
    }));
  })()`);

  assert.equal(menuLinks.length, 4, `Expected 4 WhatsApp quick-action links on ${viewportLabel}`);
  const expectedPrefix = `https://wa.me/91${expectedNumber10}?text=`;
  for (const item of menuLinks) {
    assert.ok(
      item.href.startsWith(expectedPrefix),
      `Quick action "${item.text}" href "${item.href}" should start with "${expectedPrefix}"`
    );
  }
  const combinedText = menuLinks.map((x) => x.text.toLowerCase()).join(' | ');
  for (const keyword of ['welcome', 'product', 'hamper', 'order']) {
    assert.ok(combinedText.includes(keyword), `Expected "${keyword}" in quick-action menu (${combinedText})`);
  }

  // Close menu so subsequent page clicks are unobstructed
  await cdp.evalExpr(`(() => {
    const btn = document.querySelector('button[aria-controls="whatsapp-quick-menu"]')
      || document.querySelector('button[aria-label*="WhatsApp" i]');
    if (btn && btn.getAttribute('aria-expanded') === 'true') btn.click();
  })()`);
}

async function verifyStorefrontFlow(cdp, baseUrl, expected, viewport) {
  const { name: vpLabel, width, height, isMobile } = viewport;
  await cdp.setViewport(width, height, isMobile);

  // 1. Homepage
  await cdp.goto(`${baseUrl}/`);
  await assertNoHorizontalOverflow(cdp, '/', vpLabel);
  await checkFloatingWhatsApp(cdp, expected.whatsappNumber, vpLabel, isMobile);

  const homeData = await cdp.evalExpr(`(() => {
    const headerLink = document.querySelector('header a[href*="instagram.com"]');
    const footerLink = document.querySelector('footer a[href*="instagram.com"]');
    const headings = Array.from(document.querySelectorAll('h1, h2, h3'));
    const igHeading = headings.find(h => /Follow Us on Instagram/i.test(h.textContent || ''));
    const igSection = igHeading ? igHeading.closest('section') : null;
    const igTiles = igSection ? Array.from(igSection.querySelectorAll('a[href*="instagram.com"]')) : [];
    const tileWithImgCount = igTiles.filter(a => a.querySelector('img')).length;
    return {
      headerHref: headerLink ? headerLink.getAttribute('href') : null,
      footerHref: footerLink ? footerLink.getAttribute('href') : null,
      hasFollowHeading: Boolean(igHeading),
      igSectionText: igSection ? igSection.innerText : '',
      igTileHrefs: igTiles.map(a => a.getAttribute('href')),
      tileWithImgCount
    };
  })()`);

  assert.equal(homeData.headerHref, expected.instagramUrl, `Header Instagram href mismatch (${vpLabel})`);
  assert.equal(homeData.footerHref, expected.instagramUrl, `Footer Instagram href mismatch (${vpLabel})`);
  assert.equal(homeData.hasFollowHeading, true, `Missing "Follow Us on Instagram" heading (${vpLabel})`);
  assert.ok(
    homeData.igSectionText.includes(expected.instagramUsername),
    `Homepage Instagram section should display ${expected.instagramUsername} (${vpLabel})`
  );
  assert.ok(homeData.tileWithImgCount >= 4, `Expected >= 4 Instagram gallery image tiles (${vpLabel})`);
  for (const href of homeData.igTileHrefs) {
    assert.equal(href, expected.instagramUrl, `Gallery tile href mismatch (${vpLabel})`);
  }
  assert.equal(
    /\b\d[\d,]*\s+(likes?|comments?|followers?)\b/i.test(homeData.igSectionText),
    false,
    `Instagram section must not show fake likes/comments/followers (${vpLabel})`
  );

  // 2. Product Detail Page + variant switching
  await cdp.goto(`${baseUrl}/product/minimal-gold-pendant-necklace`);
  await assertNoHorizontalOverflow(cdp, '/product/minimal-gold-pendant-necklace', vpLabel);

  const initialProductWa = await cdp.evalExpr(`(() => {
    const link = document.querySelector('main a[href^="https://wa.me/"]');
    return link ? link.getAttribute('href') : null;
  })()`);
  assert.ok(
    initialProductWa && initialProductWa.startsWith(`https://wa.me/91${expected.whatsappNumber}?text=`),
    `Product WhatsApp link missing or wrong number (${vpLabel}): ${initialProductWa}`
  );
  const initialDecoded = decodeURIComponent(initialProductWa);
  assert.ok(initialDecoded.includes('Minimal Gold Pendant Necklace'));
  assert.ok(initialDecoded.includes('SN-NCK-01'));
  assert.ok(initialDecoded.includes('Warm Gold'));

  // Switch variant to Rose Gold and verify link updates
  await cdp.evalExpr(`(() => {
    const btn = Array.from(document.querySelectorAll('main button')).find(b => b.textContent?.includes('Rose Gold'));
    if (!btn) throw new Error('Rose Gold variant button not found');
    btn.click();
  })()`);
  await cdp.waitFor(
    `() => decodeURIComponent(document.querySelector('main a[href^="https://wa.me/"]')?.getAttribute('href') || '').includes('Rose Gold')`,
    5000,
    `variant update on product page (${vpLabel})`
  );

  // 3. Contact Us Page
  await cdp.goto(`${baseUrl}/contact`);
  await assertNoHorizontalOverflow(cdp, '/contact', vpLabel);
  const contactData = await cdp.evalExpr(`(() => {
    const ig = document.querySelector('main a[href*="instagram.com"]');
    const wa = document.querySelector('main a[href^="https://wa.me/"]');
    return {
      igHref: ig ? ig.getAttribute('href') : null,
      igText: ig ? ig.innerText : '',
      waHref: wa ? wa.getAttribute('href') : null,
      waText: wa ? wa.innerText : ''
    };
  })()`);
  assert.equal(contactData.igHref, expected.instagramUrl, `Contact page Instagram link mismatch (${vpLabel})`);
  assert.ok(
    contactData.igText.includes(expected.instagramUsername),
    `Contact page should display ${expected.instagramUsername} (${vpLabel})`
  );
  assert.ok(
    contactData.waHref && contactData.waHref.startsWith(`https://wa.me/91${expected.whatsappNumber}?text=`),
    `Contact page WhatsApp link mismatch (${vpLabel}): ${contactData.waHref}`
  );
  assert.equal(
    new URL(contactData.waHref).searchParams.get('text'),
    expected.whatsappWelcomeMessage,
    `Contact page WhatsApp welcome message mismatch (${vpLabel})`
  );

  // 4. Order Confirmation (/order/SN-2049) — Order ID present & ZERO PII
  await cdp.goto(`${baseUrl}/order/SN-2049`);
  await assertNoHorizontalOverflow(cdp, '/order/SN-2049', vpLabel);
  const orderWaHref = await cdp.evalExpr(`(() => {
    const link = document.querySelector('main a[href^="https://wa.me/"]');
    return link ? link.getAttribute('href') : null;
  })()`);
  assert.ok(
    orderWaHref && orderWaHref.startsWith(`https://wa.me/91${expected.whatsappNumber}?text=`),
    `Order confirmation WhatsApp link mismatch (${vpLabel}): ${orderWaHref}`
  );
  const orderWaText = new URL(orderWaHref).searchParams.get('text') || '';
  assert.ok(orderWaText.includes('SN-2049'), `Order support link missing SN-2049 (${vpLabel})`);
  assert.ok(
    orderWaText.includes(expected.whatsappSupportMessage),
    `Order support link missing configured support message (${vpLabel})`
  );
  for (const pii of ['gulmohar', 'pali hill', 'bandra', 'ananya', '98201', '44510', '400050', 'happy birthday']) {
    assert.equal(
      orderWaText.toLowerCase().includes(pii),
      false,
      `Order confirmation WhatsApp URL leaked PII "${pii}" (${vpLabel}): ${orderWaText}`
    );
  }

  // 5. Track Order (/track-order)
  await cdp.goto(`${baseUrl}/track-order`);
  await assertNoHorizontalOverflow(cdp, '/track-order', vpLabel);

  // Click quick sample lookup SN-2049
  await cdp.evalExpr(`(() => {
    const btn = Array.from(document.querySelectorAll('main button')).find(b => b.textContent?.trim() === 'SN-2049');
    if (!btn) throw new Error('SN-2049 sample lookup button not found');
    btn.click();
  })()`);
  await cdp.waitFor(
    `() => (document.querySelector('main')?.textContent || '').includes('Order #SN-2049')`,
    10000,
    `SN-2049 lookup result on /track-order (${vpLabel})`
  );
  await assertNoHorizontalOverflow(cdp, '/track-order (with result)', vpLabel);

  const trackWaHref = await cdp.evalExpr(`(() => {
    const links = Array.from(document.querySelectorAll('main a[href^="https://wa.me/"]'));
    const withOrder = links.find(a => decodeURIComponent(a.getAttribute('href') || '').includes('SN-2049'));
    return withOrder ? withOrder.getAttribute('href') : (links[0]?.getAttribute('href') || null);
  })()`);
  assert.ok(
    trackWaHref && trackWaHref.startsWith(`https://wa.me/91${expected.whatsappNumber}?text=`),
    `Track order WhatsApp link mismatch (${vpLabel}): ${trackWaHref}`
  );
  const trackWaText = new URL(trackWaHref).searchParams.get('text') || '';
  assert.ok(trackWaText.includes('SN-2049'), `Track order WhatsApp link missing SN-2049 (${vpLabel})`);
  for (const pii of ['gulmohar', 'pali hill', 'bandra', 'ananya', '98201', '44510', '400050', 'happy birthday']) {
    assert.equal(
      trackWaText.toLowerCase().includes(pii),
      false,
      `Track order WhatsApp URL leaked PII "${pii}" (${vpLabel}): ${trackWaText}`
    );
  }

  // 6. Checkout (/checkout) — floating WhatsApp button & zero overflow
  await cdp.goto(`${baseUrl}/checkout`);
  await assertNoHorizontalOverflow(cdp, '/checkout', vpLabel);
  await checkFloatingWhatsApp(cdp, expected.whatsappNumber, `${vpLabel} /checkout`, isMobile);
}

async function loginAsAdmin(cdp, baseUrl) {
  await cdp.setViewport(1440, 900, false);
  await cdp.goto(`${baseUrl}/admin/login`);
  await cdp.evalExpr(`(() => {
    const setVal = (el, val) => {
      const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
      const setter = Object.getOwnPropertyDescriptor(proto, 'value').set;
      setter.call(el, val);
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
    };
    const emailEl = document.querySelector('input[type="email"]');
    const passEl = document.querySelector('input[type="password"]');
    if (!emailEl || !passEl) throw new Error('Admin login inputs not found');
    setVal(emailEl, ${JSON.stringify(ADMIN_EMAIL)});
    setVal(passEl, ${JSON.stringify(ADMIN_PASSWORD)});
    const form = emailEl.closest('form');
    form.requestSubmit ? form.requestSubmit() : form.querySelector('button[type="submit"]').click();
  })()`);

  await cdp.waitFor(
    `() => location.pathname === '/admin' || (location.pathname.startsWith('/admin') && !location.pathname.includes('/login'))`,
    15000,
    'admin login redirect'
  );
}

async function saveSocialSettingsViaAdminUI(cdp, baseUrl, values) {
  await cdp.setViewport(1440, 900, false);
  await cdp.goto(`${baseUrl}/admin/settings`);
  await cdp.waitFor(
    `() => /Social Media & Contact Settings/i.test(document.body.innerText)`,
    10000,
    'Social Media & Contact Settings section'
  );

  await cdp.evalExpr(`(() => {
    const vals = ${JSON.stringify(values)};
    const setVal = (el, val) => {
      const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
      const setter = Object.getOwnPropertyDescriptor(proto, 'value').set;
      setter.call(el, val);
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
    };

    const heading = Array.from(document.querySelectorAll('h1, h2, h3')).find(h =>
      /Social Media & Contact Settings/i.test(h.textContent || '')
    );
    const section = heading ? (heading.closest('form') || heading.closest('section') || document.body) : document.body;

    const findControlByLabel = (regex) => {
      const labels = Array.from(section.querySelectorAll('label'));
      for (const label of labels) {
        if (regex.test(label.textContent || '')) {
          const ctrl = label.querySelector('input, textarea');
          if (ctrl) return ctrl;
        }
      }
      return null;
    };

    const igUser = findControlByLabel(/Instagram Username/i);
    const igUrl = findControlByLabel(/Instagram Profile URL/i);
    const waNum = findControlByLabel(/WhatsApp Number/i);
    const waWelcome = findControlByLabel(/WhatsApp Welcome Message/i);
    const waSupport = findControlByLabel(/Customer Support Message/i);

    if (!igUser || !igUrl || !waNum || !waWelcome || !waSupport) {
      throw new Error('Could not locate all 5 Social Media & Contact Settings inputs');
    }

    setVal(igUser, vals.instagramUsername);
    setVal(igUrl, vals.instagramUrl);
    setVal(waNum, vals.whatsappNumber);
    setVal(waWelcome, vals.whatsappWelcomeMessage);
    setVal(waSupport, vals.whatsappSupportMessage);

    const saveBtn = Array.from(section.querySelectorAll('button[type="submit"], button')).find(b =>
      /Save Social/i.test(b.textContent || '')
    ) || section.querySelector('button[type="submit"]');
    if (!saveBtn) throw new Error('Save Social & Contact Settings button not found');
    saveBtn.click();
  })()`);

  await cdp.waitFor(
    `() => /saved/i.test(document.body.innerText) && !/saving\.\.\./i.test(document.body.innerText)`,
    10000,
    'admin settings save confirmation'
  );
}

async function main() {
  const server = await ensureServer();
  const browser = await launchBrowser();
  const cdp = browser.client;
  const pageErrors = [];
  cdp.on('Runtime.exceptionThrown', (params) => {
    pageErrors.push(params.exceptionDetails?.text || 'Uncaught exception');
  });

  let mutatedAdminSettings = false;

  try {
    console.log(`[E2E] Verifying defaults on Desktop (1440x900) and Mobile (390x844) at ${server.baseUrl}`);
    await verifyStorefrontFlow(cdp, server.baseUrl, DEFAULT_SOCIAL, {
      name: 'desktop-1440x900',
      width: 1440,
      height: 900,
      isMobile: false,
    });
    await verifyStorefrontFlow(cdp, server.baseUrl, DEFAULT_SOCIAL, {
      name: 'mobile-390x844',
      width: 390,
      height: 844,
      isMobile: true,
    });

    console.log('[E2E] Signing into /admin/login and updating Social Media & Contact Settings');
    await loginAsAdmin(cdp, server.baseUrl);
    mutatedAdminSettings = true;
    await saveSocialSettingsViaAdminUI(cdp, server.baseUrl, UPDATED_SOCIAL);

    console.log('[E2E] Verifying updated settings propagated across storefront & order support');
    await verifyStorefrontFlow(cdp, server.baseUrl, UPDATED_SOCIAL, {
      name: 'desktop-updated-1440x900',
      width: 1440,
      height: 900,
      isMobile: false,
    });
    await verifyStorefrontFlow(cdp, server.baseUrl, UPDATED_SOCIAL, {
      name: 'mobile-updated-390x844',
      width: 390,
      height: 844,
      isMobile: true,
    });

    console.log('[E2E] Restoring default Social Media & Contact Settings');
    await saveSocialSettingsViaAdminUI(cdp, server.baseUrl, DEFAULT_SOCIAL);
    mutatedAdminSettings = false;

    await cdp.setViewport(1440, 900, false);
    await cdp.goto(`${server.baseUrl}/`);
    const restoredHref = await cdp.evalExpr(
      `document.querySelector('header a[href*="instagram.com"]')?.getAttribute('href')`
    );
    assert.equal(restoredHref, DEFAULT_SOCIAL.instagramUrl, 'Default Instagram URL was not restored');

    await verifyRefinementJourneys(cdp, server.baseUrl);

    assert.equal(
      pageErrors.length,
      0,
      `Uncaught browser runtime exceptions encountered: ${pageErrors.join('; ')}`
    );
    console.log('[E2E] ALL DESKTOP & MOBILE CHECKS PASSED!');
  } finally {
    if (mutatedAdminSettings) {
      try {
        await saveSocialSettingsViaAdminUI(cdp, server.baseUrl, DEFAULT_SOCIAL);
      } catch {
        // best-effort API fallback using existing browser cookie session
        try {
          await cdp.evalExpr(`(async () => {
            const res = await fetch('/api/admin/settings');
            const data = await res.json();
            if (data.settings) {
              await fetch('/api/admin/settings', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  settings: { ...data.settings, ...${JSON.stringify(DEFAULT_SOCIAL)} }
                })
              });
            }
          })()`);
        } catch {
          // ignore
        }
      }
    }
    await browser.dispose();
    await server.dispose();
  }
}

async function scrollToLoadLazyImages(cdp) {
  await cdp.evalExpr(`(async () => {
    const imgs = Array.from(document.querySelectorAll('img'));
    for (const img of imgs) {
      if (!img.complete || img.naturalWidth === 0) {
        img.scrollIntoView({ behavior: 'instant', block: 'center' });
        img.loading = 'eager';
        await new Promise((resolve) => {
          if (img.complete && img.naturalWidth > 0) return resolve();
          const done = () => resolve();
          img.addEventListener('load', done, { once: true });
          img.addEventListener('error', done, { once: true });
          setTimeout(done, 4000);
        });
      }
    }
    window.scrollTo(0, 0);
  })()`);
  const imgStates = await cdp.evalExpr(`Array.from(document.querySelectorAll('img')).map(i => ({
    src: i.getAttribute('src'),
    complete: i.complete,
    naturalWidth: i.naturalWidth
  }))`);
  const broken = imgStates.filter((i) => !i.complete || i.naturalWidth === 0);
  assert.equal(broken.length, 0, `Images failed to load cleanly: ${JSON.stringify(broken)}`);
}

async function verifyRefinementJourneys(cdp, baseUrl) {
  console.log('[E2E] Verifying multi-category storefront, Gift Hamper Studio, non-COD checkout & customer accounts');
  await cdp.setViewport(1440, 900, false);

  // A. Homepage headline, copy, 7 categories, images loaded, zero COD or stale copy
  await cdp.goto(`${baseUrl}/`);
  await scrollToLoadLazyImages(cdp);
  const homeAudit = await cdp.evalExpr(`(() => {
    const text = document.body.innerText;
    const h1 = document.querySelector('h1')?.innerText?.trim() || '';
    const imgs = Array.from(document.querySelectorAll('img')).map(i => ({
      src: i.getAttribute('src'),
      ok: i.complete && i.naturalWidth > 0
    }));
    const catLinks = Array.from(document.querySelectorAll('a[href^="/collections/"]'))
      .map(a => a.innerText.trim());
    return { text, h1, brokenImgs: imgs.filter(x => !x.ok), catText: catLinks.join(' | ') };
  })()`);

  assert.equal(homeAudit.h1, "Discover Things You'll Love.", 'Homepage headline mismatch');
  assert.ok(
    homeAudit.text.includes('Explore a delightful collection of anime collectibles, character merchandise, stylish jewellery, accessories and thoughtfully curated gift hampers.'),
    'Homepage description mismatch'
  );
  assert.equal(homeAudit.brokenImgs.length, 0, `Broken homepage images: ${JSON.stringify(homeAudit.brokenImgs)}`);
  for (const catName of [
    'Newly Launched',
    'Rings',
    'Anime',
    'Earrings',
    'Bracelets',
    'Gift Hampers',
    'Personalised Gifts',
  ]) {
    assert.ok(homeAudit.catText.includes(catName), `Homepage missing category tile "${catName}"`);
  }
  assert.ok(homeAudit.text.includes('OUR CATEGORIES'), 'Homepage missing OUR CATEGORIES heading');
  assert.ok(homeAudit.text.includes('VIEW ALL'), 'Homepage missing VIEW ALL button');
  assert.equal(homeAudit.catText.includes('Posters'), false, 'Posters category must be removed');
  assert.equal(homeAudit.catText.includes('Room Decor'), false, 'Room Decor category must be removed');
  for (const forbidden of ['Little Things. Beautiful Memories.', 'Cash on Delivery', 'Pay on Delivery', 'COD Ready', 'Build Your Own Gift Box', 'Demo Catalogue']) {
    assert.equal(homeAudit.text.includes(forbidden), false, `Forbidden legacy text "${forbidden}" on homepage`);
  }

  // B. Legacy route /build-gift-box redirects to /build-gift-hamper
  await cdp.goto(`${baseUrl}/build-gift-box`);
  const redirectedPath = await cdp.evalExpr('location.pathname');
  assert.equal(redirectedPath, '/build-gift-hamper', 'Expected /build-gift-box to redirect cleanly');

  // Verify /policies/returns does NOT exist (404)
  const returnsStatus = await cdp.evalExpr(`(async () => (await fetch('/policies/returns')).status)()`);
  assert.equal(returnsStatus, 404, '/policies/returns must return 404');

  // C. Shop filters, search & collection pages
  await cdp.goto(`${baseUrl}/collections/anime`);
  await assertNoHorizontalOverflow(cdp, '/collections/anime', 'desktop');
  const animeText = await cdp.evalExpr('document.body.innerText');
  assert.ok(animeText.includes('Sakura Spirit Chibi Collectible Figure'), 'Expected Sakura Spirit Chibi Figure in anime collection');

  await cdp.goto(`${baseUrl}/collections/newly-launched`);
  const newlyLaunchedText = await cdp.evalExpr('document.body.innerText');
  assert.ok(newlyLaunchedText.includes('Double Heart Open Ring'), 'Expected Newly Launched items');

  await cdp.goto(`${baseUrl}/shop`);
  await scrollToLoadLazyImages(cdp);
  await assertNoHorizontalOverflow(cdp, '/shop', 'desktop');
  const shopImgs = await cdp.evalExpr(`Array.from(document.querySelectorAll('img')).filter(i => !(i.complete && i.naturalWidth > 0)).map(i => i.getAttribute('src'))`);
  assert.equal(shopImgs.length, 0, `Broken /shop images: ${JSON.stringify(shopImgs)}`);

  // D. Check policy/FAQ/about pages have zero COD / Gift Box / Return Policy link references
  for (const p of ['/faq', '/policies/shipping', '/policies/cancellation', '/policies/terms', '/about']) {
    await cdp.goto(`${baseUrl}${p}`);
    await assertNoHorizontalOverflow(cdp, p, 'desktop');
    const txt = await cdp.evalExpr('document.body.innerText');
    assert.equal(/\bCOD\b|Cash on Delivery|Pay on Delivery|Gift Box/i.test(txt), false, `Found forbidden copy on ${p}`);
  }
  const footerReturnLinks = await cdp.evalExpr(`document.querySelectorAll('footer a[href="/policies/returns"]').length`);
  assert.equal(footerReturnLinks, 0, 'Footer must not link to Return Policy');

  // E. Gift Hamper Studio pricing + Add to Bag + No-COD Checkout + Order Confirmation + Tracking
  await cdp.goto(`${baseUrl}/build-gift-hamper`);
  await assertNoHorizontalOverflow(cdp, '/build-gift-hamper', 'desktop');
  const studioCheck = await cdp.evalExpr(`(() => {
    const t = document.body.innerText;
    const priceMatch = t.match(/Total Hamper Value[\\s\\S]*?₹([\\d,]+)/);
    return {
      hasHeading: t.includes('Build Your Own Gift Hamper'),
      hasSteps: ['1. Choose Your Hamper Style', '2. Select Your Products', '3. Add Special Extras', '4. Choose Gift Packaging', '5. Add a Personal Message'].every(s => t.includes(s)),
      initialTotal: priceMatch ? priceMatch[1] : null
    };
  })()`);
  assert.equal(studioCheck.hasHeading, true, 'Missing Build Your Own Gift Hamper heading');
  assert.equal(studioCheck.hasSteps, true, 'Missing 1..5 steps on Gift Hamper Studio');

  // Toggle an unchecked product checkbox and verify live price increases
  await cdp.evalExpr(`(() => {
    const checkboxes = Array.from(document.querySelectorAll('main input[type="checkbox"]'));
    const unchecked = checkboxes.find(cb => !cb.checked);
    if (!unchecked) throw new Error('Expected at least one unchecked item in Gift Hamper Studio');
    unchecked.click();
  })()`);
  await new Promise((r) => setTimeout(r, 200));
  const updatedTotal = await cdp.evalExpr(`(() => {
    const m = document.body.innerText.match(/Total Hamper Value[\\s\\S]*?₹([\\d,]+)/);
    return m ? m[1] : null;
  })()`);
  assert.notEqual(updatedTotal, studioCheck.initialTotal, 'Total Hamper Value did not update after selecting another item');

  // Click Add Hamper & Proceed to Checkout
  await cdp.evalExpr(`(() => {
    const btn = Array.from(document.querySelectorAll('main button')).find(b => /Proceed to Checkout/i.test(b.textContent || ''));
    if (!btn) throw new Error('Add Hamper & Proceed to Checkout button not found');
    btn.click();
  })()`);
  await cdp.waitFor(`() => location.pathname === '/checkout'`, 10000, 'navigation to /checkout from hamper studio');

  // Mobile checkout check + verify ZERO COD text anywhere
  await cdp.setViewport(390, 844, true);
  await assertNoHorizontalOverflow(cdp, '/checkout-with-hamper', 'mobile-390x844');
  const checkoutText = await cdp.evalExpr('document.body.innerText');
  assert.equal(/\bCOD\b|Cash on Delivery|Pay on Delivery/i.test(checkoutText), false, 'Found COD reference on /checkout');
  assert.ok(checkoutText.includes('Payment Pending'), 'Expected Payment Pending notice on /checkout');

  const testEmail = `qa.hamper.${Date.now()}@example.in`;
  await cdp.evalExpr(`(() => {
    const setVal = (el, val) => {
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
      setter.call(el, val);
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
    };
    const byPlaceholder = (ph) => {
      const el = document.querySelector(\`input[placeholder*="\${ph}"]\`);
      if (!el) throw new Error(\`Missing input with placeholder "\${ph}"\`);
      return el;
    };
    setVal(byPlaceholder('Ananya'), 'Neha Kulkarni');
    setVal(byPlaceholder('example.in'), ${JSON.stringify(testEmail)});
    setVal(byPlaceholder('98201'), '9820199999');
    setVal(byPlaceholder('Gulmohar'), '12 Sakura Lane');
    setVal(byPlaceholder('Mumbai'), 'Mumbai');
    setVal(byPlaceholder('400050'), '400050');
    const submitBtn = document.querySelector('form button[type="submit"]');
    if (!submitBtn) throw new Error('Checkout submit button not found');
    submitBtn.click();
  })()`);

  await cdp.waitFor(`() => /^\\/order\\/SN-/.test(location.pathname)`, 15000, 'order confirmation redirect');
  const createdOrderNumber = await cdp.evalExpr(`location.pathname.replace('/order/', '')`);
  const confirmText = await cdp.evalExpr('document.body.innerText');
  assert.ok(confirmText.includes('Payment Pending (Unpaid)'), `Order ${createdOrderNumber} should honestly show Payment Pending (Unpaid)`);
  assert.equal(/\bCOD\b|Cash on Delivery/i.test(confirmText), false, 'Order confirmation must not show COD');

  // F. Track created order
  await cdp.goto(`${baseUrl}/track-order`);
  await cdp.evalExpr(`(() => {
    const setVal = (el, val) => {
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
      setter.call(el, val);
      el.dispatchEvent(new Event('input', { bubbles: true }));
    };
    const inputs = document.querySelectorAll('form input');
    setVal(inputs[0], ${JSON.stringify(createdOrderNumber)});
    setVal(inputs[1], '9820199999');
    document.querySelector('form button[type="submit"]').click();
  })()`);
  await cdp.waitFor(`() => document.body.innerText.includes(${JSON.stringify(createdOrderNumber)})`, 10000, 'tracked created order');

  // G. Customer Account registration & order history link verification
  await cdp.setViewport(1440, 900, false);
  await cdp.goto(`${baseUrl}/account/register`);
  await assertNoHorizontalOverflow(cdp, '/account/register', 'desktop');
  await cdp.evalExpr(`(() => {
    const setVal = (el, val) => {
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
      setter.call(el, val);
      el.dispatchEvent(new Event('input', { bubbles: true }));
    };
    const inputs = document.querySelectorAll('form input');
    setVal(inputs[0], 'Neha Kulkarni');
    setVal(inputs[1], '9820199999');
    setVal(inputs[2], ${JSON.stringify(testEmail)});
    setVal(inputs[3], 'SecretPass#123');
    document.querySelector('form button[type="submit"]').click();
  })()`);
  await cdp.waitFor(`() => location.pathname === '/account' && document.body.innerText.includes(${JSON.stringify(createdOrderNumber)})`, 15000, 'customer account with order history');
  const acctWaHref = await cdp.evalExpr(`document.querySelector('main a[href^="https://wa.me/"]')?.getAttribute('href') || ''`);
  assert.ok(decodeURIComponent(acctWaHref).includes(createdOrderNumber), 'Customer account order WA support button missing order ID');

  // H. Real ₹100 Rings verification (375px mobile + desktop + /collections/rings + PDP + search + cart + Admin)
  await verifyRealRings(cdp, baseUrl);
}

async function verifyRealRings(cdp, baseUrl) {
  console.log('[E2E] Verifying 5 real ₹100 ring products, 600x600 thumbs, original-ratio PDP & 375px mobile');
  const expectedRings = [
    { name: 'Twin Bead Open Ring Set', slug: 'twin-bead-open-ring-set', thumb: '/images/sn-ring-01-thumb.jpg', full: '/images/sn-ring-01.jpg' },
    { name: 'Butterfly Cutout Adjustable Ring', slug: 'butterfly-cutout-adjustable-ring', thumb: '/images/sn-ring-02-thumb.jpg', full: '/images/sn-ring-02.jpg' },
    { name: 'Red Tulip Crystal Ring', slug: 'red-tulip-crystal-ring', thumb: '/images/sn-ring-03-thumb.jpg', full: '/images/sn-ring-03.jpg' },
    { name: 'White Tulip Crystal Ring', slug: 'white-tulip-crystal-ring', thumb: '/images/sn-ring-04-thumb.jpg', full: '/images/sn-ring-04.jpg' },
    { name: 'Double Heart Open Ring', slug: 'double-heart-open-ring', thumb: '/images/sn-ring-06-thumb.jpg', full: '/images/sn-ring-06.jpg' },
  ];

  // Test 375px mobile on /collections/rings
  await cdp.setViewport(375, 812, true);
  await cdp.goto(`${baseUrl}/collections/rings`);
  await scrollToLoadLazyImages(cdp);
  await assertNoHorizontalOverflow(cdp, '/collections/rings', 'mobile-375px');

  const ringsCollectionData = await cdp.evalExpr(`(() => {
    const cards = Array.from(document.querySelectorAll('main article'));
    return cards.map(c => {
      const img = c.querySelector('img');
      const strike = c.querySelector('.line-through');
      const link = c.querySelector('a[href^="/product/"]');
      return {
        text: c.innerText,
        href: link ? link.getAttribute('href') : '',
        src: img ? img.getAttribute('src') : '',
        w: img ? img.naturalWidth : 0,
        h: img ? img.naturalHeight : 0,
        hasStrike: Boolean(strike),
      };
    });
  })()`);

  assert.equal(ringsCollectionData.length, 5, `Expected 5 real rings on /collections/rings, got ${ringsCollectionData.length}`);
  for (const exp of expectedRings) {
    const match = ringsCollectionData.find((c) => c.href === `/product/${exp.slug}`);
    assert.ok(match, `Missing ring card for ${exp.name}`);
    assert.equal(match.src, exp.thumb, `Wrong card thumbnail for ${exp.name}: ${match.src}`);
    assert.equal(match.w, 600, `Expected 600x600 thumbnail width for ${exp.name}`);
    assert.equal(match.h, 600, `Expected 600x600 thumbnail height for ${exp.name}`);
    assert.ok(match.text.includes('₹100'), `Ring card ${exp.name} missing ₹100`);
    assert.equal(match.hasStrike, false, `Ring card ${exp.name} must not have strikethrough discount price`);
  }

  // Test PDP via link from /collections/rings on 375px mobile & 1440px desktop
  await cdp.setViewport(1440, 900, false);
  await cdp.goto(`${baseUrl}/product/double-heart-open-ring`);
  await scrollToLoadLazyImages(cdp);
  await assertNoHorizontalOverflow(cdp, '/product/double-heart-open-ring', 'desktop');

  const pdpAudit = await cdp.evalExpr(`(() => {
    const main = document.querySelector('main');
    const imgs = Array.from(main.querySelectorAll('img')).filter(i => i.getAttribute('src') === '/images/sn-ring-06.jpg');
    const heroImg = imgs[imgs.length - 1];
    return {
      text: main.innerText,
      strike: Boolean(main.querySelector('h1')?.parentElement?.querySelector('.line-through')),
      src: heroImg ? heroImg.getAttribute('src') : null,
      alt: heroImg ? heroImg.getAttribute('alt') : null,
      w: heroImg ? heroImg.naturalWidth : 0,
      h: heroImg ? heroImg.naturalHeight : 0,
    };
  })()`);
  assert.equal(pdpAudit.src, '/images/sn-ring-06.jpg');
  assert.equal(pdpAudit.alt, 'Gold double heart open ring in a cream ceramic dish');
  assert.equal(pdpAudit.w, 768);
  assert.equal(pdpAudit.h, 1024);
  assert.equal(pdpAudit.strike, false, 'PDP must not show strikethrough discount on ₹100 ring');
  assert.ok(pdpAudit.text.includes('₹100'));
  assert.ok(pdpAudit.text.includes('Gold-tone finish'));
  assert.ok(pdpAudit.text.includes('Adjustable size'));
  assert.ok(pdpAudit.text.includes('Comes in a gift pouch'));

  // Search check (/shop?search=tulip)
  await cdp.setViewport(375, 812, true);
  await cdp.goto(`${baseUrl}/shop?search=tulip`);
  await scrollToLoadLazyImages(cdp);
  await assertNoHorizontalOverflow(cdp, '/shop?search=tulip', 'mobile-375px');
  const searchText = await cdp.evalExpr('document.querySelector("main").innerText');
  assert.ok(searchText.includes('Red Tulip Crystal Ring') && searchText.includes('White Tulip Crystal Ring'));
  assert.equal(searchText.includes('Delicate Stacking Ring Set') || searchText.includes('Blush Rose Quartz'), false);

  // Add to Bag from PDP -> verify Cart shows ₹100 + thumbnail, then check /cart & Admin /admin/products
  await cdp.goto(`${baseUrl}/product/red-tulip-crystal-ring`);
  await assertNoHorizontalOverflow(cdp, '/product/red-tulip-crystal-ring', 'mobile-375px');
  await cdp.evalExpr(`(() => {
    const addBtn = Array.from(document.querySelectorAll('main button')).find(b => /Add to Bag/i.test(b.textContent || ''));
    if (!addBtn) throw new Error('Add to Bag button missing');
    addBtn.click();
  })()`);
  await cdp.waitFor(
    `() => document.body.innerText.includes('Your Shopping Bag') && document.body.innerText.includes('Red Tulip Crystal Ring')`,
    5000,
    'cart drawer opened with ring'
  );
  await cdp.goto(`${baseUrl}/cart`);
  await scrollToLoadLazyImages(cdp);
  await assertNoHorizontalOverflow(cdp, '/cart-with-ring', 'mobile-375px');
  const cartRingCheck = await cdp.evalExpr(`(() => {
    const t = document.querySelector('main').innerText;
    const img = document.querySelector('main img[src*="sn-ring-03-thumb.jpg"]');
    return { t, hasThumb: Boolean(img && img.complete && img.naturalWidth === 600) };
  })()`);
  assert.equal(cartRingCheck.hasThumb, true, 'Cart missing loaded sn-ring-03-thumb.jpg');
  assert.ok(cartRingCheck.t.includes('₹100'), 'Cart missing ₹100 ring price');

  // Verify homepage New Arrivals displays ₹100 rings cleanly without old demo ring image
  await cdp.setViewport(1440, 900, false);
  await cdp.goto(`${baseUrl}/`);
  const homeHtml = await cdp.evalExpr('document.documentElement.innerHTML');
  assert.equal(homeHtml.includes('rings-delicate-stack'), false, 'Homepage HTML must not reference rings-delicate-stack');

  // Admin products page lists the new ₹100 rings
  await cdp.goto(`${baseUrl}/admin/products`);
  await scrollToLoadLazyImages(cdp);
  const adminProdsText = await cdp.evalExpr('document.body.innerText');
  for (const exp of expectedRings) {
    assert.ok(adminProdsText.includes(exp.name), `Admin products missing ${exp.name}`);
  }
}

main().catch((err) => {
  console.error('[E2E] FAILED:', err);
  process.exitCode = 1;
});
