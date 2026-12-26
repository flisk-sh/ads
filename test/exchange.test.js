import { describe, expect, test } from 'bun:test';
import { DAY, ORIGIN, PNG, site } from './helpers.js';

describe('from sign-up to live', () => {
  test('a card shows only when it has a yes AND our card is on the page', async () => {
    const s = site();
    const id = await s.addSite(2);
    expect((await s.send(`/sites/${id}/card`, { as: 2, form: s.card() })).status).toBe(303);
    expect(await s.place()).toEqual([]);
    await s.yes();
    expect(await s.place()).toEqual([]); // a yes alone is not enough
    s.pages['https://game.example.com/'] = s.snippet(id);
    expect((await s.send(`/sites/${id}/check`, { as: 2, form: {} })).headers.get('location')).toEndWith('done=found');
    const [card] = await s.place();
    expect(card).toMatchObject({ title: 'Koi Pond', link: 'https://game.example.com/play', by: 'game.example.com', label: 'Partner' });
    const img = await s.send(new URL(card.image).pathname);
    expect(img.headers.get('content-type')).toBe('image/png');
    expect(new Uint8Array(await img.arrayBuffer())).toEqual(PNG);
  });

  test('our card alone is not enough either, and a no says why', async () => {
    const s = site();
    const id = await s.addSite(2);
    await s.send(`/sites/${id}/card`, { as: 2, form: s.card() });
    s.pages['https://game.example.com/'] = s.snippet(id);
    await s.send(`/sites/${id}/check`, { as: 2, form: {} });
    expect(await s.place()).toEqual([]);
    expect((await s.yes({ answer: 'no', reason: '' })).status).toBe(400);
    await s.yes({ answer: 'no', reason: 'The picture is blurry.' });
    expect(await s.place()).toEqual([]);
    expect(await (await s.send(`/sites/${id}`, { as: 2 })).text()).toContain('The picture is blurry.');
  });

  test('a change waits, and the accepted card shows until the answer, also after a no', async () => {
    const s = site();
    const id = await s.live();
    await s.send(`/sites/${id}/card`, { as: 2, form: s.card({ title: 'New name', image: '' }) });
    expect((await s.place())[0].title).toBe('Koi Pond');
    await s.yes({ answer: 'no', reason: 'No.' });
    expect((await s.place())[0].title).toBe('Koi Pond');
    await s.send(`/sites/${id}/card`, { as: 2, form: s.card({ title: 'Better name', image: '' }) });
    await s.yes();
    expect((await s.place())[0].title).toBe('Better name');
  });

  test('a card goes only where its category fits, and the reviewer can correct the category', async () => {
    const s = site();
    await s.live(2, 'https://api.example.com/', 'developer-tools');
    expect(await s.place('games-list')).toHaveLength(1);
    expect(await s.place('videos-home')).toHaveLength(0);
    const other = await s.live(3, 'https://thing.example.com/', 'other');
    expect(await s.place('games-list')).toHaveLength(1);
    await s.send(`/sites/${other}/card`, { as: 3, form: s.card({ link: 'https://thing.example.com/' }) });
    await s.yes({ category: 'learning' });
    expect(await s.place('videos-home')).toHaveLength(1);
  });
});

