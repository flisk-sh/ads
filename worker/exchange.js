// The Durable Object: the Store, a door for the Worker, and the daily look at every partner's page.
import { Store } from './store.js';
import { Problem } from './rules.js';
import { checkPage } from './check.js';
import { readAbout } from './about.js';

const DAY = 24 * 3600_000;
// The free plan allows 50 outgoing requests in one run, and one look can need 4 of them (three redirects).
const IN_ONE_RUN = 12;
const METHODS = new Set(['secret', 'addSite', 'mine', 'sitesOf', 'saveCard', 'waiting', 'todo', 'running', 'decide', 'hold', 'report', 'cards', 'picture', 'remove', 'forget',
  'addProduct', 'productsOf', 'editProduct', 'removeProduct', 'addCode', 'setSales', 'removeCode', 'makers',
  'offer', 'withdraw', 'offers', 'setPaid', 'decline', 'buysOf', 'addBuy', 'editBuy', 'removeBuy',
  'makeKey', 'keyOf', 'removeKey', 'useKey',
  'setPage', 'unseen']);

export class Exchange {
  constructor(state, env, deps = {}) {
    this.storage = state.storage;
    this.fetch_ = deps.fetch ?? ((...a) => fetch(...a));
    this.now = deps.now ?? Date.now;
    this.store = new Store((q, ...v) => state.storage.sql.exec(q, ...v).toArray(), this.now);
  }

  async fetch(request) {
    const { method, args } = await request.json();
    const here = method === 'check' || method === 'seen' || method === 'about';
    if (!here && !METHODS.has(method)) return Response.json({ problem: 'No such call.' }, { status: 400 });
    try {
      return Response.json({ value: await (here ? this[method](args) : this.store[method](args ?? {})) });
    } catch (e) {
      if (e instanceof Problem) return Response.json({ problem: e.message, status: e.status, retryAfter: e.retryAfter });
      throw e;
    }
  }

  /** The partner pressed Check. It runs here and not in the Worker, which has 10 ms of computing time on the free plan. */
  async check({ id, owner }) {
    const site = this.store.mayCheck({ id, owner });
    if (!site) return null;
    // Without a page of its own, the site's address is the page that shows our ad.
    const page = site.page ?? site.url;
    if (site.manager && !site.page) this.store.setPage({ id, owner, page });
    let found = await checkPage(page, site.code, this.fetch_);
    // An ad manager often draws with scripts, which we do not run. Then a person looks (docs/adr/0022).
    // A person can open what our program cannot: a page drawn by scripts, or one that turns programs away.
    // Only a site that unseen() lists: a page our program proved before keeps its own error.
    const asked = Boolean(site.manager && !found.ok && (!site.proved || site.misses || site.confirmed));
    if (asked) found = { ok: false, note: 'Our program could not see our ad on that page, so a person at Flisk will open it. There is nothing else for you to do.' };
    const counted = this.store.looked({ id, ok: found.ok, note: found.note, asked: true });
    if (counted.ok) await this.wake();
    return { ...counted, asked: asked && !counted.ok };
  }

  /** What the partner's own page says, to fill in the ad. Read here for the same reason as check(). */
  async about({ id, owner }) {
    const site = this.store.mine({ id, owner });
    return site ? readAbout(site.url, this.fetch_) : null;
  }

  /** The owner's look at a page. An ad it proves is looked at daily from then on. */
  async seen(args) {
    this.store.seen(args);
    await this.wake();
    return { ok: true };
  }

  async wake() {
    const { next } = this.store.due({ limit: 0 });
    if (next != null) await this.storage.setAlarm(Math.max(next + DAY, this.now() + 60_000));
  }

  async alarm() {
    const { sites } = this.store.due({ limit: IN_ONE_RUN });
    await Promise.all(sites.map(async (s) => this.store.looked({ id: s.id, ...(await checkPage(s.url, s.code, this.fetch_)) })));
    await this.wake();
  }
}

// What only reads, or gives the same when asked twice. A change is never sent again: it may have arrived the first time.
const AGAIN = new Set(['secret', 'mine', 'sitesOf', 'waiting', 'todo', 'running', 'cards', 'picture', 'productsOf', 'makers', 'keyOf', 'unseen', 'offers', 'buysOf', 'about']);
const WAITS = [100, 400]; // ms before the second and the third try

/** The Worker's side of the door. */
export const exchange = (env) => async (method, args) => {
  const body = JSON.stringify({ method, args });
  // A stub that has thrown stays broken, so each try gets a new one.
  const ask = async () => (await env.EXCHANGE.get(env.EXCHANGE.idFromName('main')).fetch('https://exchange/', { method: 'POST', body })).json();
  for (let i = 0; ; i++) {
    let answer;
    try {
      answer = await ask();
    } catch (e) {
      // Each deploy restarts the object, and a call that was with it fails. Cloudflare does not send that one again by itself.
      if (!AGAIN.has(method) || e?.overloaded || i >= WAITS.length) throw e;
      console.warn('asked again', method, e?.message);
      await new Promise((done) => setTimeout(done, WAITS[i]));
      continue;
    }
    if (answer.problem) throw new Problem(answer.problem, answer.status, answer.retryAfter);
    return answer.value;
  }
};
