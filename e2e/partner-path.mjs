// A partner's whole path: sign in, add a site, make an ad, paste ours, check, get a yes, show on Games, take ours away again.
// The built Worker runs in Cloudflare's own runtime (workerd), the built pages are served with their own headers, and a phone-sized Chrome
// clicks through it. Nothing real is opened:
// the partner's page is pretend, login.flisk.si's signature is made here, and any other address fails.
//   bun run build && bun build worker/index.js --outfile=e2e/out/index.js && cd e2e && npm ci && npm test
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { convertV4MiniflareOptions, Miniflare, Response } from 'miniflare';
import { chromium } from 'playwright-core';

const here = (p) => fileURLToPath(new URL(p, import.meta.url));
const SITE = 'https://partners.flisk.si';
const OLD = 'https://ads.flisk.si'; // the address until 2026-12-27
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
  outboundService: (r) => { opened.push(r.url); if (r.url === 'https://ads.example.org/share/striker.png') return new Response(readFileSync(here('../public/course.png')), { headers: { 'content-type': 'image/png' } }); return r.url === PARTNER ? new Response(page, { headers: { 'content-type': 'text/html' } }) : new Response('not in this test', { status: 502 }); },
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
  // the session, and who is signed in for the page to read
  return done.headers.getSetCookie().map((c) => c.split(';')[0].split(/=(.*)/s)).filter(([name, value]) => name.startsWith('__Host-flisk_ads') && value)
    .map(([name, value]) => ({ name, value, domain: 'partners.flisk.si', path: '/', secure: true }));
}

// Each request of the browser goes to the Worker here or to the built files, never to the internet.
const csp = /Content-Security-Policy: (.*)/.exec(readFileSync(here('../public/_headers'), 'utf8'))[1];
const ran = []; // the requests that ran the Worker
const errors = [];
async function serve(route) {
  const r = route.request(), url = new URL(r.url());
  if (r.url() === PARTNER) return route.fulfill({ contentType: 'text/html', body: page });
  if (url.origin !== SITE && url.origin !== OLD) return route.abort();
  if (!/^\/(api\/|auth\/|healthz$|i\/)/.test(url.pathname)) {
    const file = here(`../dist${url.pathname}`);
    // What is no file is index.html, as with not_found_handling = "single-page-application".
    const path = url.pathname !== '/' && existsSync(file) ? file : here('../dist/index.html');
    return route.fulfill({ path, headers: { 'content-security-policy': csp, ...(TYPES[path.split('.').pop()] && { 'content-type': TYPES[path.split('.').pop()] }) } });
  }
  ran.push(`${r.method()} ${url.pathname}`);
  const res = await worker.dispatchFetch(url.href, { method: r.method(), headers: await r.allHeaders(), body: r.postDataBuffer() ?? undefined, redirect: 'manual' });
  return route.fulfill({ status: res.status, headers: Object.fromEntries(res.headers), body: Buffer.from(await res.arrayBuffer()) });
}
const TYPES = { html: 'text/html', js: 'text/javascript', css: 'text/css', svg: 'image/svg+xml', png: 'image/png' };

const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME, args: ['--no-sandbox'] } : { channel: 'chrome' });
async function open(cookies) {
  const context = await browser.newContext({ viewport: { width: 375, height: 760 } });
  if (cookies) await context.addCookies(cookies);
  await context.route('**/*', serve);
  context.setDefaultTimeout(10_000);
  const tab = await context.newPage();
  tab.on('pageerror', (e) => errors.push(e.message));
  tab.on('console', (m) => { if (/Content Security Policy/.test(m.text()) && !/flisk\.si|flisk\.sh|githubusercontent/.test(m.text())) errors.push(m.text()); });
  return tab;
}
const person = async (login, id) => open(await signIn(login, id));
// The partners' ads only. Ours are beside them (docs/adr/0024).
const games = async () => (await (await worker.dispatchFetch(GAMES)).json()).cards.filter((c) => c.label !== 'From Flisk');
const says = (tab, state) => tab.locator('.show-mark', { hasText: state }).waitFor();
const see = (tab, text) => tab.getByText(text).first().waitFor();
const button = (tab, name) => tab.getByRole('button', { name, exact: true });
const step = (text) => console.log(`ok  ${text}`);

