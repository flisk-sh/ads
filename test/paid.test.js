// Media buying and paid ads (docs/adr/0023).
import { expect, test } from 'bun:test';
import { DAY, site } from './helpers.js';

test('what one visitor and one sale cost is worked out, and only its owner sees it', async () => {
  const s = site();
  expect(await s.to(await s.send('/api/spend', { as: 2, form: { place: 'Reddit', cost: '12,50', visitors: '50', sales: '2' } }))).toBe('/spend?done=noted');
  await s.send('/api/spend', { as: 2, form: { place: 'Google', cost: '30', visitors: '0', sales: '1' } });
  const got = await s.get('/api/spend', 2);
  expect(got.buys[0]).toMatchObject({ place: 'Reddit', cost: '12.50', says: 'One visitor cost €0.25. One sale cost €6.25.' });
  expect(got.buys[1].says).toBe('No visitor yet. One sale cost €30.00.');
  expect(got.best).toBe('Your cheapest sales came from Reddit: €6.25 for one sale.');
  expect((await s.get('/api/spend', 3)).buys).toEqual([]);
  const at = `/api/spend/${got.buys[0].id}`;
  expect((await s.send(at, { as: 3, form: { place: 'x', cost: '1', visitors: '1', sales: '1' } })).status).toBe(404);
  expect((await s.send(`${at}/delete`, { as: 3, form: {} })).status).toBe(404);
  expect((await s.send(at, { as: 2, form: { place: 'x', cost: 'a lot', visitors: '1', sales: '1' } })).status).toBe(400);
  await s.send(`${at}/delete`, { as: 2, form: {} });
  expect((await s.get('/api/spend', 2)).buys).toHaveLength(1);
  await s.send('/api/forget', { as: 2, form: { sure: 'yes' } });
  expect((await s.get('/api/spend', 2)).buys).toEqual([]);
});

test('a paid ad shows without ours on the page, marked Sponsored, until the paid day ends', async () => {
  const s = site();
  const id = await s.addSite(2);
  const offer = (form, as = 2) => s.send(`/api/sites/${id}/offer`, { as, form });
  expect((await offer({ amount: '20', email: 'a@game.example.com' })).status).toBe(400); // no ad yet
  await s.send(`/api/sites/${id}/card`, { as: 2, form: s.card() });
  expect((await offer({ amount: '2', email: 'a@game.example.com' })).status).toBe(400);
  expect((await offer({ amount: '20', email: 'nobody' })).status).toBe(400);
  expect((await offer({ amount: '20', email: 'a@game.example.com' }, 3)).status).toBe(404);
  expect(await s.to(await offer({ amount: '20', email: 'a@game.example.com' }))).toBe('/advertise?done=offered');
  expect((await s.get('/api/todo')).offers).toBe(1);
  expect((await s.get('/api/review', 1)).offers[0]).toMatchObject({ amount: 20, email: 'a@game.example.com', paidUntil: null });
  await s.yes();
  expect(await s.place()).toEqual([]);

  const pay = (until, as = 1) => s.send('/api/review/paid', { as, form: { site: id, until } });
  expect((await pay('2027-01-31', 2)).status).toBe(404);
  expect((await pay('2026-12-01')).status).toBe(400);
  expect((await pay('2027-02-31')).status).toBe(400);
  await pay('2026-12-27');
  expect(await s.place()).toMatchObject([{ label: 'Sponsored', title: 'Koi Pond' }]);
  expect(await s.page(id)).toMatchObject({ state: 'live', paidUntil: '2026-12-27' });
  expect((await s.get('/api/todo')).offers).toBe(0);
  expect((await s.get('/api/review', 1)).running).toMatchObject([{ paid: true }]);

  s.clock.t += 3 * DAY;
  expect(await s.place()).toEqual([]);
  expect((await s.page(id)).state).toBe('snippet');
});

test('a paid ad can be stopped, and taking the offer back deletes the email', async () => {
  const s = site();
  const id = await s.addSite(2);
  await s.send(`/api/sites/${id}/card`, { as: 2, form: s.card() });
  await s.send(`/api/sites/${id}/offer`, { as: 2, form: { amount: '20', email: 'a@game.example.com' } });
  await s.yes();
  await s.send('/api/review/paid', { as: 1, form: { site: id, until: '2027-01-31' } });
  await s.send('/api/review/hold', { as: 1, form: { site: id, reason: 'Broken link' } });
  expect(await s.place()).toEqual([]);
  await s.send(`/api/sites/${id}/withdraw`, { as: 2, form: {} });
  expect(s.row(id)).toMatchObject({ offer: null, contact: null });
});

test('an offer can be refused, a new one after a paid time is told again, and a paid ad without a yes waits', async () => {
  const s = site();
  const id = await s.addSite(2);
  await s.send(`/api/sites/${id}/card`, { as: 2, form: s.card() });
  const offer = () => s.send(`/api/sites/${id}/offer`, { as: 2, form: { amount: '20', email: 'a@game.example.com' } });
  await offer();
  expect((await s.send('/api/review/decline', { as: 2, form: { site: id } })).status).toBe(404);
  await s.send('/api/review/decline', { as: 1, form: { site: id } });
  expect(s.row(id)).toMatchObject({ offer: null, contact: null });
  await offer();
  await s.send('/api/review/paid', { as: 1, form: { site: id, until: '2026-12-27' } });
  expect((await s.page(id)).state).toBe('waiting');
  s.clock.t += 3 * DAY;
  expect((await s.get('/api/todo')).offers).toBe(1);
  expect((await s.get('/api/review', 1)).offers[0].paidUntil).toBeNull();
});
