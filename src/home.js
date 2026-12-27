// The start page for a visitor who is not signed in (docs/adr/0011). Every claim about places, categories and keywords is made from
// places.js, topics.js, rules.js and store.js, so the page changes when the exchange does. Without a script it still says everything.
import { CATEGORIES, PLACES, placesFor } from './places.js';
import { fitsPlace, GROUPS, MOST, TOPICS } from './topics.js';
import { LIMITS } from './rules.js';
import { MISSES } from './store.js';

const COLORS = ['light-dark(#6a4be0,#b0a2ff)', 'light-dark(#a86500,#ffc94d)', 'light-dark(#1a7f5a,#5fd3a4)', 'light-dark(#c2417f,#ff8fc0)'];
const NAMES = Object.entries(PLACES);
const list = (names) => new Intl.ListFormat('en-GB').format(names);
const logo = (p) => `<span class="logo"><img src="/site/logos/${p.logo}.svg" alt="" width="24" height="24"></span>`;
const start = '<a class="btn" href="/auth/start">Make your card</a>';
const icon = (d) => `<svg viewBox="0 0 34 34" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;

const hero = () => {
  const kinds = Object.keys(CATEGORIES).filter((c) => placesFor(c).length);
  const says = (c) => `<b>${CATEGORIES[c]}:</b> ${list(placesFor(c))}`;
  return `<section class="hero"><div class="wrap"><div class="stage" id="stage"><svg class="wires" aria-hidden="true"></svg>
<div class="copy"><h1>Make one card. <span class="px">We route it.</span></h1>
<p class="lead">A picture, a line of text and a link to your site. It shows on Flisk sites that fit it, for as long as our card is on yours. Nobody pays.</p>
<div class="acts">${start}<a class="btn alt" href="#preview">Try the preview</a></div></div>
<div class="flow"><div class="node"><span class="ball" id="you">${icon('<rect x="4" y="6" width="26" height="22" rx="4"/><path d="m5 23 7-7 5 5 4-4 8 8"/><circle cx="22" cy="12.5" r="1.6"/>')}</span><b>Your card</b><span class="cap">your site</span></div>
<span class="key" id="key">${CATEGORIES[kinds[0]]}</span><canvas id="tile" role="img" aria-label="Two glass cards that change places, the Flisk Ads mark"></canvas></div>
<div class="say"><p id="say">${says(kinds[0])}</p><button type="button" id="pause" hidden>Pause</button></div>
<ul class="kinds" id="routes" data-kinds="${kinds.join(' ')}">${NAMES.map(([, p], i) => `<li style="--c:${COLORS[i % COLORS.length]}" data-takes="${p.takes.join(' ')}"><a class="kind" href="${p.url}"><span class="led"></span>${logo(p)}<span class="nm">${p.site}<i>${p.spot}</i></span><span class="drift" aria-hidden="true">${p.takes.map((c) => `<span data-kind="${c}">${CATEGORIES[c]}</span>`).join('')}</span></a></li>`).join('')}</ul>
</div></div></section>`;
};

const preview = (mock) => {
  const card = { title: 'Your title here', text: 'One line that says why to open it', image: '/site/sample.svg', by: 'your-site.com' };
  return `<section class="alt"><div class="wrap" id="preview"><h2>See it on each site <em>while you type</em></h2>
<div class="try"><form id="try" class="panel"><h3>Your card</h3>
<label>Title<input name="title" maxlength="${LIMITS.title}" placeholder="${card.title}" autocomplete="off"></label>
<label>Text<input name="text" maxlength="${LIMITS.text}" placeholder="${card.text}" autocomplete="off"></label>
<label>Your site<input name="by" maxlength="100" placeholder="${card.by}" autocapitalize="none" spellcheck="false" autocomplete="off"></label>
<label>Picture<input name="image" type="file" accept="image/png,image/jpeg,image/webp"></label>
<p class="note">This stays in your browser. Nothing is sent or saved here.</p></form>
<div class="places">${NAMES.map(([k]) => mock(k, card)).join('')}</div></div></div></section>`;
};

const routing = (keywordsToday) => `<section><div class="wrap" id="routing"><h2>Your category<br><em>picks the sites</em></h2>
<div class="board" id="board"><div class="jobs" id="jobs"><p class="cap">Your site is about</p>${Object.entries(CATEGORIES).map(([c, name], i) => `<button type="button" data-open="${c}" aria-pressed="${!i}"><b>${name}</b><small>${placesFor(c).length} of ${NAMES.length} sites</small></button>`).join('')}</div>
<div class="tables">${Object.entries(CATEGORIES).map(([c, name]) => `<div class="table" id="to-${c}"><h3>${name}</h3><p class="cap">${placesFor(c).length ? `Shows on ${placesFor(c).length} of ${NAMES.length}` : 'No site takes this yet'}</p>
<ol>${NAMES.map(([, p]) => { const yes = p.takes.includes(c); return `<li class="${yes ? 'yes' : 'no'}">${logo(p)}<div><b>${p.site}</b><small>${p.spot}</small></div><span class="ticks"></span><span class="res">${yes ? 'shows' : 'not here'}</span></li>`; }).join('')}</ol>
<p class="note">${placesFor(c).length ? keywordsToday(c) : 'A person moves your site to a category that has a place, or tells you why not.'}</p></div>`).join('')}</div></div></div></section>`;

const chance = () => `<section class="alt"><div class="wrap"><h2>No bids, no ranking.<br><em>The same chance for each card</em></h2>
<div class="duo" id="duo"><div><h3>What no site asks</h3><ul class="panel">${['What you pay', 'How big your site is', 'Who is looking', 'How many clicks you had'].map((t, i) => `<li style="--i:${i}">${t}<span>not asked</span></li>`).join('')}</ul></div>
<span class="arrow" aria-hidden="true">→</span>
<div class="glow"><h3>How a site picks a card</h3><div class="paper"><p class="r">1. The category fits <span>always</span></p><p class="r">2. A keyword matches <span>if any does</span></p><p class="r">3. One card <span>at random</span></p><div class="sum"><span class="cap">You pay</span><b>$0</b></div></div></div></div>
<div class="fee"><h3><span>$0</span> on both sides.</h3><p class="note">Every visitor of a page gets the same list of cards. When no partner’s card fits, the site shows our own.</p></div></div></section>`;

const keywords = () => {
  const on = NAMES.filter(([, p]) => p.keywords);
  if (!on.length) return '';
  const usable = Object.keys(TOPICS).filter((id) => on.some(([k]) => fitsPlace(id, k))).length;
  return `<section><div class="wrap" id="keywords"><h2>Up to ${MOST} keywords,<br><em>from a list of</em> <span class="px">${usable}</span></h2><p class="lead">A keyword is about what the page shows, never about the visitor. You pick from our list and cannot type your own.</p>
