import { describe, expect, test } from 'bun:test';
import { DAY, site } from './helpers.js';

const URL_ = 'https://game.example.com/';
const DAYS = 24 * 3600_000;

async function partner() {
  const s = site();
  const { to } = await (await s.send('/api/sites', { as: 2, form: { url: URL_, category: 'games', manager: 'yes' } })).json();
  const id = to.split('/')[2];
  await s.send(`/api/sites/${id}/card`, { as: 2, form: s.card({ link: URL_ }) });
  const check = async (page = `${URL_}play`) => (await (await s.send(`/api/sites/${id}/check`, { as: 2, form: { page } })).json()).to;
  return { ...s, id, check, mine: () => s.get(`/api/sites/${id}`, 2) };
}

describe('a partner with its own ad manager (docs/adr/0022)', () => {
  test('gets our materials, names a page, and our link there is proof', async () => {
    const s = await partner();
    const { materials, state } = await s.mine();
    expect(state).toBe('snippet');
    expect(materials.title.length).toBeLessThanOrEqual(60);
    expect(materials.button.length).toBeLessThanOrEqual(20);
    expect(materials.pictures.map((p) => `${p.width}x${p.height}`)).toEqual(['600x500', '1456x180', '640x200']);
    s.pages[`${URL_}play`] = `<a href="${materials.link}">Course</a>`;
    expect(await s.check()).toBe(`/sites/${s.id}?done=found`);
    await s.yes();
    expect(await s.place()).toHaveLength(1);
  });

  test('a card drawn by a script waits for a person, whose look counts for 30 days', async () => {
    const s = await partner();
    s.pages[`${URL_}play`] = '<div id="ads"></div>';
    expect(await s.check()).toBe(`/sites/${s.id}?done=asked`);
    expect(await s.mine()).toMatchObject({ asked: true, stateText: 'Waiting for a person to see our card' });
    const review = await s.get('/api/review', 1);
    expect(review.pages).toMatchObject([{ id: s.id, page: `${URL_}play` }]);
    expect((await s.send('/api/review/seen', { as: 2, form: { site: s.id } })).status).toBe(404);
    await s.send('/api/review/seen', { as: 1, form: { site: s.id } });
    await s.yes();
    expect(await s.place()).toHaveLength(1);
    expect((await s.get('/api/review', 1)).pages).toEqual([]);
    // The daily looks miss it and it stays, until the person's look is 30 days old.
    for (let i = 0; i < 3; i++) { s.clock.t += DAY; await s.object.alarm(); }
    expect((await s.mine()).state).toBe('live');
    s.clock.t += 30 * DAYS;
    for (let i = 0; i < 3; i++) { await s.object.alarm(); s.clock.t += DAY; }
    expect((await s.mine()).state).toBe('stopped');
    expect((await s.get('/api/review', 1)).pages).toHaveLength(1);
  });

  test('another page needs another look, and it must be on their site', async () => {
    const s = await partner();
    s.pages[`${URL_}play`] = '<div></div>';
    await s.check();
    await s.send('/api/review/seen', { as: 1, form: { site: s.id } });
    s.pages[`${URL_}other`] = '<div></div>';
    expect(await s.check(`${URL_}other`)).toBe(`/sites/${s.id}?done=asked`);
    expect(s.object.store.one('SELECT confirmed FROM site').confirmed).toBeNull();
    expect((await s.send(`/api/sites/${s.id}/check`, { as: 2, form: { page: 'https://elsewhere.example.org/' } })).status).toBe(400);
  });
});
