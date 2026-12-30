// The categories, the places on Flisk sites and which category fits which place (docs/adr/0007). A change here is a pull request.
export const CATEGORIES = {
  games: 'Games',
  learning: 'Learning',
  'video-and-film': 'Video and film',
  'art-and-music': 'Art and music',
  'developer-tools': 'Developer tools',
  'books-and-news': 'Books and news',
  other: 'Something else',
};

// `keywords`: does the site choose by keyword today (docs/adr/0008)? Set it to true only when the site's own release is live: the words for partners follow it.
export const PLACES = {
  'games-list': { site: 'Flisk Games', url: 'https://games.flisk.si/', keywords: true, takes: ['games', 'learning', 'video-and-film', 'art-and-music', 'developer-tools'] },
  'videos-home': { site: 'Flisk Videos', url: 'https://videos.flisk.si/', keywords: true, takes: ['games', 'learning', 'video-and-film', 'art-and-music', 'books-and-news'] },
  // Products of every kind launch on Voto, so every category fits (docs/adr/0002).
  'voto-board': { site: 'Voto', url: 'https://voto.flisk.si/', keywords: false, takes: ['games', 'learning', 'video-and-film', 'art-and-music', 'developer-tools', 'books-and-news'] },
  // People come to Ranker for open source products (docs/adr/0002).
  'ranker-side': { site: 'Flisk Ranker', url: 'https://ranker.flisk.si/', keywords: false, takes: ['games', 'learning', 'developer-tools'] },
};

export const placesFor = (category) => Object.values(PLACES).filter((p) => p.takes.includes(category)).map((p) => p.site);

// What we show in exchange: the free course. `campaign` names the place, never the visitor (docs/adr/0003).
export const COURSE = {
  title: 'Build and ship your own app',
  text: 'A free course in Node and React. Finish it and get a certificate.',
  image: '/course.png',
  link: 'https://learn.flisk.si/courses/node-react',
};
// Flisk Ship, shown beside the partners' cards on every place (docs/adr/0024). It has no topics, so it is never picked for a keyword.
export const SHIP = {
  id: 'ship',
  title: 'Deploy in one click',
  text: 'Pick a GitHub repo and Flisk Ship puts it online, with a link to share.',
  image: '/ship.png',
  link: 'https://ship.flisk.si/',
};
export const shipLink = (campaign) => `${SHIP.link}?utm_source=flisk&utm_medium=partner&utm_campaign=${encodeURIComponent(campaign)}`;
/** For a partner with its own ad manager (docs/adr/0022): our ad as fields and pictures. It adds the link, with their own code. */
export const MATERIALS = {
  title: COURSE.title,
  button: 'Start free course',
  pictures: [[600, 500], [1456, 180], [640, 200]].map(([width, height]) => ({ width, height, path: `/materials/course-${width}x${height}.png` })),
};
export const courseLink = (source, campaign) => `${COURSE.link}?utm_source=${encodeURIComponent(source)}&utm_medium=partner&utm_campaign=${encodeURIComponent(campaign)}`;
