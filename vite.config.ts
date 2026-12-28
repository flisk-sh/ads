// `bun run dev`: the pages, with the real Worker beside them and an exchange in memory. Sign in with the button; you are "dev", who may
// review. Check passes: every partner's page is a pretend page with the newest card of ours on it. LIVE=1 opens real pages.
import { mergeConfig } from 'vite';
import { portalVite } from './kit/vite.ts';
import { traceScript } from './scripts/trace-script.ts';
import worker from './worker/index.js';

const memory = async () => {
  // By its address, so that a build, which Node runs, does not read bun:sqlite in it.
  const { memoryExchange } = await import(/* @vite-ignore */ new URL('./scripts/memory.mjs', import.meta.url).href) as typeof import('./scripts/memory.mjs');
  let newest = '';
  const pretend = async () => new Response(`<a href="https://learn.flisk.si/courses/node-react?utm_campaign=${newest}">x</a>`, { headers: { 'content-type': 'text/html' } });
  const made = (memoryExchange as (options: object) => ReturnType<typeof memoryExchange>)({ fetch: process.env.LIVE ? undefined : pretend });
  return { binding: made.binding, note: () => { newest = String(made.object.store.one('SELECT code FROM site ORDER BY created DESC LIMIT 1')?.code ?? ''); } };
};
// Made-up numbers with SAMPLE_TRENDS=1, to see the picker with data. No Trends file is read from the internet here.
const sample = () => Response.json([{ day: '2026-01-01', people: { 'play-driving-racing': 9, 'play-driving-flying': 11 } }, { day: new Date().toISOString().slice(0, 10), people: { 'play-driving-racing': 12, 'play-puzzle-merge': 8, 'play-driving-flying': 6, 'about-sea': 5, 'watch-space-moon': 24 } }]);

let exchange: ReturnType<typeof memory> | undefined;
const handle = async (req: Request, env: never) => {
  const { binding, note } = await (exchange ??= memory());
  note();
  return worker.fetch(req, { ...(env as object), EXCHANGE: binding, REVIEWERS: '1', TRENDS_FETCH: process.env.SAMPLE_TRENDS ? sample : async () => new Response('', { status: 404 }) }, {});
};

export default mergeConfig(portalVite({ handle, paths: /^\/(i|v1)(\/|$)|^\/mcp$/ }), { plugins: [traceScript()] });
