// What a search engine and a visitor with a wrong address get.
import { readFileSync } from 'node:fs';
import { expect, test } from 'bun:test';
import { ORIGIN, site } from './helpers.js';

const read = (f) => readFileSync(new URL(f, import.meta.url));
const files = { '/': '<!doctype html><head></head>', '/404': '<h1>Page not found</h1>' };
const ASSETS = { fetch: async (r) => new Response(files[new URL(r.url).pathname], { headers: { 'content-type': 'text/html' } }) };

test('each page names its own address as canonical', async () => {
  const s = site();
  for (const path of ['/', '/rules', '/data', '/developers']) {
    const html = await (await s.send(`${path}?x=1`, { env: { ASSETS } })).text();
    expect(html).toContain(`<link rel="canonical" href="${ORIGIN}${path}">`);
  }
});

test('a wrong address answers 404 with the not-found page, and a trailing slash is sent on', async () => {
  const s = site();
  const res = await s.send('/nothing', { env: { ASSETS } });
  expect(res.status).toBe(404);
  expect(await res.text()).toContain('Page not found');
  const slash = await s.send('/sites/abcdefghij/', { env: { ASSETS } });
  expect([slash.status, slash.headers.get('location')]).toEqual([301, '/sites/abcdefghij']);
  expect(read('../wrangler.toml').toString()).toContain('not_found_handling = "404-page"');
  const page = read('../public/404.html').toString();
  expect(page).toContain('https://flisk.si/assets/bar.js');
  expect(page).toContain('href="/"');
});

test('the share image is named and has 1200x630', () => {
  expect(read('../index.html').toString()).toContain('<meta property="og:image" content="https://partners.flisk.si/og.png">');
  const png = read('../public/og.png');
  expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1200, 630]);
});
