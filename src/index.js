// ads.flisk.si: an ad exchange. Partners show our card, we show theirs (docs/adr/0004).
//   GET  /api/place/<place>   the cards for a place on a Flisk site; the same answer for everybody
//   GET  /api/todo             how many cards and reports wait for the owner, as two numbers
//   GET  /i/<id>              a partner's picture
//   GET  /  /new  /rules  /privacy  /sites/<id>  /review  /report?card=<id>    pages
//   POST /sites  /sites/<id>/card|check|delete  /review  /review/hold  /report  /forget    forms, only from our own pages
import { forAccount, isOldTab } from './old-tab.js';
import { fliskSession } from './flisk-session.js';
import { withSecurityHeaders } from './security-headers.js';
import { exchange } from './exchange.js';
import { cardLink, category, keywords, LIMITS, picture, Problem, siteAddress, words } from './rules.js';
import { loadTrends } from './trends.js';
import { COURSE, courseLink, PLACES } from './places.js';
import * as page from './page.js';

export { Exchange } from './exchange.js';

const auth = fliskSession({ slug: 'ads', days: 7 });
const ID = '[a-z0-9]{10}';
const CSP = "default-src 'none'; script-src 'self' https://flisk.si https://flisk.sh; style-src 'self' 'unsafe-inline' https://flisk.si; font-src 'self' https://raw.githubusercontent.com https://flisk.si; img-src 'self' blob: data: https://flisk.si; connect-src 'self' https://analytics.flisk.si https://flisk.sh https://flisk.si; form-action 'self'; frame-ancestors 'self' https://analytics.flisk.si; base-uri 'none'";
const html = (body, status = 200) => new Response(body, { status, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'content-security-policy': CSP } });
const go = (to) => new Response(null, { status: 303, headers: { location: to, 'cache-control': 'no-store' } });

const OPEN = new Set(['/', '/rules', '/privacy']);
let secret; // the same for the whole life of the object, so one request for each start of the Worker

