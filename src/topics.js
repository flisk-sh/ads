// The keywords a card may have (docs/adr/0008). A fixed list that follows the topic ids of Flisk Trends and the labels of the games catalogue.
// A partner never types a keyword. A change here is a pull request.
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
  { id: 'film', label: 'Kinds of film', place: 'videos-home', topics: { 'film:documentary': 'Documentaries', 'film:short': 'Short films', 'film:music': 'Music films' } },
  { id: 'about', label: 'What it is about', place: 'both', topics: Object.fromEntries(Object.entries({
    animals: 'Animals', buildings: 'Buildings', cars: 'Cars', city: 'Cities', computers: 'Computers', food: 'Food', history: 'History', machines: 'Machines', magic: 'Magic',
    monsters: 'Monsters', mountains: 'Mountains', nature: 'Nature', sea: 'Sea', sky: 'Sky', space: 'Space', weather: 'Weather', winter: 'Winter',
  }).map(([k, v]) => [`about:${k}`, v])) },
];

export const MOST = 3;
export const TOPICS = Object.fromEntries(GROUPS.flatMap((g) => Object.entries(g.topics).map(([id, label]) => [id, { id, label, group: g.id, place: g.place }])));
export const isTopic = (id) => Object.hasOwn(TOPICS, id);

/** The groups a site of this category can use: those that have a place which takes its category. */
export const groupsFor = (places) => GROUPS.filter((g) => g.place === 'both' || places.includes(g.place));
