// The start page: the moving first screen, the preview that you can type into, and the routing table.
// Everything a visitor reads is in the HTML. Without this script the page still says all of it.
document.documentElement.classList.add('js');
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)');
const still = () => REDUCED.matches;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// ---- routing: one table at a time, its lines filling one after another
const tables = $$('.table');
const says = new Map(); // category -> its name and its sites, read from the tables
for (const t of tables) {
  $$('li', t).forEach((li, i) => li.style.setProperty('--i', i));
  says.set(t.id.slice(3), { name: $('h3', t).textContent, sites: $$('.yes b', t).map((b) => b.textContent) });
}
{
  const buttons = $$('#jobs button');
  const open = (b) => {
    buttons.forEach((x) => x.setAttribute('aria-pressed', x === b));
    tables.forEach((t) => { t.hidden = t.id !== `to-${b.dataset.open}`; t.classList.toggle('play', !t.hidden); });
  };
  buttons.forEach((b) => b.addEventListener('click', () => open(b)));
  open(buttons[0]);
}

// ---- first screen: one category after another, and a line to every site that takes it
{
  const stage = $('#stage'), svg = $('.wires', stage), canvas = $('#tile'), you = $('#you'), key = $('#key'), say = $('#say'), pause = $('#pause'), routes = $('#routes');
  const kinds = routes.dataset.kinds.split(' ');
  const rows = $$('li', routes), leds = rows.map((r) => $('.led', r));
  const color = rows.map((r) => r.style.getPropertyValue('--c'));
  const takes = rows.map((r) => r.dataset.takes.split(' '));
  let tile = null, turn = 0, paused = false, seen = true;

  for (const box of $$('.drift', stage)) {
    const chips = [...box.children], row = document.createElement('div');
    for (let n = 0; n < 2; n++) row.append(...chips.map((c) => c.cloneNode(true))); // two equal halves
    row.style.setProperty('--t', `${chips.length * 7}s`);
    box.replaceChildren(row);
  }

  const add = (c) => {
    const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    if (c) { p.setAttribute('class', 'on'); p.style.setProperty('--c', c); }
    svg.append(p);
    return p;
  };
  const line = add(), wires = rows.map(() => add());
  const draw = () => {
    const o = svg.getBoundingClientRect();
    const at = (e) => { const r = e.getBoundingClientRect(); return { l: r.left - o.left, r: r.right - o.left, b: r.bottom - o.top, x: r.left - o.left + r.width / 2, y: r.top - o.top + r.height / 2 }; };
    const a = at(you), c = at(canvas), w = c.r - c.l;
    line.setAttribute('d', `M${a.r} ${a.y}L${c.l + w * 0.2} ${a.y}`);
    leds.forEach((led, i) => {
      const e = at(led);
      if (e.l > c.r - w * 0.25) {
        const x = c.r - w * 0.25, m = (e.l - x) * 0.55;
        wires[i].setAttribute('d', `M${x} ${c.y}C${x + m} ${c.y} ${e.l - m - 8} ${e.y} ${e.l - 8} ${e.y}`);
      } else { // one column: down the left edge, then into the row
        const x = e.l - 17, y = c.b - w * 0.1;
        wires[i].setAttribute('d', `M${c.x} ${y}C${c.x} ${y + 46} ${x} ${y + 4} ${x} ${y + 64}L${x} ${e.y - 11}Q${x} ${e.y} ${x + 11} ${e.y}`);
      }
    });
  };
  new ResizeObserver(draw).observe(stage);
  void document.fonts?.ready.then(draw);

  // A short bright dash that runs along a wire.
  const send = (path, c, live, ms) => new Promise((done) => {
    const n = path.getTotalLength(), L = 34, dash = add(c), t0 = performance.now();
    dash.classList.add('dash');
    dash.setAttribute('d', path.getAttribute('d'));
    dash.style.strokeDasharray = `0 ${n}`;
    const step = (now) => {
      const k = Math.min(1, Math.max(0, now - t0) / ms), e = k < 0.5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2;
      if (k === 1 || !live()) { dash.remove(); done(); return; }
      dash.style.strokeDasharray = `${L} ${n + L}`;
      dash.style.strokeDashoffset = L - e * (n + L);
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });
  /** Lights the sites that take this category. Without one, all lines rest. */
  const light = (kind) => rows.forEach((r, i) => {
    const on = !!kind && takes[i].includes(kind);
    r.classList.toggle('on', on);
    r.classList.toggle('off', !!kind && !on);
    wires[i].setAttribute('class', on ? 'on' : '');
    wires[i].style.setProperty('--c', color[i]);
    if (on) svg.append(wires[i]);
    $$('.drift span', r).forEach((s) => s.classList.toggle('hot', s.dataset.kind === kind));
  });
  const list = new Intl.ListFormat('en-GB');
  const tell = (kind) => {
    const { name, sites } = says.get(kind), b = document.createElement('b');
    b.textContent = `${name}:`;
    say.replaceChildren(b, ` ${list.format(sites)}`);
  };

  const resting = () => document.hidden || paused || !seen;
  const go = async () => {
    const id = ++turn, live = () => turn === id;
    if (still()) { key.textContent = says.get(kinds[0]).name; tell(kinds[0]); light(kinds[0]); return; }
    for (let i = 0; live(); i = (i + 1) % kinds.length) {
      while (resting() && live()) await wait(300);
      if (!live()) return;
      const kind = kinds[i];
      light();
      key.textContent = says.get(kind).name;
      you.classList.add('hit'); await wait(110); you.classList.remove('hit');
      key.classList.add('hit'); await send(line, 'var(--acc)', live, 520); key.classList.remove('hit');
      if (!live()) return;
      tell(kind);
      tile?.kick();
      await wait(170);
      await Promise.all(wires.map((w, n) => takes[n].includes(kind) && send(w, color[n], live, 620)));
      if (!live()) return;
      light(kind);
      await wait(2300);
    }
  };
  pause.addEventListener('click', () => {
    paused = !paused;
    stage.classList.toggle('paused', paused);
    pause.textContent = paused ? 'Play' : 'Pause';
    tile?.pause(paused);
  });
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; }).observe(stage);
  const motion = () => { pause.hidden = still(); void go(); };
  REDUCED.addEventListener('change', motion);
  draw();
  motion();

  // The 3D library is large, so it is fetched after the page is there. Until then, and without WebGL, the icon stands in.
  const load = (src) => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.append(s); });
  const later = async () => {
    try {
      await load('/site/vendor/three.min.js');
      await load('/site/tile.js');
      tile = window.fliskTile(canvas, REDUCED);
      if (tile) { canvas.classList.add('ready'); tile.pause(paused); }
    } catch { /* the icon stays */ }
  };
  if (document.readyState === 'complete') void later(); else addEventListener('load', later);
}

