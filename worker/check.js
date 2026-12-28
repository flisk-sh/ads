// Opens a partner's page and looks for our ad (docs/adr/0004, part 3).
import { address, Problem } from './rules.js';
import { COURSE } from './places.js';

export const UA = 'flisk-ads/1.0 (+https://partners.flisk.si)';
const MAX_BYTES = 1_000_000;
const MAX_MS = 10_000;
const REDIRECTS = 3;

/** The start of a page, and whether there was more of it. */
async function readSome(res) {
  const reader = res.body?.getReader();
  if (!reader) return { text: '', cut: false };
  const decoder = new TextDecoder();
  let text = '', size = 0;
  while (size < MAX_BYTES) {
    const { done, value } = await reader.read();
    if (done) return { text, cut: false };
    size += value.length;
    text += decoder.decode(value, { stream: true });
  }
  reader.cancel().catch(() => {});
  return { text, cut: true };
}

// Lower case for A to Z only: toLowerCase() can make a text longer, and then no position fits any more.
const lower = (s) => s.replace(/[A-Z]+/g, (m) => m.toLowerCase());

// Takes out what a visitor does not see, in one walk from the start, as a browser reads it: "<!--" inside a script is no comment.
// indexOf for the ends and no regular expression: the page is somebody else's, and up to 1 MB.
const UNSEEN = /<!--|<(script|style|template|noscript|textarea|svg)(?=[\s/>])/g;
export function visible(html) {
  const low = lower(html);
  let out = '', at = 0;
  for (;;) {
    UNSEEN.lastIndex = at;
    const m = UNSEEN.exec(low);
    if (!m) return out + html.slice(at);
    out += html.slice(at, m.index);
    const from = m.index + m[0].length;
    if (m[1] === 'svg') {
      const end = low.indexOf('>', from);
      if (end > 0 && low[end - 1] === '/') { at = end + 1; continue; } // <svg/> has no end tag
    }
    const close = m[1] ? `</${m[1]}` : '-->';
    const to = low.indexOf(close, from);
    if (to < 0) return out;
    at = to + close.length;
  }
}

const decode = (s) => s.replace(/&(amp|#38|#x26);/gi, '&').trim();
export const attr = (tag, name) => new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s"'>]+))`, 'i').exec(tag);

/** Is our ad with this code on the page, where people can see it? */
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
      const hidden = /\shidden(?:[\s=]|$)/i.test(tag) || /display:none|visibility:hidden|opacity:0(;|$)|font-size:0/.test(css);
      if (u.protocol === 'https:' && u.host === course.host && u.pathname === course.pathname && u.searchParams.get('utm_campaign') === code && !hidden) return true;
    } catch { /* not an address */ }
  }
  return false;
}

/** A page after its redirects: `res` to read, or the `note` why there is none. */
export async function openPage(pageUrl, fetchImpl, signal) {
  let url = address(pageUrl).href;
  for (let hop = 0; ; hop++) {
    const res = await fetchImpl(url, { redirect: 'manual', signal, headers: { 'user-agent': UA, accept: 'text/html' } });
    if (res.status >= 300 && res.status < 400 && res.headers.get('location')) {
      res.body?.cancel?.().catch(() => {});
      if (hop === REDIRECTS) return { note: 'Your page sends us on to other pages too many times.' };
      const to = new URL(res.headers.get('location'), url);
      if (to.protocol === 'http:') return { note: `Your page sends us on to ${to.href.slice(0, 200)}, which does not start with https://. Turn on HTTPS for it. On GitHub Pages that is "Enforce HTTPS" in the settings of the repository, under Pages.` };
      url = address(to.href).href;
      continue;
    }
    if (res.status !== 200) { res.body?.cancel?.().catch(() => {}); return { note: `We could not open your page (error ${res.status}). Check that it loads, then try again.` }; }
    if (!/html/i.test(res.headers.get('content-type') || '')) { res.body?.cancel?.().catch(() => {}); return { note: 'That address is not an HTML page.' }; }
    return { res, url };
  }
}

/** @returns {Promise<{ ok: boolean, note: string }>} note: words for the partner */
export async function checkPage(pageUrl, code, fetchImpl = fetch) {
  const signal = AbortSignal.timeout(MAX_MS);
  try {
    const { res, note } = await openPage(pageUrl, fetchImpl, signal);
    if (!res) return { ok: false, note };
    const { text, cut } = await readSome(res);
    if (hasCard(text, code)) return { ok: true, note: 'Our ad is on your page.' };
    if (cut) return { ok: false, note: 'Your page is bigger than 1 MB. We read only the first 1 MB and our ad is not in it. Put our ad higher in the HTML, before any big script or picture.' };
    // `unread`: the page opened and our ad is not in its HTML, which a script could explain.
    return { ok: false, unread: true, note: 'We opened your page and did not find our ad. It must be in the HTML that your server sends, not added later by a script, and it must be visible. Did you change the page just now? Some hosts, such as GitHub Pages, send the old one for about ten minutes. Then try again.' };
  } catch (e) {
    if (e instanceof Problem) return { ok: false, note: 'Your page sends us on to an address that we do not open.' };
    return { ok: false, note: 'Your page did not answer within 10 seconds.' };
  }
}
