// A partner's whole path: sign in, add a site, make a card, paste ours, check, get a yes, show on Games, take ours away again.
// The built Worker runs in Cloudflare's own runtime (workerd) and a phone-sized Chrome clicks through it. Nothing real is opened:
// the partner's page is pretend, login.flisk.si's signature is made here, and any other address fails.
//   bun build src/index.js --outfile=e2e/out/index.js && cd e2e && npm ci && npm test
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { convertV4MiniflareOptions, Miniflare, Response } from 'miniflare';
import { chromium } from 'playwright-core';

const here = (p) => fileURLToPath(new URL(p, import.meta.url));
const SITE = 'https://ads.flisk.si';
const PARTNER = 'https://koi.example.org/play/'; // reserved name: nobody can own it
const GAMES = `${SITE}/api/place/games-list`;
const compatibilityDate = /compatibility_date = "([^"]+)"/.exec(readFileSync(here('../wrangler.toml'), 'utf8'))[1];

let page = '<!doctype html><title>Koi</title><h1>The Koi Pond</h1><canvas width="300" height="100"></canvas>';
const opened = [];

const b64u = (b) => Buffer.from(b).toString('base64url');
const keys = await crypto.subtle.generateKey('Ed25519', true, ['sign', 'verify']);
const worker = new Miniflare(convertV4MiniflareOptions({
  modules: true, scriptPath: here('out/index.js'), compatibilityDate, cacheAPI: false, // the answer for Games is kept for an hour, and the test looks more often
  bindings: { PUBLIC_ORIGIN: SITE, REVIEWERS: '1', LOGIN_PUBLIC_KEY: b64u(await crypto.subtle.exportKey('raw', keys.publicKey)) },
  durableObjects: { EXCHANGE: { className: 'Exchange', useSQLite: true } },
  outboundService: (r) => { opened.push(r.url); return r.url === PARTNER ? new Response(page, { headers: { 'content-type': 'text/html' } }) : new Response('not in this test', { status: 502 }); },
}));

// What login.flisk.si sends back after GitHub (flisk-sh/login src/token.js).
async function token(login, id) {
  const now = Math.floor(Date.now() / 1000);
  const payload = b64u(JSON.stringify({ login, id, aud: SITE, iat: now, exp: now + 60 }));
  return `${payload}.${b64u(await crypto.subtle.sign('Ed25519', keys.privateKey, Buffer.from(payload)))}`;
}
async function signIn(login, id) {
  const start = await worker.dispatchFetch(`${SITE}/auth/start?next=/`, { redirect: 'manual' });
  const back = new URL(new URL(start.headers.get('location')).searchParams.get('return'));
  back.searchParams.set('flisk_token', await token(login, id));
  const done = await worker.dispatchFetch(back.href, { redirect: 'manual', headers: { cookie: start.headers.getSetCookie()[0].split(';')[0] } });
  const [name, value] = done.headers.getSetCookie().map((c) => c.split(';')[0]).find((c) => c.startsWith('__Host-flisk_ads=')).split(/=(.*)/s);
  return { name, value, domain: 'ads.flisk.si', path: '/', secure: true };
}

// Each request of the browser goes to the Worker here, never to the internet.
async function serve(route) {
  const r = route.request(), url = new URL(r.url());
  if (r.url() === PARTNER) return route.fulfill({ contentType: 'text/html', body: page });
  if (url.origin !== SITE) return route.abort();
  const file = here(`../public${url.pathname}`);
  if (url.pathname !== '/' && existsSync(file)) return route.fulfill({ path: file });
  const res = await worker.dispatchFetch(url.href, { method: r.method(), headers: await r.allHeaders(), body: r.postDataBuffer() ?? undefined, redirect: 'manual' });
  // Playwright cannot answer with a redirect that it then catches, so the page itself moves on.
  if (res.status === 303) return route.fulfill({ contentType: 'text/html', body: `<meta http-equiv="refresh" content="0;url=${res.headers.get('location')}">` });
  return route.fulfill({ status: res.status, headers: Object.fromEntries(res.headers), body: Buffer.from(await res.arrayBuffer()) });
}

const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME, args: ['--no-sandbox'] } : { channel: 'chrome' });
async function person(login, id) {
  const context = await browser.newContext({ viewport: { width: 375, height: 760 } });
  await context.addCookies([await signIn(login, id)]);
  await context.route('**/*', serve);
  context.setDefaultTimeout(10_000);
  return context.newPage();
}
const games = async () => (await (await worker.dispatchFetch(GAMES)).json()).cards;
const says = async (tab, state) => assert.equal(await tab.textContent('.state'), state);
const step = (text) => console.log(`ok  ${text}`);

