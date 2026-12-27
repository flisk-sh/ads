import { afterEach, describe, expect, test } from 'bun:test';
import { picker } from '../worker/words.js';
import { PLACES } from '../worker/places.js';
import { site } from './helpers.js';
import { readTrends, loadTrends } from '../worker/trends.js';
import { GROUPS, TOPICS } from '../worker/topics.js';
import { lookTwice } from '../worker/rules.js';

const topic = (p, id) => p.groups.flatMap((g) => g.topics).find((t) => t.id === id);
const withKeywords = (s, id, topic, over = {}, as = 2) => s.send(`/api/sites/${id}/card`, { as, form: { ...s.card(), topic, ...over } });

describe('the list', () => {
  test('has no label that rule 7 would stop, no id twice, and none of the left-out kinds', () => {
    expect(Object.keys(TOPICS).length).toBe(GROUPS.reduce((n, g) => n + Object.keys(g.topics).length, 0));
    for (const t of Object.values(TOPICS)) expect(lookTwice(t.label), t.id).toEqual([]);
    for (const out of ['kind:shooter', 'kind:survivor', 'kind:fighting', 'kind:brawler', 'kind:destruction', 'play:adult', 'about:money']) expect(TOPICS[out]).toBeUndefined();
  });
});

describe('keywords on a card', () => {
  test('the picker has the list, without numbers when Trends gives none', async () => {
    const s = site();
    const id = await s.addSite(2);
    const { picker: p } = await s.page(id);
    expect(topic(p, 'kind:racing')).toEqual({ id: 'kind:racing', label: 'Racing', note: null });
    expect(p.status).toContain('We have no numbers from Flisk Trends right now');
    expect(p.rising).toEqual([]);
  });

  test('only ids of the list, at most three, and a bad one is refused with words', async () => {
    const s = site();
    const id = await s.addSite(2);
    expect((await withKeywords(s, id, ['kind:racing', 'about:sea'])).status).toBe(200);
    expect((await withKeywords(s, id, ['sex'])).status).toBe(400);
    expect((await withKeywords(s, id, ['kind:shooter'])).status).toBe(400);
    const four = await withKeywords(s, id, ['kind:racing', 'kind:puzzle', 'about:sea', 'about:sky']);
    expect(four.status).toBe(400);
    expect((await four.json()).error).toContain('You can pick 3 keywords');
  });

  test('a topic for a place that does not take the category is refused', async () => {
    const s = site();
    const id = await s.addSite(2, 'https://news.example.com/', 'books-and-news');
    expect((await withKeywords(s, id, ['kind:racing'], { link: 'https://news.example.com/x' })).status).toBe(400);
    expect((await withKeywords(s, id, ['watch:art-animation'], { link: 'https://news.example.com/x' })).status).toBe(200);
  });

  test('a change to the keywords waits for a person, and the reviewer sees them', async () => {
    const s = site();
    const id = await s.live(2);
    await withKeywords(s, id, ['kind:racing']);
    expect((await s.get('/api/review', 1)).waiting[0].keywords).toEqual(['Racing']);
    expect(s.object.store.live(id).topics).toBe('[]');
    await s.yes();
    expect(s.object.store.live(id).topics).toBe('["kind:racing"]');
  });
});

describe('what a site gets', () => {
  test('each card comes with its accepted keywords, and ?about= changes nothing', async () => {
    const s = site();
    const id = await s.live(2);
    expect((await s.place())[0].topics).toEqual([]);
    await withKeywords(s, id, ['kind:racing', 'about:sea']);
    expect((await s.place())[0].topics).toEqual([]); // waits for a person
    await s.yes();
    expect((await s.place())[0].topics).toEqual(['kind:racing', 'about:sea']);
    expect(await s.place('games-list?about=kind:racing')).toEqual(await s.place());
  });
  test('a keyword gives no place that the category does not have, and one that left the list is not sent', async () => {
    const s = site();
    const id = await s.live(2, 'https://news.example.com/', 'books-and-news');
    await withKeywords(s, id, ['watch:art-animation'], { link: 'https://news.example.com/x' });
    await s.yes();
    expect(await s.place('games-list')).toEqual([]);
    expect((await s.place('videos-home'))[0].topics).toEqual(['watch:art-animation']);
    s.object.store.sql("UPDATE card SET topics = '[\"film:documentary\"]'");
    expect((await s.place('videos-home'))[0].topics).toEqual([]);
  });
});

