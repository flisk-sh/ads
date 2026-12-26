// Makes the card form nicer: a preview while you type, a picture cut to 16:9 and made small in the browser, and a Copy button.
// Without this file the form still works, with a picture of at most 100 KB.
const form = document.querySelector('[data-card]');
if (form) {
  form.classList.add('js'); // the file field becomes a place to drop a picture
  const each = (name, fn) => document.querySelectorAll(`[data-p=${name}]`).forEach(fn);
  const show = (name, empty) => {
    const field = form.elements[name];
    each(name, (el) => { el.textContent = field.value || empty; });
    form.querySelector(`[data-left=${name}]`).textContent = `${[...field.value].length}/${field.maxLength}`;
  };
  const words = () => { show('title', 'Your title'); show('text', 'Your text'); };
  const drop = form.querySelector('.drop');
  for (const [type, on] of [['dragover', true], ['dragleave', false], ['drop', false]]) drop.addEventListener(type, () => drop.classList.toggle('over', on));
  form.addEventListener('input', words);
  addEventListener('pageshow', words); // the browser may have put back what was typed
  form.elements.image.addEventListener('change', async (e) => {
    const input = e.target, file = input.files[0];
    if (!file) return;
    try {
      const pic = await createImageBitmap(file);
      const canvas = Object.assign(document.createElement('canvas'), { width: 640, height: 360 });
      const scale = Math.max(640 / pic.width, 360 / pic.height);
      const g = canvas.getContext('2d');
      g.fillStyle = '#fff';
      g.fillRect(0, 0, 640, 360);
      g.drawImage(pic, (640 - pic.width * scale) / 2, (360 - pic.height * scale) / 2, pic.width * scale, pic.height * scale);
      let small;
      for (const q of [0.86, 0.7, 0.5]) { small = await new Promise((done) => canvas.toBlob(done, 'image/jpeg', q)); if (small.size <= 100000) break; }
      const files = new DataTransfer();
      files.items.add(new File([small], 'card.jpg', { type: 'image/jpeg' }));
      input.files = files.files;
      const url = URL.createObjectURL(small);
      each('image', (el) => { el.src = url; });
      form.querySelector('[data-file]').textContent = `${file.name} is ready. Drop another to change it.`;
      input.setCustomValidity('');
    } catch {
      input.setCustomValidity('This file is not a picture that your browser can open.');
      input.reportValidity();
    }
  });
}
const copy = document.querySelector('[data-copy-button]');
if (copy && navigator.clipboard) {
  copy.hidden = false;
  copy.addEventListener('click', async () => { await navigator.clipboard.writeText(document.querySelector('[data-copy]').value); copy.textContent = 'Copied'; setTimeout(() => { copy.textContent = 'Copy'; }, 2000); });
}

