// What a partner may send us. Each function gives the clean value or throws a Problem with words for the person.
import { CATEGORIES, PLACES } from './places.js';
import { groupsFor, isTopic, MOST, TOPICS } from './topics.js';

/** Words for a person, and the HTTP status a program gets for them (docs/adr/0021). */
export class Problem extends Error {
  constructor(message, status = 400, retryAfter) { super(message); this.status = status; this.retryAfter = retryAfter; }
}
const no = (text) => { throw new Problem(text); };

export const LIMITS = { sites: 3, allSites: 500, title: 40, text: 90, reason: 300, imageBytes: 100_000, checksAnHour: 10,
  products: 3, allProducts: 500, productCodes: 10, product: 40, reward: 200, code: 30, label: 40,
  buys: 20, allBuys: 5000, place: 60, amountMin: 5, amountMax: 10000,
  keyCallsADay: 300, allCallsADay: 3000, keys: 1000 };

const LABEL = /^(?!-)[a-z0-9-]{1,63}(?<!-)$/;
const INTERNAL = new Set(['local', 'localhost', 'internal', 'lan', 'home', 'corp', 'test', 'example', 'invalid', 'onion', 'arpa']);
/** A public host name: at least two labels, a real ending, no IP address, nothing internal. */
export function publicHost(host) {
  const labels = String(host).split('.');
  const end = labels.at(-1);
  return host.length <= 253 && labels.length >= 2 && labels.every((l) => LABEL.test(l)) && /^([a-z]{2,63}|xn--[a-z0-9-]+)$/.test(end) && !INTERNAL.has(end);
}

/** An https address on a public host, without a port, a user name or a #part. */
export function address(value, what = 'The address') {
  let u;
  const typed = String(value ?? '').trim();
  // People paste an address without https://. Anything else before a colon (http, javascript, a port) is still refused below.
  try { u = new URL(typed && !/^[a-z][a-z0-9+.-]*:/i.test(typed) ? `https://${typed}` : typed); } catch { return no(`${what} must start with https://`); }
  if (u.protocol !== 'https:') no(`${what} must start with https://`);
  if (u.username || u.password || u.port || !publicHost(u.hostname)) no(`${what} must be a public web address.`);
  if (u.href.length > 500) no(`${what} is too long.`);
  u.hash = '';
  return u;
}

// Ship (<repo>-<owner>.app.flisk.si) and Founder (<name>.app.flisk.si) put other people's sites here. Whose it is, our ad on the page proves.
const HOSTED = /^[a-z0-9-]+\.app\.flisk\.si$/;
export function siteAddress(value) {
  const u = address(value, 'The page');
  if (HOSTED.test(u.hostname)) return u;
  if (/^(?!www\.)[a-z0-9-]+\.flisk\.sh$/.test(u.hostname)) no('Is this the short name of your app on Ship? Then add its long address, which ends in .app.flisk.si.');
  if (/(^|\.)flisk\.(si|sh)$/.test(u.hostname)) no("That is one of Flisk's own addresses. Add your own site, or your app on Ship: its address ends in .app.flisk.si.");
  return u;
}

export const category = (value) => (Object.hasOwn(CATEGORIES, String(value)) ? String(value) : no('Choose a category.'));

/** Said when a site is added twice; the page then offers the way to the ad. */
export const ADDED_BEFORE = 'You have this site already.';

/** The number of sales of a code, as the maker counted them. */
export function sales(value) {
  const s = String(value ?? '').trim();
  return /^[0-9]{1,7}$/.test(s) ? Number(s) : no('Write the sales as a whole number, from 0 to 9999999.');
}

const whole = (value, problem) => { const s = String(value ?? '').trim(); return /^[0-9]{1,7}$/.test(s) ? Number(s) : no(problem); };
export const count = (value, what) => whole(value, `Write ${what} as a whole number, from 0 to 9999999.`);
/** Euros as a person types them, kept in cents. */
export function money(value) {
  const m = /^([0-9]{1,6})(?:[.,]([0-9]{1,2}))?$/.exec(String(value ?? '').trim().replace(/^€\s*/, ''));
  return m ? Number(m[1]) * 100 + Number((m[2] ?? '').padEnd(2, '0')) : no('Write the money as a number in euros, for example 25 or 12.50.');
}
export function amount(value) {
  const n = whole(value, 'Write the amount as whole euros, for example 20.');
  return n >= LIMITS.amountMin && n <= LIMITS.amountMax ? n : no(`The amount can be from ${LIMITS.amountMin} to ${LIMITS.amountMax} euros a month.`);
}
export function email(value) {
  const s = String(value ?? '').trim();
  return s.length <= 254 && /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(s) ? s : no('Write an email address we can reach you at.');
}
const BAD_DAY = 'Write the date as year-month-day, for example 2027-01-31. It must be in the future.';
/** The last moment of a day written as 2027-01-31. Whether it is ahead, the object says: it has the clock. */
export function paidDay(value) {
  const s = String(value ?? '').trim();
  const t = /^\d{4}-\d\d-\d\d$/.test(s) ? Date.parse(`${s}T23:59:59Z`) : NaN;
  return !Number.isNaN(t) && new Date(t).toISOString().startsWith(s) ? t : no(BAD_DAY);
}
/** Ahead of now, and at most two years. */
export function ahead(t, now) { if (t <= now || t > now + 731 * 86_400_000) no(BAD_DAY); }

