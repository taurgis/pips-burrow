/**
 * The update path in a real browser: a new version is served while the game is
 * open. It must not reload in plain sight, over a dialog or over a level. It
 * comes in while the game is hidden on the start screen, and the progress, the
 * settings and everything of the other Pip games on the same origin stay.
 *
 * The build is served under `/pips-burrow/`, as it is online: the service
 * worker's scope tells its own stored files from those of the others.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { cp, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { extname, join, normalize } from 'node:path';
import { chromium } from 'playwright';
import { exportSave } from '../../src/platform/store.js';

const BASE = '/pips-burrow/';
const TYPES = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.txt': 'text/plain', '.woff2': 'font/woff2',
};

/** A copy of the build that differs in `index.html`, as the next deploy would. */
async function nextVersion() {
  const folder = await mkdtemp(join(tmpdir(), 'pip-update-'));
  await cp('dist', folder, { recursive: true });
  const change = async (name, from, to) => {
    const text = await readFile(join(folder, name), 'utf8');
    assert.match(text, from);
    await writeFile(join(folder, name), text.replace(from, to));
  };
  await change('index.html', /<\/title>/, '</title><meta name="next-version">');
  await change('sw.js', /url:"index\.html",revision:"[^"]*"/, 'url:"index.html",revision:"next-version"');
  return folder;
}

/** Serves a folder that can be swapped while the page is open. */
async function serve() {
  const site = { folder: 'dist', url: '', close: async () => {} };
  const server = createServer(async (request, response) => {
    const path = normalize(new URL(request.url, 'http://localhost').pathname);
    const file = path.startsWith(BASE) ? path.slice(BASE.length) || 'index.html' : null;
    try {
      const body = await readFile(join(site.folder, file));
      response.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream', 'cache-control': 'no-cache' });
      response.end(body);
    } catch {
      response.writeHead(404).end();
    }
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve(undefined)));
  const address = /** @type {import('node:net').AddressInfo} */ (server.address());
  site.url = `http://127.0.0.1:${address.port}${BASE}`;
  site.close = () => new Promise((resolve) => {
    server.closeAllConnections();
    server.close(() => resolve(undefined));
  });
  return site;
}

/** Put the app in the background, or bring it back, as far as the page can tell. */
const hide = (page, hidden) => page.evaluate((value) => {
  Object.defineProperty(document, 'hidden', { configurable: true, get: () => value });
  Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => (value ? 'hidden' : 'visible') });
  document.dispatchEvent(new Event('visibilitychange'));
}, hidden);

/** Longer than the reload that an update falls back on. */
const SOON_MS = 4000;
const stillTheSamePage = (page) => page.evaluate(() => window.__samePage === true);
const workerWaits = (page) => page.evaluate(() => navigator.serviceWorker.getRegistration().then((found) => Boolean(found?.waiting)));
/** What the settings put on the page itself. */
const applied = (page) => page.evaluate(() => ['left-handed', 'calm'].filter((name) => document.documentElement.classList.contains(name)));

/** What the other Pip games keep on this origin, in storage and in the browser's caches. */
function othersKeep(origin) {
  return {
    storage: {
      'pip-pocket-forts.v2': 'of Pocket Forts', 'pip-wind-ups.v1': 'of Wind-Ups',
      'pip-fireflies.v1': 'of Fireflies', 'pip-starfish.v1': 'of Starfish', 'pip-penguins.v1': 'of Penguins',
    },
    // Named as their service workers name what they store.
    caches: ['pips-pocket-forts', 'pips-wind-ups', 'pips-fireflies', 'pips-starfish', 'pips-penguins']
      .map((game) => `workbox-precache-v2-${origin}/${game}/`),
  };
}

