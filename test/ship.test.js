import { expect, test } from 'bun:test';
import { ORIGIN, site } from './helpers.js';

const cards = async (s, place) => (await (await s.send(`/api/place/${place}`)).json()).cards;

test('every place shows Flisk Ship, with a link that names the place', async () => {
  const s = site();
  for (const place of ['games-list', 'videos-home', 'voto-board', 'ranker-side']) {
    const [ship, course] = await cards(s, place);
    expect(ship).toEqual({ id: 'ship', title: 'Deploy in one click', text: expect.any(String), link: `https://ship.flisk.si/?utm_source=flisk&utm_medium=partner&utm_campaign=${place}`, image: `${ORIGIN}/ship.png`, by: 'ship.flisk.si', label: 'From Flisk', topics: [] });
    expect(course.id).toBe('course');
  }
});

// The sites cut what is longer, so a long title or text would show half.
test('the Ship ad fits the limits of an ad', async () => {
  const [ship] = await cards(site(), 'ranker-side');
  expect(ship.title.length).toBeLessThanOrEqual(40);
  expect(ship.text.length).toBeLessThanOrEqual(90);
});