// Control characters, and characters that turn the direction of a text or cannot be seen.
const HIDDEN = /[\u0000-\u001f\u007f-\u009f\u00ad\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g;
export function words(value, max, what) {
  const s = String(value ?? '').normalize('NFC').replace(HIDDEN, ' ').replace(/\s+/g, ' ').trim();
  if (!s) no(`${what} is empty.`);
  if ([...s].length > max) no(`${what} can have ${max} characters. Yours has ${[...s].length}.`);
  return s;
}

/** With and without www is one site. */
export const plainHost = (url) => new URL(url).hostname.replace(/^www\./, '');
export const sameSite = (a, b) => plainHost(a) === plainHost(b) && new URL(a).pathname === new URL(b).pathname && new URL(a).search === new URL(b).search;

/** The link of an ad goes to the partner's own site. */
export function cardLink(value, siteUrl) {
  const u = address(value, 'The link');
  if (plainHost(u.href) !== plainHost(siteUrl)) no(`The link must go to ${new URL(siteUrl).hostname}, the site you added.`);
  return u.href;
}

const has = (b, text, end = b.length) => find(b, text, end) >= 0;
function find(b, text, end) {
  const want = [...text].map((c) => c.charCodeAt(0));
  outer: for (let i = 0; i + want.length <= end; i++) {
    for (let j = 0; j < want.length; j++) if (b[i + j] !== want[j]) continue outer;
    return i;
  }
  return -1;
}
const starts = (b, at, ...want) => want.every((v, i) => b[at + i] === v);

/** PNG, JPEG or WebP by its own first bytes, small and not moving. @param {Uint8Array} b */
export function picture(b) {
  if (!b.length) no('Choose a picture.');
  if (b.length > LIMITS.imageBytes) no('The picture can have 100 KB.');
  let type = null;
  if (starts(b, 0, 0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)) type = 'image/png';
  else if (starts(b, 0, 0xff, 0xd8, 0xff)) type = 'image/jpeg';
  else if (starts(b, 0, 0x52, 0x49, 0x46, 0x46) && starts(b, 8, 0x57, 0x45, 0x42, 0x50)) type = 'image/webp';
  if (!type) no('The picture must be a PNG, a JPEG or a WebP.');
  if ((type === 'image/png' && has(b, 'acTL')) || (type === 'image/webp' && has(b, 'ANIM', 64))) no('The picture must not move.');
  return type;
}

// Words that need a careful look (docs/adr/0007). They never refuse a card: they are shown to the person who decides.
const LOOK = ['casino', 'bet', 'betting', 'poker', 'slots', 'lottery', 'crypto', 'bitcoin', 'token', 'nft', 'forex', 'loan', 'rich', 'earn', 'profit', 'sex', 'sexy', 'porn', 'xxx', 'adult', 'nude', 'vape', 'beer', 'wine', 'vodka', 'gun', 'guns', 'weapon', 'cannabis', 'cure', 'weight', 'vote', 'election', 'download', 'install', 'virus', 'warning', 'free money'];
export const lookTwice = (...texts) => {
  const said = ` ${texts.join(' ').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ')} `;
  return LOOK.filter((w) => said.includes(` ${w} `));
};

/** Up to MOST keywords, each from the fixed list and each for a place that takes the site's category (docs/adr/0008). */
export function keywords(values, category) {
  const list = [...new Set(values)];
  if (list.length > MOST) no(`You can pick ${MOST} keywords. You picked ${list.length}.`);
  const places = Object.entries(PLACES).filter(([, p]) => p.takes.includes(category)).map(([k]) => k);
  const ok = new Set(groupsFor(places).map((g) => g.id));
  for (const id of list) if (!isTopic(id) || !ok.has(TOPICS[id].group)) no('One of the keywords is not on our list.');
  return list;
}
