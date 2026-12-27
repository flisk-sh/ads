// Two sites on one domain, such as two projects on github.io, must not look the same to their owner.
import { expect, test } from 'bun:test';
import { site } from './helpers.js';

test('a site is named by its whole address, and the card by its domain', async () => {
  const s = site();
  const one = await s.addSite(2, 'https://me.github.io/one/');
  await s.addSite(2, 'https://me.github.io/two/');
  expect((await s.get('/api/sites', 2)).sites.map((x) => x.name)).toEqual(['me.github.io/one', 'me.github.io/two']);
  await s.send(`/api/sites/${one}/card`, { as: 2, form: s.card({ link: 'https://me.github.io/one/' }) });
  const page = await s.page(one);
  expect(page.name).toBe('me.github.io/one');
  expect(page.card.by).toBe('me.github.io');
});
