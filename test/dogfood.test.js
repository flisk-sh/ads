// What a walk through the whole site found on 2026-12-26.
import { expect, test } from 'bun:test';
import { site } from './helpers.js';

const page = async (s, id, as = 2) => (await s.send(`/sites/${id}`, { as })).text();

test('a no is shown at once, also when our card is not on the page yet', async () => {
  const s = site();
  const id = await s.addSite(2);
  await s.send(`/sites/${id}/card`, { as: 2, form: s.card() });
  await s.yes({ answer: 'no', reason: 'The picture is blurry.' });
  expect(await page(s, id)).toContain('Not accepted');
  expect(await page(s, id)).toContain('The picture is blurry.');
  await s.send(`/sites/${id}/card`, { as: 2, form: s.card() });
  expect(await page(s, id)).toContain('Put our card on your page');
});
test('Enter in the reason for a no presses a button that is switched off, not Yes', async () => {
  const s = site();
  const id = await s.addSite(2);
  await s.send(`/sites/${id}/card`, { as: 2, form: s.card() });
  const form = (await (await s.send('/review', { as: 1 })).text()).split('action="/review?as=1">')[1];
  expect(form.indexOf('<button disabled hidden>')).toBe(0);
});
test('a card on hold runs again with a yes to its next version, and its reports are settled', async () => {
  const s = site();
  const id = await s.live();
  for (const as of [5, 6, 7]) await s.send('/report', { as, form: { site: id, reason: 'Bad' } });
  expect(await s.place()).toHaveLength(0);
  expect(await page(s, id)).toContain('We stopped your card');
  await s.send(`/sites/${id}/card`, { as: 2, form: s.card({ title: 'Better' }) });
  expect(await (await s.send('/review', { as: 1 })).text()).toContain('A yes lets the card run again');
  await s.yes({ answer: 'no', reason: 'Still bad.' });
  expect(await s.place()).toHaveLength(0);
  await s.send(`/sites/${id}/card`, { as: 2, form: s.card({ title: 'Best' }) });
  await s.yes();
  expect((await s.place()).map((c) => c.title)).toEqual(['Best']);
  expect(s.object.store.todo().reported).toBe(0);
});
test('with and without www is one site', async () => {
  const s = site();
  const id = await s.addSite(2, 'https://www.game.example.com/');
  expect((await s.send('/sites', { as: 2, form: { url: 'game.example.com', category: 'games' } })).status).toBe(400);
  expect((await s.send(`/sites/${id}/card`, { as: 2, form: s.card({ link: 'game.example.com/play' }) })).status).toBe(303);
  expect((await s.send(`/sites/${id}/card`, { as: 2, form: s.card({ link: 'https://evil.example.com/' }) })).status).toBe(400);
});