try {
  const stranger = await open();
  await stranger.goto(SITE);
  await stranger.getByRole('heading', { name: 'Show our ad. We show yours.' }).waitFor();
  await stranger.frameLocator('iframe[title="Our ad on the four sites"]').locator('.mock').nth(3).waitFor();
  await stranger.fill('[name=try-title]', 'Tried <b>here</b>');
  await stranger.frameLocator('iframe[title="Your ad on the four sites"]').getByText('Tried <b>here</b>').first().waitFor();
  await stranger.goto(`${SITE}/rules`);
  await see(stranger, 'What we do not show');
  await stranger.goto(`${SITE}/sites/abcdefghij`);
  await see(stranger, 'Continue with GitHub');
  assert.deepEqual(ran, []);
  step('a visitor reads the pages and the Worker does not run');

  // The font, the Flisk bar and the analytics come from other addresses. When those do not answer, the page must still open.
  const slow = await open();
  const waiting = [];
  await slow.route(/^https:\/\/flisk\.(si|sh)\//, (route) => { waiting.push(new URL(route.request().url()).pathname); });
  await slow.goto(`${SITE}/review`, { waitUntil: 'commit' });
  await see(slow, 'Continue with GitHub');
  await slow.waitForFunction(() => performance.getEntriesByName('first-contentful-paint').length);
  for (const file of ['/a.js', '/assets/bar.js', '/assets/fonts/flisk-sans.css']) assert.ok(waiting.includes(file), `${file} was asked for`);
  await slow.context().close();
  step('the page opens while flisk.si and flisk.sh do not answer');

  // What EasyList's rule "://ads.$~image,~xmlhttprequest" does to us: the page comes, its scripts and styles do not.
  const blocked = await open();
  await blocked.route('**/*', (route) => (['script', 'stylesheet', 'font'].includes(route.request().resourceType()) ? route.abort('blockedbyclient') : route.fallback()));
  await blocked.goto(`${OLD}/review`);
  assert.equal(await blocked.getByText('many ad blockers stop').isVisible(), false);
  await see(blocked, 'many ad blockers stop');
  assert.equal(await blocked.getByRole('link', { name: 'partners.flisk.si' }).getAttribute('href'), `${SITE}/`);
  await blocked.context().close();
  step('with an ad blocker the page says why it did not open');

  const early = await open();
  await early.goto(`${OLD}/review?x=1`);
  await early.waitForURL(`${SITE}/review?x=1`);
  await see(early, 'Continue with GitHub');
  await early.context().close();
  step('the old address goes to the same page of the new one');

  const partner = await person('partner', 2);
  ran.length = 0;
  await partner.goto(SITE);
  await see(partner, 'Add your first site');
  assert.deepEqual(ran, ['GET /api/sites']);
  step('a signed-in page asks the Worker once');
  await partner.fill('[name=url]', PARTNER);
  await partner.getByRole('combobox', { name: 'What it is about' }).click();
  await partner.getByRole('option', { name: 'Games', exact: true }).click();
  await button(partner, 'Add site').click();
  await partner.waitForURL(/\/sites\//);
  await says(partner, 'Put our ad on your page');
  step('signed in and added a site');

  // Their page is read, and its name is typed for them (docs/adr/0023).
  await partner.waitForFunction(() => document.querySelector('[name=title]')?.value === 'Koi');
  await see(partner, 'We filled this in from koi.example.org');
  step('the ad is filled in from their page');

  // Pressing Check, or a no from us, must never empty the form (it did until 2026-12-26).
  const picture = async () => {
    await partner.locator('input[type=file]').setInputFiles(here('../public/course.png'));
    await see(partner, 'course.png is ready');
  };
  await partner.fill('[name=title]', 'The <i>Koi</i> Pond');
  await partner.frameLocator('iframe[title="How your ad looks"]').getByText('The <i>Koi</i> Pond').waitFor();
  await partner.fill('[name=title]', 'The Koi Pond');
  await picture();
  await button(partner, 'Check my page').click();
  await partner.waitForURL(/done=missing/);
  await see(partner, 'not saved yet: press Save your ad');
  await see(partner, 'We opened your page and did not find our ad');
  await partner.fill('[name=text]', 'A quiet village to walk in');
  await partner.fill('[name=link]', 'https://other.example.org/');
  await button(partner, 'Save your ad').click();
  await see(partner, 'The link must go to koi.example.org');
  assert.equal(await partner.inputValue('[name=title]'), 'The Koi Pond');
  await see(partner, 'card.jpg');
  step('Check and a refused card leave what was typed, and the picture');

  // A link that leads away asks first.
  partner.once('dialog', (d) => d.dismiss());
  await partner.getByRole('link', { name: /^Cross-promotion/ }).first().click();
  assert.match(partner.url(), /\/sites\//);
  assert.equal(await partner.inputValue('[name=title]'), 'The Koi Pond');
  step('leaving with an unsaved card asks first');

  await partner.fill('[name=link]', PARTNER);
  await button(partner, 'Choose keywords: None picked').click();
  // No Trends file in this test (any other address fails), so the picker says so and still works. The fourth keyword cannot be ticked.
  await see(partner, 'no numbers from Flisk Trends');
  await partner.getByRole('button', { name: /^Driving and flying/ }).click();
  for (const name of ['Racing', 'Drifting', 'Flying']) await partner.getByRole('checkbox', { name, exact: true }).check();
  assert.equal(await partner.getByRole('checkbox', { name: 'Docking', exact: true }).isDisabled(), true);
  await button(partner, 'Save your ad').click();
  await partner.waitForURL(/done=saved/);
  await says(partner, 'Put our ad on your page');
  step('made an ad');

  await button(partner, 'Check my page').click();
  await see(partner, 'We did not find our ad on your page');
  await says(partner, 'Put our ad on your page');
  step('a page without our ad is not accepted');

  const before = page;
  page += await partner.locator('pre code').innerText();
  await button(partner, 'Check my page').click();
  await partner.waitForURL(/done=found/);
  await says(partner, 'Waiting for a person to look at your ad');
  assert.deepEqual(opened.filter((u) => u === PARTNER), [PARTNER, PARTNER, PARTNER, PARTNER]); // the first fills the form, three are checks; the other address is the public Trends file, read for the picker
  step('pasted our ad, and Check found it');

  const visitor = await (await browser.newContext()).newPage();
  await visitor.route('**/*', serve);
  await visitor.goto(PARTNER);
  const ours = await visitor.locator('a[rel~=sponsored]').boundingBox();
  assert.ok(ours.width > 200 && ours.height > 150, 'our ad has a size on their page');
  await visitor.waitForFunction(() => document.querySelector('a[rel~=sponsored] img').naturalWidth > 0);
  step('a visitor sees our ad and its picture');

  assert.deepEqual(await games(), []);
  const owner = await person('owner', 1);
  await owner.goto(`${SITE}/review`);
  // The ad's picture comes in a frame of its own, sometimes after the page is ready. It is waited for, so it is not counted below.
  await owner.frameLocator('iframe[title="The ad of koi.example.org"]').locator('.card img').evaluate((img) => img.decode());
  await owner.fill('[name=reason]', 'Not sure yet');
  ran.length = 0;
  await owner.press('[name=reason]', 'Enter');
  await owner.waitForTimeout(500);
  assert.deepEqual(ran, []);
  step('Enter in the reason decides nothing');
  await button(owner, 'Yes, show it').click();
  await see(owner, 'No ad is waiting');
  await partner.reload();
  await says(partner, 'Live');
  const [card] = await games();
  assert.deepEqual([card.title, card.by, card.label], ['The Koi Pond', 'koi.example.org', 'Partner']);
  const image = await worker.dispatchFetch(card.image);
  assert.equal(image.headers.get('content-type'), 'image/jpeg');
  step('the owner said yes, and Games gets the ad and its picture');
  assert.equal(card.topics.length, 3);
  step('the ad comes with the keywords the partner picked');

  // Switched to another account in another tab: the change is refused, and what is typed stays.
  await partner.context().addCookies(await signIn('other', 3));
  await partner.fill('[name=title]', 'Typed before the switch');
  await button(partner, 'Save changes').click();
  await see(partner, 'You switched to another account');
  assert.equal(await partner.inputValue('[name=title]'), 'Typed before the switch');
  assert.equal((await games())[0].title, 'The Koi Pond');
  await partner.context().addCookies(await signIn('partner', 2));
  await partner.fill('[name=title]', 'The Koi Pond');
  step('another account in another tab changes nothing and loses nothing');

  page = before;
  await button(partner, 'Check my page').click();
  await partner.waitForURL(/done=missing/);
  assert.equal((await games()).length, 1); // a failed press is no missed day; the daily look is in test/exchange.test.js
  step('taking our ad away is noticed, and one failed press does not stop theirs');
  // Affiliates (docs/adr/0015): a product, a code for one place that shares it, and its sales.
  partner.on('dialog', (d) => d.accept());
  await partner.goto(`${SITE}/affiliates`);
  await see(partner, 'Add your first product');
  await partner.getByRole('textbox', { name: /^Name of the product/ }).fill('Koi Pro');
  await partner.getByRole('textbox', { name: /^Its address/ }).fill('https://koi.example.org/pro');
  await partner.getByRole('textbox', { name: /^The reward/ }).fill('30% of each sale, paid monthly.');
  await button(partner, 'Add product').click();
  await see(partner, 'The product is added.');
  await partner.getByRole('textbox', { name: /^Code/ }).fill('KOI10');
  await partner.getByRole('textbox', { name: /^Label/ }).fill('newsletter 1');
  await button(partner, 'Add code').click();
  await see(partner, 'The code is added.');
  await partner.getByRole('textbox', { name: /^Sales with KOI10/ }).fill('3');
  await button(partner, 'Save').click();
  await see(partner, 'Sales you wrote: 3.');
  // Something typed and not saved is not lost by following a link.
  await partner.getByRole('textbox', { name: /^Sales with KOI10/ }).fill('4');
  partner.removeAllListeners('dialog');
  let asked = 0;
  partner.on('dialog', (d) => { asked++; void d.dismiss(); });
  await partner.setViewportSize({ width: 1280, height: 800 }); // the menu
  await partner.getByRole('link', { name: /^Cross-promotion/ }).first().click();
  await partner.setViewportSize({ width: 375, height: 760 });
  assert.equal(asked, 1, 'asked before leaving');
  assert.match(partner.url(), /\/affiliates/);
  await partner.getByRole('textbox', { name: /^Sales with KOI10/ }).fill('3');
  partner.removeAllListeners('dialog');
  partner.on('dialog', (d) => d.accept());
  assert.equal(await partner.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true, 'nothing is wider than the phone');
  await button(partner, 'Delete code').click();
  await partner.getByRole('alertdialog').getByRole('button', { name: 'Delete code', exact: true }).click();
  await see(partner, 'The code is deleted.');
  step('a maker adds a product and a code, writes its sales and deletes the code');

  // The invitation from a Voto launch (docs/adr/0017): the address and the name are already typed, also after signing in.
  const link = `${SITE}/new?${new URLSearchParams({ url: 'https://pond.example.org/', name: 'Pond Pro' })}`;
  const invited = await open();
  await invited.goto(link);
  assert.match(await invited.getByRole('link', { name: 'Sign in with GitHub to start' }).getAttribute('href'), /next=%2Fnew%3Furl%3D/);
  await invited.context().close();
  await partner.goto(link);
  assert.equal(await partner.inputValue('[name=url]'), 'https://pond.example.org/');
  await partner.getByRole('combobox', { name: 'What it is about' }).click();
  await partner.getByRole('option', { name: 'Games', exact: true }).click();
  await button(partner, 'Add site').click();
  await partner.waitForURL(/\/sites\//);
  await says(partner, 'Put our ad on your page');
  assert.equal(await partner.inputValue('[name=title]'), 'Pond Pro');
  // The same button a second time leads on to the ads, not into a dead end.
  await partner.goto(link);
  await partner.getByRole('combobox', { name: 'What it is about' }).click();
  await partner.getByRole('option', { name: 'Games', exact: true }).click();
  await button(partner, 'Add site').click();
  await see(partner, 'You have this site already.');
  assert.equal(await partner.getByRole('link', { name: 'Open your sites' }).getAttribute('href'), '/');
  step('an invitation link fills in the address and the name');

  // A partner with its own ad manager (docs/adr/0022): one link, then our materials, then a person looks.
  const swap = await open(await signIn('adman', 3));
  await swap.goto(`${SITE}/new?${new URLSearchParams({ url: 'https://ads.example.org/', category: 'games', manager: '1', name: 'Striker', text: 'A free game.', picture: 'https://ads.example.org/share/striker.png' })}`);
  await button(swap, 'Add site').click();
  await swap.waitForURL(/\/sites\//);
  await see(swap, 'Copy these into your tool for ads.');
  assert.equal(await swap.inputValue('[name=title]'), 'Striker');
  assert.equal(await swap.inputValue('[name=text]'), 'A free game.');
  // Their picture came with the link too: one press saves the whole ad.
  await see(swap, 'striker.png is ready');
  await button(swap, 'Save your ad').click();
  await see(swap, 'Saved.');
  const [download] = await Promise.all([swap.waitForEvent('download'), swap.getByRole('link', { name: 'Download picture 640 × 200' }).click()]);
  assert.equal(download.suggestedFilename(), 'flisk-640x200.png');
  assert.equal(await swap.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true, 'nothing is wider than the phone');
  await swap.context().close();
  step('a partner with its own ad manager gets our materials from one link');

  // A key for programs (docs/adr/0021): made on the page, shown once, and it works on the API.
  await partner.goto(`${SITE}/developers`);
  await button(partner, 'Make a key').click();
  await see(partner, 'Copy the key now.');
  const key = /partners_[a-z0-9]{32}/.exec(await partner.locator('body').innerText())[0];
  const mine = () => worker.dispatchFetch(`${SITE}/v1/sites`, { headers: { authorization: `Bearer ${key}` } });
  assert.ok((await (await mine()).json()).items.length >= 2);
  assert.equal(await partner.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true, 'nothing is wider than the phone');
  if (process.env.SHOT) await partner.screenshot({ path: process.env.SHOT, fullPage: true });
  await button(partner, 'Delete key').click();
  await see(partner, 'The key is deleted.');
  assert.equal((await mine()).status, 401);
  step('a key is made on the page, works on the API and stops when deleted');

  assert.deepEqual(errors, []);
  step('no error and nothing blocked by the security policy');
} finally {
  await browser.close();
  await worker.dispose();
}
