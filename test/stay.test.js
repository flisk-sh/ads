// app.js sends the forms itself and asks for JSON, so the page stays and nothing a person typed is lost.
import { expect, test } from 'bun:test';
import { site } from './helpers.js';

const accept = 'application/json';
test('a form that app.js sent gets an address to go to, or the reason why not', async () => {
  const s = site();
  const added = await (await s.send('/sites', { as: 2, accept, form: { url: 'https://shop-octo.app.flisk.si/', category: 'games' } })).json();
  expect(added.to).toMatch(/^\/sites\/[a-z0-9]{10}$/);
  const bad = await s.send(`${added.to}/card`, { as: 2, accept, form: s.card() }); // its link goes to game.example.com
  expect(bad.status).toBe(400);
  expect((await bad.json()).error).toContain('The link must go to shop-octo.app.flisk.si');
  expect(await (await s.send(`${added.to}/check`, { as: 2, accept, form: {} })).json()).toEqual({ to: `${added.to}?done=missing` });
});
test('signed out, or somebody else\'s site: a reason and not a page', async () => {
  const s = site();
  const id = await s.addSite(2);
  const out = await s.send(`/sites/${id}/check`, { accept, form: {} });
  expect([out.status, (await out.json()).error]).toEqual([401, expect.stringContaining('signed out')]);
  expect((await s.send(`/sites/${id}/check`, { as: 3, accept, form: {} })).status).toBe(404);
  expect((await s.send(`/sites/${id}/check`, { as: 2, accept, origin: 'https://evil.example', form: {} })).status).toBe(403);
});