describe('what we tell partners', () => {
  const told = async (category) => { const s = site(); const id = await s.addSite(2, undefined, category); return (await s.page(id)).picker; };
  const words = (p) => p.intro.map(([stands, rest]) => `${stands} ${rest}`).join(' ');
  const stands = (p) => p.intro.map(([b]) => b).filter(Boolean);
  const use = (games, videos) => { PLACES['games-list'].keywords = games; PLACES['videos-home'].keywords = videos; };
  const before = [PLACES['games-list'].keywords, PLACES['videos-home'].keywords];
  afterEach(() => use(...before));
  test('while no site uses keywords, it says so', async () => {
    use(false, false);
    const p = await told('games');
    expect(stands(p)).toEqual(['No site uses keywords yet.']);
  });
  test('with both sites, it explains each one that takes the category, and marks what neither uses', async () => {
    use(true, true);
    const p = await told('games');
    expect(stands(p)).toEqual(['On Flisk Games', 'On Flisk Videos']);
    expect(words(p)).toContain('Voto and Flisk Ranker do not use keywords yet.');
    for (const id of ['play:daily', 'about:cars']) expect(topic(p, id).note, id).toBe('unused');
    for (const id of ['kind:racing', 'watch:space-moon', 'about:sea']) expect(topic(p, id).note, id).not.toBe('unused');
    expect(stands(await told('developer-tools'))).toEqual(['On Flisk Games']); // Videos does not take it
  });
  test('when Videos does, it says where, and marks what no site uses', async () => {
    use(false, true);
    const p = await told('games');
    expect(stands(p)).toEqual(['On Flisk Videos']);
    expect(words(p)).toContain('Flisk Games, Voto and Flisk Ranker do not use keywords yet.');
    for (const id of ['kind:racing', 'play:daily', 'about:cars']) expect(topic(p, id).note, id).toBe('unused');
    for (const id of ['watch:space-moon', 'about:sea']) expect(topic(p, id).note, id).not.toBe('unused');
    const numbers = { state: 'ok', updated: '2026-12-26', numbers: { 'kind:racing': { people: 12, before: 9 }, 'about:sea': { people: 6, before: null } } };
    expect(picker({ category: 'games' }, [], numbers).rising.map((r) => r.id)).toEqual(['about:sea']);
    expect(stands(await told('developer-tools'))).toEqual(['Keywords do nothing for your card today.']);
  });
});

describe('the Trends file', () => {
  const now = Date.UTC(2026, 11, 26, 12);
  const history = (now_ = {}, old = {}) => [{ day: '2026-12-18', people: old }, { day: '2026-12-20', people: { 'play-driving-racing': 9 } }, { day: '2026-12-26', people: now_ }];
  test('now is the last day, before is the newest day six or more days older, and ids are mapped to ours', () => {
    const r = readTrends(history({ 'play-driving-racing': 12, 'about-space': 7, 'how-friends': 5, 'watch-space-moon': 6 }, { 'play-driving-racing': 9 }), now);
    expect(r.numbers).toEqual({ 'kind:racing': { people: 12, before: 9 }, 'about:space': { people: 7, before: null }, 'play:friends': { people: 5, before: null }, 'watch:space-moon': { people: 6, before: null } });
    expect(r.updated).toBe('2026-12-26');
  });
  test('keeps only what is ours, and never a number under 5 or a title', () => {
    const r = readTrends(history({ 'play-puzzle-merge': 4, 'game-koi-pond': 50, 'made-claude': 9, 'play-arcade-brick-breaker': 8, 'about-sea': '7', 'about-sky': 8 }), now);
    expect(Object.keys(r.numbers).sort()).toEqual(['about:sky', 'kind:brick-breaker']);
  });
  test('old, empty and broken files give no numbers', () => {
    expect(readTrends([{ day: '2026-12-01', people: { 'about-sea': 9 } }], now)).toMatchObject({ state: 'old', numbers: {} });
    expect(readTrends([], now).state).toBe('none');
    expect(readTrends({}, now).state).toBe('none');
    expect(readTrends([{ day: 'x', people: {} }], now).state).toBe('none');
  });
  test('a failed fetch, a 404 before the site is live and a slow answer are "none"', async () => {
    expect((await loadTrends(async () => { throw new Error('down'); }, now)).state).toBe('none');
    expect((await loadTrends(async () => new Response('nope', { status: 404 }), now)).state).toBe('none');
    expect((await loadTrends(async () => Response.json(history({ 'about-sea': 6 })), now)).state).toBe('ok');
  });
  test('the page shows the numbers and the words when the file is good', async () => {
    const s = site();
    const id = await s.addSite(2);
    const today = new Date().toISOString().slice(0, 10);
    const body = JSON.stringify([{ day: today, people: { 'play-driving-racing': 12 } }]);
    const { picker: p } = await s.page(id, 2, { TRENDS_FETCH: async () => new Response(body) });
    expect(topic(p, 'kind:racing').note).toEqual({ people: 12, move: 'New' });
    expect(p.status).toContain('Numbers from Flisk Trends');
    expect(topic(p, 'kind:drifting').note).toBeNull();
  });
  test('a live file with no topic yet says so, and the fetch says who asks', async () => {
    const s = site();
    const id = await s.addSite(2);
    const asked = [];
    const get = async (url, init) => { asked.push(init.headers['user-agent']); return Response.json([{ day: new Date().toISOString().slice(0, 10), people: {} }]); };
    const { picker: p } = await s.page(id, 2, { TRENDS_FETCH: get });
    expect(p.status).toContain('no topic has reached 5 people yet');
    expect(asked).toEqual(['flisk-ads/1.0']);
  });
});
