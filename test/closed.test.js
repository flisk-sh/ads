// Cloudflare closes every Durable Object of the account when one site has used up the daily limit. It did on 2026-12-26, and our start page
// answered 500 for hours, although nothing on it needs the object.
import { expect, it } from 'bun:test';
import { ORIGIN } from './helpers.js';

const env = { PUBLIC_ORIGIN: ORIGIN, REVIEWERS: '1', EXCHANGE: { idFromName: () => 'x', get: () => ({ fetch: async () => { throw new Error('Exceeded allowed rows read or written in Durable Objects free tier.'); } }) } };
// a Worker that has just started: it does not know the key for the sessions yet
const { default: worker } = await import('../src/index.js?closed');
const send = (path, init) => worker.fetch(new Request(ORIGIN + path, init), env, {});

it('the public pages open without the object, and say that sign-in is not there', async () => {
  for (const path of ['/', '/rules', '/privacy']) {
    const res = await send(path, { headers: { cookie: 'flisk_ads=whatever' } });
    expect(res.status).toBe(200);
    expect(await res.text()).toContain('not available right now');
  }
});
it('a place shows our own card, and is asked again soon', async () => {
  const res = await send('/api/place/games-list');
  expect(res.status).toBe(200);
  expect(res.headers.get('cache-control')).toBe('public, max-age=60');
  const { cards, own } = await res.json();
  expect(cards).toEqual([]);
  expect(own.id).toBe('course');
});
it('what needs the object still fails, and does not pretend', async () => {
  expect((await send('/review')).status).toBe(500);
  expect((await send('/', { method: 'POST', headers: { origin: ORIGIN } })).status).toBe(500);
});
