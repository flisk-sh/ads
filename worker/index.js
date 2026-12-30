// partners.flisk.si: an ad exchange. Partners show our ad, we show theirs (docs/adr/0004). The pages are static files (docs/adr/0012);
// the Worker runs for these only:
//   GET  /api/place/<place>   the ads for a place on a Flisk site; the same answer for everybody
//   GET  /api/products, and forms under it: a maker's products, codes and sales (docs/adr/0015)
//   GET  /api/todo             how many cards and reports wait for the owner, as two numbers
//   GET  /i/<id>              a partner's picture
//   GET  /api/sites/<id>/about  /picture   what their own page says, to fill in the ad (docs/adr/0023)
//   GET  /api/sites  /api/sites/<id>  /api/review    what a signed-in person's pages show
//   POST /api/sites  /api/sites/<id>/card|check|delete  /api/review  /api/review/hold  /api/report  /api/forget    only from our own pages
//   /auth/start  /auth/done  /auth/signout
//   /v1/*  /mcp               programs, with an API key (docs/adr/0021, public/openapi.json)
import { fliskSession } from '../kit/server/flisk-session.js';
import { fromBrowser } from '../kit/server/trace.js';
import { forgetWho, whoCookie } from '../kit/server/who.js';
import { isOldTab } from './old-tab.js';
import { withSecurityHeaders } from './security-headers.js';
import { exchange } from './exchange.js';
import { category, LIMITS, Problem, siteAddress, words, address, sales, cardLink, count, money, amount, email, paidDay } from './rules.js';
import { UA } from './check.js';
import { loadTrends } from './trends.js';
import { COURSE, courseLink, PLACES, SHIP, shipLink } from './places.js';
import { advertiseView, detailView, listView, productsView, reviewView, spendView } from './words.js';
import { api, apiError, isProgram, newKey, saveCard, setPage } from './api.js';
import { mcp } from './mcp.js';

export { Exchange } from './exchange.js';

const DAYS = 7;
const OLD_HOST = 'ads.flisk.si'; // it answers for cards and pictures as before; a person goes on to PUBLIC_ORIGIN (docs/adr/0014)
const auth = fliskSession({ slug: 'ads', days: DAYS });
const ID = '[a-z0-9]{10}';
// The addresses that are pages. A browser gets them from the static files without this Worker; a robot or a check may come here.
const PAGES = new RegExp(`^/(new|rules|data|review|report|affiliates|spend|advertise|developers|sites/${ID})?$`);
let secret; // the same for the whole life of the object, so one request for each start of the Worker

const json = (body, status = 200, headers = {}) => Response.json(body, { status, headers: { 'cache-control': 'no-store', 'x-robots-tag': 'noindex', 'content-security-policy': "default-src 'none'; frame-ancestors 'none'", ...headers } });
const CLOSED = 'Sign-in and your sites are not available right now. Please come back later.';

const cardOf = (origin) => (c) => ({ id: c.id, title: c.title, text: c.text, link: c.link, image: `${origin}/i/${c.image}`, by: c.by, label: c.paid ? 'Sponsored' : 'Partner', topics: c.topics, report: `${origin}/report?card=${c.id}` });
/** The picture and the report link have the address that was asked: Voto and Ranker refuse an ad that points to another one. */
async function placeAnswer(place, origin, call) {
  const own = { id: 'course', title: COURSE.title, text: COURSE.text, link: courseLink('flisk', place), image: origin + COURSE.image, by: 'learn.flisk.si', label: 'From Flisk', topics: [] };
  const ship = { id: SHIP.id, title: SHIP.title, text: SHIP.text, link: shipLink(place), image: origin + SHIP.image, by: 'ship.flisk.si', label: 'From Flisk', topics: [] };
  // Without the object there are no partners' cards, and ours still show. Asked again after a minute.
  const cards = await call('cards', { place }).catch((e) => { console.error('no ads', e?.message); return null; });
  // A site picks one of `cards` at random. Ship is one of them, and with no partner the course takes the other share.
  const partners = (cards ?? []).map(cardOf(origin));
  return Response.json({ place, cards: [ship, ...(partners.length ? partners : [own])].slice(0, 20), own }, { headers: { 'access-control-allow-origin': '*', 'cache-control': `public, max-age=${cards ? 3600 : 60}` } });
}

