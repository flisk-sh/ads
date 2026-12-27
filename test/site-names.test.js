// Two sites on one domain, such as two projects on github.io, must not look the same to their owner.
import { expect, test } from 'bun:test';
import { site } from './helpers.js';

test('a site is named by its whole address, and the card by its domain', async () => {
  const s = site();
  const one = await s.addSite(2, 'https://me.github.io/one/');
  await s.addSite(2, 'https://me.github.io/two/');
  const list = await (await s.send('/', { as: 2 })).text();
  expect(list).toContain('<small>me.github.io/one</small>');
  expect(list).toContain('<small>me.github.io/two</small>');
  const page = await (await s.send(`/sites/${one}`, { as: 2 })).text();
  expect(page).toContain('<title>me.github.io/one · Flisk Ads</title>');
  expect(page).toContain('Yes, delete me.github.io/one</label>');
  expect(page).toContain('Partner · me.github.io<');
});
