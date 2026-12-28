import { describe, expect, test } from 'bun:test';
import { about, readAbout } from '../worker/about.js';

const page = (head) => `<!doctype html><html><head>${head}</head><body></body></html>`;

describe('what a page says about its site', () => {
  test('the share tags fill in the ad', () => {
    expect(about(page(`<title>Mergesaw — a daily jigsaw</title>
      <meta property="og:title" content="Mergesaw — a daily jigsaw"><meta property="og:description" content="Tiles join &amp; move. It&#39;s new every day.">
      <meta property="og:image" content="/share.png">`), 'https://mergesaw.com/'))
      .toEqual({ name: 'Mergesaw', text: "Tiles join & move. It's new every day.", picture: 'https://mergesaw.com/share.png', isLogo: false });
  });
  test('a home page is named by its site, and a long text ends at a sentence', () => {
    const head = `<meta property="og:site_name" content="Mergesaw"><meta property="og:title" content="Daily Jigsaw Puzzle"><meta name="description" content="How fast can you solve today's puzzle? ${'Play it for free. '.repeat(9)}">`;
    expect(about(page(head), 'https://mergesaw.com/').name).toBe('Mergesaw');
    expect(about(page(head), 'https://mergesaw.com/en').name).toBe('Mergesaw');
    expect(about(page(head), 'https://mergesaw.com/play/today').name).toBe('Daily Jigsaw Puzzle');
    expect(about(page(head), 'https://mergesaw.com/').text.endsWith('free.')).toBe(true);
  });
  test('without a share picture the logo serves, and long words end at a word', () => {
    const found = about(page(`<title>Game</title><meta name="description" content="${'word '.repeat(40)}">
      <link rel="icon" href="/favicon.ico"><link rel="apple-touch-icon" href="logo.png">`), 'https://a.github.io/game/');
    expect(found.picture).toBe('https://a.github.io/game/logo.png');
    expect(found.isLogo).toBe(true);
    expect(found.text.length).toBeLessThanOrEqual(90);
    expect(found.text.endsWith('word')).toBe(true);
  });
  test('a picture that is not on a public https address is left out, and comments do not count', () => {
    const found = about(page('<!-- <meta property="og:title" content="Old"> --><title>New</title><meta property="og:image" content="http://10.0.0.1/x.png">'), 'https://a.com/');
    expect(found).toEqual({ name: 'New', text: '', picture: null, isLogo: false });
  });
  test('a page that cannot be read gives nothing', async () => {
    expect(await readAbout('https://a.com/', async () => new Response('', { status: 404 }))).toBeNull();
    const ok = async () => new Response(page('<title>Hi</title>'), { headers: { 'content-type': 'text/html' } });
    expect((await readAbout('https://a.com/', ok)).name).toBe('Hi');
  });
});