async function image(id, call) {
  const p = await call('picture', { id });
  if (!p) return new Response('Not found', { status: 404 });
  // The id is a hash of the picture, so a new picture has a new address.
  return new Response(Uint8Array.from(atob(p.base64), (c) => c.charCodeAt(0)), { headers: { 'content-type': p.type, 'cache-control': 'public, max-age=31536000, immutable', 'cross-origin-resource-policy': 'cross-origin', 'content-security-policy': "default-src 'none'" } });
}

/** Keeps a public answer in Cloudflare's cache, so the object is not asked each time. */
async function cached(request, ctx, make) {
  const cache = globalThis.caches?.default;
  const key = new Request(new URL(request.url).origin + new URL(request.url).pathname);
  const hit = await cache?.match(key);
  if (hit) return hit;
  const res = await make();
  if (cache && res.status === 200) ctx?.waitUntil?.(cache.put(key, res.clone()));
  return res;
}

const PICTURE_BYTES = 5_000_000;
const no = () => json({ error: 'We could not get a picture from that link.' }, 404);

/** The picture an invitation names (docs/adr/0022). The page cannot read it from their host itself, so it comes through here: from the
 *  site's own host only, without redirects, and only a PNG, JPEG or WebP. The page then makes it small, like a picture from a computer. */
async function theirPicture(id, link, owner, env, call) {
  const site = await call('mine', { id, owner });
  if (!site) return no();
  try {
    // Without a link it is the one their own page names, which may be on another host of theirs, such as a CDN (docs/adr/0023).
    const named = link ? null : (await call('about', { id, owner }))?.picture;
    if (!link && !named) return no();
    const url = link ? cardLink(link, site.url) : named;
    const res = await (env.PICTURE_FETCH ?? fetch)(url, { redirect: 'manual', signal: AbortSignal.timeout(10_000), headers: { 'user-agent': UA, accept: 'image/*' } });
    const type = (res.headers.get('content-type') || '').split(';')[0].trim();
    if (res.status !== 200 || !/^image\/(png|jpeg|webp)$/.test(type) || !res.body) { res.body?.cancel?.().catch(() => {}); return no(); }
    const parts = [];
    let size = 0;
    // The length is not taken on their word.
    for await (const part of res.body) {
      size += part.length;
      if (size > PICTURE_BYTES) return no();
      parts.push(part);
    }
    return new Response(new Blob(parts), { headers: { 'content-type': type, 'cache-control': 'no-store', 'content-security-policy': "default-src 'none'" } });
  } catch {
    return no();
  }
}

async function readForm(request) {
  if (Number(request.headers.get('content-length') || 0) > LIMITS.imageBytes + 20_000) throw new Problem('That is too big. The picture can have 100 KB.');
  return request.formData().catch(() => { throw new Problem('The form did not arrive. Please try again.'); });
}

const isReviewer = (env, user) => String(env.REVIEWERS || '').split(',').map((x) => x.trim()).includes(String(user.id));

