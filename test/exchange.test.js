import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'bun:test';
import { DAY, ORIGIN, PNG, site } from './helpers.js';

describe('from sign-up to live', () => {
  test('an ad shows only when it has a yes AND our ad is on the page', async () => {
    const s = site();
    const id = await s.addSite(2);
    expect((await s.send(`/api/sites/${id}/card`, { as: 2, form: s.card() })).status).toBe(200);
    expect(await s.place()).toEqual([]);
    await s.yes();
    expect(await s.place()).toEqual([]); // a yes alone is not enough
    s.pages['https://game.example.com/'] = s.snippet(id);
    expect(await s.to(await s.send(`/api/sites/${id}/check`, { as: 2, form: {} }))).toEndWith('done=found');
    const [card] = await s.place();
    expect(card).toMatchObject({ title: 'Koi Pond', link: 'https://game.example.com/play', by: 'game.example.com', label: 'Partner' });
    const img = await s.send(new URL(card.image).pathname);
    expect(img.headers.get('content-type')).toBe('image/png');
    expect(new Uint8Array(await img.arrayBuffer())).toEqual(PNG);
  });

  test('our ad alone is not enough either, and a no says why', async () => {
    const s = site();
    const id = await s.addSite(2);
    await s.send(`/api/sites/${id}/card`, { as: 2, form: s.card() });
    s.pages['https://game.example.com/'] = s.snippet(id);
    await s.send(`/api/sites/${id}/check`, { as: 2, form: {} });
    expect(await s.place()).toEqual([]);
    expect((await s.yes({ answer: 'no', reason: '' })).status).toBe(400);
    await s.yes({ answer: 'no', reason: 'The picture is blurry.' });
    expect(await s.place()).toEqual([]);
    expect((await s.page(id)).says).toContain('The picture is blurry.');
  });

  test('a change waits, and the accepted card shows until the answer, also after a no', async () => {
    const s = site();
    const id = await s.live();
    await s.send(`/api/sites/${id}/card`, { as: 2, form: s.card({ title: 'New name', image: '' }) });
    expect((await s.place())[0].title).toBe('Koi Pond');
    await s.yes({ answer: 'no', reason: 'No.' });
    expect((await s.place())[0].title).toBe('Koi Pond');
    await s.send(`/api/sites/${id}/card`, { as: 2, form: s.card({ title: 'Better name', image: '' }) });
    await s.yes();
    expect((await s.place())[0].title).toBe('Better name');
  });

  test('an ad goes only where its category fits, and the reviewer can correct the category', async () => {
    const s = site();
    await s.live(2, 'https://api.example.com/', 'developer-tools');
    expect(await s.place('games-list')).toHaveLength(1);
    expect(await s.place('videos-home')).toHaveLength(0);
    const other = await s.live(3, 'https://thing.example.com/', 'other');
    expect(await s.place('games-list')).toHaveLength(1);
    await s.send(`/api/sites/${other}/card`, { as: 3, form: s.card({ link: 'https://thing.example.com/' }) });
    await s.yes({ category: 'learning' });
    expect(await s.place('videos-home')).toHaveLength(1);
  });
});

describe('the daily look', () => {
  test('one missed day is forgiven, two stop the ad, and it starts again by itself', async () => {
    const s = site();
    const id = await s.live();
    expect(s.storage.alarm).toBe(s.clock.t + DAY);
    delete s.pages['https://game.example.com/'];
    s.clock.t += DAY; await s.object.alarm();
    expect(await s.place()).toHaveLength(1);
    s.clock.t += DAY; await s.object.alarm();
    expect(await s.place()).toHaveLength(0);
    expect((await s.page(id)).stateText).toContain('Stopped');
    s.pages['https://game.example.com/'] = s.snippet(id);
    s.clock.t += DAY; await s.object.alarm();
    expect(await s.place()).toHaveLength(1);
  });

  test('at most 12 pages in one run, and the rest a minute later', async () => {
    const s = site();
    for (let i = 0; i < 15; i++) await s.live(10 + i, `https://site${i}.example.com/`);
    s.opened.length = 0;
    s.clock.t += DAY; await s.object.alarm();
    expect(s.opened).toHaveLength(12);
    expect(s.storage.alarm).toBe(s.clock.t + 60_000);
    s.clock.t += 60_000; await s.object.alarm();
    expect(s.opened).toHaveLength(15);
  });

  test('a page gone for 30 days is left alone', async () => {
    const s = site();
    await s.live();
    delete s.pages['https://game.example.com/'];
    for (let i = 0; i < 40; i++) { s.clock.t += DAY; await s.object.alarm(); }
    expect(s.opened.length).toBe(1 + 30);
  });
});

