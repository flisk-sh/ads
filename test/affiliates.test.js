import { describe, expect, test } from 'bun:test';
import { site } from './helpers.js';

const PRODUCT = { name: 'Koi Pro', url: 'https://koi.example.com/', reward: '30% of each sale' };

/** A maker (GitHub number 2) with one product. */
async function maker() {
  const s = site();
  const post = (path, form = {}, as = 2) => s.send(path, { as, form });
  const list = async (as = 2) => (await s.get('/api/products', as)).products;
  await post('/api/products', PRODUCT);
  const [{ id }] = await list();
  return { ...s, post, list, id, at: `/api/products/${id}` };
}

describe('Affiliates (docs/adr/0015)', () => {
  test('a maker adds a product and a code, writes its sales, and changes the product', async () => {
    const s = await maker();
    expect(await s.to(await s.post(`${s.at}/codes`, { code: 'KOI10', label: 'newsletter 1' }))).toBe('/affiliates?done=code');
    const [{ codes: [code] }] = await s.list();
    expect(code).toMatchObject({ code: 'KOI10', label: 'newsletter 1', sales: 0 });
    await s.post(`${s.at}/codes/${code.id}/sales`, { sales: '12' });
    await s.post(s.at, { ...PRODUCT, reward: '20%' });
    const [product] = await s.list();
    expect(product).toMatchObject({ name: 'Koi Pro', reward: '20%', codes: [{ sales: 12 }] });
  });

  test('nobody else sees it or changes it', async () => {
    const s = await maker();
    await s.post(`${s.at}/codes`, { code: 'KOI10', label: 'video' });
    const code = (await s.list())[0].codes[0].id;
    expect(await s.list(3)).toEqual([]);
    for (const [path, form] of [[s.at, PRODUCT], [`${s.at}/codes`, { code: 'X', label: 'y' }], [`${s.at}/codes/${code}/sales`, { sales: '9' }], [`${s.at}/codes/${code}/delete`, {}], [`${s.at}/delete`, { sure: 'yes' }]]) {
      expect((await s.post(path, form, 3)).status).toBe(404);
    }
    // Nor with a code of another product in the address of their own.
    await s.post('/api/products', PRODUCT, 3);
    const other = (await s.list(3))[0].id;
    expect((await s.post(`/api/products/${other}/codes/${code}/sales`, { sales: '9' }, 3)).status).toBe(404);
    expect((await s.post(`/api/products/${other}/codes/${code}/delete`, {}, 3)).status).toBe(404);
    expect((await s.list())[0].codes).toMatchObject([{ code: 'KOI10', sales: 0 }]);
    expect((await s.send('/api/products')).status).toBe(401);
  });

  test('3 products, 10 codes each, a code once, and sales as whole numbers', async () => {
    const s = await maker();
    for (let i = 0; i < 2; i++) await s.post('/api/products', PRODUCT);
    expect((await s.post('/api/products', PRODUCT)).status).toBe(400);
    for (let i = 0; i < 10; i++) expect((await s.post(`${s.at}/codes`, { code: `C${i}`, label: 'x' })).status).toBe(200);
    expect((await s.post(`${s.at}/codes`, { code: 'C10', label: 'x' })).status).toBe(400);
    const [{ codes }] = await s.list();
    await s.post(`${s.at}/codes/${codes[9].id}/delete`);
    expect((await s.post(`${s.at}/codes`, { code: 'c0', label: 'x' })).status).toBe(400);
    for (const sales of ['', '-1', '1.5', 'many', '10000000']) expect((await s.post(`${s.at}/codes/${codes[0].id}/sales`, { sales })).status).toBe(400);
  });

  test('the fields are checked', async () => {
    const s = await maker();
    for (const bad of [{ name: '' }, { url: 'http://koi.example.com/' }, { url: 'https://localhost/' }, { reward: 'x'.repeat(201) }]) {
      expect((await s.post('/api/products', { ...PRODUCT, ...bad })).status).toBe(400);
    }
    expect((await s.post(`${s.at}/codes`, { code: 'KOI', label: '' })).status).toBe(400);
  });

  test('delete needs the box, and Delete everything removes products and codes', async () => {
    const s = await maker();
    await s.post(`${s.at}/codes`, { code: 'KOI10', label: 'x' });
    expect((await s.post(`${s.at}/delete`)).status).toBe(400);
    await s.post(`${s.at}/delete`, { sure: 'yes' });
    expect(await s.list()).toEqual([]);
    await s.post('/api/products', PRODUCT);
    await s.post(`/api/products/${(await s.list())[0].id}/codes`, { code: 'A', label: 'x' });
    expect((await s.get('/api/review', 1)).makers).toBe(1);
    await s.post('/api/forget', { sure: 'yes' });
    expect(s.object.store.sql('SELECT * FROM product')).toEqual([]);
    expect(s.object.store.sql('SELECT * FROM code')).toEqual([]);
  });

  test('the page opens on a direct load, and a form from another site is refused', async () => {
    const s = await maker();
    expect((await s.send('/affiliates', { env: { ASSETS: { fetch: async () => new Response('page') } } })).status).toBe(200);
    expect((await s.send('/api/products', { as: 2, form: PRODUCT, origin: 'https://evil.example.com' })).status).toBe(403);
  });
});
