// http://localhost:8817 with a database in memory. /dev-login?as=<name>&id=<number> signs you in; id 1 may review cards.
import { join } from 'node:path';
import worker from '../src/index.js';
import { fliskSession } from '../src/flisk-session.js';
import { memoryExchange } from './memory.mjs';

const port = Number(process.env.PORT || 8817);
const origin = `http://localhost:${port}`;
const code = () => object.store.one('SELECT code FROM site ORDER BY created DESC LIMIT 1')?.code;
// Every partner's page is a pretend page with our card on it, so that Check passes.
const pretend = async () => new Response(`<a href="https://learn.flisk.si/courses/node-react?utm_campaign=${code()}">x</a>`, { headers: { 'content-type': 'text/html' } });
const { object, binding } = memoryExchange({ fetch: process.env.LIVE ? undefined : pretend });
// No Trends file is read from the internet here. SAMPLE_TRENDS=1 gives made-up numbers, to see how the picker looks with data.
const sample = () => Response.json({ version: 1, updated: new Date().toISOString(), topics: [{ id: 'kind:racing', people: 12, before: 9 }, { id: 'kind:puzzle', people: 8, before: 8 }, { id: 'kind:tower-defence', people: 7, before: 5 }, { id: 'kind:flying', people: 6, before: 11 }, { id: 'about:sea', people: 5, before: null }, { id: 'film:documentary', people: 24, before: 19 }] });
const env = { PUBLIC_ORIGIN: origin, REVIEWERS: '1', LOGIN_PUBLIC_KEY: 'none', EXCHANGE: binding, TRENDS_FETCH: process.env.SAMPLE_TRENDS ? sample : async () => new Response('', { status: 404 }) };
const auth = fliskSession({ slug: 'ads', days: 7 });

Bun.serve({
  port, hostname: '127.0.0.1',
  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname === '/dev-login') return auth.finish({ ...env, SESSION_SECRET: object.store.secret() }, { login: url.searchParams.get('as') || 'ada', id: Number(url.searchParams.get('id') || 1) }, '/');
    if (/^\/[a-z]+\.(css|js|svg|png)$/.test(url.pathname)) { const f = Bun.file(join(import.meta.dir, '../public', url.pathname)); if (await f.exists()) return new Response(f); }
    return worker.fetch(request, env, {});
  },
});
console.log(`${origin}/dev-login?as=ada&id=1`);
