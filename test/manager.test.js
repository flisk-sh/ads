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

  test('an ad drawn by a script waits for a person, whose look counts for 30 days', async () => {
    const s = await partner();
    s.pages[`${URL_}play`] = '<div id="ads"></div>';
    expect(await s.check()).toBe(`/sites/${s.id}?done=asked`);
    expect(await s.mine()).toMatchObject({ asked: true, stateText: 'We are checking your page' });
    const review = await s.get('/api/review', 1);
    expect(review.pages).toMatchObject([{ id: s.id, page: `${URL_}play` }]);
    expect((await s.send('/api/review/seen', { as: 2, form: { site: s.id, page: `${URL_}play`, answer: 'yes' } })).status).toBe(404);
    await s.send('/api/review/seen', { as: 1, form: { site: s.id, page: `${URL_}play`, answer: 'yes' } });
    await s.yes();
    expect(await s.place()).toHaveLength(1);
    expect((await s.get('/api/review', 1)).pages).toEqual([]);
    // The person's look started the daily ones.
    expect(s.storage.alarm).toBeGreaterThan(s.clock.t);
    // Pressing again keeps what the person saw.
    expect(await s.check()).toBe(`/sites/${s.id}?done=found`);
    // The daily looks miss it and it stays, until the person's look is 30 days old. It is asked for again before that.
    for (let i = 0; i < 3; i++) { s.clock.t += DAY; await s.object.alarm(); }
    expect((await s.mine()).state).toBe('live');
    s.clock.t += 23 * DAYS;
    expect((await s.get('/api/review', 1)).pages).toHaveLength(1);
    s.clock.t += 7 * DAYS;
    for (let i = 0; i < 3; i++) { await s.object.alarm(); s.clock.t += DAY; }
    expect((await s.mine()).state).toBe('stopped');
    expect((await s.get('/api/review', 1)).pages).toHaveLength(1);
  });

  test('the picture an invitation names comes from their own site, and nothing else does', async () => {
    const s = await partner();
    const asked = [];
    const env = { PICTURE_FETCH: async (url) => { asked.push(url); return url.endsWith('.jpg') ? new Response(new Uint8Array([0xff, 0xd8, 0xff]), { headers: { 'content-type': 'image/jpeg' } }) : new Response('<p>', { headers: { 'content-type': 'text/html' } }); } };
    const get = (url, as = 2) => s.send(`/api/sites/${s.id}/picture?url=${encodeURIComponent(url)}`, { as, env });
    const res = await get(`${URL_}share/a.jpg`);
    expect([res.status, res.headers.get('content-type'), (await res.arrayBuffer()).byteLength]).toEqual([200, 'image/jpeg', 3]);
    expect((await get(`${URL_}page`)).status).toBe(404);
    expect((await get('https://elsewhere.example.org/a.jpg')).status).toBe(404);
    expect((await get(`${URL_}share/a.jpg`, 3)).status).toBe(404);
    expect(asked).toHaveLength(2);
  });

  test('a page our program proved before says its own error, and nobody is asked', async () => {
    const s = await partner();
    s.pages[`${URL_}play`] = `<a href="${(await s.mine()).materials.link}">Course</a>`;
    await s.check();
    delete s.pages[`${URL_}play`];
    expect(await s.check()).toBe(`/sites/${s.id}?done=missing`);
    expect((await s.get('/api/review', 1)).pages).toEqual([]);
  });

  test('a page that does not open goes to a person, and "Not there" ends the wait', async () => {
    const s = await partner();
    // Our program cannot open it, so a person does: some sites turn programs away.
    expect(await s.check(`${URL_}gone`)).toBe(`/sites/${s.id}?done=asked`);
    expect((await s.mine()).asked).toBe(true);
    s.pages[`${URL_}play`] = '<div></div>';
    await s.check();
    await s.send('/api/review/seen', { as: 1, form: { site: s.id, page: `${URL_}play`, answer: 'no' } });
    expect((await s.get('/api/review', 1)).pages).toEqual([]);
    const mine = await s.mine();
    expect(mine.asked).toBe(false);
    expect(mine.looks[0].note).toContain('did not see our ad');
  });

  test('ours put up first and then taken away is said, also before theirs exists', async () => {
    const s = site();
    const id = await s.addSite(2);
    const state = async () => (await s.page(id)).state;
    s.pages[s.row(id).url] = s.snippet(id);
    await s.send(`/api/sites/${id}/check`, { as: 2, form: {} });
    expect(await state()).toBe('card');
    s.pages[s.row(id).url] = '<main></main>';
    for (let i = 0; i < 3; i++) { s.clock.t += DAY; await s.object.alarm(); }
    expect(await state()).toBe('stopped');
  });

  test('another page needs another look, and it must be on their site', async () => {
    const s = await partner();
    s.pages[`${URL_}play`] = '<div></div>';
    await s.check();
    await s.send('/api/review/seen', { as: 1, form: { site: s.id, page: `${URL_}play`, answer: 'yes' } });
    s.pages[`${URL_}other`] = '<div></div>';
    expect(await s.check(`${URL_}other`)).toBe(`/sites/${s.id}?done=asked`);
    expect(s.object.store.one('SELECT confirmed, proved FROM site')).toEqual({ confirmed: null, proved: null });
    // A yes for the page they looked at before is no yes for this one.
    expect((await s.send('/api/review/seen', { as: 1, form: { site: s.id, page: `${URL_}play`, answer: 'yes' } })).status).toBe(400);
    expect((await s.send(`/api/sites/${s.id}/check`, { as: 2, form: { page: 'https://elsewhere.example.org/' } })).status).toBe(400);
  });
});

describe('the ad is filled in from their page (docs/adr/0023)', () => {
  test('the words and the picture their page names, for them and for nobody else', async () => {
    const s = await partner();
    s.pages[URL_] = '<head><meta property="og:title" content="Striker"><meta property="og:description" content="A free game."><meta property="og:image" content="https://cdn.example.net/a.jpg"></head>';
    const asked = [];
    const env = { PICTURE_FETCH: async (url) => { asked.push(url); return new Response(new Uint8Array([0xff, 0xd8, 0xff]), { headers: { 'content-type': 'image/jpeg' } }); } };
    const get = (path, as = 2) => s.send(`/api/sites/${s.id}/${path}`, { as, env });
    expect(await (await get('about')).json()).toEqual({ name: 'Striker', text: 'A free game.', picture: 'https://cdn.example.net/a.jpg', isLogo: false });
    expect((await get('picture')).status).toBe(200);
    expect(asked).toEqual(['https://cdn.example.net/a.jpg']);
    expect((await get('about', 3)).status).toBe(404);
    expect((await get('picture', 3)).status).toBe(404);
  });
});
