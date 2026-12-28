// The menu says how the cards are doing, first what needs the partner.
import { expect, test } from 'bun:test';
import type { Site } from '../src/api.ts';
import { cardsSignal, liveOf } from '../src/menu.ts';

const site = (id: string, tone: Site['tone'], stateText: string): Site => ({ id, url: '', name: `${id}.com`, host: '', category: '', state: '', stateText, tone, places: [], placeKeys: [], proved: true, misses: 0, checked: null, card: null, keywords: [], manager: false, page: null, paidUntil: null });
const live = site('a', 'success', 'Live'), refused = site('b', 'error', 'Not accepted');
const on = { isSignedIn: true, isReviewer: false, path: '/' };

test('a card that is not accepted is louder than one that runs', () => {
  expect(cardsSignal([live])).toEqual({ text: '1 live', tone: 'good' });
  expect(cardsSignal([live, refused])).toEqual({ text: '1 to fix', tone: 'bad' });
  expect(cardsSignal([])).toBeUndefined();
});

test('the alert leads to the card, and is gone on its own page', () => {
  const known = { sites: [live, refused] };
  expect(liveOf({ ...on, known }).alert).toEqual({ title: 'b.com', detail: 'Not accepted', action: 'Put it right', to: '/sites/b' });
  expect(liveOf({ ...on, known, path: '/sites/b' }).alert).toBeUndefined();
});

test('signed out there is only Start, and Review is for reviewers', () => {
  const rows = (o: Partial<Parameters<typeof liveOf>[0]>) => liveOf({ ...on, known: {}, ...o }).first?.[0]?.items.map((i) => i.label);
  expect(rows({ isSignedIn: false })).toEqual(['Start', 'Pay to be shown']);
  expect(rows({})).toEqual(['Your sites', 'Affiliates', 'Ads you paid for', 'Pay to be shown']);
  expect(rows({ isReviewer: true })).toEqual(['Your sites', 'Affiliates', 'Ads you paid for', 'Pay to be shown', 'Review']);
});
