// What a walk through the whole site found on 2026-12-26.
import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { site } from './helpers.js';

test('a no is shown at once, also when our card is not on the page yet', async () => {
  const s = site();
  const id = await s.addSite(2);
  await s.send(`/api/sites/${id}/card`, { as: 2, form: s.card() });
  await s.yes({ answer: 'no', reason: 'The picture is blurry.' });
  expect((await s.page(id)).stateText).toBe('Not accepted');
  expect((await s.page(id)).says).toContain('The picture is blurry.');
  await s.send(`/api/sites/${id}/card`, { as: 2, form: s.card() });
  expect((await s.page(id)).stateText).toBe('Put our card on your page');
});
test('the reason for a no is in no form, so Enter in it never says yes', () => {
  // The browser test presses Enter there. Here: the review page has no form and no submit button, and nothing happens on Enter.
  const review = readFileSync(new URL('../src/pages/Review.tsx', import.meta.url), 'utf8');
  expect(review).not.toMatch(/type="submit"|onEnter|FormLayout/);
});
test('a card on hold runs again with a yes to its next version, and its reports are settled', async () => {
  const s = site();
  const id = await s.live();
  for (const as of [5, 6, 7]) await s.send('/api/report', { as, form: { site: id, reason: 'Bad' } });
  expect(await s.place()).toHaveLength(0);
  expect((await s.page(id)).says).toContain('We stopped your card');
  await s.send(`/api/sites/${id}/card`, { as: 2, form: s.card({ title: 'Better' }) });
  expect((await s.get('/api/review', 1)).waiting[0].held).toContain('Three people');
  await s.yes({ answer: 'no', reason: 'Still bad.' });
  expect(await s.place()).toHaveLength(0);
  await s.send(`/api/sites/${id}/card`, { as: 2, form: s.card({ title: 'Best' }) });
  await s.yes();
  expect((await s.place()).map((c) => c.title)).toEqual(['Best']);
  expect(s.object.store.todo().reported).toBe(0);
});
test('with and without www is one site', async () => {
  const s = site();
  const id = await s.addSite(2, 'https://www.game.example.com/');
  expect((await s.send('/api/sites', { as: 2, form: { url: 'game.example.com', category: 'games' } })).status).toBe(400);
  expect((await s.send(`/api/sites/${id}/card`, { as: 2, form: s.card({ link: 'game.example.com/play' }) })).status).toBe(200);
  expect((await s.send(`/api/sites/${id}/card`, { as: 2, form: s.card({ link: 'https://evil.example.com/' }) })).status).toBe(400);
});