/** The answer to a form: the page to show next, or null for what is not there (or not this person's). */
async function change(path, request, user, reviewer, call) {
  const form = await readForm(request);
  const text = (name) => { const v = form.get(name); return typeof v === 'string' ? v : ''; };
  const owner = user.id;
  if (path === '/api/sites') {
    const { id } = await call('addSite', { owner, login: user.login, url: siteAddress(text('url')).href, category: category(text('category')), manager: text('manager') === 'yes' });
    return `/sites/${id}`;
  }
  if (path === '/api/key/delete') { await call('removeKey', { owner }); return '/developers?done=unkeyed'; }
  if (path === '/api/forget') { if (text('sure') !== 'yes') throw new Problem('Tick the box first.'); await call('forget', { owner }); return '/?done=forgotten'; }
  if (path === '/api/report') {
    const done = await call('report', { id: text('site'), by: owner, reason: words(text('reason'), LIMITS.reason, 'What is wrong') });
    return done && '/?done=reported';
  }
  if (['/api/review', '/api/review/hold', '/api/review/seen', '/api/review/paid', '/api/review/decline'].includes(path)) {
    if (!reviewer) return null;
    if (path === '/api/review/decline') return (await call('decline', { id: text('site') })) && '/review';
    if (path === '/api/review/paid') return (await call('setPaid', { id: text('site'), until: text('until') ? paidDay(text('until')) : null })) && '/review';
    if (path === '/api/review/seen') { await call('seen', { id: text('site'), page: text('page'), there: text('answer') === 'yes' }); return '/review'; }
    if (path === '/api/review/hold') await call('hold', { id: text('site'), reason: text('reason') ? words(text('reason'), LIMITS.reason, 'The reason') : null });
    else await call('decide', { card: Number(text('card')), yes: text('answer') === 'yes', reason: text('reason') ? words(text('reason'), LIMITS.reason, 'The reason') : '', by: user.login, category: category(text('category')) });
    return '/review';
  }
  if (path === '/api/products' || path.startsWith('/api/products/')) return changeProduct(path, owner, text, call);
  if (path === '/api/spend' || path.startsWith('/api/spend/')) return changeBuy(path, owner, text, call);
  const m = new RegExp(`^/api/sites/(${ID})/(card|check|delete|offer|withdraw)$`).exec(path);
  if (!m) return null;
  const [, id, what] = m;
  if (what === 'offer') return (await call('offer', { id, owner, amount: amount(text('amount')), email: email(text('email')) })) && '/advertise?done=offered';
  if (what === 'withdraw') return (await call('withdraw', { id, owner })) && '/advertise?done=withdrawn';
  if (what === 'check') {
    if (form.has('page')) {
      const site = await call('mine', { id, owner });
      if (!site) return null;
      if (site.manager) await setPage(call, site, owner, text('page'));
    }
    const found = await call('check', { id, owner });
    return found && `/sites/${id}?done=${found.ok ? 'found' : found.asked ? 'asked' : 'missing'}`;
  }
  if (what === 'delete') { if (text('sure') !== 'yes') throw new Problem('Tick the box first.'); return (await call('remove', { id, owner })) && '/?done=deleted'; }
  const site = await call('mine', { id, owner });
  if (!site) return null;
  const file = form.get('image');
  const bytes = file && typeof file !== 'string' && file.size ? new Uint8Array(await file.arrayBuffer()) : null;
  await saveCard(call, site, owner, { title: text('title'), text: text('text'), link: text('link'), bytes, topics: form.getAll('topic').filter((v) => typeof v === 'string') });
  return `/sites/${id}?done=saved`;
}

/** The forms of the Affiliates page (docs/adr/0015). */
async function changeProduct(path, owner, text, call) {
  const fields = () => ({ name: words(text('name'), LIMITS.product, 'The name'), url: address(text('url'), 'The address').href, reward: words(text('reward'), LIMITS.reward, 'The reward') });
  const done = (ok, what) => (ok ? `/affiliates?done=${what}` : null);
  if (path === '/api/products') return done(await call('addProduct', { owner, ...fields() }), 'added');
  const m = new RegExp(`^/api/products/(${ID})(?:/(delete|codes)(?:/(${ID})/(sales|delete))?)?$`).exec(path);
  if (!m) return null;
  const [, id, what, code, act] = m;
  if (!what) return done(await call('editProduct', { id, owner, ...fields() }), 'saved');
  if (what === 'delete') {
    if (code) return null;
    if (text('sure') !== 'yes') throw new Problem('Tick the box first.');
    return done(await call('removeProduct', { id, owner }), 'removed');
  }
  if (!code) return done(await call('addCode', { id, owner, code: words(text('code'), LIMITS.code, 'The code'), label: words(text('label'), LIMITS.label, 'The label') }), 'code');
  if (act === 'sales') return done(await call('setSales', { id, owner, code, sales: sales(text('sales')) }), 'saved');
  return done(await call('removeCode', { id, owner, code }), 'uncoded');
}

/** The forms of "Ads you paid for" (docs/adr/0023). */
async function changeBuy(path, owner, text, call) {
  const fields = () => ({ place: words(text('place'), LIMITS.place, 'Where you paid'), cost: money(text('cost')), visitors: count(text('visitors'), 'the visitors'), sales: count(text('sales'), 'the sales') });
  if (path === '/api/spend') return (await call('addBuy', { owner, ...fields() })) && '/spend?done=noted';
  const m = new RegExp(`^/api/spend/(${ID})(/delete)?$`).exec(path);
  if (!m) return null;
  if (m[2]) return (await call('removeBuy', { id: m[1], owner })) && '/spend?done=unnoted';
  return (await call('editBuy', { id: m[1], owner, ...fields() })) && '/spend?done=saved';
}

