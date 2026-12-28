// The API for programs (docs/adr/0021), described in public/openapi.json. It does what the pages do, with the same rules and limits;
// worker/mcp.js calls the same operations. A person makes the key on /developers and every new card still waits for a yes.
import { cardLink, category, keywords, LIMITS, picture, Problem, siteAddress, words } from './rules.js';
import { CATEGORIES, placesFor } from './places.js';
import { detailView } from './words.js';

const KEY = /^partners_[a-z0-9]{32}$/;
const BODY = 200_000; // a 100 KB picture as base64, and the words

const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
const hashOf = async (key) => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(key)));
const base64 = (b) => { let s = ''; for (const x of b) s += String.fromCharCode(x); return btoa(s); };

export async function newKey(call, user) {
  const key = `partners_${[...crypto.getRandomValues(new Uint8Array(32))].map((b) => 'abcdefghijkmnpqrstuvwxyz23456789'[b % 32]).join('')}`;
  await call('makeKey', { owner: user.id, login: user.login, hash: await hashOf(key) });
  return key;
}

/** The page that shows our card, for a partner with its own ad manager (docs/adr/0022). On the site's own host, like a card's link. */
export const setPage = (call, site, owner, page) => call('setPage', { id: site.id, owner, page: cardLink(page, site.url) });

/** The one place that checks and saves a card, for the pages and for programs. `bytes` is a new picture, or null to keep it. */
export async function saveCard(call, site, owner, { title, text, link, bytes, topics }) {
  const image = bytes ? { type: picture(bytes), base64: base64(bytes) } : null;
  await call('saveCard', { id: site.id, owner, title: words(title, LIMITS.title, 'The title'), text: words(text, LIMITS.text, 'The text'), link: cardLink(link, site.url), image, topics: keywords(topics, site.category) });
}

const time = (t) => (t ? new Date(t).toISOString() : null);

/** A site as a program sees it: what the page shows, with plain names. */
function siteOf(s, origin) {
  const v = detailView(s, null);
  return {
    id: v.id, url: v.url, category: v.category, state: v.state, stateText: v.stateText, nextStep: v.says, places: v.places,
    proved: v.proved, checkedAt: time(v.checked),
    card: s.last ? { title: s.last.title, text: s.last.text, link: s.last.link, imageUrl: `${origin}/i/${s.last.image}`, state: s.last.state, reason: s.last.reason ?? null } : null,
    keywords: v.picker.chosen,
    keywordChoices: v.picker.groups.flatMap((g) => g.topics.map((t) => ({ id: t.id, name: t.label }))),
    snippet: v.snippet, ownAdManager: v.manager, page: v.page,
    materials: v.materials && { ...v.materials, pictures: v.materials.pictures.map(({ width, height, path }) => ({ width, height, url: `${origin}${path}` })) },
    checks: v.looks.map((l) => ({ at: time(l.at), found: l.ok, note: l.note })),
  };
}

export const categories = () => ({ items: Object.entries(CATEGORIES).map(([id, name]) => ({ id, name, places: placesFor(id) })), next: null });

const found = (value) => { if (!value) throw new Problem('There is no such site of yours.', 404); return value; };
const string = (body, name) => (typeof body?.[name] === 'string' ? body[name] : '');

/** A picture as base64, also as a data: address. */
function bytesOf(value) {
  if (value === undefined || value === null || value === '') return null;
  if (typeof value !== 'string') throw new Problem('`image` must be a picture as base64.');
  let s;
  try { s = atob(value.replace(/^data:[^,]*;base64,/, '')); } catch { throw new Problem('`image` must be a picture as base64.'); }
  return Uint8Array.from(s, (c) => c.charCodeAt(0));
}

/** What a signed-in program can do. `who` is { owner, login } of its key. */
export function operations(call, who, origin) {
  const { owner, login } = who;
  const site = async (id) => found(await call('mine', { id: String(id ?? ''), owner }));
  const get = async (id) => siteOf(await site(id), origin);
  return {
    listSites: async () => ({ items: (await call('sitesOf', { owner })).map((s) => siteOf(s, origin)), next: null }),
    getSite: get,
    addSite: async (body) => {
      const { id } = await call('addSite', { owner, login, url: siteAddress(string(body, 'url')).href, category: category(string(body, 'category')), manager: body?.ownAdManager === true });
      return get(id);
    },
    saveCard: async (id, body) => {
      const s = await site(id);
      // Kept keywords are those that the site's category, which a reviewer can change, still allows.
      const allowed = new Set(siteOf(s, origin).keywordChoices.map((k) => k.id));
      const topics = body?.keywords ?? (s.last ? JSON.parse(s.last.topics || '[]').filter((t) => allowed.has(t)) : []);
      if (!Array.isArray(topics) || topics.some((t) => typeof t !== 'string')) throw new Problem('`keywords` must be a list of ids.');
      await saveCard(call, s, owner, { title: string(body, 'title'), text: string(body, 'text'), link: string(body, 'link') || s.last?.link || s.url, bytes: bytesOf(body?.image), topics });
      return get(s.id);
    },
    checkSite: async (id, body) => {
      const s = await site(id);
      if (body?.page !== undefined) await setPage(call, s, owner, string(body, 'page'));
      found(await call('check', { id: s.id, owner }));
      return get(s.id);
    },
  };
}