const cardOf = (origin) => (c) => ({ id: c.id, title: c.title, text: c.text, link: c.link, image: `${origin}/i/${c.image}`, by: c.by, label: 'Partner', topics: c.topics, report: `${origin}/report?card=${c.id}` });
async function placeAnswer(place, env, call) {
  const origin = env.PUBLIC_ORIGIN;
  const own = { id: 'course', title: COURSE.title, text: COURSE.text, link: courseLink('flisk', place), image: origin + COURSE.image, by: 'learn.flisk.si', label: 'From Flisk' };
  // Without the object there are no partners' cards, and our own still shows. Asked again after a minute.
  const cards = await call('cards', { place }).catch((e) => { console.error('no cards', e?.message); return null; });
  return Response.json({ place, cards: (cards ?? []).map(cardOf(origin)), own }, { headers: { 'access-control-allow-origin': '*', 'cache-control': `public, max-age=${cards ? 3600 : 60}` } });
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

const base64 = (b) => { let s = ''; for (const x of b) s += String.fromCharCode(x); return btoa(s); };

async function readForm(request) {
  if (Number(request.headers.get('content-length') || 0) > LIMITS.imageBytes + 20_000) throw new Problem('That is too big. The picture can have 100 KB.');
  return request.formData().catch(() => { throw new Problem('The form did not arrive. Please try again.'); });
}

async function change(path, request, user, reviewer, call) {
  const form = await readForm(request);
  const text = (name) => { const v = form.get(name); return typeof v === 'string' ? v : ''; };
  const owner = user.id;
  if (path === '/sites') {
    const { id } = await call('addSite', { owner, login: user.login, url: siteAddress(text('url')).href, category: category(text('category')) });
    return go(`/sites/${id}`);
  }
  if (path === '/forget') { if (text('sure') !== 'yes') throw new Problem('Tick the box first.'); await call('forget', { owner }); return go('/?done=forgotten'); }
  if (path === '/report') {
    const done = await call('report', { id: text('site'), by: owner, reason: words(text('reason'), LIMITS.reason, 'What is wrong') });
    return done && go('/?done=reported');
  }
  if (path === '/review' || path === '/review/hold') {
    if (!reviewer) return null;
    if (path === '/review/hold') await call('hold', { id: text('site'), reason: text('reason') ? words(text('reason'), LIMITS.reason, 'The reason') : null });
    else await call('decide', { card: Number(text('card')), yes: text('answer') === 'yes', reason: text('reason') ? words(text('reason'), LIMITS.reason, 'The reason') : '', by: user.login, category: category(text('category')) });
    return go('/review');
  }
  const m = new RegExp(`^/sites/(${ID})/(card|check|delete)$`).exec(path);
  if (!m) return null;
  const [, id, what] = m;
  if (what === 'check') { const found = await call('check', { id, owner }); return found && go(`/sites/${id}?done=${found.ok ? 'found' : 'missing'}`); }
  if (what === 'delete') { if (text('sure') !== 'yes') throw new Problem('Tick the box first.'); return (await call('remove', { id, owner })) && go('/?done=deleted'); }
  const site = await call('mine', { id, owner });
  if (!site) return null;
  const file = form.get('image');
  let sent = null;
  if (file && typeof file !== 'string' && file.size) { const bytes = new Uint8Array(await file.arrayBuffer()); sent = { type: picture(bytes), base64: base64(bytes) }; }
  await call('saveCard', { id, owner, title: words(text('title'), LIMITS.title, 'The title'), text: words(text('text'), LIMITS.text, 'The text'), link: cardLink(text('link'), site.url), image: sent, topics: keywords(form.getAll('topic').filter((v) => typeof v === 'string'), site.category) });
  return go(`/sites/${id}?done=saved`);
}

const DONE = { saved: 'Saved.', found: 'We found our card on your page.', missing: 'We did not find our card on your page. The reason is below.', deleted: 'The site is deleted.', forgotten: 'Everything about you here is deleted.', reported: 'Thank you. A person will look at it.' };

export async function handle(request, env, ctx) {
  const url = new URL(request.url);
  const path = url.pathname;
  const call = exchange(env);
  const get = request.method === 'GET' || request.method === 'HEAD';
  if (!get && request.method !== 'POST') return new Response('Method not allowed', { status: 405, headers: { allow: 'GET, HEAD, POST' } });

  if (get) {
    if (path === '/healthz') return new Response('ok');
    const place = path.startsWith('/api/place/') ? path.slice(11) : null;
    if (place !== null) return Object.hasOwn(PLACES, place) ? cached(request, ctx, () => placeAnswer(place, env, call)) : Response.json({ error: 'No such place.' }, { status: 404 });
    if (path === '/api/todo') return cached(request, ctx, async () => Response.json(await call('todo'), { headers: { 'cache-control': 'public, max-age=300' } }));
    const img = /^\/i\/([a-f0-9]{32})$/.exec(path);
    if (img) return cached(request, ctx, () => image(img[1], call));
  }

  // The object can be closed for hours: all objects of the account share one daily limit, and on 2026-12-26 another site used it up.
  // A page that is the same for everybody still opens then, as for a visitor who is not signed in.
  let closed = false;
  try { secret ??= await call('secret'); } catch (e) {
    if (!get || !OPEN.has(path)) throw e;
    console.error('no sign-in', e?.message);
    closed = true;
  }
  const site = { ...env, SESSION_SECRET: secret };
  if (path === '/auth/start' && get) return auth.start(request, site);
  if (path === '/auth/done' && get) {
    const { user, next } = await auth.done(request, site);
    return user ? auth.finish(site, user, next) : auth.failed(site, '/?signin=failed');
  }

  const user = closed ? null : await auth.read(request, site);
  const reviewer = !!user && String(env.REVIEWERS || '').split(',').map((x) => x.trim()).includes(String(user.id));
  const forUser = (text) => (user ? forAccount(text, user.id) : text);
  const see = (title, body, extra = {}, status = 200) => html(forUser(page.shell(title, body, { user, reviewer, path, note: Object.hasOwn(DONE, url.searchParams.get('done') ?? '') ? DONE[url.searchParams.get('done')] : '', ...(closed ? { error: 'Sign-in and your sites are not available right now. Please come back later.' } : {}), ...extra })), status);
  const missing = () => see('Not found · Flisk Ads', '<h1>This page does not exist.</h1><p><a href="/">To the start</a></p>', {}, 404);

  if (!get) {
    // app.js sends the form by itself and stays on the page, so that nothing a person typed is lost. It asks for JSON: where to go, or what is wrong.
    const stay = request.headers.get('accept') === 'application/json';
    if (!auth.fromOurPages(request, site)) return new Response('This request did not come from ads.flisk.si.', { status: 403 });
    if (isOldTab(url, user)) {
      const error = `You switched to another account in another tab, so nothing was changed. You are signed in as ${user.login} now. Reload this page to go on.`;
      return stay ? Response.json({ error }, { status: 409 }) : see('You switched account · Flisk Ads', '<p><a href="/">To the start</a></p>', { error, note: '' }, 409);
    }
    if (path === '/auth/out') { const res = go('/'); res.headers.append('set-cookie', auth.signOut(site)); return res; }
    if (!user) return stay ? Response.json({ error: 'You are signed out. Sign in again in another tab, then press the button here once more.' }, { status: 401 }) : go('/auth/start');
    try {
      const res = await change(path, request, user, reviewer, call);
      if (!stay) return res || missing();
      return res ? Response.json({ to: res.headers.get('location') }, { headers: { 'cache-control': 'no-store' } }) : Response.json({ error: 'This does not exist any more.' }, { status: 404 });
    } catch (e) {
      if (!(e instanceof Problem)) throw e;
      if (stay) return Response.json({ error: e.message }, { status: 400 });
      return see('Please check · Flisk Ads', '<p>Go back in your browser and change it. You may have to choose the picture again.</p>', { error: e.message, note: '' }, 400);
    }
  }

  if (path === '/rules') return see('Rules · Flisk Ads', page.rulesPage());
  if (path === '/privacy') return see('Privacy · Flisk Ads', page.privacyPage());
  if (path === '/' && !user) return see('Flisk Ads: show our card, we show yours', page.landing(), url.searchParams.get('signin') === 'failed' ? { error: 'Sign-in did not work. Please try again.' } : {});
  const mine = new RegExp(`^/sites/(${ID})$`).exec(path);
  const report = path === '/report' && new RegExp(`^${ID}$`).exec(url.searchParams.get('card') || '')?.[0];
  if (path !== '/' && path !== '/new' && path !== '/review' && !mine && !report) return missing();
  if (!user) return go(`/auth/start?next=${encodeURIComponent(path + url.search)}`);
  if (path === '/') return see('Cards · Flisk Ads', page.mySites(await call('sitesOf', { owner: user.id })));
  if (path === '/new') return see('New card · Flisk Ads', page.newSite());
  if (report) return see('Report a card · Flisk Ads', page.reportPage(report));
  if (path === '/review') return reviewer ? see('Review · Flisk Ads', page.reviewPage(await call('waiting'), await call('running'))) : missing();
  const s = await call('mine', { id: mine[1], owner: user.id });
  return s ? see(`${page.siteName(s.url)} · Flisk Ads`, page.sitePage(s, await loadTrends(env.TRENDS_FETCH))) : missing();
}

export default {
  async fetch(request, env, ctx) {
    let res;
    try {
      res = await handle(request, env, ctx);
    } catch (e) {
      console.error('request failed', e?.message);
      res = new Response('Something went wrong here. Please try again in a minute.', { status: 500, headers: { 'content-type': 'text/plain; charset=utf-8' } });
    }
    const out = withSecurityHeaders(res);
    return request.method === 'HEAD' ? new Response(null, out) : out;
  },
};
