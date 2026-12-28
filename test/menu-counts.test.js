// The menu's numbers come with the cards, in one request. How many cards wait is only for a reviewer.
import { expect, test } from 'bun:test';
import { site } from './helpers.js';

test('the answer with the cards has what the menu says next to its other rows', async () => {
  const s = site();
  const id = await s.addSite(2);
  await s.send(`/api/sites/${id}/card`, { as: 2, form: s.card() });
  await s.send('/api/products', { as: 2, form: { name: 'Course', url: 'https://game.example.com/course', reward: 'A free month' } });
  expect((await s.get('/api/sites', 2)).menu).toEqual({ products: 1 });
  expect((await s.get('/api/sites', 3)).menu).toEqual({ products: 0 });
  expect((await s.get('/api/sites', 1)).menu).toEqual({ products: 0, waiting: (await s.get('/api/review', 1)).waiting.length });
});
