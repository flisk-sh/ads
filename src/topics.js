// The keywords a card may have (docs/adr/0008). A fixed list that follows the topic ids of Flisk Trends and the labels of the games catalogue.
// A partner never types a keyword. A change here is a pull request.
// Films follow the subjects of Flisk Videos (src/subjects.js there); "society" and "The Americas" are left out because they lean to politics.
// Left out on purpose: shooters, survivors, fighting, brawlers, destruction, "18 and over" and money (docs/adr/0007 and 0008).
export const GROUPS = [
  { id: 'kind:driving', label: 'Driving and flying', place: 'games-list', topics: { 'kind:racing': 'Racing', 'kind:drifting': 'Drifting', 'kind:road-trip': 'Road trips', 'kind:escape': 'Escapes', 'kind:flying': 'Flying', 'kind:docking': 'Docking' } },
  { id: 'kind:puzzle', label: 'Puzzle', place: 'games-list', topics: { 'kind:merge': 'Merge', 'kind:sliding': 'Sliding', 'kind:sorting': 'Sorting', 'kind:packing': 'Packing', 'kind:route': 'Find the route', 'kind:word': 'Words' } },
  { id: 'kind:arcade', label: 'Arcade', place: 'games-list', topics: { 'kind:timing': 'Timing', 'kind:slicing': 'Slicing', 'kind:brick-breaker': 'Brick breakers', 'kind:pinball': 'Pinball', 'kind:maze': 'Maze chases', 'kind:collection': 'Many small games' } },
  { id: 'kind:explore', label: 'Explore', place: 'games-list', topics: { 'kind:open-world': 'Open worlds', 'kind:walk': 'Places to walk', 'kind:vehicle': 'Odd vehicles', 'kind:underwater': 'Under water', 'kind:story': 'Stories' } },
  { id: 'kind:strategy', label: 'Strategy', place: 'games-list', topics: { 'kind:tower-defence': 'Tower defence', 'kind:base-battle': 'Base battles', 'kind:auto-battler': 'Auto battlers', 'kind:kitchen': 'Kitchens' } },
  { id: 'kind:simulation', label: 'Simulation', place: 'games-list', topics: { 'kind:building': 'Building', 'kind:nature': 'Nature', 'kind:village': 'Villages' } },
  { id: 'kind:action', label: 'Action', place: 'games-list', topics: { 'kind:platformer': 'Jump and run', 'kind:adventure': 'Action adventure', 'kind:hide-and-seek': 'Hide and seek' } },
  { id: 'kind:sport', label: 'Sport', place: 'games-list', topics: { 'kind:basketball': 'Basketball', 'kind:skateboarding': 'Skateboarding', 'kind:snowboarding': 'Snowboarding' } },
  { id: 'kind:party', label: 'Party and quiz', place: 'games-list', topics: { 'kind:guess-your-friends': 'Guess your friends', 'kind:quiz': 'Quizzes' } },
  { id: 'kind:idle', label: 'Idle', place: 'games-list', topics: { 'kind:clicker': 'Clickers', 'kind:pet': 'Raise a pet' } },
  { id: 'kind:cards', label: 'Cards', place: 'games-list', topics: { 'kind:duel': 'Card duels' } },
  { id: 'play', label: 'How people play', place: 'games-list', topics: { 'play:body': 'Play with your body', 'play:daily': 'A new one every day', 'play:friends': 'With friends' } },
  { id: 'watch:space', label: 'Films: Space', place: 'videos-home', topics: { 'watch:space-moon': 'The Moon', 'watch:space-planets': 'Planets and life out there', 'watch:space-flight': 'Space flight' } },
  { id: 'watch:art', label: 'Films: Art and film', place: 'videos-home', topics: { 'watch:art-animation': 'Animation', 'watch:art-painting': 'Painting and design', 'watch:art-fiction': 'Fiction', 'watch:art-comedy': 'Comedy' } },
  { id: 'watch:computers', label: 'Films: Computers', place: 'videos-home', topics: { 'watch:computers-linux': 'Linux', 'watch:computers-retro': 'Old computers', 'watch:computers-open-web': 'The open web', 'watch:computers-privacy': 'Privacy', 'watch:computers-ai': 'Artificial intelligence', 'watch:computers-blender': '3D and Blender' } },
  { id: 'watch:cities', label: 'Films: Cities', place: 'videos-home', topics: { 'watch:cities-cycling': 'Cycling', 'watch:cities-streets': 'Streets and suburbs', 'watch:cities-places': 'Life in a city' } },
  { id: 'watch:history', label: 'Films: History', place: 'videos-home', topics: { 'watch:history-middle-ages': 'The Middle Ages', 'watch:history-people': 'People and their past' } },
  { id: 'watch:science', label: 'Films: Science', place: 'videos-home', topics: { 'watch:science-physics': 'Physics', 'watch:science-chemistry': 'Chemistry', 'watch:science-life': 'Living things', 'watch:science-mind': 'The mind', 'watch:science-maths': 'Mathematics', 'watch:science-earth': 'The Earth' } },
  { id: 'watch:nature', label: 'Films: Nature', place: 'videos-home', topics: { 'watch:nature-animals': 'Animals', 'watch:nature-sea': 'The sea', 'watch:nature-wild': 'Wild places' } },
  { id: 'watch:music', label: 'Films: Music', place: 'videos-home', topics: { 'watch:music-concerts': 'Concerts', 'watch:music-instruments': 'Strange instruments', 'watch:music-electronic': 'Electronic music', 'watch:music-jazz': 'Jazz', 'watch:music-dance': 'Dance' } },
  { id: 'watch:making', label: 'Films: Making things', place: 'videos-home', topics: { 'watch:making-restoration': 'Restoring toys', 'watch:making-inventions': 'Inventions', 'watch:making-repair': 'Repair', 'watch:making-craft': 'Craft' } },
  { id: 'watch:life', label: 'Films: People', place: 'videos-home', topics: { 'watch:life-family': 'Family', 'watch:life-school': 'School', 'watch:life-food': 'Food', 'watch:life-sport': 'Sport', 'watch:life-travel': 'Travel' } },
  { id: 'about', label: 'What it is about', place: 'both', topics: Object.fromEntries(Object.entries({
    animals: 'Animals', buildings: 'Buildings', cars: 'Cars', city: 'Cities', computers: 'Computers', food: 'Food', history: 'History', machines: 'Machines', magic: 'Magic',
    monsters: 'Monsters', mountains: 'Mountains', nature: 'Nature', sea: 'Sea', sky: 'Sky', space: 'Space', weather: 'Weather', winter: 'Winter',
  }).map(([k, v]) => [`about:${k}`, v])) },
];

