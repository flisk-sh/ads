// The pages send a form without leaving, so that nothing a person typed is lost: the answer is where to go, or what is wrong.
import { expect, test } from 'bun:test';
import { site } from './helpers.js';

test('a form gets an address to go to, or the reason why not', async () => {
  const s = site();
  const added = await (await s.send('/api/sites', { as: 2, form: { url: 'https://shop-octo.app.flisk.si/', category: 'games' } })).json();
  expect(added.to).toMatch(/^\/sites\/[a-z0-9]{10}$/);
  const bad = await s.send(`/api${added.to}/card`, { as: 2, form: s.card() }); // its link goes to game.example.com
  expect(bad.status).toBe(400);
  expect((await bad.json()).error).toContain('The link must go to shop-octo.app.flisk.si');
  expect(await (await s.send(`/api${added.to}/check`, { as: 2, form: {} })).json()).toEqual({ to: `${added.to}?done=missing` });
});
test('signed out, or somebody else\'s site: a reason and not a page', async () => {
  const s = site();
  const id = await s.addSite(2);
  const out = await s.send(`/api/sites/${id}/check`, { form: {} });
  expect([out.status, (await out.json()).error]).toEqual([401, expect.stringContaining('signed out')]);
  expect((await s.send(`/api/sites/${id}/check`, { as: 3, form: {} })).status).toBe(404);
  expect((await s.send(`/api/sites/${id}/check`, { as: 2, origin: 'https://evil.example', form: {} })).status).toBe(403);
});