test('a new version waits for a quiet moment on the start screen, and takes nothing away', { timeout: 120_000 }, async () => {
  const site = await serve();
  const next = await nextVersion();
  const browser = await chromium.launch({ executablePath: process.env.PIP_CHROMIUM || undefined });
  try {
    const origin = new URL(site.url).origin;
    const context = await browser.newContext({ viewport: { width: 375, height: 667 }, hasTouch: true, locale: 'nl-NL' });
    const page = await context.newPage();
    const problems = [];
    page.on('pageerror', (error) => problems.push(error.message));
    context.on('request', (request) => {
      if (/^https?:/.test(request.url()) && new URL(request.url()).origin !== origin) problems.push(`request to another host: ${request.url()}`);
    });
    await page.goto(site.url);
    await page.waitForSelector('[data-key="play"]');
    await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));

    const manifest = await page.evaluate(() => fetch('manifest.webmanifest').then((response) => response.json()));
    assert.deepEqual([manifest.id, manifest.start_url, manifest.scope], [BASE, './', './']);

    const others = othersKeep(origin);
    await page.evaluate(async ({ storage, caches: names, save }) => {
      for (const [key, value] of Object.entries(storage)) window.localStorage.setItem(key, value);
      for (const name of names) await (await caches.open(name)).put('/theirs', new Response('theirs'));
      window.localStorage.setItem('pip-burrow.v1', save);
    }, { ...others, save: exportSave({ solved: [1], soundChosen: true, muted: true }) });
    // The reload also puts the page under the worker's care.
    await page.reload();
    await page.waitForSelector('[data-key="play"]');
    await page.evaluate(() => { window.__samePage = true; });

    // A choice in the settings shows at once. The dialog stays open.
    await page.click('[data-key="settings"]');
    await page.click('[data-key="leftHanded"]');
    await page.click('[data-key="calm"]');
    assert.deepEqual(await applied(page), ['left-handed', 'calm']);

    site.folder = next;
    await page.evaluate(() => navigator.serviceWorker.getRegistration().then((found) => found.update()));
    // Asked again and again: `waitForFunction` does not wait for a promise (docs/lessons.md).
    for (const until = Date.now() + 30_000; !(await workerWaits(page));) {
      assert.ok(Date.now() < until, 'the new version is fetched and waits');
      await page.waitForTimeout(100);
    }
    await hide(page, true);
    await page.waitForTimeout(SOON_MS);
    assert.ok(await stillTheSamePage(page), 'no reload over a dialog, also when hidden');
    await hide(page, false);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(SOON_MS);
    assert.ok(await stillTheSamePage(page), 'no reload in plain sight');

    await page.click('[data-key="play"]');
    await page.waitForSelector('[data-key="home"]');
    await hide(page, true);
    await page.waitForTimeout(SOON_MS);
    assert.ok(await stillTheSamePage(page), 'no reload over a level, also when hidden');
    assert.ok(await workerWaits(page));
    await hide(page, false);
    await page.click('[data-key="home"]');
    await page.waitForSelector('[data-key="play"]');
    await page.waitForTimeout(SOON_MS);
    assert.ok(await stillTheSamePage(page), 'no reload back on the start screen while it is seen');
    assert.ok(await page.isVisible('[data-key="update"]'), 'the start screen offers it');

    let loads = 0;
    page.on('load', () => { loads += 1; });
    await hide(page, true);
    await page.waitForFunction(() => document.querySelector('meta[name="next-version"]'));
    await page.waitForSelector('[data-key="play"]');
    await page.waitForTimeout(SOON_MS);
    assert.equal(loads, 1, 'one reload');

    assert.deepEqual(await applied(page), ['left-handed', 'calm'], 'the settings are applied again');
    const kept = await page.evaluate(async ({ storage, caches: names }) => {
      const { solved, leftHanded, calm } = JSON.parse(window.localStorage.getItem('pip-burrow.v1')).data;
      return {
        save: { solved, leftHanded, calm },
        storage: Object.fromEntries(Object.keys(storage).map((key) => [key, window.localStorage.getItem(key)])),
        caches: await Promise.all(names.map(async (name) => (await (await caches.open(name)).match('/theirs'))?.text())),
      };
    }, others);
    assert.deepEqual(kept, {
      save: { solved: [1], leftHanded: true, calm: true },
      storage: others.storage,
      caches: others.caches.map(() => 'theirs'),
    });
    assert.deepEqual(problems, []);
    await context.close();
  } finally {
    await browser.close();
    await site.close();
    await rm(next, { recursive: true, force: true });
  }
});
