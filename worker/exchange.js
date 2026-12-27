// The Durable Object: the Store, a door for the Worker, and the daily look at every partner's page.
import { Store } from './store.js';
import { Problem } from './rules.js';
import { checkPage } from './check.js';

const DAY = 24 * 3600_000;
// The free plan allows 50 outgoing requests in one run, and one look can need 4 of them (three redirects).
const IN_ONE_RUN = 12;
const METHODS = new Set(['secret', 'addSite', 'mine', 'sitesOf', 'saveCard', 'waiting', 'todo', 'running', 'decide', 'hold', 'report', 'cards', 'picture', 'remove', 'forget']);

export class Exchange {
  constructor(state, env, deps = {}) {
    this.storage = state.storage;
    this.fetch_ = deps.fetch ?? ((...a) => fetch(...a));
    this.now = deps.now ?? Date.now;
    this.store = new Store((q, ...v) => state.storage.sql.exec(q, ...v).toArray(), this.now);
  }

  async fetch(request) {
    const { method, args } = await request.json();
    if (method !== 'check' && !METHODS.has(method)) return Response.json({ problem: 'No such call.' }, { status: 400 });
    try {
      return Response.json({ value: await (method === 'check' ? this.check(args) : this.store[method](args ?? {})) });
    } catch (e) {
      if (e instanceof Problem) return Response.json({ problem: e.message });
      throw e;
    }
  }

  /** The partner pressed Check. It runs here and not in the Worker, which has 10 ms of computing time on the free plan. */
  async check({ id, owner }) {
    const site = this.store.mayCheck({ id, owner });
    if (!site) return null;
    const found = await checkPage(site.url, site.code, this.fetch_);
    this.store.looked({ id, ...found, asked: true });
    if (found.ok) await this.wake();
    return found;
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

/** The Worker's side of the door. */
export const exchange = (env) => async (method, args) => {
  const res = await env.EXCHANGE.get(env.EXCHANGE.idFromName('main')).fetch('https://exchange/', { method: 'POST', body: JSON.stringify({ method, args }) });
  const { value, problem } = await res.json();
  if (problem) throw new Problem(problem);
  return value;
};
