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