describe('the daily look', () => {
  test('one missed day is forgiven, two stop the card, and it starts again by itself', async () => {
    const s = site();
    const id = await s.live();
    expect(s.storage.alarm).toBe(s.clock.t + DAY);
    delete s.pages['https://game.example.com/'];
    s.clock.t += DAY; await s.object.alarm();
    expect(await s.place()).toHaveLength(1);
    s.clock.t += DAY; await s.object.alarm();
    expect(await s.place()).toHaveLength(0);
    expect(await (await s.send(`/sites/${id}`, { as: 2 })).text()).toContain('Stopped');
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
    expect((await s.send(`/sites/${id}`, { as: 3 })).status).toBe(404);
    for (const [what, form] of [['card', s.card()], ['check', {}], ['delete', { sure: 'yes' }]]) expect((await s.send(`/sites/${id}/${what}`, { as: 3, form })).status).toBe(404);
    expect(await s.place()).toHaveLength(1);
  });

  test('only a reviewer sees the list, decides or stops a card', async () => {
    const s = site();
    const id = await s.live();
    expect((await s.send('/review', { as: 2 })).status).toBe(404);
    expect((await s.send('/review', { as: 1 })).status).toBe(200);
    await s.send(`/sites/${id}/card`, { as: 2, form: s.card({ title: 'Mine' }) });
    const waiting = s.object.store.waiting()[0];
    expect((await s.send('/review', { as: 2, form: { card: String(waiting.id), answer: 'yes', category: 'games' } })).status).toBe(404);
    expect((await s.send('/review/hold', { as: 2, form: { site: id, reason: 'x' } })).status).toBe(404);
    expect(s.object.store.waiting()).toHaveLength(1);
    await s.send('/review/hold', { as: 1, form: { site: id, reason: 'Pop-ups' } });
    expect(await s.place()).toHaveLength(0);
    await s.send('/review/hold', { as: 1, form: { site: id } });
    expect(await s.place()).toHaveLength(1);
  });

  test('a form from another site, or from nobody, changes nothing', async () => {
    const s = site();
    const form = { url: 'https://game.example.com/', category: 'games' };
    expect((await s.send('/sites', { as: 2, form, origin: 'https://pages.flisk.si' })).status).toBe(403);
    expect((await s.send('/sites', { as: 2, form, origin: null })).status).toBe(403);
    expect((await s.send('/sites', { form })).headers.get('location')).toBe('/auth/start');
    expect(s.object.store.one('SELECT count(*) n FROM site').n).toBe(0);
  });

  test('three different people who report a card stop it; one person three times does not', async () => {
    const s = site();
    const id = await s.live();
    for (let i = 0; i < 3; i++) await s.send('/report', { as: 5, form: { site: id, reason: 'Bad' } });
    expect(await s.place()).toHaveLength(1);
    for (const as of [6, 7]) await s.send('/report', { as, form: { site: id, reason: 'Bad' } });
    expect(await s.place()).toHaveLength(0);
  });

  test('three sites each, and ten checks an hour', async () => {
    const s = site();
    const ids = [];
    for (let i = 0; i < 4; i++) ids.push(await s.addSite(2, `https://s${i}.example.com/`));
    expect(ids[3]).toBeUndefined();
    for (let i = 0; i < 10; i++) expect((await s.send(`/sites/${ids[0]}/check`, { as: 2, form: {} })).status).toBe(303);
    expect((await s.send(`/sites/${ids[0]}/check`, { as: 2, form: {} })).status).toBe(400);
    s.clock.t += 3600_001;
    expect((await s.send(`/sites/${ids[0]}/check`, { as: 2, form: {} })).status).toBe(303);
  });
});

test('the owner can be told how much waits, in two numbers that say nothing about a partner', async () => {
  const s = site();
  const todo = async () => (await s.send('/api/todo')).json();
  const id = await s.addSite(2);
  await s.send(`/sites/${id}/card`, { as: 2, form: s.card() });
  expect(await todo()).toEqual({ cards: 0, reported: 0 }); // the partner is not ready yet
  s.pages['https://game.example.com/'] = s.snippet(id);
  await s.send(`/sites/${id}/check`, { as: 2, form: {} });
  expect(await todo()).toEqual({ cards: 1, reported: 0 });
  await s.yes();
  for (const as of [5, 6]) await s.send('/report', { as, form: { site: id, reason: 'Bad' } });
  expect(await todo()).toEqual({ cards: 0, reported: 1 });
  await s.send('/review/hold', { as: 1, form: { site: id } });
  expect(await todo()).toEqual({ cards: 0, reported: 0 });
});