/** What a signed-in person's page asks for, or null. */
async function look(path, user, reviewer, env, call) {
  // One request answers the Cards page and the whole menu: `menu` is what stands next to its other rows.
  if (path === '/api/sites') {
    const sites = listView(await call('sitesOf', { owner: user.id }));
    return { ...sites, menu: { products: (await call('productsOf', { owner: user.id })).length, ...(reviewer && { waiting: (await call('waiting')).length + (await call('unseen')).length + (await call('offers')).filter((o) => !o.paid).length }) } };
  }
  if (path === '/api/key') return call('keyOf', { owner: user.id });
  if (path === '/api/review') return reviewer ? reviewView(await call('waiting'), await call('running'), await call('makers'), await call('unseen'), await call('offers')) : null;
  if (path === '/api/spend') return spendView(await call('buysOf', { owner: user.id }));
  if (path === '/api/advertise') return advertiseView(await call('sitesOf', { owner: user.id }));
  if (path === '/api/products') return productsView(await call('productsOf', { owner: user.id }));
  const m = new RegExp(`^/api/sites/(${ID})$`).exec(path);
  if (!m) return null;
  const s = await call('mine', { id: m[1], owner: user.id });
  return s && detailView(s, await loadTrends(env.TRENDS_FETCH));
}

/** A page that asks for itself past the static files: a robot, a check, or an address that is no page. */
async function pageFile(request, env, url) {
  // The app takes "/rules/" for "/rules"; one address stays.
  const bare = url.pathname.replace(/(?<=.)\/$/, '');
  if (bare !== url.pathname && PAGES.test(bare)) return new Response(null, { status: 301, headers: { location: bare + url.search } });
  if (!PAGES.test(url.pathname)) {
    const none = await env.ASSETS.fetch(new Request(url.origin + '/404', request));
    return new Response(none.body, { status: 404, headers: none.headers });
  }
  // Every page is the one file, asked for by its own address so that nothing depends on a fallback.
  const res = await env.ASSETS.fetch(new Request(url.origin + '/', request));
  if (res.status !== 200) return res;
  // One file serves every page, so each gets its own canonical link here.
  const headers = new Headers(res.headers);
  headers.delete('content-length');
  headers.delete('etag');
  const html = (await res.text()).replace('</head>', `<link rel="canonical" href="${env.PUBLIC_ORIGIN}${url.pathname}">\n</head>`);
  return new Response(html, { status: 200, headers });
}

