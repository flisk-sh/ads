// What the pages of partners.flisk.si say about a site and a card. No HTML but the snippet that a partner pastes. The Worker answers with
// these, and the pages that need no answer (the rules) import them.
import { CATEGORIES, COURSE, courseLink, MATERIALS, PLACES, placesFor } from './places.js';
import { fitsPlace, groupsFor, MOST, TOPICS } from './topics.js';
import { move } from './trends.js';
import { LIMITS, lookTwice } from './rules.js';
import { MISSES, SEEN } from './store.js';

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const host = (url) => new URL(url).hostname;
/** What the partner calls a site: with its path, because one domain can hold several of them. */
export const siteName = (url) => { const u = new URL(url); return u.hostname + u.pathname.replace(/\/$/, '') + u.search; };

export const DONE = { offered: 'We have your offer. We will write to you by email.', withdrawn: 'Your offer is taken back, and your email is deleted.', noted: 'It is written down.', unnoted: 'It is deleted.', asked: 'A person at Flisk will look at your page.', unkeyed: 'The key is deleted.', added: 'The product is added.', code: 'The code is added.', removed: 'The product and its codes are deleted.', uncoded: 'The code is deleted.', saved: 'Saved.', found: 'We found our ad on your page.', missing: 'We did not find our ad on your page. The reason is below.', deleted: 'The site is deleted.', forgotten: 'Everything about you here is deleted.', reported: 'Thank you. A person will look at it.' };

/** tone: what the label says with its colour, next to its words. */
const STATES = {
  live: ['Live', 'success'], waiting: ['Waiting for a person to look at your ad', 'warning'], no: ['Not accepted', 'error'], card: ['Make your own ad', 'warning'],
  snippet: ['Put our ad on your page', 'warning'], stopped: ['Stopped: our ad is gone from your page', 'error'], held: ['On hold', 'error'], category: ['No place for this category yet', 'neutral'],
};
export function stateOf(s) {
  if (s.held) return 'held';
  // A paid ad does not need ours on their page (docs/adr/0023).
  if (s.paid) {
    if (s.live) return placesFor(s.category).length ? 'live' : 'category';
    return !s.last ? 'card' : s.last.state === 'no' ? 'no' : 'waiting';
  }
  // Ours goes up first (their step 1), then they make theirs (step 2).
  if (!s.last) return !s.proved ? 'snippet' : s.misses >= MISSES ? 'stopped' : 'card';
  // A no comes first: with an ad that is refused, nobody should have to put ours up to hear it.
  if (s.last.state === 'no' && !s.live) return 'no';
  if (!s.proved) return 'snippet';
  if (s.misses >= MISSES && s.live) return 'stopped';
  if (s.live) return placesFor(s.category).length ? 'live' : 'category';
  return s.last.state === 'waiting' ? 'waiting' : 'no';
}

export const snippet = (site) => {
  const link = esc(courseLink(host(site.url), site.code));
  return `<a href="${link}" target="_blank" rel="sponsored noopener" style="display:block;max-width:320px;font:15px/1.4 system-ui,sans-serif;color:#1f2328;background:#fff;border:1px solid #d5d9de;border-radius:12px;overflow:hidden;text-decoration:none">
  <img src="https://partners.flisk.si${COURSE.image}" alt="" width="320" height="180" loading="lazy" referrerpolicy="no-referrer" style="display:block;width:100%;height:auto">
  <span style="display:block;padding:10px 14px 12px"><b>${esc(COURSE.title)}</b><br>${esc(COURSE.text)}<br><small style="color:#5a5f64">Partner · learn.flisk.si</small></span>
</a>`;
};

const WHEN = (t) => new Date(t).toISOString().slice(0, 10);
const label = (id) => TOPICS[id]?.label ?? id;
const topicsOf = (c) => JSON.parse(c?.topics || '[]');
const keywordNames = (c) => topicsOf(c).map(label);