test('deleting leaves nothing behind', async () => {
  const s = site();
  const id = await s.live();
  await s.live(3, 'https://other.example.com/');
  await s.send('/report', { as: 2, form: { site: id, reason: 'x' } });
  expect((await s.send('/forget', { as: 2, form: {} })).status).toBe(400);
  await s.send('/forget', { as: 2, form: { sure: 'yes' } });
  const n = (t) => s.object.store.one(`SELECT count(*) n FROM ${t}`).n;
  expect([n('site'), n('card'), n('report'), n('look')]).toEqual([1, 1, 0, 1]);
  await s.send('/forget', { as: 3, form: { sure: 'yes' } });
  expect(n('image')).toBe(0);
});

test('what a partner typed is text on every page', async () => {
  const s = site();
  const id = await s.addSite(2);
  await s.send(`/sites/${id}/card`, { as: 2, form: s.card({ title: '<img src=x onerror=1>', text: '"><script>1</script>' }) });
  for (const [path, as] of [[`/sites/${id}`, 2], ['/review', 1]]) {
    const h = await (await s.send(path, { as })).text();
    expect(h).toContain('&lt;img src=x');
    expect(h).not.toContain('<img src=x');
    expect(h).not.toContain('<script>1');
  }
});

test('the public answer: any site may read it for an hour, and our own card names the place', async () => {
  const s = site();
  const r = await s.send('/api/place/videos-home');
  expect(r.headers.get('access-control-allow-origin')).toBe('*');
  expect(r.headers.get('cache-control')).toBe('public, max-age=3600');
  const { own } = await r.json();
  expect(own.link).toBe('https://learn.flisk.si/courses/node-react?utm_source=flisk&utm_medium=partner&utm_campaign=videos-home');
  expect(own.image).toBe(`${ORIGIN}/course.png`);
  expect((await s.send('/api/place/toString')).status).toBe(404);
});

test('the pages open, with the security headers', async () => {
  const s = site();
  for (const path of ['/', '/rules', '/privacy']) {
    const r = await s.send(path);
    expect(r.status).toBe(200);
    expect(r.headers.get('content-security-policy')).toContain("default-src 'none'");
    expect(r.headers.get('x-content-type-options')).toBe('nosniff');
  }
  expect((await s.send('/nothing')).status).toBe(404);
  expect((await s.send('/review')).headers.get('location')).toStartWith('/auth/start?next=');
  expect((await s.send('/', { method: 'DELETE' })).status).toBe(405);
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

describe('how the pages look', () => {
  test('every page carries its own styles, and the policy allows them', async () => {
    const s = site();
    const id = await s.live(1);
    for (const [path, as] of [['/'], ['/rules'], ['/nothing-here'], ['/', 1], ['/review', 1], [`/sites/${id}`, 1], [`/report?card=${id}`, 1]]) {
      const res = await s.send(path, { as });
      const html = await res.text();
      expect(html, path).toContain('<style>:root{');
      expect(html.match(/rel="stylesheet" href="([^"]+)"/g), path).toEqual(['rel="stylesheet" href="https://flisk.si/assets/fonts/flisk-sans.css?v=1"']);
      expect(res.headers.get('content-security-policy'), path).toMatch(/style-src [^;]*'unsafe-inline'/);
      const css = html.slice(html.indexOf('<style>'), html.indexOf('</style>'));
      const used = new Set([...html.slice(html.indexOf('<body>')).matchAll(/ class="([^"]+)"/g)].flatMap((m) => m[1].trim().split(/\s+/)));
      expect([...used].filter((c) => !css.includes(`.${c}`)), path).toEqual([]);
    }
  });
  test('an empty review page is laid out, says what will come, and shows where you are', async () => {
    const html = await (await site().send('/review', { as: 1 })).text();
    expect(html.match(/<section class="box none">/g)).toHaveLength(2);
    expect(html).toContain('<a href="/review" aria-current="page">Review</a>');
  });
});