export async function handle(request, env, ctx) {
  const url = new URL(request.url);
  const path = url.pathname;
  const call = exchange(env);
  const get = request.method === 'GET' || request.method === 'HEAD';
  if (!get && request.method !== 'POST' && !isProgram(path)) return new Response('Method not allowed', { status: 405, headers: { allow: 'GET, HEAD, POST' } });

  if (get) {
    if (path === '/healthz') return new Response('ok');
    // The server sends a page on, because an ad blocker stops the scripts that could do it at the old address. The start is fixed.
    if (url.hostname === OLD_HOST && PAGES.test(path)) return new Response(null, { status: 301, headers: { location: env.PUBLIC_ORIGIN + path + url.search, 'cache-control': 'no-store' } });
    const place = path.startsWith('/api/place/') ? path.slice(11) : null;
    if (place !== null) return Object.hasOwn(PLACES, place) ? cached(request, ctx, () => placeAnswer(place, url.origin, call)) : Response.json({ error: 'No such place.' }, { status: 404 });
    if (path === '/api/todo') return cached(request, ctx, async () => Response.json(await call('todo'), { headers: { 'cache-control': 'public, max-age=300' } }));
    const img = /^\/i\/([a-f0-9]{32})$/.exec(path);
    if (img) return cached(request, ctx, () => image(img[1], call));
    if (!path.startsWith('/api/') && !path.startsWith('/auth/') && !isProgram(path)) return pageFile(request, env, url);
  }

  // Programs (docs/adr/0021). A key in a header and no cookie, so there is nothing another site could use from a browser.
  if (isProgram(path)) {
    if (url.hostname === OLD_HOST) return apiError(404, 'not_found', `The API is at ${env.PUBLIC_ORIGIN}.`);
    return path === '/mcp' ? mcp(request, env, call) : api(request, env, call, ctx, cached);
  }

  if (url.hostname === OLD_HOST) {
    if (get && path.startsWith('/auth/')) return new Response(null, { status: 302, headers: { location: env.PUBLIC_ORIGIN + path + url.search, 'cache-control': 'no-store' } });
    return json({ error: `Flisk Partners has moved to ${new URL(env.PUBLIC_ORIGIN).host}. Open your page there.` }, 410);
  }
  if (!get && !auth.fromOurPages(request, env)) return json({ error: 'This request did not come from partners.flisk.si.' }, 403);

  // The object can be closed for hours: all objects of the account share one daily limit, and on 2026-12-26 another site used it up.
  // The pages are files, so they still open; what is one person's own says that it is not there.
  try { secret ??= await call('secret'); } catch (e) {
    console.error('no sign-in', e?.message);
    return json({ error: CLOSED }, 503);
  }
  const site = { ...env, SESSION_SECRET: secret };
  const who = (user, days = DAYS) => whoCookie(site, 'ads', user, { days, marks: isReviewer(env, user) ? ['reviewer'] : [] });

  if (path === '/auth/start' && get) {
    // A session from before the page could read who is signed in (docs/adr/0012) goes on without a trip to GitHub.
    const now = url.searchParams.has('switch') || url.searchParams.has('as') ? null : await auth.read(request, site);
    if (!now) return auth.start(request, site);
    const next = url.searchParams.get('next') || '/';
    // Both cookies end when this sign-in ends, not seven days from now.
    const res = await auth.finish(site, now, next, now.since);
    res.headers.append('set-cookie', who(now, (now.since - Date.now()) / 86_400_000 + DAYS));
    return res;
  }
  if (path === '/auth/done' && get) {
    const { user, next } = await auth.done(request, site);
    if (!user) return auth.failed(site, '/?signin=failed');
    const res = await auth.finish(site, user, next);
    res.headers.append('set-cookie', who(user));
    return res;
  }

  const user = await auth.read(request, site);
  // The page says which account it was opened with: ?as= or the header of the kit's call().
  const header = request.headers.get('x-flisk-account');
  const switched = isOldTab(url, user) || (Boolean(user) && header !== null && header !== String(user.id));
  if (switched) return json({ error: `You switched to another account in another tab, so nothing was changed. You are signed in as ${user.login} now. Reload this page to go on.`, needs: 'reload' }, 409);

  if ((path === '/auth/signout' || path === '/auth/logout') && !get) { // /auth/logout is the old address
    const res = json({ ok: true }, 200, { 'set-cookie': auth.signOut(site) });
    res.headers.append('set-cookie', forgetWho(site, 'ads'));
    return res;
  }
  if (!path.startsWith('/api/')) return json({ error: 'Not found.' }, 404);
  if (!user) {
    const res = json({ error: get ? 'You are signed out. Sign in again.' : 'You are signed out. Sign in again in another tab, then press the button here once more.' }, 401);
    res.headers.append('set-cookie', forgetWho(site, 'ads'));
    return res;
  }
  const reviewer = isReviewer(env, user);
  try {
    // The key is shown in this one answer and never again, so it is not a form that leads to a page.
    if (path === '/api/key' && !get) return json({ key: await newKey(call, user) });
    const picture = new RegExp(`^/api/sites/(${ID})/picture$`).exec(path);
    if (get && picture) return await theirPicture(picture[1], url.searchParams.get('url'), user.id, env, call);
    const about = new RegExp(`^/api/sites/(${ID})/about$`).exec(path);
    if (get && about) { const found = await call('about', { id: about[1], owner: user.id }); return found ? json(found) : json({ error: 'We could not read your page.' }, 404); }
    if (get) {
      const seen = await look(path, user, reviewer, env, call);
      return seen ? json(seen) : json({ error: 'This does not exist.' }, 404);
    }
    const to = await change(path, request, user, reviewer, call);
    return to ? json({ to }) : json({ error: 'This does not exist any more.' }, 404);
  } catch (e) {
    if (!(e instanceof Problem)) throw e;
    return json({ error: e.message }, 400);
  }
}

export default {
  async fetch(request, env, ctx) {
    let res;
    try {
      // A script of a page that failed (flisk-sh/gel ADR 0098).
      res = await fromBrowser(request, env, ctx) ?? await handle(request, env, ctx);
    } catch (e) {
      console.error('request failed', e?.message);
      res = json({ error: 'Something went wrong here. Please try again in a minute.' }, 500);
    }
    const out = withSecurityHeaders(res);
    return request.method === 'HEAD' ? new Response(null, out) : out;
  },
};
