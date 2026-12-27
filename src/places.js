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

// `spot`: where on the site the card stands (docs/adr/0002). `logo`: its picture in public/site/logos. `by`: what its keywords follow.
// `keywords`: does the site choose by keyword today (docs/adr/0008)? Set it to true only when the site's own release is live: the words for partners follow it.
export const PLACES = {
  'games-list': { site: 'Flisk Games', url: 'https://games.flisk.si/', logo: 'games', spot: 'one card in the list of games', by: 'The kind of a list of games', keywords: true, takes: ['games', 'learning', 'video-and-film', 'art-and-music', 'developer-tools'] },
  'videos-home': { site: 'Flisk Videos', url: 'https://videos.flisk.si/', logo: 'videos', spot: 'between two rows on the home page', by: 'The film of the day', keywords: true, takes: ['games', 'learning', 'video-and-film', 'art-and-music', 'books-and-news'] },
  // Products of every kind launch on Voto, so every category fits (docs/adr/0002).
  'voto-board': { site: 'Voto', url: 'https://voto.flisk.si/', logo: 'voto', spot: 'under the board', keywords: false, takes: ['games', 'learning', 'video-and-film', 'art-and-music', 'developer-tools', 'books-and-news'] },
  // People come to Ranker for open source products (docs/adr/0002).
  'ranker-side': { site: 'Flisk Ranker', url: 'https://ranker.flisk.si/', logo: 'ranker', spot: 'in the marked box beside the list', keywords: false, takes: ['games', 'learning', 'developer-tools'] },
};

export const placesFor = (category) => Object.values(PLACES).filter((p) => p.takes.includes(category)).map((p) => p.site);

// What we show in exchange: the free course. `campaign` names the place, never the visitor (docs/adr/0003).
export const COURSE = {
  title: 'Build and ship your own app',
  text: 'A free course in Node and React. Finish it and get a certificate.',
  image: '/course.png',
  link: 'https://learn.flisk.si/courses/node-react',
};
export const courseLink = (source, campaign) => `${COURSE.link}?utm_source=${encodeURIComponent(source)}&utm_medium=partner&utm_campaign=${encodeURIComponent(campaign)}`;
