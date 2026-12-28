// What a partner's own page says about the site, so the ad is filled in before they type (docs/adr/0023).
import { address, LIMITS } from './rules.js';
import { openPage, visible, attr } from './check.js';

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '–', mdash: '—', middot: '·', rsquo: '’', lsquo: '‘' };
const decode = (s) => s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (all, e) => {
  if (e[0] !== '#') return ENTITIES[e.toLowerCase()] ?? all;
  const n = Number(`0${e.slice(1)}`.replace(/^0(?!x)/i, ''));
  return n <= 0x10ffff ? String.fromCodePoint(n) : all;
});
const value = (tag, name) => { const m = attr(tag, name); return decode(m?.[1] ?? m?.[2] ?? m?.[3] ?? '').replace(/\s+/g, ' ').trim(); };

// A text that is too long ends at a sentence, or else at a word.
const short = (text, max) => {
  const all = [...text];
  if (all.length <= max) return text;
  const head = all.slice(0, max + 1).join('');
  const sentence = /^.{25,}[.!?](?=\s)/.exec(head)?.[0];
  if (sentence) return sentence;
  const space = head.lastIndexOf(' ');
  return (space > 0 ? head.slice(0, space) : all.slice(0, max).join('')).replace(/[\s,;:.–—-]+$/, '');
};

/** A picture or logo address on a public https host, or nothing. */
const link = (href, base) => {
  if (!href) return null;
  try { return address(new URL(href, base).href).href; } catch { return null; }
};

/** @param {string} html @param {string} base the address the page came from */
export function about(html, base) {
  const end = html.search(/<\/head>/i);
  const head = visible(end < 0 ? html : html.slice(0, end));
  const meta = {};
  for (const [tag] of head.matchAll(/<meta\s[^>]{0,3000}>/gi)) {
    const key = (value(tag, 'property') || value(tag, 'name')).toLowerCase();
    if (key && !meta[key]) meta[key] = value(tag, 'content');
  }
  let icon = null;
  for (const [tag] of head.matchAll(/<link\s[^>]{0,3000}>/gi)) {
    const rel = value(tag, 'rel').toLowerCase();
    // The big square logo wins over the small icon. An .ico or .svg is not a picture we take.
    if (!rel.includes('icon') || (icon && !rel.includes('apple-touch'))) continue;
    const to = link(value(tag, 'href'), base);
    if (to && /\.(png|jpe?g|webp)(\?|$)/i.test(to)) icon = to;
  }
  const title = decode(/<title[^>]*>([^<]{0,500})/i.exec(head)?.[1] ?? '').replace(/\s+/g, ' ').trim();
  // "Mergesaw — a daily jigsaw" is a title and a tag line; the name is what stands first.
  // On a home page the title is often a slogan, and the site's name is the name. "/en" is a home page too.
  const home = /^\/(?:[a-z]{2}(?:\.html)?\/?)?$/i.test(new URL(base).pathname);
  const name = ((home && meta['og:site_name']) || meta['og:title'] || title || meta['og:site_name'] || '').split(/\s+[|–—·-]\s+|:\s+|\s+\/\s+/)[0].trim();
  const shared = link(meta['og:image'] || meta['twitter:image'], base);
  return {
    name: short(name, LIMITS.title),
    text: short(meta['og:description'] || meta.description || meta['twitter:description'] || '', LIMITS.text),
    picture: shared ?? icon,
    isLogo: !shared && Boolean(icon),
  };
}

/** The page of a site, read now. Null when it cannot be read. */
export async function readAbout(pageUrl, fetchImpl = fetch) {
  try {
    const { res, url } = await openPage(pageUrl, fetchImpl, AbortSignal.timeout(10_000));
    if (!res) return null;
    const reader = res.body?.getReader();
    if (!reader) return null;
    const decoder = new TextDecoder();
    let html = '', size = 0;
    // All we read stands in the head.
    while (size < 500_000 && !/<\/head>/i.test(html)) {
      const { done, value: part } = await reader.read();
      if (done) break;
      size += part.length;
      html += decoder.decode(part, { stream: true });
    }
    reader.cancel().catch(() => {});
    return about(html, url);
  } catch {
    return null;
  }
}