// ---- the preview: what you type and the picture you choose stay in this page
{
  const form = $('#try'), box = $('.places');
  const put = (name, text) => $$(`[data-p=${name}]`, box).forEach((el) => { el.textContent = text; });
  const host = (v) => v.trim().replace(/^[a-z]+:\/\//i, '').split(/[/?#]/)[0];
  const show = () => {
    const { title, text, by } = form.elements, site = host(by.value) || by.placeholder;
    put('title', title.value.trim() || title.placeholder);
    put('text', text.value.trim() || text.placeholder);
    put('by', site);
    put('who', `Partner · ${site}`);
    put('initial', site[0].toUpperCase());
  };
  form.addEventListener('input', show);
  form.addEventListener('submit', (e) => e.preventDefault());
  addEventListener('pageshow', show); // the browser may have put back what was typed
  let url;
  form.elements.image.addEventListener('change', async (e) => {
    const input = e.target, file = input.files[0];
    input.setCustomValidity('');
    if (!file) return;
    try { (await createImageBitmap(file)).close(); } catch {
      input.setCustomValidity('This file is not a picture that your browser can open.');
      input.reportValidity();
      return;
    }
    if (url) URL.revokeObjectURL(url);
    url = URL.createObjectURL(file);
    $$('[data-p=image]', box).forEach((el) => { el.src = url; });
  });
}
