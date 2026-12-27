// The start page says only what the exchange does (docs/adr/0011).
import { expect, test } from 'bun:test';
import { existsSync, readFileSync } from 'node:fs';
import { site } from './helpers.js';
import { CATEGORIES, PLACES } from '../src/places.js';
import { fitsPlace, MOST, TOPICS } from '../src/topics.js';
import { LIMITS } from '../src/rules.js';
import { MISSES } from '../src/store.js';

const file = (path) => new URL(`../public${path}`, import.meta.url);
const res = await site().send('/');
const html = await res.text();

test('the routing table is the one the exchange uses, and each site is on the first screen', () => {
  for (const [c, name] of Object.entries(CATEGORIES)) {
    const table = html.split(`id="to-${c}"`)[1].split('</ol>')[0];
    expect(table).toContain(`<h3>${name}</h3>`);
    const rows = [...table.matchAll(/<li class="(yes|no)">.*?<b>([^<]+)<\/b>/g)].map((m) => [m[2], m[1] === 'yes']);
    expect(rows).toEqual(Object.values(PLACES).map((p) => [p.site, p.takes.includes(c)]));
  }
  for (const p of Object.values(PLACES)) expect(html).toContain(`data-takes="${p.takes.join(' ')}"><a class="kind" href="${p.url}">`);
});

test('the numbers are those of the code', () => {
  const used = Object.keys(TOPICS).filter((id) => Object.keys(PLACES).some((k) => PLACES[k].keywords && fitsPlace(id, k)));
  expect(html).toContain(`Up to ${MOST} keywords,<br><em>from a list of</em> <span class="px">${used.length}</span>`);
  expect(html).toContain(`<b>${LIMITS.sites}</b><p>sites for one person`);
  expect(html).toContain(`<b>${LIMITS.title} + ${LIMITS.text}</b><p>characters`);
  expect(html).toContain(`<b>${MISSES} days</b><p>without our card`);
  expect(html).toContain(`Missing ${MISSES} days in a row`);
});

test('every file the page names is there, and the policy lets the pixel typeface load', () => {
  const script = readFileSync(file('/site/home.js'), 'utf8');
  const named = new Set([...(html + script).matchAll(/["'(](\/site\/[\w./-]+\.\w+)/g)].map((m) => m[1]));
  expect(named.size).toBeGreaterThan(8);
  for (const path of named) expect([path, existsSync(file(path))]).toEqual([path, true]);
  expect(res.headers.get('content-security-policy')).toContain("font-src 'self'");
});

test('the shared header and footer are the only ones, and the preview sends nothing', () => {
  expect(html).toContain('src="https://flisk.si/assets/footer.js"');
  expect(html).not.toContain('<footer');
  const form = html.split('<form id="try"')[1].split('</form>')[0];
  expect(form).not.toMatch(/action=|<button/);
});
