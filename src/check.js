// Opens a partner's page and looks for our card (docs/adr/0004, part 3).
import { address, Problem } from './rules.js';
import { COURSE } from './places.js';

export const UA = 'flisk-ads/1.0 (+https://ads.flisk.si)';
const MAX_BYTES = 1_000_000;
const MAX_MS = 10_000;
const REDIRECTS = 3;

async function readSome(res) {
  const reader = res.body?.getReader();
  if (!reader) return '';
  const decoder = new TextDecoder();
  let text = '', size = 0;
  while (size < MAX_BYTES) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    text += decoder.decode(value, { stream: true });
  }
  if (size >= MAX_BYTES) reader.cancel().catch(() => {});
  return text;
}

// Lower case for A to Z only: toLowerCase() can make a text longer, and then no position fits any more.
const lower = (s) => s.replace(/[A-Z]+/g, (m) => m.toLowerCase());

// Takes out what a visitor does not see. indexOf and not a regular expression: the page is somebody else's, and up to 1 MB.
export function visible(html) {
  let s = html;
  for (const [open, close] of [['<!--', '-->'], ['<script', '</script'], ['<style', '</style'], ['<template', '</template'], ['<noscript', '</noscript'], ['<textarea', '</textarea'], ['<svg', '</svg']]) {
    const low = lower(s);
    let out = '', at = 0;
    for (;;) {
      const from = low.indexOf(open, at);
      if (from < 0) { out += s.slice(at); break; }
      out += s.slice(at, from);
      const to = low.indexOf(close, from + open.length);
      if (to < 0) break;
      at = to + close.length;
    }
    s = out;
  }
  return s;
}

const decode = (s) => s.replace(/&(amp|#38|#x26);/gi, '&').trim();
const attr = (tag, name) => new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s"'>]+))`, 'i').exec(tag);

/** Is our card with this code on the page, where people can see it? */
export function hasCard(html, code) {
  const s = visible(html);
  const course = new URL(COURSE.link);
  const low = lower(s);
  for (let at = low.indexOf('<a'); at >= 0; at = low.indexOf('<a', at + 2)) {
    if (!/\s/.test(s[at + 2] ?? '')) continue;
    const end = s.indexOf('>', at);
    if (end < 0) return false;
    const tag = s.slice(at, Math.min(end, at + 3000));
    const m = attr(tag, 'href');
    try {
      const u = new URL(decode(m?.[1] ?? m?.[2] ?? m?.[3] ?? ''));
      const style = attr(tag, 'style');
      const css = (style?.[1] ?? style?.[2] ?? '').replace(/\s/g, '').toLowerCase();
      const hidden = /\shidden[\s=]|\shidden$/i.test(tag) || /display:none|visibility:hidden|opacity:0(;|$)|font-size:0/.test(css);
      if (u.protocol === 'https:' && u.host === course.host && u.pathname === course.pathname && u.searchParams.get('utm_campaign') === code && !hidden) return true;
    } catch { /* not an address */ }
  }
  return false;
}

/** @returns {Promise<{ ok: boolean, note: string }>} note: words for the partner */
export async function checkPage(pageUrl, code, fetchImpl = fetch) {
  const signal = AbortSignal.timeout(MAX_MS);
  try {
    let url = address(pageUrl).href;
    for (let hop = 0; ; hop++) {
      const res = await fetchImpl(url, { redirect: 'manual', signal, headers: { 'user-agent': UA, accept: 'text/html' } });
      if (res.status >= 300 && res.status < 400 && res.headers.get('location')) {
        res.body?.cancel?.().catch(() => {});
        if (hop === REDIRECTS) return { ok: false, note: 'Your page sends us on to other pages too many times.' };
        url = address(new URL(res.headers.get('location'), url).href).href;
        continue;
      }
      if (res.status !== 200) { res.body?.cancel?.().catch(() => {}); return { ok: false, note: `Your page answered ${res.status} instead of 200.` }; }
      if (!/html/i.test(res.headers.get('content-type') || '')) { res.body?.cancel?.().catch(() => {}); return { ok: false, note: 'That address is not an HTML page.' }; }
      return hasCard(await readSome(res), code)
        ? { ok: true, note: 'Our card is on your page.' }
        : { ok: false, note: 'We opened your page and did not find our card. It must be in the HTML that your server sends, not added later by a script, and it must be visible.' };
    }
  } catch (e) {
    if (e instanceof Problem) return { ok: false, note: 'Your page sends us on to an address that we do not open.' };
    return { ok: false, note: 'Your page did not answer within 10 seconds.' };
  }
}