try {
  const partner = await person('partner', 2);
  await partner.goto(SITE);
  await partner.fill('[name=url]', PARTNER);
  await partner.selectOption('[name=category]', 'games');
  await partner.click('button:text("Add site")');
  await partner.waitForURL(/\/sites\//);
  await says(partner, 'Make your card');
  step('signed in and added a site');

  // Pressing Check, or a no from us, must never empty the form (it did until 2026-12-26).
  await partner.fill('[name=title]', 'The Koi Pond');
  await partner.setInputFiles('[name=image]', here('../public/course.png'));
  await partner.waitForFunction(() => document.querySelector('[name=image]').files[0]?.name === 'card.jpg');
  await partner.click('button:text("Check my page")');
  await partner.waitForURL(/done=missing/);
  assert.match(await partner.textContent('[data-stay=here] .note'), /did not find our card.*not saved yet: press Save card/);
  await partner.waitForSelector('.looks li');
  await partner.fill('[name=text]', 'A quiet village to walk in');
  await partner.fill('[name=link]', 'https://other.example.org/');
  await partner.click('button:text("Save card")');
  assert.match(await partner.textContent('[data-card] .note.bad'), /The link must go to koi\.example\.org/);
  assert.equal(await partner.inputValue('[name=title]'), 'The Koi Pond');
  assert.equal(await partner.locator('[name=image]').evaluate((i) => i.files.length), 1);
  await partner.fill('[name=link]', PARTNER);
  step('Check and a refused card leave what was typed, and the picture');

  await partner.fill('[name=text]', 'A quiet village to walk in');
  await partner.setInputFiles('[name=image]', here('../public/course.png'));
  await partner.waitForFunction(() => document.querySelector('[name=image]').files[0]?.name === 'card.jpg'); // app.js made it small
  // No Trends file in this test (any other address fails), so the picker says so and still works. The fourth tick is refused by the page.
  assert.match(await partner.textContent('[data-status]'), /no numbers from Flisk Trends/);
  await partner.click('summary:has-text("Choose keywords")');
  await partner.click('summary:has-text("Driving and flying")');
  for (const name of ['Racing', 'Drifting', 'Flying', 'Docking']) await partner.locator('.topic', { hasText: name }).locator('input').click({ force: true, trial: name === 'Docking' }).catch(() => {});
  assert.equal(await partner.locator('input[name=topic]:checked').count(), 3);
  assert.equal(await partner.locator('input[name=topic]:disabled').count() > 0, true);
  await partner.click('button:text("Save card")');
  await partner.waitForURL(/done=saved/);
  await says(partner, 'Put our card on your page');
  step('made a card');

  await partner.click('button:text("Check my page")');
  await partner.waitForSelector('[data-stay=here] .note');
  await says(partner, 'Put our card on your page');
  step('a page without our card is not accepted');

  const before = page;
  page += await partner.inputValue('[data-copy]');
  await partner.click('button:text("Check my page")');
  await partner.waitForURL(/done=found/);
  await says(partner, 'Waiting for a person to look at your card');
  assert.deepEqual(opened.filter((u) => u === PARTNER), [PARTNER, PARTNER, PARTNER]); // the other address is the public Trends file, read for the picker
  step('pasted our card, and Check found it');

  const visitor = await (await browser.newContext()).newPage();
  await visitor.route('**/*', serve);
  await visitor.goto(PARTNER);
  const ours = await visitor.locator('a[rel~=sponsored]').boundingBox();
  assert.ok(ours.width > 200 && ours.height > 150, 'our card has a size on their page');
  await visitor.waitForFunction(() => document.querySelector('a[rel~=sponsored] img').naturalWidth > 0);
  step('a visitor sees our card and its picture');

  assert.deepEqual(await games(), []);
  const owner = await person('owner', 1);
  await owner.goto(`${SITE}/review`);
  await owner.click('button:text("Yes, show it")');
  await owner.waitForSelector('text=No card is waiting');
  await partner.reload();
  await says(partner, 'Live');
  const [card] = await games();
  assert.deepEqual([card.title, card.by, card.label], ['The Koi Pond', 'koi.example.org', 'Partner']);
  const picture = await worker.dispatchFetch(card.image);
  assert.equal(picture.headers.get('content-type'), 'image/jpeg');
  step('the owner said yes, and Games gets the card and its picture');
  assert.equal(card.topics.length, 3);
  step('the card comes with the keywords the partner picked');

  page = before;
  await partner.click('button:text("Check my page")');
  await partner.waitForURL(/done=missing/);
  assert.equal((await games()).length, 1); // a failed press is no missed day; the daily look is in test/exchange.test.js
  step('taking our card away is noticed, and one failed press does not stop theirs');
} finally {
  await browser.close();
  await worker.dispose();
}