export const MOST = 3;
/** The id Flisk Trends uses for a topic: play-driving-racing, how-friends, about-sea, watch-space-moon (its public history.json). */
export const trendsId = (id) => {
  const [type, rest] = id.split(':');
  if (type === 'kind') return `play-${GROUPS.find((g) => id in g.topics).id.slice(5)}-${rest}`;
  if (type === 'play') return `how-${rest}`;
  return `${type}-${rest}`;
};
export const TOPICS = Object.fromEntries(GROUPS.flatMap((g) => Object.entries(g.topics).map(([id, label]) => [id, { id, label, group: g.id, place: g.place }])));
export const BY_TRENDS = {};
export const isTopic = (id) => Object.hasOwn(TOPICS, id);

/** The groups a site of this category can use: those that have a place which takes its category. */
export const groupsFor = (places) => GROUPS.filter((g) => g.place === 'both' || places.includes(g.place));
for (const id of Object.keys(TOPICS)) BY_TRENDS[trendsId(id)] = id;

// The shared subjects that a film of Flisk Videos can have (topicsOf there). Flisk Games chooses by the kind of its lists only, so a shared subject or a way to play matches nothing there.
const FILM_SUBJECTS = new Set(['space', 'computers', 'city', 'history', 'nature', 'animals', 'sea', 'food'].map((k) => `about:${k}`));
/** Can this topic ever match at this place? */
export const fitsPlace = (id, place) => { const t = TOPICS[id]; return Boolean(t) && (place === 'games-list' ? id.startsWith('kind:') : t.place === place || FILM_SUBJECTS.has(id)); };
