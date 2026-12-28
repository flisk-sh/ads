import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { DAY, ORIGIN, PNG, site } from './helpers.js';

const spec = JSON.parse(readFileSync(new URL('../public/openapi.json', import.meta.url), 'utf8'));
const png = btoa(String.fromCharCode(...PNG));

/** A person (GitHub number 2) with a key, and a program that uses it. */
async function program() {
  const s = site();
  const { key } = await (await s.send('/api/key', { as: 2, form: {} })).json();
  const call = (path, { body, method, auth = key, at, type = 'application/json' } = {}) => s.send(path, {
    at, method: method ?? (body === undefined ? 'GET' : 'POST'), origin: null,
    headers: { ...(auth && { authorization: `Bearer ${auth}` }), 'content-type': type }, body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body),
  });
  const rpc = async (method, params, more) => (await call('/mcp', { body: { jsonrpc: '2.0', id: 1, method, params }, ...more })).json();
  return { ...s, key, call, rpc };
}
const SITE = { url: 'https://game.example.com/', category: 'games' };

describe('the API (docs/adr/0021)', () => {
  test('a program adds a site, makes its card, pastes and checks, and a person still says yes', async () => {
    const s = await program();
    const made = await s.call('/v1/sites', { body: SITE });
    expect(made.status).toBe(201);
    const { id, snippet, state } = await made.json();
    expect(state).toBe('snippet');
    const saved = await (await s.call(`/v1/sites/${id}/card`, { body: { title: 'Koi Pond', text: 'A quiet village', image: png } })).json();
    expect(saved.card).toMatchObject({ title: 'Koi Pond', link: SITE.url, state: 'waiting' });
    s.pages[SITE.url] = snippet;
    const checked = await (await s.call(`/v1/sites/${id}/check`, { method: 'POST' })).json();
    expect(checked).toMatchObject({ state: 'waiting', proved: true });
    expect(await s.place()).toEqual([]);
    await s.yes();
    expect(await s.place()).toHaveLength(1);
    expect((await (await s.call('/v1/sites')).json()).items).toMatchObject([{ id, state: 'live' }]);
  });

  test('without a good key there is nothing, and another person sees nothing of mine', async () => {
    const s = await program();
    const { id } = await (await s.call('/v1/sites', { body: SITE })).json();
    for (const auth of [null, 'partners_wrong', `partners_${'a'.repeat(32)}`]) {
      const res = await s.call('/v1/sites', { auth });
      expect(res.status).toBe(401);
      expect((await res.json()).error.code).toBe('unauthorized');
    }
    const other = (await (await s.send('/api/key', { as: 3, form: {} })).json()).key;
    expect((await s.call(`/v1/sites/${id}`, { auth: other })).status).toBe(404);
    expect((await s.call(`/v1/sites/${id}/card`, { auth: other, body: { title: 'x', text: 'y' } })).status).toBe(404);
    expect(s.object.store.one('SELECT hash FROM apikey WHERE owner = 2').hash).not.toContain(s.key);
  });

  test('a new key stops the old one, delete and Delete everything remove it', async () => {
    const s = await program();
    const next = (await (await s.send('/api/key', { as: 2, form: {} })).json()).key;
    expect((await s.call('/v1/sites')).status).toBe(401);
    expect((await s.call('/v1/sites', { auth: next })).status).toBe(200);
    expect(await s.get('/api/key', 2)).toMatchObject({ usedToday: 1 });
    await s.send('/api/key/delete', { as: 2, form: {} });
    expect((await s.call('/v1/sites', { auth: next })).status).toBe(401);
    await s.send('/api/key', { as: 2, form: {} });
    await s.send('/api/forget', { as: 2, form: { sure: 'yes' } });
    expect(s.object.store.sql('SELECT * FROM apikey')).toEqual([]);
    // Another site cannot make a key with the person's cookie.
    expect((await s.send('/api/key', { as: 2, form: {}, origin: 'https://evil.example.com' })).status).toBe(403);
  });

  test('a day has a limit, and says how long to wait', async () => {
    const s = await program();
    s.object.store.sql('UPDATE apikey SET day = ?, used = 300', Math.floor(s.clock.t / DAY));
    const res = await s.call('/v1/sites');
    expect(res.status).toBe(429);
    expect(Number(res.headers.get('retry-after'))).toBeGreaterThan(0);
    s.clock.t += DAY;
    expect((await s.call('/v1/sites')).status).toBe(200);
  });

  test('what is wrong has a status and a code, and an unknown address is a 404', async () => {
    const s = await program();
    for (const [path, more, status] of [['/v1/sites', { body: '{' }, 400], ['/v1/sites', { body: { url: 'http://x.example.com/', category: 'games' } }, 400],
      ['/v1/nothing', {}, 404], ['/v1', {}, 404], ['/v1/sites', { method: 'DELETE' }, 405], ['/v1/sites', { body: 'x'.repeat(200_001) }, 413], ['/v1/categories', { at: 'https://ads.flisk.si' }, 404]]) {
      const res = await s.call(path, more);
      expect([path, res.status]).toEqual([path, status]);
      expect((await res.json()).error.code).toBeString();
    }
  });

  test('openapi.json describes every route and no other', async () => {
    const s = await program();
    const { id } = await (await s.call('/v1/sites', { body: SITE })).json();
    for (const [path, ops] of Object.entries(spec.paths)) {
      for (const method of ['get', 'post', 'put', 'delete']) {
        const res = await s.call(path.replace('{id}', id), { method: method.toUpperCase(), ...(method === 'post' && { body: {} }) });
        expect([path, method, res.status === 405]).toEqual([path, method, !ops[method]]);
      }
    }
    const site = (await (await s.call(`/v1/sites/${id}`)).json());
    expect(Object.keys(site).sort()).toEqual(Object.keys(spec.components.schemas.Site.properties).sort());
    expect(spec.servers[0].url).toBe(ORIGIN.replace('ads.', 'partners.'));
  });
});

