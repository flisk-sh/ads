// A deploy restarts the Durable Object. A page that is opened in that second must not answer 500.
import { expect, it } from 'bun:test';
import { exchange } from '../worker/exchange.js';
import { site } from './helpers.js';

const restarted = (more) => Object.assign(new Error('Durable Object reset because its code was updated.'), more);
/** The object fails the first `times` calls of `method`, then it is back. A stub that has failed stays broken, like Cloudflare's. */
function restarting(binding, method, times, more) {
  const seen = [];
  const get = () => {
    let broken;
    const stub = binding.get();
    return { fetch: async (url, init) => {
      if (broken) throw broken;
      if (JSON.parse(init.body).method === method && seen.push(method) <= times) throw broken = restarted(more);
      return stub.fetch(url, init);
    } };
  };
  return { seen, EXCHANGE: { idFromName: (n) => n, get } };
}

it('the pages of a signed-in person open while the object restarts', async () => {
  const s = site();
  const id = await s.addSite(2);
  for (const [path, method, as] of [['/api/sites', 'sitesOf', 2], [`/api/sites/${id}`, 'mine', 2], ['/api/review', 'waiting', 1], ['/api/review', 'running', 1]]) {
    const { EXCHANGE, seen } = restarting(s.binding, method, 1);
    expect((await s.send(path, { as, env: { EXCHANGE } })).status).toBe(200);
    expect(seen).toHaveLength(2);
  }
});
it('a change is sent once, because it may have arrived', async () => {
  const s = site();
  const { EXCHANGE, seen } = restarting(s.binding, 'addSite', 1);
  const res = await s.send('/api/sites', { as: 2, form: { url: 'https://game.example.com/', category: 'games' }, env: { EXCHANGE } });
  expect(res.status).toBe(500);
  expect(seen).toHaveLength(1);
});
it('it gives up after three tries, and at once when the object has too much to do', async () => {
  const s = site();
  const down = restarting(s.binding, 'todo', 9);
  await expect(exchange(down)('todo')).rejects.toThrow('code was updated');
  expect(down.seen).toHaveLength(3);
  const busy = restarting(s.binding, 'todo', 9, { overloaded: true });
  await expect(exchange(busy)('todo')).rejects.toThrow();
  expect(busy.seen).toHaveLength(1);
});