/** What keywords do today: pairs of what stands out and the rest. It follows PLACES[..].keywords, so it never says more than the sites do. */
const usesKeywords = (category) => Object.entries(PLACES).filter(([, p]) => p.keywords && (!category || p.takes.includes(category)));
export function keywordsToday(category) {
  if (!usesKeywords().length) return [['No site uses keywords yet.', 'You can pick them now and we keep them with your ad, but today they do not change where or how often it shows. Flisk Videos comes first.']];
  if (category && !usesKeywords(category).length) return [['Keywords do nothing for your ad today.', `They work on ${usesKeywords().map(([, p]) => p.site).join(' and ')}, and those do not show your category.`]];
  const words = {
    'games-list': ['On Flisk Games', 'your ad can also show in the list of a kind you pick, for example Racing. Only ads with that keyword show there.'],
    'videos-home': ['On Flisk Videos', 'the home page has a film of the day. When ads have a subject of that film as a keyword, one of those ads shows that day. When none has, every ad has the same chance.'],
  };
  const off = Object.values(PLACES).filter((p) => !p.keywords).map((p) => p.site);
  return [...usesKeywords(category).map(([k]) => words[k]), ...(off.length ? [['', `${new Intl.ListFormat('en-GB').format(off)} ${off.length > 1 ? 'do' : 'does'} not use keywords yet.`]] : [])];
}

/** The keyword picker (docs/adr/0008 and 0009): what to show in it. Numbers come only from a checked Trends file. */
export function picker(site, chosen, trends) {
  const places = placesFor(site.category).map((n) => Object.keys(PLACES).find((k) => PLACES[k].site === n));
  const nums = trends?.numbers ?? {};
  const live = usesKeywords(site.category);
  const fits = (id) => !live.length || live.some(([place]) => fitsPlace(id, place));
  // note: 'unused' no site would use it here, null too few people yet, else the numbers.
  const note = (id) => (!fits(id) ? 'unused' : nums[id] ? { people: nums[id].people, move: move(nums[id]) } : null);
  const groups = groupsFor(places);
  const usable = new Set(groups.map((g) => g.id));
  const rising = Object.entries(nums).filter(([id, n]) => usable.has(TOPICS[id]?.group) && fits(id) && (n.before === null || n.people > n.before)).sort((a, b) => b[1].people - a[1].people).slice(0, 5);
  const status = trends?.state === 'ok' && !Object.keys(nums).length ? 'Flisk Trends is running, but no topic has reached 5 people yet. You can still pick keywords.'
    : trends?.state === 'ok'
    ? `Numbers from Flisk Trends, updated ${WHEN(trends.updated)}. A topic shows a number when at least 5 people opened a game or film of it in the 7 days to that day. Numbers add up the games and films of a topic, so one person can count twice. They are not the number of different visitors.`
    : trends?.state === 'old' ? 'The numbers from Flisk Trends are too old, so we show none. You can still pick keywords.'
      : 'We have no numbers from Flisk Trends right now. You can still pick keywords.';
  return {
    most: MOST, chosen, intro: keywordsToday(site.category), status,
    rising: rising.map(([id, n]) => ({ id, label: label(id), people: n.people })),
    groups: groups.map((g) => ({ id: g.id, label: g.label, topics: Object.entries(g.topics).map(([id, name]) => ({ id, label: name, note: note(id) })) })),
  };
}

const cardOf = (c, url) => c && { title: c.title, text: c.text, link: c.link, image: `/i/${c.image}`, by: host(url), state: c.state, reason: c.reason };

/** Our ad for a partner with its own ad manager, with the link that carries their code. */
export const materials = (site) => ({ title: MATERIALS.title, button: MATERIALS.button, link: courseLink(host(site.url), site.code), pictures: MATERIALS.pictures });

/** A partner with its own ad manager said where our ad is, and a person has not looked yet. */
const asked = (s, state) => state === 'snippet' && Boolean(s.manager && s.page) && !(s.confirmed > Date.now() - SEEN);

const siteView = (s) => {
  const state = stateOf(s);
  return {
    id: s.id, url: s.url, name: siteName(s.url), host: host(s.url), category: s.category,
    state, stateText: asked(s, state) ? 'We are checking your page' : STATES[state][0], tone: STATES[state][1],
    manager: Boolean(s.manager), page: s.manager ? s.page ?? s.url : null,
    places: placesFor(s.category), placeKeys: Object.keys(PLACES).filter((k) => PLACES[k].takes.includes(s.category)),
    proved: Boolean(s.proved), misses: s.misses, paidUntil: s.paid ? WHEN(s.paid_until) : null, checked: s.checked, card: cardOf(s.last, s.url), keywords: keywordNames(s.last),
  };
};

export const listView = (sites) => ({ sites: sites.map(siteView), most: LIMITS.sites });