describe('who may do what', () => {
  test('a stranger cannot see, change, check or delete a site', async () => {
    const s = site();
    const id = await s.live();
    expect((await s.send(`/api/sites/${id}`, { as: 3 })).status).toBe(404);
    for (const [what, form] of [['card', s.card()], ['check', {}], ['delete', { sure: 'yes' }]]) expect((await s.send(`/api/sites/${id}/${what}`, { as: 3, form })).status).toBe(404);
    expect(await s.place()).toHaveLength(1);
  });

  test('only a reviewer sees the list, decides or stops an ad', async () => {
    const s = site();
    const id = await s.live();
    expect((await s.send('/api/review', { as: 2 })).status).toBe(404);
    expect((await s.send('/api/review', { as: 1 })).status).toBe(200);
    await s.send(`/api/sites/${id}/card`, { as: 2, form: s.card({ title: 'Mine' }) });
    const waiting = s.object.store.waiting()[0];
    expect((await s.send('/api/review', { as: 2, form: { card: String(waiting.id), answer: 'yes', category: 'games' } })).status).toBe(404);
    expect((await s.send('/api/review/hold', { as: 2, form: { site: id, reason: 'x' } })).status).toBe(404);
    expect(s.object.store.waiting()).toHaveLength(1);
    await s.send('/api/review/hold', { as: 1, form: { site: id, reason: 'Pop-ups' } });
    expect(await s.place()).toHaveLength(0);
    await s.send('/api/review/hold', { as: 1, form: { site: id } });
    expect(await s.place()).toHaveLength(1);
  });

  test('a form from another site, or from nobody, changes nothing', async () => {
    const s = site();
    const form = { url: 'https://game.example.com/', category: 'games' };
    expect((await s.send('/api/sites', { as: 2, form, origin: 'https://pages.flisk.si' })).status).toBe(403);
    expect((await s.send('/api/sites', { as: 2, form, origin: null })).status).toBe(403);
    expect((await s.send('/api/sites', { form })).status).toBe(401);
    expect(s.object.store.one('SELECT count(*) n FROM site').n).toBe(0);
  });

  test('three different people who report an ad stop it; one person three times does not', async () => {
    const s = site();
    const id = await s.live();
    for (let i = 0; i < 3; i++) await s.send('/api/report', { as: 5, form: { site: id, reason: 'Bad' } });
    expect(await s.place()).toHaveLength(1);
    for (const as of [6, 7]) await s.send('/api/report', { as, form: { site: id, reason: 'Bad' } });
    expect(await s.place()).toHaveLength(0);
  });

  test('three sites each, and ten checks an hour', async () => {
    const s = site();
    const ids = [];
    for (let i = 0; i < 4; i++) ids.push(await s.addSite(2, `https://s${i}.example.com/`));
    expect(ids[3]).toBeUndefined();
    for (let i = 0; i < 10; i++) expect((await s.send(`/api/sites/${ids[0]}/check`, { as: 2, form: {} })).status).toBe(200);
    expect((await s.send(`/api/sites/${ids[0]}/check`, { as: 2, form: {} })).status).toBe(400);
    s.clock.t += 3600_001;
    expect((await s.send(`/api/sites/${ids[0]}/check`, { as: 2, form: {} })).status).toBe(200);
  });
});

test('the owner can be told how much waits, in two numbers that say nothing about a partner', async () => {
  const s = site();
  const todo = async () => (await s.send('/api/todo')).json();
  const id = await s.addSite(2);
  await s.send(`/api/sites/${id}/card`, { as: 2, form: s.card() });
  expect(await todo()).toEqual({ cards: 0, offers: 0, reported: 0 }); // the partner is not ready yet
  s.pages['https://game.example.com/'] = s.snippet(id);
  await s.send(`/api/sites/${id}/check`, { as: 2, form: {} });
  expect(await todo()).toEqual({ cards: 1, offers: 0, reported: 0 });
  await s.yes();
  for (const as of [5, 6]) await s.send('/api/report', { as, form: { site: id, reason: 'Bad' } });
  expect(await todo()).toEqual({ cards: 0, offers: 0, reported: 1 });
  await s.send('/api/review/hold', { as: 1, form: { site: id } });
  expect(await todo()).toEqual({ cards: 0, offers: 0, reported: 0 });
});

test('deleting leaves nothing behind', async () => {
  const s = site();
  const id = await s.live();
  await s.live(3, 'https://other.example.com/');
  await s.send('/api/report', { as: 2, form: { site: id, reason: 'x' } });
  expect((await s.send('/api/forget', { as: 2, form: {} })).status).toBe(400);
  await s.send('/api/forget', { as: 2, form: { sure: 'yes' } });
  const n = (t) => s.object.store.one(`SELECT count(*) n FROM ${t}`).n;
  expect([n('site'), n('card'), n('report'), n('look')]).toEqual([1, 1, 0, 1]);
  await s.send('/api/forget', { as: 3, form: { sure: 'yes' } });
  expect(n('image')).toBe(0);
});