<div class="dir">${on.map(([k, p]) => `<div><div><h3>${logo(p)}${p.site}</h3><p class="cap">${p.by}</p></div><ul>${GROUPS.filter((g) => g.place === k && Object.keys(g.topics).some((id) => fitsPlace(id, k))).map((g) => { const t = Object.values(g.topics); return `<li><b>${g.label.replace(/^Films: /, '')}</b><span>${t.slice(0, 3).join(', ')}${t.length > 3 ? ` and ${t.length - 3} more` : ''}</span></li>`; }).join('')}</ul></div>`).join('')}</div></div></section>`;
};

const ours = (code) => `<section class="alt"><div class="wrap" id="ours"><h2>Our card on your page<br><em>keeps yours up</em></h2>
<div class="trio"><div class="three">
<div><h3>What you paste</h3><ul><li>Plain HTML<span>one link, one picture</span></li><li>Script<span class="g">none</span></li><li>Cookie<span class="g">none</span></li><li>For search engines<span>marked as sponsored</span></li></ul></div>
<div><h3>What we check</h3><ul><li>Your page<span>once a day</span></li><li>Missing for a day<span>your page here says so</span></li><li>Missing ${MISSES} days in a row<span class="b">your card stops</span></li><li>Back again<span class="g">it starts by itself</span></li></ul></div>
<div><h3>What we keep</h3><ul><li>Your GitHub name<span>until your last site is gone</span></li><li>Site, card and checks<span>until you delete the site</span></li><li>Who saw a card<span class="g">not counted</span></li><li>Your visitors<span class="g">no cookie, no count</span></li></ul></div></div>
<div class="dark"><p class="cap">The piece you paste, with your own code in it</p><pre tabindex="0">${code}</pre></div></div>
<div class="strip"><div><b>${LIMITS.sites}</b><p>sites for one person<span>with one card each</span></p></div><div><b>${LIMITS.title} + ${LIMITS.text}</b><p>characters<span>for the title and the text</span></p></div><div><b>${MISSES} days</b><p>without our card<span>and yours stops until it is back</span></p></div></div>
<p class="note">The picture in our card comes from ads.flisk.si, so Cloudflare, which runs it, gets your visitor’s IP address, as with any picture from another site.</p></div></section>`;

const steps = () => `<section><div class="wrap" id="steps"><h2>Live in <span class="px">four</span> steps</h2>
<ol class="steps">${[['Add your site', 'Its address and what it is about.'], ['Make your card', 'A title, a line of text, a picture and a link.'], ['Paste our card', 'Press Check, and we look for it on your page.'], ['A person says yes', 'You read the answer here. We send no email.']].map(([t, s], i) => `<li><b>${i + 1}</b><h3>${t}</h3><p>${s}</p></li>`).join('')}</ol>
<div class="refuse"><h3>A person looks at every card. It has to be fine for a child to see.</h3><p>No gambling, alcohol, tobacco, drugs or weapons. Nothing sexual, cruel or hateful. No coins, trading or loans, no health promises, no politics. <a href="/rules">Read all the rules</a></p></div></div></section>`;

/** `mock`, `keywordsToday` and `code` (the snippet, already escaped) come from page.js, which the signed-in pages use too. */
export const landing = ({ mock, keywordsToday, code }) => `${hero()}${preview(mock)}${routing(keywordsToday)}${chance()}${keywords()}${ours(code)}${steps()}
<section class="end"><div class="wrap"><div><h2>Your site<br><em>for ours.</em></h2><div class="acts">${start}<a class="btn alt" href="https://github.com/flisk-sh/ads">Open source, MIT</a></div>
<p class="note">You sign in with GitHub. This page’s typeface, Flisk Sans, loads from GitHub (raw.githubusercontent.com), which receives your IP address when your browser fetches it.</p></div><div class="badge"><img src="/icon.svg" alt="" width="130" height="130"></div></div></section>`;

export const homeHeader = `<a class="skip" href="#main">Skip to content</a><header class="nav"><div class="in"><a class="brand" href="/"><img src="/icon.svg" alt="" width="26" height="26">Flisk Ads</a>
<nav aria-label="Flisk Ads"><a href="#preview">Preview</a><a href="#routing">Routing</a><a href="#keywords">Keywords</a><a href="/rules">Rules</a></nav><div class="right"><a class="quiet" href="/auth/start">Sign in</a><a class="btn sm" href="/auth/start">Make your card</a></div></div></header>`;
