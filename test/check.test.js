import { describe, expect, test } from 'bun:test';
import { checkPage, hasCard } from '../src/check.js';
import { snippet } from '../src/page.js';

const link = 'https://learn.flisk.si/courses/node-react?utm_source=a.com&amp;utm_medium=partner&amp;utm_campaign=x-1';
const page = (body, init = {}) => new Response(body, { ...init, headers: { 'content-type': 'text/html', ...init.headers } });

describe('is our card there?', () => {
  test('the snippet that we hand out is found, with its own code only', () => {
    const html = `<!doctype html><body>${snippet({ url: 'https://a.com/', code: 'x-1' })}</body>`;
    expect(hasCard(html, 'x-1')).toBe(true);
    expect(hasCard(html, 'x-2')).toBe(false);
  });
  test('written another way, still found', () => {
    for (const a of [`<A class=x HREF='${link}'>`, `<a\nhref="${link.replaceAll('&amp;', '&')}">`, `<abbr>x</abbr><a href="/">home</a><p>İİİ</p><a href="${link}">`]) expect(hasCard(a, 'x-1')).toBe(true);
  });
  test('where nobody can see it, not found', () => {
    const a = `<a href="${link}">x</a>`;
    for (const html of [`<!-- ${a} -->`, `<script>"${a}"</script>`, `<template>${a}</template>`, `<noscript>${a}</noscript>`, `<!-- never closed ${a}`,
      `<a hidden href="${link}">`, `<a style="display: none" href="${link}">`, `<a data-href="${link}">`, `<a href="${link.replace('learn.flisk.si', 'learn.flisk.si.evil.com')}">`, `<p>${link}</p>`]) expect(hasCard(html, 'x-1')).toBe(false);
  });
  test('a hostile page of 1 MB takes less than a second', () => {
    for (const part of ['<a ', '<!--', '<script', '<a href="x">', '<a '.padEnd(200, 'href=')]) {
      const t = performance.now();
      hasCard(part.repeat(Math.ceil(1_000_000 / part.length)), 'x-1');
      expect(performance.now() - t).toBeLessThan(1000);
    }
  });
});

describe('opening the page', () => {
  const via = (answers) => { const asked = []; return { asked, fetch: async (u) => { asked.push(u); return answers.shift() ?? page('') ; } }; };
  const to = (location) => new Response(null, { status: 301, headers: { location } });
  test('follows three redirects and not a fourth', async () => {
    const ok = via([to('/a'), to('/b'), to('https://www.a.com/'), page(`<a href="${link}">`)]);
    expect((await checkPage('https://a.com/', 'x-1', ok.fetch)).ok).toBe(true);
    const far = via([to('/a'), to('/b'), to('/c'), to('/d')]);
    expect((await checkPage('https://a.com/', 'x-1', far.fetch)).ok).toBe(false);
    expect(far.asked).toHaveLength(4);
  });
  test('never opens an inside address, also after a redirect', async () => {
    for (const bad of ['http://a.com/', 'https://127.0.0.1/', 'https://[::1]/', 'https://localhost/', 'https://db.internal/', 'https://a.com:8443/', 'https://2130706433/']) {
      const v = via([to(bad)]);
      expect((await checkPage('https://a.com/', 'x-1', v.fetch)).ok).toBe(false);
      expect(v.asked).toEqual(['https://a.com/']);
    }
  });
  test('says what went wrong', async () => {
    expect((await checkPage('https://a.com/', 'x', async () => new Response('', { status: 503 }))).note).toContain('503');
    expect((await checkPage('https://a.com/', 'x', async () => { throw new Error('down'); })).note).toContain('did not answer');
    expect((await checkPage('https://a.com/', 'x', async () => new Response('{}', { headers: { 'content-type': 'application/json' } }))).note).toContain('not an HTML page');
  });
});
