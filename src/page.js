// The pages of ads.flisk.si. Server-rendered, no framework. Everything a person typed goes through esc().
import { CATEGORIES, COURSE, courseLink, PLACES, placesFor } from './places.js';
import { fitsPlace, groupsFor, MOST, TOPICS } from './topics.js';
import { move } from './trends.js';
import { LIMITS, lookTwice } from './rules.js';
import { MISSES } from './store.js';
import { CSS } from './style.js';

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const host = (url) => new URL(url).hostname;
/** What the partner calls a site: with its path, because one domain can hold several of them. */
export const siteName = (url) => { const u = new URL(url); return u.hostname + u.pathname.replace(/\/$/, '') + u.search; };
const day = (t) => new Date(t).toISOString().slice(0, 16).replace('T', ' ') + ' UTC';
const field = (label, input, hint = '', side = '') => `<label class="field"><span>${label}${side}</span>${input}${hint ? `<small>${hint}</small>` : ''}</label>`;
const options = (now) => Object.entries(CATEGORIES).map(([k, v]) => `<option value="${k}"${k === now ? ' selected' : ''}>${v}</option>`).join('');

export function shell(title, body, { user, reviewer, note, error, path } = {}) {
  const link = (href, text) => `<a href="${href}"${path === href ? ' aria-current="page"' : ''}>${text}</a>`;
  const home = path === '/' && !user;
  const words = `${note ? `<p class="note" role="status">${esc(note)}</p>` : ''}${error ? `<p class="note bad" role="alert">${esc(error)}</p>` : ''}`;
  const logo = '<a class="logo" href="/"><img src="/icon.svg" alt="" width="30" height="30">Flisk Ads</a>';
  // Signed in it is a tool with a side menu (docs/adr/0010). A visitor gets a plain bar.
  const frame = user
    ? `<div class="app"><header class="side">${logo}<nav aria-label="Flisk Ads">${link('/', 'Cards')}${reviewer ? link('/review', 'Review') : ''}${link('/rules', 'Rules')}</nav><form class="who" method="post" action="/auth/out"><small>Signed in as ${esc(user.login)}</small><a class="link" href="/auth/start?switch=1">Switch account</a><button class="link">Sign out</button></form></header>
<main>${words}${body}</main></div>`
    : `<header class="top">${logo}<nav aria-label="Flisk Ads">${link('/rules', 'Rules')}<a class="btn plain" href="/auth/start">Sign in</a><a class="btn" href="/auth/start">Make your card</a></nav></header>
<main>${words}${body}</main>`;
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title>
<meta name="description" content="A free ad exchange. Show our card on your site, and your card shows on Flisk Games, Flisk Videos, Voto and Flisk Ranker."><link rel="icon" href="/favicon.ico" sizes="16x16 32x32 48x48"><link rel="icon" href="/icon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="stylesheet" href="https://flisk.si/assets/fonts/flisk-sans.css?v=1"><style>${CSS}</style>
<script src="https://flisk.si/assets/bar.js" data-product="Ads" data-accent="#4f46e5" data-text="Show our card, and we show yours." defer></script><script src="https://flisk.si/assets/footer.js" defer></script>
<script defer data-domain="ads.flisk.si" src="https://flisk.sh/a.js"></script><script defer src="/app.js"></script></head><body${home ? ' class="home"' : ''}>
${frame}</body></html>`;
}

export const cardView = ({ title, text, image, by, label = 'Partner' }) =>
  `<div class="card"><img src="${esc(image)}" alt="" width="320" height="180"><div><b>${esc(title)}</b><p>${esc(text)}</p><small>${esc(label)} · ${esc(by)}</small></div></div>`;
const none = (title, text, more = '') => `<section class="box none"><b>${title}</b><p>${text}</p>${more}</section>`;
const count = (list) => `<span class="count">${list.length}</span>`;
const ours = () => cardView({ ...COURSE, by: 'learn.flisk.si', label: 'From Flisk' });

/**
 * A card as one of our sites shows it (docs/adr/0010). Copied from the sites on 2026-12-26: flisk-sh/games public/app.js, flisk-sh/videos,
 * flisk-sh/voto src/app/components/partner.tsx, flisk-sh/ranker src/ads.js. When a site changes its card, change it here too.
 */
export function mock(place, { title, text, image, by, label = 'Partner' }) {
  const pic = `<img data-p="image" src="${esc(image)}" alt="" width="320" height="180">`;
  const name = `<b data-p="title">${esc(title)}</b>`, line = `<p data-p="text">${esc(text)}</p>`, who = `<b style="display:inline">${esc(label)}</b> · ${esc(by)}`;
  const [look, ad] = {
    'games-list': ['games', `${pic}<div><i aria-hidden="true">${esc(by[0].toUpperCase())}</i><div>${name}${line}<p class="by">${who}</p></div></div>`],
    'videos-home': ['videos', `${pic}<div>${name}${line}<p class="by">${who}</p></div>`],
    'voto-board': ['voto', `${pic}<div><p class="by">${who} · not a launch, and nobody paid for it</p>${name}${line}</div>`],
    'ranker-side': ['ranker', `<span class="lbl">${esc(label)} · ${esc(by)}</span>${pic}${name}${line}<p class="by">Kept apart from the list. Nobody paid for it, and it never changes a rank.</p>`],
  }[place];
  const ghost = '<div class="ghost"></div><div class="ghost"></div>';
  return `<div class="mock ${look} mock-${place}"><div class="bar">${PLACES[place].site}</div><div class="page">${ghost}<div class="ad">${ad}</div>${ghost}</div></div>`;
}

/** The preview beside the form: a tab for each site that takes the category. Works without a script. */
function preview(category, card) {
  const keys = Object.keys(PLACES).filter((k) => PLACES[k].takes.includes(category));
  if (!keys.length) return `<h2>Preview</h2>${cardView(card).replace('<img ', '<img data-p="image" ').replace('<b>', '<b data-p="title">').replace('<p>', '<p data-p="text">')}<p class="hint">No site shows this category yet. A person picks a place for it.</p>`;
  return `<h2>Preview</h2><div class="tabs" role="radiogroup" aria-label="Where">${keys.map((k, i) => `<label><input type="radio" name="at" id="at-${k}" value="${k}"${i ? '' : ' checked'}>${PLACES[k].site.replace('Flisk ', '')}</label>`).join('')}</div>${keys.map((k) => mock(k, card)).join('')}<p class="hint">This is how ${keys.length > 1 ? 'each site shows' : 'the site shows'} it. Their own pages are around it.</p>`;
}

const ART = '<svg class="art" viewBox="0 0 320 180" aria-hidden="true"><path fill="#ffc53d" d="M0 0h320v180H0z"/><circle cx="238" cy="58" r="30" fill="#fff3d1"/><path fill="#e8590c" d="M0 180 92 74l58 66 40-42 130 82z"/><path fill="#a63a05" d="M0 180 60 132l70 48zM190 180l66-46 64 46z"/></svg>';
const start = '<a class="btn" href="/auth/start">Start with GitHub</a>';
export const landing = () => { const own = { ...COURSE, by: 'learn.flisk.si', label: 'From Flisk' }; return `<section class="hero"><div class="in"><div><h1>Show our card. We show yours.</h1>
<p class="lead">Put one small card on your site. Yours shows on Flisk Games, Videos, Voto and Ranker for as long as ours is there.</p>
<div class="acts">${start}<a class="btn plain" href="/rules">Read the rules</a></div><small>No money on either side. No tracking.</small></div>
<div class="swap" aria-hidden="true"><div class="win a"><div class="bar">your-site.com</div><div class="page"><div class="ghost"></div><div class="ghost"></div><div class="in1"><img src="${COURSE.image}" alt="" width="320" height="180"><div><b>${COURSE.title}</b><br>Our card</div></div></div></div>
<div class="win b"><div class="bar">Flisk Games</div><div class="page"><div class="in1">${ART}<div><b>Your title here</b><br>Your card</div></div></div></div>
<svg class="arrow x" viewBox="0 0 92 92"><path d="M10 30c30-16 58-4 66 36M58 54l18 14 12-20"/></svg><svg class="arrow y" viewBox="0 0 92 92"><path d="M10 30c30-16 58-4 66 36M58 54l18 14 12-20"/></svg></div></div></section>
<div class="in"><section class="sec"><h2>Where your card shows</h2><p class="sub">Four sites, each in its own look. These are the real layouts, with the card we show ourselves.</p>
<div class="places">${Object.entries(PLACES).map(([k, p]) => `<div>${mock(k, own)}<a href="${p.url}">${p.site}</a></div>`).join('')}</div></section>
<section class="sec"><h2>Live in four steps</h2><p class="sub">You do the first three in about five minutes.</p><div class="four">
<div><span class="num1">1</span><h3>Add your site</h3><p>Its address and what it is about.</p></div><div><span class="num1">2</span><h3>Make your card</h3><p>A title, a line of text and a picture. You see it on each site while you type.</p></div>
<div><span class="num1">3</span><h3>Paste our card</h3><p>One piece of HTML, with no script and no cookie.</p></div><div><span class="num1">4</span><h3>A person says yes</h3><p>Then your card is live. You see it here, and we send no email.</p></div></div></section>
<section class="sec"><h2>The same for everybody</h2><p class="sub">Every partner gets the same share, big or small.</p><div class="four">
<div><h3>Free</h3><p>Nobody pays, and nobody can buy a better place.</p></div><div><h3>No tracking</h3><p>Every visitor of a page gets the same cards. We do not count who saw one.</p></div><div><h3>Looked at by a person</h3><p>Each card has to be fine for a child to see.</p></div><div><h3>Yours to end</h3><p>Take our card down, or delete your site here. That is all.</p></div></div></section>
<section class="sec"><div class="end"><div><h2>Your site for ours</h2><p>You need a GitHub account and a site that is free to use.</p></div>${start}</div></section></div>`; };

const STATES = {
  live: ['Live', 'good'], waiting: ['Waiting for a person to look at your card', ''], no: ['Not accepted', 'bad'], card: ['Make your card', ''],
  snippet: ['Put our card on your page', ''], stopped: ['Stopped: our card is gone from your page', 'bad'], held: ['On hold', 'bad'], category: ['No place for this category yet', ''],
};
export function stateOf(s) {
  if (s.held) return 'held';
  if (!s.last) return 'card';
  // A no comes first: with a card that is refused, nobody should have to put ours up to hear it.
  if (s.last.state === 'no' && !s.live) return 'no';
  if (!s.proved) return 'snippet';
  if (s.misses >= MISSES && s.live) return 'stopped';
  if (s.live) return placesFor(s.category).length ? 'live' : 'category';
  return s.last.state === 'waiting' ? 'waiting' : 'no';
}
const TONE = { live: 'good', waiting: 'wait', snippet: 'wait', card: 'wait' };
const badge = (s) => { const [text, kind] = STATES[stateOf(s)]; return `<span class="state ${kind || TONE[stateOf(s)] || ''}">${text}</span>`; };

const addSite = `<form method="post" action="/sites" data-stay>
${field('The page that will show our card', '<input name="url" type="text" inputmode="url" autocapitalize="none" autocomplete="url" spellcheck="false" required placeholder="https://your-site.com/" maxlength="500">', 'Your home page is the best one. We open this page to check. An app on Ship is fine too: use its address that ends in .app.flisk.si.')}
${field('What it is about', `<select name="category" required><option value="">Choose</option>${options()}</select>`, 'It decides where your card can show: <a href="/rules">see the table</a>. "Something else" shows nowhere until we find a place for it.')}
<button class="btn">Add site</button></form>`;
export const newSite = () => `<p class="crumb"><a href="/">Cards</a></p><div class="head"><h1>New card</h1></div><section class="box narrow"><h2>Which site is it for?</h2>${addSite}</section>`;

const onPage = (s) => (!s.proved ? '<span>Not found yet</span>' : s.misses ? `<span class="bad">Missing for ${s.misses} ${s.misses === 1 ? 'day' : 'days'}</span>` : '<span class="good">Found</span>') + (s.checked ? `<br><small>${day(s.checked)}</small>` : '');
export const mySites = (sites) => {
  const n = (...states) => sites.filter((s) => states.includes(stateOf(s))).length;
  const full = sites.length >= LIMITS.sites;
  return `<div class="head"><div><h1>Cards</h1><p>${sites.length ? `${sites.length} of ${LIMITS.sites} sites` : 'You have no card yet.'}</p></div>${sites.length && !full ? '<a class="btn" href="/new">New card</a>' : ''}</div>
${sites.length ? `<div class="tiles"><div><b>${n('live')}</b><span>Live</span></div><div><b>${n('waiting', 'category')}</b><span>Waiting for us</span></div><div><b>${n('card', 'snippet', 'no', 'stopped', 'held')}</b><span>Waiting for you</span></div></div>
<section class="box list"><table><thead><tr><th scope="col">Card</th><th scope="col">Status</th><th scope="col">Shows on</th><th scope="col">Our card on your page</th><th scope="col">Keywords</th></tr></thead><tbody>${sites.map((s) => `<tr><td><div class="cell"><img src="${s.last ? picture(s.last) : '/empty.svg'}" alt="" width="112" height="63"><div><a href="/sites/${s.id}">${esc(s.last?.title ?? 'No card yet')}</a><small>${esc(siteName(s.url))}</small></div></div></td><td>${badge(s)}</td><td data-h="Shows on">${placesFor(s.category).map((p) => p.replace('Flisk ', '')).join(', ') || 'No place yet'}</td><td data-h="Our card on your page">${onPage(s)}</td><td data-h="Keywords">${keywordList(s.last) || '<small>None</small>'}</td></tr>`).join('')}</tbody></table></section>
${full ? `<p>You have ${LIMITS.sites} sites, the most one person can have. Delete one to add another.</p>` : ''}` : `<section class="box narrow"><h2>Make your first card</h2><p>It starts with the site that will show ours.</p>${addSite}</section>`}
<details class="box quiet"><summary>Leave Flisk Ads</summary><p>Deletes your sites, your cards and the reports you sent.</p><form method="post" action="/forget"><label class="check"><input type="checkbox" name="sure" value="yes" required> Yes, delete everything about me here</label><button class="btn danger">Delete everything</button></form></details>`;
};

export const snippet = (site) => {
  const link = esc(courseLink(host(site.url), site.code));
  return `<a href="${link}" target="_blank" rel="sponsored noopener" style="display:block;max-width:320px;font:15px/1.4 system-ui,sans-serif;color:#1f2328;background:#fff;border:1px solid #d5d9de;border-radius:12px;overflow:hidden;text-decoration:none">
  <img src="https://ads.flisk.si${COURSE.image}" alt="" width="320" height="180" loading="lazy" referrerpolicy="no-referrer" style="display:block;width:100%;height:auto">
  <span style="display:block;padding:10px 14px 12px"><b>${esc(COURSE.title)}</b><br>${esc(COURSE.text)}<br><small style="color:#5a5f64">Partner · learn.flisk.si</small></span>
</a>`;
};

const picture = (card) => `/i/${card.image}`;
const WHEN = (t) => new Date(t).toISOString().slice(0, 10);
const label = (id) => TOPICS[id]?.label ?? id;
const keywordList = (c) => { const ids = JSON.parse(c?.topics || '[]'); return ids.length ? ids.map((id) => esc(label(id))).join(', ') : ''; };

/** What keywords do today, in words. It follows PLACES[..].keywords, so it never says more than the sites do. */
const usesKeywords = (category) => Object.entries(PLACES).filter(([, p]) => p.keywords && (!category || p.takes.includes(category)));
export function keywordsToday(category) {
  if (!usesKeywords().length) return '<b>No site uses keywords yet.</b> You can pick them now and we keep them with your card, but today they do not change where or how often it shows. Flisk Videos comes first.';
  if (category && !usesKeywords(category).length) return `<b>Keywords do nothing for your card today.</b> They work on ${usesKeywords().map(([, p]) => p.site).join(' and ')}, and those do not show your category.`;
  const words = {
    'games-list': '<b>On Flisk Games</b> your card can also show in the list of a kind you pick, for example Racing. Only cards with that keyword show there.',
    'videos-home': '<b>On Flisk Videos</b> the home page has a film of the day. When cards have a subject of that film as a keyword, one of those cards shows that day. When none has, every card has the same chance.',
  };
  const off = Object.values(PLACES).filter((p) => !p.keywords).map((p) => p.site);
  return usesKeywords(category).map(([k]) => words[k]).join(' ') + (off.length ? ` ${new Intl.ListFormat('en-GB').format(off)} ${off.length > 1 ? 'do' : 'does'} not use keywords yet.` : '');
}

/** The keyword picker (docs/adr/0008 and 0009). A plain list of tick boxes; app.js adds the limit and the chips. Numbers come only from a checked Trends file. */
export function picker(site, chosen, trends) {
  const places = placesFor(site.category).map((n) => Object.keys(PLACES).find((k) => PLACES[k].site === n));
  const on = new Set(chosen);
  const nums = trends?.numbers ?? {};
  const live = usesKeywords(site.category);
  const line = (id) => {
    const n = nums[id];
    if (live.length && !live.some(([place]) => fitsPlace(id, place))) return '<small class="num nodata">Not used yet</small>';
    return n ? `<small class="num">${n.people} people <b class="${move(n).toLowerCase()}">${move(n)}</b></small>` : '<small class="num nodata">Not enough people yet</small>';
  };
  const usable = new Set(groupsFor(places).map((g) => g.id));
  const rising = Object.entries(nums).filter(([id, n]) => usable.has(TOPICS[id]?.group) && (!live.length || live.some(([place]) => fitsPlace(id, place))) && (n.before === null || n.people > n.before)).sort((a, b) => b[1].people - a[1].people).slice(0, 5);
  const status = trends?.state === 'ok' && !Object.keys(nums).length ? 'Flisk Trends is running, but no topic has reached 5 people yet. You can still pick keywords.'
    : trends?.state === 'ok'
    ? `Numbers from <a href="https://trends.flisk.si/">Flisk Trends</a>, updated ${WHEN(trends.updated)}. A topic shows a number when at least 5 people opened a game or film of it in the 7 days to that day. Numbers add up the games and films of a topic, so one person can count twice. They are not the number of different visitors.`
    : trends?.state === 'old' ? 'The numbers from Flisk Trends are too old, so we show none. You can still pick keywords.'
      : 'We have no numbers from Flisk Trends right now. You can still pick keywords.';
  return `<fieldset class="picker" data-picker data-most="${MOST}"><legend>Keywords <small>up to ${MOST}, optional</small></legend>
<details class="all"><summary><span>Choose keywords</span><small data-total>${chosen.length ? chosen.map((id) => esc(label(id))).join(', ') : 'None picked'}</small></summary>
<p class="hint">${keywordsToday(site.category)} A keyword is never about the visitor. A person looks at your keywords with your card.</p>
${rising.length ? `<p class="rising"><b>Up this week</b> ${rising.map(([id, n]) => `<button type="button" class="chip" data-pick="${esc(id)}">${esc(label(id))} <small>${n.people}</small></button>`).join('')}</p>` : ''}
<input class="find" type="search" data-find hidden placeholder="Search keywords" aria-label="Search keywords">
<div class="dive">${groupsFor(places).map((g) => {
    const picked = Object.keys(g.topics).filter((id) => on.has(id)).length;
    return `<details${picked ? ' open' : ''} class="${g.place === 'games-list' ? 'play' : g.place === 'videos-home' ? 'watch' : 'both'}"><summary><span>${esc(g.label)}</span><small data-count>${picked ? `${picked} picked` : `${Object.keys(g.topics).length} ${Object.keys(g.topics).length === 1 ? 'topic' : 'topics'}`}</small></summary>
<div class="topics">${Object.entries(g.topics).map(([id, name]) => `<label class="topic"><input type="checkbox" name="topic" value="${esc(id)}"${on.has(id) ? ' checked' : ''}><span>${esc(name)}</span>${line(id)}</label>`).join('')}</div></details>`;
  }).join('')}</div>
<p class="hint" data-status>${status} A busy topic is a hint, not a promise of views.</p></details></fieldset>`;
}

export function sitePage(s, trends) {
  const c = s.last;
  const state = stateOf(s);
  const says = {
    live: `Your card shows on ${new Intl.ListFormat('en-GB').format(placesFor(s.category))} while our card is on your page.${c?.state === 'waiting' ? ' Your change is waiting for a person. The card that was accepted shows until then.' : ''}${c?.state === 'no' ? ` Your last change was not accepted: ${c.reason}` : ''}`,
    waiting: 'You are done. A person looks at every new card. You see the answer here.',
    no: `${c?.reason ?? ''} Change the card and save it, and we look again.`,
    card: 'Start with step 1.', snippet: 'Your card is saved. Now step 2.', held: `We stopped your card: ${s.held} Put it right, then change your card and save it, and a person looks again.`,
    stopped: 'Put our card back and press Check. Yours starts again at once.', category: 'A person will move your site to a category that has a place, or tell you why not.',
  }[state];
  const at = { card: 1, snippet: 2, stopped: 2, waiting: 3, no: 3, category: 3, held: 3, live: 5 }[state];
  const steps = [['Make your card', 'About five minutes'], ['Put ours on your page', 'Then press Check'], ['A person says yes', 'No email, look here'], ['Live', 'While ours is there']]
    .map(([t, sub], i) => { const k = i + 1, stop = k === at && ['no', 'held', 'stopped'].includes(state); return `<li class="${stop ? 'stop' : k < at ? 'done' : k === at ? 'now' : ''}"${k === at ? ' aria-current="step"' : ''}>${t}<small>${k < at ? 'Done' : stop ? 'Needs you' : sub}</small></li>`; }).join('');
  const shown = { title: c?.title || 'Your title', text: c?.text || 'Your text', image: c ? picture(c) : '/empty.svg', by: host(s.url) };
  const left = (name, max) => `<small data-left="${name}">${[...(c?.[name] ?? '')].length}/${max}</small>`;
  return `<p class="crumb"><a href="/">Cards</a></p><div data-part="state"><div class="head"><h1>${esc(siteName(s.url))} ${badge(s)}</h1></div><ol class="steps4">${steps}</ol><p class="say">${esc(says)}</p></div>
<div class="edit"><section class="box"><h2><span class="num1">1</span>Your card</h2><form method="post" action="/sites/${s.id}/card" enctype="multipart/form-data" data-card data-stay>
${field('Title', `<input name="title" required maxlength="${LIMITS.title}" value="${esc(c?.title)}" placeholder="What it is called">`, '', left('title', LIMITS.title))}
${field('Text', `<input name="text" required maxlength="${LIMITS.text}" value="${esc(c?.text)}" placeholder="One line that says why to open it">`, '', left('text', LIMITS.text))}
${field(c ? 'New picture' : 'Picture', `<div class="drop"><img data-p="image" src="${shown.image}" alt="" width="128" height="72"><b data-file>${c ? 'Drop a new picture here, or choose one' : 'Drop a picture here, or choose one'}</b><input name="image" type="file" accept="image/png,image/jpeg,image/webp"${c ? '' : ' required'}></div>`, 'Wide, 16:9. We cut it and make it smaller for you. No moving pictures.')}
${field('Link', `<input name="link" type="text" inputmode="url" autocapitalize="none" spellcheck="false" required maxlength="500" value="${esc(c?.link ?? s.url)}">`, `Where a click goes: a page on ${esc(host(s.url))}`)}
${picker(s, JSON.parse(c?.topics || '[]'), trends)}
<button class="btn">${c ? 'Save changes' : 'Save card'}</button></form></section>
<aside class="box pv" data-preview>${preview(s.category, shown)}</aside>
<section class="box"><h2><span class="num1">2</span>Our card on your page</h2><p>Paste this into the HTML of <a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.url)}</a>, where people see it. It has no script and sets no cookie.</p>
<div class="embed"><div><textarea readonly rows="9" aria-label="HTML to paste" data-copy>${esc(snippet(s))}</textarea><p><button type="button" class="btn plain" data-copy-button hidden>Copy</button></p></div><div>${cardView({ ...COURSE, by: 'learn.flisk.si' })}</div></div>
<p><small>The picture comes from ads.flisk.si, so Cloudflare, which runs it, gets your visitor's IP address, as with any picture from another site.</small></p>
<form method="post" action="/sites/${s.id}/check" class="run" data-stay="here"><button class="btn">Check my page</button> <small>We open your page now, and then once a day. Missing two days in a row stops your card until ours is back.</small></form>
<div data-part="looks">${s.looks.length ? `<ul class="looks">${s.looks.map((l) => `<li><b class="${l.ok ? 'good' : 'bad'}">${l.ok ? 'Found' : 'Not found'}</b> <small>${day(l.at)}</small><br>${esc(l.note)}</li>`).join('')}</ul>` : ''}</div></section>
<details class="box quiet"><summary>Delete this site</summary><p>Your card goes from our sites within about two hours. You can take our card off your page.</p><form method="post" action="/sites/${s.id}/delete"><label class="check"><input type="checkbox" name="sure" value="yes" required> Yes, delete ${esc(siteName(s.url))}</label><button class="btn danger">Delete site</button></form></details></div>`;
}

// The first button of a form is the one that Enter presses. In the form for a yes or a no it is switched off, so a reason and Enter never says yes.
export const reviewPage = (waiting, running) => `<div class="head"><div><h1>Review</h1><p>Would you be happy for a child to see this card, and the site behind it? <a href="/rules">The rules</a></p></div></div>
<h2>Waiting for you${count(waiting)}</h2>${waiting.map((c) => { const look = lookTwice(c.title, c.text, c.link); return `<section class="box"><div class="two"><div>${cardView({ ...c, image: picture(c), by: host(c.url) })}</div><div>
<dl class="facts"><dt>Goes to</dt><dd><a href="${esc(c.link)}" target="_blank" rel="noopener noreferrer nofollow">${esc(c.link)}</a></dd><dt>From</dt><dd>${esc(c.login)}, ${day(c.created)}</dd><dt>Our card</dt><dd>${c.proved ? '<b class="good">On their page</b>' : '<b>Not on their page yet.</b> A yes counts from the day it is.'}</dd>${look.length ? `<dt>Look twice</dt><dd><b class="bad">${esc(look.join(', '))}</b></dd>` : ''}${c.held ? `<dt>On hold</dt><dd><b class="bad">${esc(c.held)}</b> A yes lets the card run again.</dd>` : ''}</dl>
<p>Keywords: ${keywordList(c) || 'none'}. A no stops the card with them.</p>
<form method="post" action="/review"><button disabled hidden></button><input type="hidden" name="card" value="${c.id}">
${field('Category', `<select name="category">${options(c.category)}</select>`)}${field('Reason, for a no', `<input name="reason" maxlength="${LIMITS.reason}" placeholder="What the partner should change">`)}
<div class="acts"><button class="btn" name="answer" value="yes">Yes, show it</button><button class="btn danger" name="answer" value="no">No</button></div></form></div></div></section>`; }).join('') || none('No card is waiting', 'When a partner sends a card, you say yes or no to it here.')}
<h2>Running${count(running)}</h2>${running.map((s) => `<section class="box"><div class="two"><div>${cardView({ ...s.card, image: picture(s.card), by: host(s.url) })}</div><div><dl class="facts"><dt>Category</dt><dd>${CATEGORIES[s.category]}</dd><dt>From</dt><dd>${esc(s.login)}</dd><dt>Keywords</dt><dd>${keywordList(s.card) || 'None'}</dd><dt>Our card</dt><dd>${s.misses ? `<b class="bad">Missing for ${s.misses} ${s.misses === 1 ? 'day' : 'days'}</b>` : '<b class="good">On their page</b>'}</dd>${s.held ? `<dt>On hold</dt><dd><b class="bad">${esc(s.held)}</b></dd>` : ''}</dl>
${s.reports.length ? `<p><b class="bad">Reports</b></p><ul>${s.reports.map((r) => `<li>${esc(r.reason)}</li>`).join('')}</ul>` : ''}
<form method="post" action="/review/hold"><input type="hidden" name="site" value="${s.id}">${s.held ? '<button class="btn">Let it run again</button>' : `${field('Reason', `<input name="reason" required maxlength="${LIMITS.reason}">`)}<button class="btn danger">Stop this card</button>`}</form></div></div></section>`).join('') || none('No partner is live yet', 'Until then, our sites show our own card:', ours())}`;

export const reportPage = (id) => `<section class="box narrow"><h1>Report a card</h1><p>Tell us what is wrong with it. A person reads it. The partner does not see who wrote it.</p><form method="post" action="/report" data-stay><input type="hidden" name="site" value="${esc(id)}">${field('What is wrong?', `<input name="reason" required maxlength="${LIMITS.reason}">`)}<button class="btn">Send report</button></form></section>`;

export const rulesPage = () => `<div class="box text"><h1>Rules</h1><p><b>Your card shows on our sites while our card shows on your page.</b> Every partner gets the same share, big or small.</p>
<h2>Where each category shows</h2><div class="wrap"><table><tr><th>Category</th>${Object.values(PLACES).map((p) => `<th>${p.site}</th>`).join('')}</tr>${Object.entries(CATEGORIES).map(([k, v]) => `<tr><td>${v}</td>${Object.values(PLACES).map((p) => `<td>${p.takes.includes(k) ? 'Yes' : 'No'}</td>`).join('')}</tr>`).join('')}</table></div>
<h2>What we do not show</h2><ul><li>Gambling, also with play money. Alcohol, tobacco, drugs, weapons.</li><li>Anything sexual, cruel or hateful.</li><li>Coins, trading, loans and "get rich" offers.</li><li>Medicine and health promises. Politics and elections.</li><li>Downloads that install something, fake buttons and fake warnings.</li><li>Sites with pop-ups or redirects, and sites that copy the work of others.</li><li>Anything for people over 12 only.</li></ul>
<h2>Keywords</h2><ul><li>Pick up to 3 from our list, which follows <a href="https://trends.flisk.si/">Flisk Trends</a>. You cannot type your own.</li><li>${keywordsToday()}</li><li>A keyword never gives you a place that your category does not have.</li><li>The rules above still apply. A person looks at the keywords with the card, and a no is a no to the whole card.</li></ul>
<h2>Our card on your page</h2><ul><li>Leave it as it is, with the word "Partner" and with <code>rel="sponsored"</code>. Search engines ask for that on exchanged links.</li><li>Put it where people see it. Do not ask anybody to click it, and do not click it yourself to help us.</li></ul><p>We can stop a card that breaks a rule. We say why on your page here. <a href="https://flisk.si/privacy/">Privacy</a></p></div>`;

export const privacyPage = () => `<div class="box text"><h1>Privacy</h1><p>What ads.flisk.si keeps, and who can see it.</p>
<h2>When you see a card</h2><p>Nothing about you is kept. Every visitor of a page gets the same list of cards. We do not count who saw one. Cloudflare, which runs this site, gets your IP address to send you the picture. Flisk Analytics counts clicks on Flisk sites, without cookies.</p>
<h2>When you are a partner</h2><table><tr><th>What</th><th>How long</th></tr><tr><td>Your GitHub name and number</td><td>Until you delete your last site</td></tr><tr><td>Your sites, their categories, your cards and pictures</td><td>Until you delete the site. Of older cards only the last accepted one is kept</td></tr><tr><td>The keywords of your card (up to 3, from our list)</td><td>As long as the card</td></tr><tr><td>The results of the last 30 looks at your page</td><td>Until you delete the site</td></tr><tr><td>Who said yes or no to your card, when and why</td><td>Until you delete the site</td></tr></table>
<p>Everybody can see your card and the name of your site. Only you and the people who review cards see the rest.</p>
<h2>When you report a card</h2><p>We keep your GitHub number and what you wrote until a person has settled the report, or until you press Delete everything on <a href="/">Cards</a>.</p>
<h2>Cookies</h2><table><tr><th>Cookie</th><th>What it holds</th><th>How long</th></tr><tr><td><code>__Host-flisk_ads</code></td><td>Your GitHub name and number, and a signature. It keeps you signed in</td><td>7 days</td></tr><tr><td><code>__Host-flisk_ads_state</code></td><td>A random value that protects the sign-in</td><td>10 minutes</td></tr></table><p>The Flisk bar at the top sets its own cookies for all flisk.si sites, for the look and the products you opened. Flisk Analytics keeps a random visit id in <code>sessionStorage</code> until you close the tab.</p>
<h2>Who else gets something</h2><p>When you open one of your sites here, we read a public file of <a href="https://trends.flisk.si/">Flisk Trends</a> (at most once a day, kept by Cloudflare). We send nothing to it about you or your visitors. login.flisk.si signs you in with GitHub. The typeface loads from raw.githubusercontent.com. Once a day we open the page you gave us, as <code>flisk-ads/1.0</code>.</p>
<p>Questions: <a href="https://github.com/flisk-sh/ads/issues">open an issue</a>. Issues are public.</p></div>`;