test('what a partner typed is kept as it is, and the snippet to paste holds nothing of it', async () => {
  const s = site();
  const id = await s.addSite(2);
  await s.send(`/api/sites/${id}/card`, { as: 2, form: s.card({ title: '<img src=x onerror=1>', text: '"><script>1</script>' }) });
  const seen = await s.page(id);
  expect([seen.card.title, seen.card.text]).toEqual(['<img src=x onerror=1>', '"><script>1</script>']);
  expect(seen.snippet).not.toContain('<script>');
  // The pages put words in as text: the lint refuses HTML in them, and the preview builds with textContent (e2e/partner-path.mjs).
  expect(readFileSync(new URL('../public/preview.js', import.meta.url), 'utf8')).not.toMatch(/innerHTML|insertAdjacentHTML|document\.write/);
});

test('the public answer: any site may read it for an hour, and our own ad names the place', async () => {
  const s = site();
  const r = await s.send('/api/place/videos-home');
  expect(r.headers.get('access-control-allow-origin')).toBe('*');
  expect(r.headers.get('cache-control')).toBe('public, max-age=3600');
  const { own } = await r.json();
  expect(own.link).toBe('https://learn.flisk.si/courses/node-react?utm_source=flisk&utm_medium=partner&utm_campaign=videos-home');
  expect(own.image).toBe(`${ORIGIN}/course.png`);
  expect((await s.send('/api/place/toString')).status).toBe(404);
});

test('a page is a file, and the Worker gives it to a robot without asking the exchange', async () => {
  const asked = [];
  const env = { ASSETS: { fetch: async (r) => { asked.push(new URL(r.url).pathname); return new Response('<!doctype html>', { headers: { 'content-type': 'text/html' } }); } }, EXCHANGE: { idFromName: () => { throw new Error('asked the exchange'); } } };
  const s = site();
  for (const path of ['/', '/rules', '/new', '/review', '/data', '/sites/abcdefghij']) {
    const r = await s.send(path, { env });
    expect(r.status, path).toBe(200);
    expect(r.headers.get('x-content-type-options')).toBe('nosniff');
  }
  expect(asked).toEqual(Array(6).fill('/'));
  expect((await s.send('/nothing', { env })).status).toBe(404);
  expect((await s.send('/', { method: 'DELETE' })).status).toBe(405);
});

test('the headers of the files allow only our own frame, and the Worker is not run for a page', () => {
  const read = (f) => readFileSync(new URL(f, import.meta.url), 'utf8');
  const csp = /Content-Security-Policy: (.*)/.exec(read('../public/_headers'))[1];
  for (const rule of ["default-src 'none'", "frame-src 'self'", "frame-ancestors 'self' https://analytics.flisk.si", "script-src 'self' "]) expect(csp).toContain(rule);
  expect(csp).not.toMatch(/script-src[^;]*unsafe/);
  expect(/run_worker_first = (.*)/.exec(read('../wrangler.toml'))[1]).toBe('["/api/*", "/auth/*", "/healthz", "/i/*", "/", "/new", "/rules", "/data", "/review", "/report", "/affiliates", "/spend", "/advertise", "/developers", "/sites/*", "/v1", "/v1/*", "/mcp"]');
});

test('Voto takes every category but "other"', async () => {
  for (const [category, n] of [['games', 1], ['developer-tools', 1], ['books-and-news', 1], ['other', 0]]) {
    const s = site();
    await s.live(2, undefined, category);
    expect(await s.place('voto-board'), category).toHaveLength(n);
  }
});

test('Ranker takes games, learning and developer tools', async () => {
  for (const [category, n] of [['developer-tools', 1], ['learning', 1], ['art-and-music', 0], ['other', 0]]) {
    const s = site();
    await s.live(2, undefined, category);
    expect(await s.place('ranker-side'), category).toHaveLength(n);
  }
});

describe('who is signed in', () => {
  test('a session from before the move goes on without GitHub, and says who with a cookie the page reads', async () => {
    const s = site();
    const res = await s.send('/auth/start?next=/new', { as: 1 });
    expect(res.headers.get('location')).toBe('/new');
    const who = res.headers.getSetCookie().find((c) => c.startsWith('__Host-flisk_ads_who='));
    expect(who).toStartWith('__Host-flisk_ads_who=1.user1.reviewer;');
    expect(who).not.toContain('HttpOnly');
    expect(Number(/Max-Age=(\d+)/.exec(who)[1])).toBeWithin(604_790, 604_801);
    expect(new URL((await s.send('/auth/start?switch=1', { as: 1 })).headers.get('location')).origin).toBe('https://login.flisk.si');
  });
  test('signing out, or a session that is over, clears it', async () => {
    const s = site();
    for (const res of [await s.send('/auth/signout', { as: 2, form: {} }), await s.send('/auth/logout', { as: 2, form: {} }), await s.send('/api/sites')]) {
      expect(res.headers.getSetCookie().join()).toContain('__Host-flisk_ads_who=;');
    }
    expect((await s.send('/auth/signout', { as: 2, form: {}, origin: 'https://evil.example' })).status).toBe(403);
  });
});

test('the review answer is empty at first, and says what waits', async () => {
  const s = site();
  expect(await s.get('/api/review', 1)).toMatchObject({ waiting: [], running: [] });
});
