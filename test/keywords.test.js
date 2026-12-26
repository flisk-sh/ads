import { describe, expect, test } from 'bun:test';
import { site } from './helpers.js';
import { readTrends, loadTrends } from '../src/trends.js';
import { GROUPS, TOPICS } from '../src/topics.js';
import { lookTwice } from '../src/rules.js';

const withKeywords = (s, id, topic, over = {}, as = 2) => s.send(`/sites/${id}/card`, { as, form: { ...s.card(), topic, ...over } });
const about = async (s, topic, place = 'games-list') => (await (await s.send(`/api/place/${place}${topic ? `?about=${encodeURIComponent(topic)}` : ''}`)).json()).cards.map((c) => c.by);

describe('the list', () => {
  test('has no label that rule 7 would stop, no id twice, and none of the left-out kinds', () => {
    expect(Object.keys(TOPICS).length).toBe(GROUPS.reduce((n, g) => n + Object.keys(g.topics).length, 0));
    for (const t of Object.values(TOPICS)) expect(lookTwice(t.label), t.id).toEqual([]);
    for (const out of ['kind:shooter', 'kind:survivor', 'kind:fighting', 'kind:brawler', 'kind:destruction', 'play:adult', 'about:money']) expect(TOPICS[out]).toBeUndefined();
  });
});

describe('keywords on a card', () => {
  test('the picker is on the card form, without numbers when Trends gives none', async () => {
    const s = site();
    const id = await s.addSite(2);
    const html = await (await s.send(`/sites/${id}`, { as: 2 })).text();
    expect(html).toContain('name="topic" value="kind:racing"');
    expect(html).toContain('Not enough people yet');
    expect(html).toContain('We have no numbers from Flisk Trends right now');
    expect(html).not.toMatch(/\d+ people/);
  });

  test('only ids of the list, at most three, and a bad one is refused with words', async () => {
    const s = site();
    const id = await s.addSite(2);
    expect((await withKeywords(s, id, ['kind:racing', 'about:sea'])).status).toBe(303);
    expect((await withKeywords(s, id, ['sex'])).status).toBe(400);
    expect((await withKeywords(s, id, ['kind:shooter'])).status).toBe(400);
    const four = await withKeywords(s, id, ['kind:racing', 'kind:puzzle', 'about:sea', 'about:sky']);
    expect(four.status).toBe(400);
    expect(await four.text()).toContain('You can pick 3 keywords');
  });

  test('a topic for a place that does not take the category is refused', async () => {
    const s = site();
    const id = await s.addSite(2, 'https://news.example.com/', 'books-and-news');
    expect((await withKeywords(s, id, ['kind:racing'], { link: 'https://news.example.com/x' })).status).toBe(400);
    expect((await withKeywords(s, id, ['film:documentary'], { link: 'https://news.example.com/x' })).status).toBe(303);
  });

  test('a change to the keywords waits for a person, and the reviewer sees them', async () => {
    const s = site();
    const id = await s.live(2);
    await withKeywords(s, id, ['kind:racing']);
    const review = await (await s.send('/review', { as: 1 })).text();
    expect(review).toContain('Keywords: Racing');
    expect(s.object.store.live(id).topics).toBe('[]');
    await s.yes();
    expect(s.object.store.live(id).topics).toBe('["kind:racing"]');
  });
});

describe('matching a page', () => {
  async function two() {
    const s = site();
    const racing = await s.live(2, 'https://race.example.com/');
    await withKeywords(s, racing, ['kind:racing'], { link: 'https://race.example.com/p' });
    await s.yes();
    const plain = await s.live(3, 'https://plain.example.com/');
    return s;
  }
  test('a card with the topic comes first, the others still follow, and no topic changes nothing', async () => {
    const s = await two();
    const base = await about(s);
    expect(base.sort()).toEqual(['plain.example.com', 'race.example.com']);
    const racing = await about(s, 'kind:racing');
    expect(racing[0]).toBe('race.example.com');
    expect(racing).toHaveLength(2); // a match never keeps another card away
    expect((await about(s, 'kind:puzzle')).sort()).toEqual(base); // nothing matches: the same cards as without a topic
  });
  test('the same answer for everybody, and an unknown topic is ignored', async () => {
    const s = await two();
    expect(await about(s, 'kind:racing')).toEqual(await about(s, 'kind:racing'));
    expect(await about(s, 'whatever')).toEqual(await about(s, null));
  });
  test('matching never gives a place the category does not have', async () => {
    const s = await two();
    const news = await s.addSite(4, 'https://news.example.com/', 'books-and-news');
    await withKeywords(s, news, ['film:documentary'], { link: 'https://news.example.com/x' }, 4);
    s.pages['https://news.example.com/'] = s.snippet(news);
    await s.send(`/sites/${news}/check`, { as: 4, form: {} });
    await s.yes();
    expect(await about(s, 'film:documentary')).not.toContain('news.example.com'); // Games does not take books and news
    expect((await about(s, 'film:documentary', 'videos-home'))[0]).toBe('news.example.com');
  });
});

describe('the Trends file', () => {
  const now = Date.UTC(2026, 11, 26, 12);
  const file = (over = {}, topics) => ({ version: 1, updated: '2026-12-26T04:00:00Z', topics: topics ?? [{ id: 'kind:racing', people: 12, before: 9 }, { id: 'about:sea', people: 6, before: null }], ...over });
  test('keeps only what fits, and never a topic under 5 people', () => {
    const r = readTrends(file({}, [{ id: 'kind:racing', people: 12, before: 9 }, { id: 'kind:puzzle', people: 4, before: 3 }, { id: 'search words', people: 50, before: 1 }, { id: 'about:sea', people: '7' }, { id: 'about:sky', people: 8, before: 2 }]), now);
    expect(r.numbers).toEqual({ 'kind:racing': { people: 12, before: 9 }, 'about:sky': { people: 8, before: null } });
  });
  test('old, wrong version and broken files give no numbers', () => {
    expect(readTrends(file({ updated: '2026-12-01T00:00:00Z' }), now)).toMatchObject({ state: 'old', numbers: {} });
    expect(readTrends(file({ version: 2 }), now).state).toBe('none');
    expect(readTrends(null, now).state).toBe('none');
    expect(readTrends({ version: 1, updated: 'x', topics: [] }, now).state).toBe('none');
  });
  test('a failed or slow fetch is "none"', async () => {
    expect((await loadTrends(async () => { throw new Error('down'); }, now)).state).toBe('none');
    expect((await loadTrends(async () => new Response('nope', { status: 404 }), now)).state).toBe('none');
    expect((await loadTrends(async () => Response.json(file()), now)).state).toBe('ok');
  });
  test('the page shows the numbers and the words when the file is good', async () => {
    const s = site();
    const id = await s.addSite(2);
    const body = JSON.stringify({ ...file(), updated: new Date().toISOString() });
    const res = await s.send(`/sites/${id}`, { as: 2, env: { TRENDS_FETCH: async () => new Response(body) } });
    const html = await res.text();
    expect(html).toContain('12 people <b class="up">Up</b>');
    expect(html).toContain('not a promise of views');
    expect(html).toContain('Not enough people yet'); // the topics that are not in the file
  });
});
