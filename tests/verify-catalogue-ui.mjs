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

function findChrome() {
  const candidates = [
    process.env.CHROME_PATH,
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  ].filter(Boolean);
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  throw new Error('Could not locate Chrome/Edge executable.');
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
      // retry
    }
    await new Promise((r) => setTimeout(r, 300));
  }
  return false;
}

class CDPClient {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.nextId = 1;
    this.pending = new Map();
    this.consoleErrors = [];
    this.pageErrors = [];
    this.openPromise = new Promise((resolve, reject) => {
      this.ws.addEventListener('open', resolve, { once: true });
      this.ws.addEventListener('error', reject, { once: true });
    });
    this.ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(String(ev.data));
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message || JSON.stringify(msg.error)));
        else resolve(msg.result);
      } else if (msg.method === 'Runtime.consoleAPICalled' && msg.params?.type === 'error') {
        this.consoleErrors.push(JSON.stringify(msg.params.args));
      } else if (msg.method === 'Runtime.exceptionThrown') {
        this.pageErrors.push(msg.params?.exceptionDetails?.text || 'Page exception');
      }
    });
  }
  async init() {
    await this.openPromise;
    await this.send('Page.enable');
    await this.send('Runtime.enable');
  }
  send(method, params = {}) {
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  async navigate(url) {
    await this.send('Page.navigate', { url });
    await new Promise((r) => setTimeout(r, 1200));
  }
  async eval(expression) {
    const res = await this.send('Runtime.evaluate', {
      expression,
      returnByValue: true,
      awaitPromise: true,
    });
    if (res.exceptionDetails) {
      throw new Error(`Eval error: ${JSON.stringify(res.exceptionDetails)}`);
    }
    return res.result?.value;
  }
  close() {
    this.ws.close();
  }
}