// The keyword picker: no more than the allowed number, chips for what rises, and a count on each group.
const picker = document.querySelector('[data-picker]');
if (picker) {
  const most = Number(picker.dataset.most);
  const boxes = [...picker.querySelectorAll('input[name=topic]')];
  const refresh = () => {
    const left = most - boxes.filter((b) => b.checked).length;
    for (const b of boxes) b.disabled = left <= 0 && !b.checked;
    const names = boxes.filter((b) => b.checked).map((b) => b.nextElementSibling.textContent);
    picker.querySelector('[data-total]').textContent = names.join(', ') || 'None picked';
    for (const d of picker.querySelectorAll('.dive details')) {
      const n = d.querySelectorAll('input:checked').length;
      const all = d.querySelectorAll('input').length;
      d.querySelector('[data-count]').textContent = n ? `${n} picked` : `${all} ${all === 1 ? 'topic' : 'topics'}`;
    }
    for (const c of picker.querySelectorAll('[data-pick]')) { const on = boxes.find((b) => b.value === c.dataset.pick)?.checked ?? false; c.setAttribute('aria-pressed', on); c.disabled = left <= 0 && !on; }
  };
  picker.addEventListener('change', refresh);
  picker.addEventListener('click', (e) => {
    const chip = e.target.closest('[data-pick]');
    if (!chip) return;
    const box = boxes.find((b) => b.value === chip.dataset.pick);
    if (box && (box.checked || !box.disabled)) { box.checked = !box.checked; box.closest('details').open = true; refresh(); }
  });
  const find = picker.querySelector('[data-find]');
  find.hidden = false;
  find.addEventListener('keydown', (e) => { if (e.key === 'Enter') e.preventDefault(); }); // it looks, it does not save
  find.addEventListener('input', () => {
    const want = find.value.trim().toLowerCase();
    for (const d of picker.querySelectorAll('.dive details')) {
      const group = d.querySelector('summary span').textContent.toLowerCase().includes(want);
      let hits = 0;
      for (const t of d.querySelectorAll('.topic')) { t.hidden = !group && !t.querySelector('span').textContent.toLowerCase().includes(want); hits += !t.hidden; }
      d.hidden = !hits;
      d.open = want ? hits > 0 : !!d.querySelector('input:checked');
    }
  });
  addEventListener('pageshow', refresh);
  refresh();
}

// Forms send themselves without leaving the page, so a no from us or a press on Check never throws away what somebody typed.
// data-stay: go on when it worked, or say here what is wrong. data-stay="here": stay also when it worked, and renew the parts that changed.
const unsaved = (f) => !!f && [...f.elements].some((e) => e.name && (e.type === 'file' ? e.files.length > 0 : e.type === 'checkbox' ? e.checked !== e.defaultChecked : 'defaultValue' in e && e.value !== e.defaultValue));
// Leaving with an unsaved card asks first. Not after a press on a button that is meant to leave, such as Delete site.
let leaving = false;
addEventListener('beforeunload', (e) => { if (!leaving && unsaved(document.querySelector('[data-card]'))) e.preventDefault(); });
document.addEventListener('submit', (e) => { if (!e.target.matches('[data-stay]')) leaving = true; });
const tell = (f, text, bad) => {
  document.querySelectorAll('main > .note, [data-stay] > .note').forEach((n) => n.remove());
  const p = Object.assign(document.createElement('p'), { className: bad ? 'note bad' : 'note', textContent: text });
  p.setAttribute('role', bad ? 'alert' : 'status');
  f.append(p);
  p.scrollIntoView({ block: 'nearest' });
};
for (const f of document.querySelectorAll('form[data-stay]')) {
  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    const button = f.querySelector('button.btn');
    if (button.disabled) return;
    const body = new FormData(f);
    button.disabled = true;
    try {
      const res = await fetch(f.action, { method: 'POST', body, headers: { accept: 'application/json' } });
      const { to, error } = await res.json().catch(() => ({}));
      if (!to) return tell(f, error || 'That did not work. Nothing you typed is lost. Please try again in a minute.', true);
      if (f.dataset.stay !== 'here') { leaving = true; return void location.assign(to); }
      const page = await fetch(to);
      if (!page.ok) throw new Error(page.status);
      const fresh = new DOMParser().parseFromString(await page.text(), 'text/html');
      for (const part of document.querySelectorAll('[data-part]')) { const now = fresh.querySelector(`[data-part="${part.dataset.part}"]`); if (now) part.replaceWith(now); }
      history.replaceState(null, '', to);
      const said = fresh.querySelector('main > .note')?.textContent ?? 'Done.';
      tell(f, unsaved(document.querySelector('[data-card]')) ? `${said} Your card in step 1 is not saved yet: press ${document.querySelector('[data-card] .btn').textContent}.` : said, false);
    } catch {
      tell(f, 'That did not work. Nothing you typed is lost. Please try again in a minute.', true);
    } finally {
      button.disabled = false;
      if (document.activeElement === document.body) button.focus({ preventScroll: true }); // a switched-off button loses the focus
    }
  });
}
