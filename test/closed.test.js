// Cloudflare closes every Durable Object of the account when one site has used up the daily limit. It did on 2026-12-26, and our start page
// answered 500 for hours, although nothing on it needs the object.
import { expect, it } from 'bun:test';
import { ORIGIN } from './helpers.js';

const env = { PUBLIC_ORIGIN: ORIGIN, REVIEWERS: '1', ASSETS: { fetch: async () => new Response('the page') }, EXCHANGE: { idFromName: () => 'x', get: () => ({ fetch: async () => { throw new Error('Exceeded allowed rows read or written in Durable Objects free tier.'); } }) } };
// a Worker that has just started: it does not know the key for the sessions yet
const { default: worker } = await import('../worker/index.js?closed');
const send = (path, init) => worker.fetch(new Request(ORIGIN + path, init), env, {});

it('the public pages open without the object', async () => {
  for (const path of ['/', '/rules', '/data']) expect((await send(path, { headers: { cookie: 'flisk_ads=whatever' } })).status).toBe(200);
});
it('a place shows our own ad, and is asked again soon', async () => {
  const res = await send('/api/place/games-list');
  expect(res.status).toBe(200);
  expect(res.headers.get('cache-control')).toBe('public, max-age=60');
  const { cards, own } = await res.json();
  expect(cards.map((c) => c.id)).toEqual(['ship', 'course']);
  expect(own.id).toBe('course');
});
it('what needs the object says that it is not there, and does not pretend', async () => {
  for (const res of [await send('/api/sites'), await send('/api/review'), await send('/api/sites', { method: 'POST', headers: { origin: ORIGIN } })]) {
    expect(res.status).toBe(503);
    expect((await res.json()).error).toContain('not available right now');
  }
});
