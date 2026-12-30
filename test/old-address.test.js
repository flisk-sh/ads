// ads.flisk.si, the address until 2026-12-27 (docs/adr/0014): cards and pictures as before, and a person goes to the new one.
import { expect, test } from 'bun:test';
import { ORIGIN, site } from './helpers.js';

const OLD = 'https://ads.flisk.si';

test('our sites get cards whose picture and report link have the address they asked', async () => {
  const s = site();
  await s.live();
  for (const at of [OLD, ORIGIN]) {
    const { cards, own } = await (await s.send('/api/place/games-list', { at })).json();
    expect(cards.map((c) => c.id)).toContain('ship');
    expect(cards).toHaveLength(2);
    const partner = cards.find((c) => c.report);
    for (const address of [cards[0].image, partner.image, partner.report, own.image]) expect(new URL(address).origin).toBe(at);
    expect((await s.send(new URL(partner.image).pathname, { at })).headers.get('content-type')).toBe('image/png');
  }
});

test('a sign-in goes on at the new address, and nothing is changed at the old one', async () => {
  const s = site();
  const res = await s.send('/auth/start?next=%2Freview', { at: OLD });
  expect(res.status).toBe(302);
  expect(res.headers.get('location')).toBe(`${ORIGIN}/auth/start?next=%2Freview`);
  const change = await s.send('/api/sites', { at: OLD, as: 2, form: { url: 'https://game.example.com/', category: 'games' } });
  expect(change.status).toBe(410);
  expect((await change.json()).error).toContain('partners.flisk.si');
  expect(s.object.store.one('SELECT COUNT(*) AS n FROM site').n).toBe(0);
});

test('the server sends a page on, with what was asked, so it also works with an ad blocker', async () => {
  const s = site();
  for (const path of ['/', '/review', '/affiliates', '/report?card=abc', '/sites/abcdefghij']) {
    const res = await s.send(path, { at: OLD });
    expect(res.status).toBe(301);
    expect(res.headers.get('location')).toBe(ORIGIN + path);
  }
});