/** The key of a request, counted against its day. Throws 401 without a good one. */
export async function caller(request, call) {
  const key = /^Bearer\s+(\S+)$/i.exec(request.headers.get('authorization') ?? '')?.[1] ?? '';
  const who = KEY.test(key) ? await call('useKey', { hash: await hashOf(key) }) : null;
  if (!who) throw new Problem('Send your API key in the Authorization header: Bearer partners_…', 401);
  return who;
}

export async function readJson(request, { optional = false } = {}) {
  const tooBig = () => { throw new Problem('That is too big. The picture can have 100 KB.', 413); };
  if (Number(request.headers.get('content-length') || 0) > BODY) tooBig();
  const text = await request.text();
  if (text.length > BODY) tooBig();
  if (optional && !text) return undefined;
  try { return JSON.parse(text); } catch { throw new Problem('The body is not JSON.'); }
}

const HEADERS = { 'cache-control': 'no-store', 'x-robots-tag': 'noindex', 'content-security-policy': "default-src 'none'; frame-ancestors 'none'" };
const CODES = { 400: 'invalid_request', 401: 'unauthorized', 404: 'not_found', 405: 'method_not_allowed', 413: 'too_large', 429: 'rate_limited', 503: 'unavailable' };

export const apiError = (status, code, message, headers = {}) => Response.json({ error: { code, message } }, { status, headers: { ...HEADERS, ...headers } });

/** An answer for what went wrong. A fault of ours, or an exchange that is closed, says "unavailable" and nothing more. */
export function failed(e) {
  if (e instanceof Problem) {
    const status = e.status ?? 400;
    return apiError(status, CODES[status] ?? 'invalid_request', e.message, { ...(e.retryAfter && { 'retry-after': String(e.retryAfter) }), ...(status === 401 && { 'www-authenticate': 'Bearer' }) });
  }
  console.error('api', e?.message);
  return apiError(503, 'unavailable', 'This is not available right now. Please try again later.', { 'retry-after': '60' });
}

export const isProgram = (path) => path === '/mcp' || path === '/v1' || path.startsWith('/v1/');

const ROUTES = [
  ['GET', /^\/v1\/sites$/, (op) => op.listSites()],
  ['POST', /^\/v1\/sites$/, (op, _, body) => op.addSite(body), 201],
  ['GET', /^\/v1\/sites\/([a-z0-9]{10})$/, (op, id) => op.getSite(id)],
  ['POST', /^\/v1\/sites\/([a-z0-9]{10})\/card$/, (op, id, body) => op.saveCard(id, body)],
  ['POST', /^\/v1\/sites\/([a-z0-9]{10})\/check$/, (op, id, body) => op.checkSite(id, body)],
];

export async function api(request, env, call, ctx, cached) {
  const { pathname } = new URL(request.url);
  const method = request.method === 'HEAD' ? 'GET' : request.method;
  try {
    if (pathname === '/v1/categories') {
      if (method !== 'GET') return apiError(405, 'method_not_allowed', 'This address does not take that method.', { allow: 'GET' });
      return cached(request, ctx, async () => Response.json(categories(), { headers: { 'cache-control': 'public, max-age=3600', 'access-control-allow-origin': '*' } }));
    }
    const here = ROUTES.filter(([, path]) => path.test(pathname));
    if (!here.length) throw new Problem('There is no such address. See /openapi.json.', 404);
    const route = here.find(([m]) => m === method);
    if (!route) return apiError(405, 'method_not_allowed', 'This address does not take that method.', { allow: here.map(([m]) => m).join(', ') });
    const [, path, run, status = 200] = route;
    const who = await caller(request, call);
    // A check needs no body. With one, it names the page that shows our card.
    const body = method === 'POST' ? await readJson(request, { optional: pathname.endsWith('/check') }) : undefined;
    return Response.json(await run(operations(call, who, env.PUBLIC_ORIGIN), path.exec(pathname)[1], body), { status, headers: HEADERS });
  } catch (e) {
    return failed(e);
  }
}
