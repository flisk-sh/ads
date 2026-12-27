// Adds the typeface of every Flisk site. A stylesheet link in index.html would keep the page blank until flisk.si answers.
const font = document.createElement('link');
font.rel = 'stylesheet';
font.href = 'https://flisk.si/assets/fonts/flisk-sans.css?v=1';
document.head.append(font);
