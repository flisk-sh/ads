// Two accounts in one browser: a page that was opened as one of them shows and changes nothing of the other (worker/old-tab.js).
import { expect, test } from 'bun:test';
import { site } from './helpers.js';

const url = 'https://game.example.com/';
const form = { url, category: 'games' };

test('after a switch the old tab changes nothing, and says why', async () => {
  const s = site();
  for (const opened of [{ path: '/api/sites?as=2' }, { path: '/api/sites', headers: { 'x-flisk-account': '2' } }]) {
    const res = await s.send(opened.path, { as: 3, form, headers: opened.headers });
    expect(res.status).toBe(409);
    expect(await res.json()).toMatchObject({ error: expect.stringContaining('signed in as user3 now'), needs: 'reload' });
  }
  expect(s.object.store.one('SELECT COUNT(*) AS n FROM site').n).toBe(0);
  const read = await s.send('/api/sites', { as: 3, headers: { 'x-flisk-account': '2' } });
  expect(read.status).toBe(409);
  const out = await s.send('/auth/signout?as=2', { as: 3, form: {} });
  expect(out.status).toBe(409);
  expect(out.headers.getSetCookie()).toEqual([]);
});

test('its own page, and a page from before this check, go on', async () => {
  const s = site();
  expect(await s.to(await s.send('/api/sites', { as: 2, form, headers: { 'x-flisk-account': '2' } }))).toStartWith('/sites/');
  expect(await s.to(await s.send('/api/sites', { as: 2, form: { ...form, url: 'https://b.example.com/' } }))).toStartWith('/sites/');
  const to = new URL((await s.send('/auth/start?switch=1')).headers.get('location'));
  expect(to.origin).toBe('https://login.flisk.si');
  expect(to.searchParams.get('prompt')).toBe('select_account');
});