describe('MCP (docs/adr/0021)', () => {
  test('the handshake and the tools need no key, a call does', async () => {
    const s = await program();
    expect((await s.rpc('initialize', { protocolVersion: '2025-06-18' }, { auth: null })).result.protocolVersion).toBe('2025-06-18');
    expect((await s.rpc('initialize', { protocolVersion: '1900-01-01' }, { auth: null })).result.protocolVersion).toBe('2025-06-18');
    expect((await s.rpc('server/discover', undefined, { auth: null })).result.supportedVersions).toContain('2026-07-28');
    const { tools } = (await s.rpc('tools/list', undefined, { auth: null })).result;
    for (const t of tools) expect(t).toMatchObject({ title: expect.any(String), annotations: expect.any(Object) });
    expect((await s.call('/mcp', { auth: null, body: { jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'list_sites' } } })).status).toBe(401);
    expect((await s.call('/mcp', { auth: null })).status).toBe(405);
    expect((await s.call('/mcp', { body: { jsonrpc: '2.0', method: 'notifications/initialized' } })).status).toBe(202);
  });

  test('tools run the same rules as the API', async () => {
    const s = await program();
    const added = await s.rpc('tools/call', { name: 'add_site', arguments: SITE });
    const { id } = added.result.structuredContent;
    const saved = await s.rpc('tools/call', { name: 'save_card', arguments: { id, title: 'Koi', text: 'Pond', image: png } });
    expect(saved.result.structuredContent.card.state).toBe('waiting');
    const refused = await s.rpc('tools/call', { name: 'add_site', arguments: SITE });
    expect(refused.result).toMatchObject({ isError: true });
    expect((await s.rpc('tools/call', { name: 'list_categories' })).result.structuredContent.items.length).toBeGreaterThan(3);
  });
});
