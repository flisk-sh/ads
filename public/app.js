// Makes the card form nicer: a preview while you type, a picture cut to 16:9 and made small in the browser, and a Copy button.
// Without this file the form still works, with a picture of at most 100 KB.
const form = document.querySelector('[data-card]');
if (form) {
  const box = document.querySelector('[data-preview]');
  const show = (sel, name, empty) => { box.querySelector(sel).textContent = form.elements[name].value || empty; };
  form.addEventListener('input', () => { show('b', 'title', 'Your title'); show('p', 'text', 'Your text'); });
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
      box.querySelector('img').src = URL.createObjectURL(small);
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
    for (const d of picker.querySelectorAll('details')) {
      const n = d.querySelectorAll('input:checked').length;
      d.querySelector('[data-count]').textContent = n ? `${n} picked` : `${d.querySelectorAll('input').length} topics`;
    }
    for (const c of picker.querySelectorAll('[data-pick]')) c.setAttribute('aria-pressed', boxes.find((b) => b.value === c.dataset.pick)?.checked ?? false);
  };
  picker.addEventListener('change', refresh);
  picker.addEventListener('click', (e) => {
    const chip = e.target.closest('[data-pick]');
    if (!chip) return;
    const box = boxes.find((b) => b.value === chip.dataset.pick);
    if (box && (box.checked || !box.disabled)) { box.checked = !box.checked; box.closest('details').open = true; refresh(); }
  });
  refresh();
}