export function detailView(s, trends) {
  const c = s.last;
  const state = stateOf(s);
  const says = {
    live: `Your ad shows on ${new Intl.ListFormat('en-GB').format(placesFor(s.category))} ${s.paid ? `as a paid ad, until ${WHEN(s.paid_until)}. You do not need our ad on your page for this time.` : 'while our ad is on your page.'}${c?.state === 'waiting' ? ' Your change is waiting for a person. The ad that was accepted shows until then.' : ''}${c?.state === 'no' ? ` Your last change was not accepted: ${c.reason}` : ''}`,
    waiting: 'You are done. A person looks at every new ad. You see the answer here.',
    no: `${c?.reason ?? ''} Change the ad and save it, and we look again.`,
    card: s.paid ? 'You paid. Now make your ad in step 2.' : 'Our ad is on your site. Now step 2: make your own ad.', snippet: s.last ? 'Your ad is saved. Now step 1: show our ad on your site.' : 'Start with step 1: show our ad on your site.', held: `We stopped your ad: ${s.held?.replace(/[^.!?]$/, '$&.')} Put it right, then change your ad and save it, and a person looks again.`,
    stopped: s.manager ? 'Put our ad back into your tool for ads, then press "Our ad is on my page, check it".' : s.last ? 'Put our ad back and press Check. Yours starts again at once.' : 'Put our ad back and press Check.', category: 'A person will move your site to a category that has a place, or tell you why not.',
  }[state];
  return {
    ...siteView(s), says: asked(s, state) ? (s.last ? 'You are done. ' : 'Now make your ad in step 2. ') + 'A person at Flisk will open your page, and you see the answer here.' : says, asked: asked(s, state), materials: s.manager ? materials(s) : null,
    step: { snippet: 1, stopped: 1, card: 2, no: 2, held: 2, waiting: 3, category: 3, live: 5 }[state],
    snippet: snippet(s), looks: s.looks.map((l) => ({ at: l.at, ok: Boolean(l.ok), note: l.note })),
    picker: picker(s, topicsOf(c), trends),
  };
}

export const productsView = (products) => ({ products, most: { products: LIMITS.products, codes: LIMITS.productCodes } });

const euros = (cents) => `€${(cents / 100).toFixed(2)}`;
/** What the numbers of one paid ad say: what one visitor and one sale cost. */
export function spendView(buys) {
  const sold = buys.filter((b) => b.sales > 0).sort((a, b) => a.cost / a.sales - b.cost / b.sales);
  return {
    most: LIMITS.buys,
    buys: buys.map((b) => ({ id: b.id, place: b.place, cost: (b.cost / 100).toFixed(2), visitors: b.visitors, sales: b.sales,
      says: [b.visitors ? `One visitor cost ${euros(b.cost / b.visitors)}.` : 'No visitor yet.', b.sales ? `One sale cost ${euros(b.cost / b.sales)}.` : 'No sale yet.'].join(' ') })),
    best: sold.length > 1 ? `Your cheapest sales came from ${sold[0].place}: ${euros(sold[0].cost / sold[0].sales)} for one sale.` : null,
  };
}

/** Pay to be shown: each site of this person and where its offer stands. */
export const advertiseView = (sites) => ({
  sites: sites.map((s) => ({
    id: s.id, name: siteName(s.url), host: host(s.url), hasAd: Boolean(s.last), accepted: Boolean(s.live), title: s.last?.title ?? null, text: s.last?.text ?? null, image: s.last ? `/i/${s.last.image}` : null, places: placesFor(s.category),
    offer: s.offer ?? null, contact: s.contact ?? null, paidUntil: s.paid ? WHEN(s.paid_until) : null,
  })),
});

export const reviewView = (waiting, running, makers, unseen, offers) => ({
  offers: offers.map((o) => ({ id: o.id, login: o.login, name: siteName(o.url), title: o.card?.title ?? '', accepted: o.live, amount: o.offer, email: o.contact, paidUntil: o.paid ? WHEN(o.paid_until) : null })),
  makers,
  pages: unseen.map((s) => ({ id: s.id, login: s.login, page: s.page, link: courseLink(host(s.url), s.code) })),
  categories: CATEGORIES,
  waiting: waiting.map((c) => ({ id: c.id, card: cardOf(c, c.url), login: c.login, created: c.created, proved: Boolean(c.proved), wantsToPay: c.offer != null, paid: Boolean(c.paid), look: lookTwice(c.title, c.text, c.link), held: c.held, keywords: keywordNames(c), category: c.category })),
  running: running.map((s) => ({ id: s.id, card: cardOf(s.card, s.url), login: s.login, category: CATEGORIES[s.category], keywords: keywordNames(s.card), misses: s.misses, held: s.held, paid: Boolean(s.paid), proved: Boolean(s.proved), reports: s.reports.map((r) => r.reason) })),
});
