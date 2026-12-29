// A visitor can type as soon as the page opens. One input a page, or the page would jump.
import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';

test('the box for the address of a site has the cursor when the page opens', () => {
  expect(readFileSync(new URL('../src/pages/NewCard.tsx', import.meta.url), 'utf8')).toMatch(/<AddSite hasAutoFocus \/>/);
});