async function main() {
  const port = await getFreePort();
  const cdpPort = await getFreePort();
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sn-ui-verify-'));
  const chromeProfile = path.join(tmpDir, 'chrome-profile');
  fs.mkdirSync(chromeProfile, { recursive: true });

  const baseUrl = `http://127.0.0.1:${port}`;
  const serverProc = spawn('node', [path.join(repoRoot, 'node_modules', 'next', 'dist', 'bin', 'next'), 'start', '-p', String(port), '-H', '127.0.0.1'], {
    cwd: repoRoot,
    env: { ...process.env, DATABASE_PATH: path.join(tmpDir, 'verify.db') },
    stdio: 'pipe',
  });

  let chromeProc;
  let client;

  try {
    const ready = await waitForHttp(`${baseUrl}/`);
    assert.ok(ready, 'Next.js production server did not become ready');

    // 1. Verify Security Headers & Order Privacy Gate via HTTP
    const homeRes = await fetch(`${baseUrl}/`);
    assert.equal(homeRes.status, 200);
    assert.equal(homeRes.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(homeRes.headers.get('x-frame-options'), 'DENY');
    assert.ok(homeRes.headers.get('content-security-policy')?.includes("frame-ancestors 'none'"));

    const unauthTrack = await fetch(`${baseUrl}/api/orders/track?orderNumber=SN-2049`);
    assert.equal(unauthTrack.status, 400);
    const orderPageHtml = await (await fetch(`${baseUrl}/order/SN-2049`)).text();
    assert.ok(!orderPageHtml.includes('Flat 402, Gulmohar Heights'), 'Unauthenticated /order/SN-2049 must not leak street address');
    assert.ok(orderPageHtml.includes('Order Privacy Protection'), 'Unauthenticated /order/SN-2049 must show verification gate');

    // 2. Launch Chrome CDP
    chromeProc = spawn(
      findChrome(),
      [
        `--remote-debugging-port=${cdpPort}`,
        `--user-data-dir=${chromeProfile}`,
        '--headless=new',
        '--disable-gpu',
        '--no-first-run',
        '--no-default-browser-check',
        'about:blank',
      ],
      { stdio: 'ignore' }
    );

    const targetsReady = await waitForHttp(`http://127.0.0.1:${cdpPort}/json/list`, 20000);
    assert.ok(targetsReady, 'Chrome CDP did not start');
    const targets = await (await fetch(`http://127.0.0.1:${cdpPort}/json/list`)).json();
    const pageTarget = targets.find((t) => t.type === 'page');
    assert.ok(pageTarget?.webSocketDebuggerUrl, 'No CDP page target found');

    client = new CDPClient(pageTarget.webSocketDebuggerUrl);
    await client.init();

    // 3. Test Mobile (375px) & Desktop (1280px)
    for (const vp of [
      { name: 'mobile-375', width: 375, height: 812 },
      { name: 'desktop-1280', width: 1280, height: 800 },
    ]) {
      await client.send('Emulation.setDeviceMetricsOverride', {
        width: vp.width,
        height: vp.height,
        deviceScaleFactor: 1,
        mobile: vp.width < 600,
      });

      await client.navigate(`${baseUrl}/`);
      const homeCheck = await client.eval(`(() => {
        const sec = document.querySelector('section[aria-labelledby="our-categories-heading"]');
        const grid = sec?.querySelector('div.grid');
        const cols = grid ? getComputedStyle(grid).gridTemplateColumns.trim().split(/\\s+/).length : 0;
        const tiles = Array.from(grid ? grid.children : []);
        const labels = tiles.map(t => t.textContent?.trim());
        const imgs = Array.from(grid ? grid.querySelectorAll('img') : []).map(img => {
          const r = img.getBoundingClientRect();
          return { src: img.getAttribute('src'), w: Math.round(r.width), h: Math.round(r.height), natW: img.naturalWidth, fit: getComputedStyle(img).objectFit };
        });
        const btn = sec?.querySelector('button');
        const overflow = document.documentElement.scrollWidth > document.documentElement.clientWidth;
        const bestSellerHeading = Array.from(document.querySelectorAll('h2')).find(h => h.textContent?.includes('Best Sellers'));
        const bestSellerSection = bestSellerHeading?.closest('section');
        const firstBestSeller = bestSellerSection?.querySelector('h3, a')?.textContent?.trim() || bestSellerSection?.textContent?.slice(0, 200);
        return { cols, count: tiles.length, labels, imgs, btnText: btn?.textContent?.trim(), overflow, hasMinimalGold: bestSellerSection?.textContent?.includes('Minimal Gold Pendant Necklace') };
      })()`);

      assert.equal(homeCheck.cols, 3, `${vp.name}: Expected 3 columns, got ${homeCheck.cols}`);
      assert.equal(homeCheck.count, 9, `${vp.name}: Expected 9 initial tiles, got ${homeCheck.count}`);
      assert.equal(homeCheck.labels[0], 'NEWLY LAUNCHED', `${vp.name}: First tile must be NEWLY LAUNCHED`);
      assert.equal(homeCheck.btnText, 'VIEW ALL', `${vp.name}: Expected VIEW ALL button`);
      assert.equal(homeCheck.overflow, false, `${vp.name}: Horizontal overflow detected`);
      assert.ok(homeCheck.hasMinimalGold, `${vp.name}: Best Sellers should feature Minimal Gold Pendant Necklace`);
      for (const img of homeCheck.imgs) {
        assert.ok(img.natW > 0, `${vp.name}: Broken image ${img.src}`);
        assert.ok(Math.abs(img.w - img.h) <= 2, `${vp.name}: Non-square tile ${img.src} (${img.w}x${img.h})`);
        assert.equal(img.fit, 'cover', `${vp.name}: Expected object-fit: cover on ${img.src}`);
      }

      // Click VIEW ALL and verify expansion to 15 tiles and VIEW LESS
      await client.eval(`document.querySelector('section[aria-labelledby="our-categories-heading"] button')?.click()`);
      await new Promise((r) => setTimeout(r, 200));
      const expanded = await client.eval(`(() => {
        const sec = document.querySelector('section[aria-labelledby="our-categories-heading"]');
        const grid = sec?.querySelector('div.grid');
        return { count: grid ? grid.children.length : 0, btnText: sec?.querySelector('button')?.textContent?.trim() };
      })()`);
      assert.equal(expanded.count, 16, `${vp.name}: Expected 16 tiles after VIEW ALL`);
      assert.equal(expanded.btnText, 'VIEW LESS', `${vp.name}: Expected VIEW LESS button when expanded`);

      // Collapse back
      await client.eval(`document.querySelector('section[aria-labelledby="our-categories-heading"] button')?.click()`);
    }

    // 4. Verify Category Filtering (/shop?category=crochet-flowers, jewellery, anime-statues, anime-figures)
    await client.navigate(`${baseUrl}/shop?category=crochet-flowers`);
    const crochetCheck = await client.eval(`document.body.innerText.includes('Everlasting Pastel Crochet Tulip Bouquet')`);
    assert.ok(crochetCheck, 'Crochet Flowers filter should display Everlasting Pastel Crochet Tulip Bouquet');

    await client.navigate(`${baseUrl}/shop?category=jewellery`);
    const jewelleryCheck = await client.eval(`document.body.innerText.includes('Minimal Gold Pendant Necklace')`);
    assert.ok(jewelleryCheck, 'Main category Jewellery filter should include Necklaces');

    const expectedStatues = [
      'Tanjiro Kamado Chibi Anime Statue',
      'Kanao Tsuyuri Chibi Anime Statue',
      'Mitsuri Kanroji Chibi Anime Statue',
      'Shinobu Kocho Chibi Anime Statue',
      'Giyu Tomioka Chibi Anime Statue',
      'Kyojuro Rengoku Chibi Anime Statue',
      'Zenitsu Agatsuma Chibi Anime Statue',
      'Nezuko Kamado Chibi Anime Statue',
    ];
    for (const catSlug of ['anime-statues', 'anime-figures']) {
      await client.navigate(`${baseUrl}/shop?category=${catSlug}`);
      const text = await client.eval(`document.body.innerText`);
      for (const title of expectedStatues) {
        assert.ok(text.includes(title), `${catSlug} filter missing ${title}`);
      }
      assert.ok(text.includes('₹350'), `${catSlug} filter should show ₹350`);
    }

    // Verify 5 new ₹200 bottles under /shop?category=bottles
    await client.navigate(`${baseUrl}/shop?category=bottles`);
    const bottlesText = await client.eval(`document.body.innerText`);
    for (const title of [
      'Cute 3D Giraffe Head Water Bottle (Yellow)',
      'Cute 3D Panda Head Water Bottle (Black)',
      'Cute 3D Dinosaur Head Water Bottle (Green)',
      'Kawaii Panda & Citrus Print 3D Water Bottle (White)',
      'Cute 3D Unicorn Head Water Bottle (Lavender)',
    ]) {
      assert.ok(bottlesText.includes(title), `bottles filter missing ${title}`);
    }
    assert.ok(bottlesText.includes('₹200'), 'bottles filter should show ₹200');

    // Verify 9 new ₹100 necklaces under /shop?category=necklaces and /shop?category=jewellery
    for (const catSlug of ['necklaces', 'jewellery']) {
      await client.navigate(`${baseUrl}/shop?category=${catSlug}`);
      const nText = await client.eval(`document.body.innerText`);
      for (const title of [
        'Molten Gold & Pearl Heart Pendant Necklace',
        'Vintage Butterfly Pearl Frame Pendant Necklace',
        'Black Enamel Love Letter Envelope Pendant Necklace',
        'Celestial Cherub & Star Coin Pendant Necklace',
        'Gold Barbed-Wire Heart Pendant Necklace',
        'Crystal Sunburst Medallion Pendant Necklace',
        'Puffed Gold Heart Beaded Snake Chain Necklace',
        'Celestial Moon & Star Open Frame Necklace',
        'Minimalist Floating Open Heart Snake Chain Necklace',
        'Roman Numeral & Red Stone Medallion Necklace',
        'Black Enamel Om Pendant Necklace',
        'Round Cutout Cross Pendant Necklace',
        'Black Enamel Sunglasses Pendant Necklace',
        'Dark Enamel Bat Emblem Necklace',
        'Black Enamel Dollar Sign Necklace',
        'Greek Key Engraved Cross Necklace',
        'Medical Alert Dog Tag Necklace',
        'Red Stone Studded Cross Necklace',
        'Horned Emblem Medallion Ball Chain',
        'Black Enamel Geometric Bar Necklace',
        'Deep Red Stone Bar Pendant Necklace',
        'Black Enamel Flared Cross Necklace',
      ]) {
        assert.ok(nText.includes(title), `${catSlug} filter missing ${title}`);
      }
      assert.ok(nText.includes('₹100'), `${catSlug} filter should show ₹100`);
      assert.ok(nText.includes('₹129'), `${catSlug} filter should show ₹129`);
    }

    // Verify 5 new ₹189 couple keychains under /shop?category=keychains
    await client.navigate(`${baseUrl}/shop?category=keychains`);
    const kcText = await client.eval('document.body.innerText');
    for (const kcTitle of [
      'Blue Hat Summer Couple Keychain Set',
      'Cozy Winter Knit Couple Keychain Set',
      'Bear-Ear Beanie & Blue Cap Couple Keychain Set',
      'Pink Dress & Purple Suit Couple Keychain Set',
      'Yellow Bucket Hat Summer Couple Keychain Set',
    ]) {
      assert.ok(kcText.includes(kcTitle), `Keychains filter should include ${kcTitle}`);
    }
    assert.ok(kcText.includes('₹189'), 'Keychains filter should show ₹189');

    // Verify 8 new ₹129 anime keychains under /shop?category=anime-keychains and /shop?category=anime-figures
    for (const akCat of ['anime-keychains', 'anime-figures']) {
      await client.navigate(`${baseUrl}/shop?category=${akCat}`);
      const akText = await client.eval('document.body.innerText');
      for (const akTitle of [
        'Cristiano Ronaldo #7 Portugal Football Keychain',
        '3D Batmobile & Batman Logo Metal Keychain',
        'Shinchan & Shiro Enamel Metal Keychain',
        'Deadpool Mask & Crossed Swords Metal Keychain',
        'Monkey D. Luffy Straw Hat One Piece Keychain',
        'Triple Charm Chibi Anime Metal Keychain',
        'Pikachu & Pokéball Enamel Metal Keychain',
        'Batman Tumbler Batmobile Yellow-Ring Keychain',
      ]) {
        assert.ok(akText.includes(akTitle), `${akCat} filter should include ${akTitle}`);
      }
      assert.ok(akText.includes('₹129'), `${akCat} filter should show ₹129`);
    }

    // Verify 4 new ₹299 handmade bags under /shop?category=handmade-bags
    await client.navigate(`${baseUrl}/shop?category=handmade-bags`);
    const bagsText = await client.eval(`document.body.innerText`);
    for (const title of [
      'Pastel Yellow & Sky Blue Hearts Knit Mini Sling Bag',
      'Blush Pink & Red Hearts Knit Mini Sling Bag',
      'Royal Blue & Aqua Argyle Knit Mini Crossbody Bag',
      'Cute Penguin Motif Cream Knit Mini Sling Bag',
    ]) {
      assert.ok(bagsText.includes(title), `handmade-bags filter missing ${title}`);
    }
    assert.ok(bagsText.includes('₹299'), 'handmade-bags filter should show ₹299');

    // 5. Verify Product Detail Breadcrumbs & Tanjiro Statue
    await client.navigate(`${baseUrl}/product/minimal-gold-pendant-necklace`);
    const breadcrumbText = await client.eval(`document.querySelector('nav[aria-label="Breadcrumb"]')?.textContent?.replace(/\\s+/g, ' ').trim()`);
    assert.ok(
      breadcrumbText?.includes('Home') &&
        breadcrumbText?.includes('Jewellery') &&
        breadcrumbText?.includes('Necklaces') &&
        breadcrumbText?.includes('Minimal Gold Pendant Necklace'),
      `Unexpected breadcrumb: ${breadcrumbText}`
    );

    await client.navigate(`${baseUrl}/product/tanjiro-kamado-chibi-anime-statue`);
    const tanjiroCheck = await client.eval(`(() => {
      const bc = document.querySelector('nav[aria-label="Breadcrumb"]')?.textContent?.replace(/\\s+/g, ' ').trim() || '';
      const imgOk = Array.from(document.querySelectorAll('img')).some(i => i.getAttribute('src')?.includes('anime-statue-tanjiro.jpg') && i.naturalWidth > 0);
      return { bc, imgOk, text: document.body.innerText };
    })()`);
    assert.ok(tanjiroCheck.imgOk, 'Tanjiro product page should render anime-statue-tanjiro.jpg cleanly');
    assert.ok(tanjiroCheck.text.includes('₹350'), 'Tanjiro product page should show ₹350');
    assert.ok(
      tanjiroCheck.bc.includes('Home') && tanjiroCheck.bc.includes('Anime Figures') && tanjiroCheck.bc.includes('Anime Statues'),
      `Unexpected Tanjiro breadcrumb: ${tanjiroCheck.bc}`
    );

    assert.equal(client.consoleErrors.length, 0, `Console errors: ${client.consoleErrors.join('; ')}`);
    assert.equal(client.pageErrors.length, 0, `Page errors: ${client.pageErrors.join('; ')}`);

    console.log('ALL BROWSER UI, RESPONSIVE & SECURITY CHECKS PASSED!');
  } finally {
    client?.close();
    chromeProc?.kill();
    serverProc?.kill();
    try {
      if (process.platform === 'win32' && serverProc?.pid) {
        execSync(`taskkill /PID ${serverProc.pid} /T /F`, { stdio: 'ignore' });
      }
    } catch {
      // ignore
    }
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
