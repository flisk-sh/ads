// Draws a card as one of our sites shows it, or alone. The page that frames this one says what: { type: 'ads:show', looks, card, scheme }.
// Everything a person typed goes in as text, never as HTML.
const SITES = { 'games-list': ['games', 'Flisk Games'], 'videos-home': ['videos', 'Flisk Videos'], 'voto-board': ['voto', 'Voto'], 'ranker-side': ['ranker', 'Flisk Ranker'] };
const el = (tag, className, ...inside) => { const e = document.createElement(tag); if (className) e.className = className; e.append(...inside); return e; };

function mock(place, { title, text, image, by, label = 'Partner' }) {
  const [look, site] = SITES[place];
  const picture = () => Object.assign(el('img'), { src: image, alt: '', width: 320, height: 180 });
  const name = el('b', '', title), line = el('p', '', text);
  const who = (more = '') => el('p', 'by', el('b', '', label), ` · ${by}${more}`);
  const paid = label === 'Sponsored';
  const ad = {
    'games-list': () => [picture(), el('div', '', Object.assign(el('i', '', (by[0] ?? '').toUpperCase()), { ariaHidden: 'true' }), el('div', '', name, line, who()))],
    'videos-home': () => [picture(), el('div', '', name, line, who())],
    'voto-board': () => [picture(), el('div', '', who(paid ? ' · not a launch' : ' · not a launch, and nobody paid for it'), name, line)],
    'ranker-side': () => [el('span', 'lbl', `${label} · ${by}`), picture(), name, line, el('p', 'by', paid ? 'Kept apart from the list. It never changes a rank.' : 'Kept apart from the list. Nobody paid for it, and it never changes a rank.')],
  }[place]();
  const ghost = () => [el('div', 'ghost'), el('div', 'ghost')];
  return el('div', `mock ${look}`, el('div', 'bar', site), el('div', 'page', ...ghost(), el('div', 'ad', ...ad), ...ghost()));
}

const alone = ({ title, text, image, by, label = 'Partner' }) => el('div', 'card', Object.assign(el('img'), { src: image, alt: '', width: 320, height: 180 }), el('div', '', el('b', '', title), el('p', '', text), el('small', '', `${label} · ${by}`)));

const out = document.getElementById('out');
addEventListener('message', (e) => {
  if (e.origin !== location.origin || e.source !== parent || e.data?.type !== 'ads:show') return;
  const { looks, card, scheme } = e.data;
  // The frame is see-through only when both pages have the same colour scheme.
  document.documentElement.style.colorScheme = scheme;
  const drawn = looks.map((place) => (place === 'card' ? alone(card) : mock(place, card)));
  out.replaceChildren(looks.length > 1 ? el('div', 'mocks', ...drawn) : drawn[0]);
});
new ResizeObserver(() => parent.postMessage({ type: 'ads:height', height: out.getBoundingClientRect().height }, location.origin)).observe(out);
parent.postMessage({ type: 'ads:ready' }, location.origin);
