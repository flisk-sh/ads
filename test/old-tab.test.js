// Two accounts in one browser: a page that was opened as one of them changes nothing of the other (src/old-tab.js).
import { expect, test } from 'bun:test';
import { site } from './helpers.js';

test('every form names the account of the page, and Switch account opens the picker', async () => {
  const s = site();
  const id = await s.addSite(2);
  for (const path of ['/', '/new', `/sites/${id}`]) {
    const html = await (await s.send(path, { as: 2 })).text();
    for (const f of html.match(/<form\b[^>]*method="post"[^>]*>/g)) expect(f).toMatch(/action="[^"?]+\?as=2"/);
    expect(html).toContain('href="/auth/start?switch=1"');
  }
  expect(await (await s.send('/')).text()).not.toContain('switch=1');
});

test('after a switch the old tab changes nothing, and says why', async () => {
  const s = site();
  const res = await s.send('/sites?as=2', { as: 3, form: { url: 'https://game.example.com/', category: 'games' } });
  expect(res.status).toBe(409);
  expect(await res.text()).toContain('signed in as user3 now');
  expect(s.object.store.one('SELECT COUNT(*) AS n FROM site').n).toBe(0);
  const stay = await s.send('/sites?as=2', { as: 3, form: { url: 'https://game.example.com/', category: 'games' }, accept: 'application/json' });
  expect(stay.status).toBe(409);
  expect((await stay.json()).error).toContain('nothing was changed');
  const out = await s.send('/auth/out?as=2', { as: 3, form: {} });
  expect(out.status).toBe(409);
  expect(out.headers.get('set-cookie')).toBeNull();
});

test('its own page, and a page from before this check, go on', async () => {
  const s = site();
  expect((await s.send('/sites?as=2', { as: 2, form: { url: 'https://a.example.com/', category: 'games' } })).headers.get('location')).toStartWith('/sites/');
  expect((await s.send('/sites', { as: 2, form: { url: 'https://b.example.com/', category: 'games' } })).headers.get('location')).toStartWith('/sites/');
  const to = new URL((await s.send('/auth/start?switch=1')).headers.get('location'));
  expect(to.origin).toBe('https://login.flisk.si');
  expect(to.searchParams.get('prompt')).toBe('select_account');
});
