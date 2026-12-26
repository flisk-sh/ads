// The pages of ads.flisk.si. Server-rendered, no framework. Everything a person typed goes through esc().
import { CATEGORIES, COURSE, courseLink, PLACES, placesFor } from './places.js';
import { fitsPlace, groupsFor, MOST, TOPICS } from './topics.js';
import { move } from './trends.js';
import { LIMITS, lookTwice } from './rules.js';
import { MISSES } from './store.js';
import { CSS } from './style.js';

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const host = (url) => new URL(url).hostname;
const day = (t) => new Date(t).toISOString().slice(0, 16).replace('T', ' ') + ' UTC';
const field = (label, input, hint = '') => `<label class="field"><span>${label}</span>${input}${hint ? `<small>${hint}</small>` : ''}</label>`;
const options = (now) => Object.entries(CATEGORIES).map(([k, v]) => `<option value="${k}"${k === now ? ' selected' : ''}>${v}</option>`).join('');

export function shell(title, body, { user, reviewer, note, error, path } = {}) {
  const link = (href, text) => `<a href="${href}"${path === href ? ' aria-current="page"' : ''}>${text}</a>`;
  const account = user
    ? `${link('/', 'My sites')}${reviewer ? link('/review', 'Review') : ''}<form method="post" action="/auth/out"><button class="link">Sign out ${esc(user.login)}</button></form>`
    : '<a href="/auth/start">Sign in</a>';
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title>
<meta name="description" content="A free ad exchange. Show our card on your site, and your card shows on Flisk Games, Flisk Videos, Voto and Flisk Ranker."><link rel="icon" href="/favicon.ico" sizes="16x16 32x32 48x48"><link rel="icon" href="/icon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="stylesheet" href="https://flisk.si/assets/fonts/flisk-sans.css?v=1"><style>${CSS}</style>
<script src="https://flisk.si/assets/bar.js" data-product="Ads" data-accent="#4f46e5" data-text="Show our card, and we show yours." defer></script><script src="https://flisk.si/assets/footer.js" defer></script>
<script defer data-domain="ads.flisk.si" src="https://flisk.sh/a.js"></script><script defer src="/app.js"></script></head><body>
<header><a class="logo" href="/"><img src="/icon.svg" alt="" width="28" height="28">Flisk Ads</a><nav>${link('/rules', 'Rules')}${account}</nav></header>
<main>${note ? `<p class="note" role="status">${esc(note)}</p>` : ''}${error ? `<p class="note bad" role="alert">${esc(error)}</p>` : ''}${body}</main></body></html>`;
}

export const cardView = ({ title, text, image, by, label = 'Partner' }) =>
  `<div class="card"><img src="${esc(image)}" alt="" width="320" height="180"><div><b>${esc(title)}</b><p>${esc(text)}</p><small>${esc(label)} · ${esc(by)}</small></div></div>`;
const none = (title, text, more = '') => `<section class="box none"><b>${title}</b><p>${text}</p>${more}</section>`;
const count = (list) => `<span class="count">${list.length}</span>`;
const ours = () => cardView({ ...COURSE, by: 'learn.flisk.si', label: 'From Flisk' });

export const landing = () => `<section class="hero"><div><h1>Show our card. We show yours.</h1>
<p>Put one small card on your site, and your card shows on <a href="${PLACES['games-list'].url}">Flisk Games</a>, <a href="${PLACES['videos-home'].url}">Flisk Videos</a>, <a href="${PLACES['voto-board'].url}">Voto</a> and <a href="${PLACES['ranker-side'].url}">Flisk Ranker</a>. Free, with no money on either side and no tracking.</p>
<p><a class="btn" href="/auth/start">Start with GitHub</a></p></div>${ours()}</section>
<ol class="steps"><li><b>Add your site</b><p>Its address and what it is about.</p></li><li><b>Make your card</b><p>A title, a line of text and a picture.</p></li><li><b>Paste our card</b><p>One piece of HTML. No script.</p></li><li><b>A person says yes</b><p>Then your card is live. You see it here, and we send no email.</p></li></ol>
<p>Your site should be free to use and fine for a child to see. <a href="/rules">Read the rules</a>.</p>`;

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
const badge = (s) => { const [text, kind] = STATES[stateOf(s)]; return `<span class="state ${kind}">${text}</span>`; };

export const mySites = (sites) => `<h1>My sites</h1>${sites.map((s) => `<a class="row" href="/sites/${s.id}"><b>${esc(host(s.url))}</b><span>${CATEGORIES[s.category]}</span>${badge(s)}</a>`).join('') || '<p>You have no site here yet. Add the first one.</p>'}
${sites.length < LIMITS.sites ? `<section class="box"><h2>Add a site</h2><form method="post" action="/sites" data-stay>
${field('The page that will show our card', '<input name="url" type="text" inputmode="url" autocapitalize="none" autocomplete="url" spellcheck="false" required placeholder="https://your-site.com/" maxlength="500">', 'Your home page is the best one. We open this page to check. An app on Ship is fine too: use its address that ends in .app.flisk.si.')}
${field('What it is about', `<select name="category" required><option value="">Choose</option>${options()}</select>`, 'It decides where your card can show: <a href="/rules">see the table</a>. "Something else" shows nowhere until we find a place for it.')}
<button class="btn">Add site</button></form></section>` : `<p>You have ${LIMITS.sites} sites, the most one person can have. Delete one to add another.</p>`}
<section class="box quiet"><h2>Leave</h2><p>Deletes your sites, your cards and the reports you sent.</p><form method="post" action="/forget"><label class="check"><input type="checkbox" name="sure" value="yes" required> Yes, delete everything about me here</label><button class="btn plain">Delete everything</button></form></section>`;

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
  return `<p><a href="/">My sites</a></p><div data-part="state"><h1>${esc(host(s.url))} ${badge(s)}</h1><p>${esc(says)}</p></div>
<section class="box"><h2>1. Your card</h2><div class="two"><form method="post" action="/sites/${s.id}/card" enctype="multipart/form-data" data-card data-stay>
${field('Title', `<input name="title" required maxlength="${LIMITS.title}" value="${esc(c?.title)}">`, `Up to ${LIMITS.title} characters`)}
${field('Text', `<input name="text" required maxlength="${LIMITS.text}" value="${esc(c?.text)}">`, `Up to ${LIMITS.text} characters`)}
${field('Link', `<input name="link" type="text" inputmode="url" autocapitalize="none" spellcheck="false" required maxlength="500" value="${esc(c?.link ?? s.url)}">`, `A page on ${esc(host(s.url))}`)}
${field(c ? 'New picture' : 'Picture', `<input name="image" type="file" accept="image/png,image/jpeg,image/webp"${c ? '' : ' required'}>`, 'Wide, 16:9. We make it smaller for you. No moving pictures.')}
${picker(s, JSON.parse(c?.topics || '[]'), trends)}
<button class="btn">${c ? 'Save changes' : 'Save card'}</button></form>
<div data-preview><small>How it looks</small>${cardView({ title: c?.title || 'Your title', text: c?.text || 'Your text', image: c ? picture(c) : '/empty.svg', by: host(s.url) })}</div></div></section>
<section class="box"><h2>2. Our card on your page</h2><p>Paste this into the HTML of <a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.url)}</a>, where people see it. It has no script and sets no cookie. The picture comes from ads.flisk.si, so Cloudflare, which runs it, gets your visitor's IP address, as with any picture from another site.</p>
<textarea readonly rows="7" aria-label="HTML to paste" data-copy>${esc(snippet(s))}</textarea><p><button type="button" class="btn plain" data-copy-button hidden>Copy</button></p></section>
<section class="box"><h2>3. Check</h2><p>We open your page and look for the card. After that we look once a day. When it is missing two days in a row, your card stops until ours is back.</p>
<form method="post" action="/sites/${s.id}/check" data-stay="here"><button class="btn">Check my page</button></form>
<div data-part="looks">${s.looks.length ? `<ul class="looks">${s.looks.map((l) => `<li><b class="${l.ok ? 'good' : 'bad'}">${l.ok ? 'Found' : 'Not found'}</b> ${day(l.at)}<br>${esc(l.note)}</li>`).join('')}</ul>` : ''}</div></section>
<section class="box quiet"><h2>Delete this site</h2><p>Your card goes from our sites within about two hours. You can take our card off your page.</p><form method="post" action="/sites/${s.id}/delete"><label class="check"><input type="checkbox" name="sure" value="yes" required> Yes, delete ${esc(host(s.url))}</label><button class="btn plain">Delete site</button></form></section>`;
}

// The first button of a form is the one that Enter presses. In the form for a yes or a no it is switched off, so a reason and Enter never says yes.
export const reviewPage = (waiting, running) => `<h1>Review</h1><p class="lead">Would you be happy for a child to see this card, and the site behind it? <a href="/rules">The rules</a></p>
<h2>Waiting for you${count(waiting)}</h2>${waiting.map((c) => { const look = lookTwice(c.title, c.text, c.link); return `<section class="box"><div class="two"><div>${cardView({ ...c, image: picture(c), by: host(c.url) })}</div><div>
<p><a href="${esc(c.link)}" target="_blank" rel="noopener noreferrer nofollow">${esc(c.link)}</a><br>by ${esc(c.login)}, ${day(c.created)}</p>
<p>Keywords: ${keywordList(c) || 'none'}. A no stops the card with them.</p>
<p>${c.proved ? '<b class="good">Our card is on their page</b>' : '<b>Our card is not on their page yet.</b> A yes counts from the day it is.'}</p>${look.length ? `<p><b class="bad">Look twice:</b> ${esc(look.join(', '))}</p>` : ''}
${c.held ? `<p><b class="bad">On hold:</b> ${esc(c.held)} A yes lets the card run again.</p>` : ''}
<form method="post" action="/review"><button disabled hidden></button><input type="hidden" name="card" value="${c.id}">
${field('Category', `<select name="category">${options(c.category)}</select>`)}${field('Reason, for a no', `<input name="reason" maxlength="${LIMITS.reason}">`)}
<button class="btn" name="answer" value="yes">Yes, show it</button> <button class="btn plain" name="answer" value="no">No</button></form></div></div></section>`; }).join('') || none('No card is waiting', 'When a partner sends a card, you say yes or no to it here.')}
<h2>Running${count(running)}</h2>${running.map((s) => `<section class="box"><div class="two"><div>${cardView({ ...s.card, image: picture(s.card), by: host(s.url) })}</div><div><p>${CATEGORIES[s.category]}${keywordList(s.card) ? `, keywords: ${keywordList(s.card)}` : ''}, by ${esc(s.login)}${s.misses ? `, our card missing for ${s.misses} ${s.misses === 1 ? 'day' : 'days'}` : ''}</p>
${s.reports.length ? `<p><b class="bad">Reports</b></p><ul>${s.reports.map((r) => `<li>${esc(r.reason)}</li>`).join('')}</ul>` : ''}${s.held ? `<p><b class="bad">On hold:</b> ${esc(s.held)}</p>` : ''}
<form method="post" action="/review/hold"><input type="hidden" name="site" value="${s.id}">${s.held ? '<button class="btn">Let it run again</button>' : `${field('Reason', `<input name="reason" required maxlength="${LIMITS.reason}">`)}<button class="btn plain">Stop this card</button>`}</form></div></div></section>`).join('') || none('No partner is live yet', 'Until then, our sites show our own card:', ours())}`;

export const reportPage = (id) => `<h1>Report a card</h1><p>Tell us what is wrong with it. A person reads it. The partner does not see who wrote it.</p><form method="post" action="/report" data-stay><input type="hidden" name="site" value="${esc(id)}">${field('What is wrong?', `<input name="reason" required maxlength="${LIMITS.reason}">`)}<button class="btn">Send report</button></form>`;

export const rulesPage = () => `<h1>Rules</h1><p><b>Your card shows on our sites while our card shows on your page.</b> Every partner gets the same share, big or small.</p>
<h2>Where each category shows</h2><table><tr><th>Category</th>${Object.values(PLACES).map((p) => `<th>${p.site}</th>`).join('')}</tr>${Object.entries(CATEGORIES).map(([k, v]) => `<tr><td>${v}</td>${Object.values(PLACES).map((p) => `<td>${p.takes.includes(k) ? 'Yes' : 'No'}</td>`).join('')}</tr>`).join('')}</table>
<h2>What we do not show</h2><ul><li>Gambling, also with play money. Alcohol, tobacco, drugs, weapons.</li><li>Anything sexual, cruel or hateful.</li><li>Coins, trading, loans and "get rich" offers.</li><li>Medicine and health promises. Politics and elections.</li><li>Downloads that install something, fake buttons and fake warnings.</li><li>Sites with pop-ups or redirects, and sites that copy the work of others.</li><li>Anything for people over 12 only.</li></ul>
<h2>Keywords</h2><ul><li>Pick up to 3 from our list, which follows <a href="https://trends.flisk.si/">Flisk Trends</a>. You cannot type your own.</li><li>${keywordsToday()}</li><li>A keyword never gives you a place that your category does not have.</li><li>The rules above still apply. A person looks at the keywords with the card, and a no is a no to the whole card.</li></ul>
<h2>Our card on your page</h2><ul><li>Leave it as it is, with the word "Partner" and with <code>rel="sponsored"</code>. Search engines ask for that on exchanged links.</li><li>Put it where people see it. Do not ask anybody to click it, and do not click it yourself to help us.</li></ul><p>We can stop a card that breaks a rule. We say why on your page here. <a href="https://flisk.si/privacy/">Privacy</a></p>`;

export const privacyPage = () => `<h1>Privacy</h1><p>What ads.flisk.si keeps, and who can see it.</p>
<h2>When you see a card</h2><p>Nothing about you is kept. Every visitor of a page gets the same list of cards. We do not count who saw one. Cloudflare, which runs this site, gets your IP address to send you the picture. Flisk Analytics counts clicks on Flisk sites, without cookies.</p>
<h2>When you are a partner</h2><table><tr><th>What</th><th>How long</th></tr><tr><td>Your GitHub name and number</td><td>Until you delete your last site</td></tr><tr><td>Your sites, their categories, your cards and pictures</td><td>Until you delete the site. Of older cards only the last accepted one is kept</td></tr><tr><td>The keywords of your card (up to 3, from our list)</td><td>As long as the card</td></tr><tr><td>The results of the last 30 looks at your page</td><td>Until you delete the site</td></tr><tr><td>Who said yes or no to your card, when and why</td><td>Until you delete the site</td></tr></table>
<p>Everybody can see your card and the name of your site. Only you and the people who review cards see the rest.</p>
<h2>When you report a card</h2><p>We keep your GitHub number and what you wrote until a person has settled the report, or until you press Delete everything on <a href="/">My sites</a>.</p>
<h2>Cookies</h2><table><tr><th>Cookie</th><th>What it holds</th><th>How long</th></tr><tr><td><code>__Host-flisk_ads</code></td><td>Your GitHub name and number, and a signature. It keeps you signed in</td><td>7 days</td></tr><tr><td><code>__Host-flisk_ads_state</code></td><td>A random value that protects the sign-in</td><td>10 minutes</td></tr></table><p>The Flisk bar at the top sets its own cookies for all flisk.si sites, for the look and the products you opened. Flisk Analytics keeps a random visit id in <code>sessionStorage</code> until you close the tab.</p>
<h2>Who else gets something</h2><p>When you open one of your sites here, we read a public file of <a href="https://trends.flisk.si/">Flisk Trends</a> (at most once a day, kept by Cloudflare). We send nothing to it about you or your visitors. login.flisk.si signs you in with GitHub. The typeface loads from raw.githubusercontent.com. Once a day we open the page you gave us, as <code>flisk-ads/1.0</code>.</p>
<p>Questions: <a href="https://github.com/flisk-sh/ads/issues">open an issue</a>. Issues are public.</p>`;
