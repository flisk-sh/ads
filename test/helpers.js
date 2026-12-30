import worker from '../worker/index.js';
import { fliskSession } from '../kit/server/flisk-session.js';
import { memoryExchange } from '../scripts/memory.mjs';

export const ORIGIN = 'https://partners.flisk.si';
export const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3]);
export const DAY = 24 * 3600_000;

// The whole site on a pretend clock. `pages` are the partners' pages: address -> html, or a function that answers.
export function site() {
  const clock = { t: Date.UTC(2026, 11, 25) };
  const pages = {}, opened = [];
  const fetchPage = async (url) => { opened.push(String(url)); const p = pages[url]; return typeof p === 'function' ? p() : p === undefined ? new Response('gone', { status: 404 }) : new Response(p, { headers: { 'content-type': 'text/html' } }); };
  const { object, storage, binding } = memoryExchange({ fetch: fetchPage, now: () => clock.t });
  const env = { PUBLIC_ORIGIN: ORIGIN, REVIEWERS: '1', EXCHANGE: binding, TRENDS_FETCH: async () => new Response('', { status: 404 }) }; // tests never read the real Trends file
  const auth = fliskSession({ slug: 'ads' });
  const cookieFor = async (id, login = `user${id}`) => (await auth.cookie({ ...env, SESSION_SECRET: await key() }, { login, id })).split(';')[0];
  // The Worker keeps the key it saw first, so all sites of one test run share it.
  const key = async () => { object.store.sql('INSERT OR REPLACE INTO setting (name, value) VALUES (?, ?)', 'session', 'k'.repeat(64)); return 'k'.repeat(64); };
  const send = async (path, { body: raw, as, form, origin = ORIGIN, method, headers: extra, env: more, at = ORIGIN } = {}) => {
    await key();
    const headers = { ...(as && { cookie: await cookieFor(as) }), ...(form && origin && { origin }), ...extra };
    let body = raw;
    if (form) { body = new FormData(); for (const [k, v] of Object.entries(form)) for (const x of Array.isArray(v) ? v : [v]) body.append(k, x instanceof Uint8Array ? new File([x], 'p') : x); }
    return worker.fetch(new Request(at + path, { method: method ?? (form ? 'POST' : 'GET'), headers, body }), { ...env, ...more }, {});
  };
  const get = async (path, as, env) => (await send(path, { as, env })).json();
  /** What the page of a site shows. */
  const page = (id, as = 2, env) => get(`/api/sites/${id}`, as, env);
  const to = async (res) => (await res.json()).to;
  const addSite = async (as, url = 'https://game.example.com/', category = 'games') => (await to(await send('/api/sites', { as, form: { url, category } })))?.split('/').pop();
  const card = (over = {}) => ({ title: 'Koi Pond', text: 'A quiet village to walk in', link: 'https://game.example.com/play', image: PNG, ...over });
  const row = (id) => object.store.one('SELECT * FROM site WHERE id = ?', id);
  // The partners' cards only. Ours are beside them (docs/adr/0024).
  const place = async (name = 'games-list') => (await (await send(`/api/place/${name}`)).json()).cards.filter((c) => c.label !== 'From Flisk');
  const snippet = (id) => `<main><a href="https://learn.flisk.si/courses/node-react?utm_source=x&amp;utm_medium=partner&amp;utm_campaign=${row(id).code}">course</a></main>`;
  const yes = (more = {}) => { const c = object.store.waiting()[0]; return send('/api/review', { as: 1, form: { card: String(c.id), answer: 'yes', category: c.category, ...more } }); };
  // A partner who is live.
  const live = async (as = 2, url, category) => {
    const id = await addSite(as, url, category);
    await send(`/api/sites/${id}/card`, { as, form: card({ link: row(id).url }) });
    pages[row(id).url] = snippet(id);
    await send(`/api/sites/${id}/check`, { as, form: {} });
    await yes();
    return id;
  };
  return { send, get, page, to, addSite, card, row, place, snippet, yes, live, pages, opened, clock, object, storage, binding };
}
