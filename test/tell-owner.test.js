import { expect, test } from 'bun:test';
import { plan, run } from '../scripts/tell-owner.mjs';

const bot = { login: 'github-actions[bot]' };

test('one issue: opened once, kept up to date, closed when nothing waits', () => {
  const { create } = plan({ cards: 2, reported: 1 }, []);
  expect(create.body).toContain('2 cards wait for a yes or no, and 1 card is reported.');
  const issue = { ...create, number: 7, user: bot };
  expect(plan({ cards: 2, reported: 1 }, [issue])).toBeNull();
  expect(plan({ cards: 3, reported: 1 }, [issue])).toMatchObject({ update: 7 });
  expect(plan({ cards: 0, reported: 0 }, [issue])).toEqual({ close: 7 });
  expect(plan({ cards: 0, reported: 0 }, [])).toBeNull();
});

test("somebody else's issue with the same title is left alone", () => {
  const { create } = plan({ cards: 1, reported: 0 }, []);
  const theirs = { ...create, number: 8, user: { login: 'somebody' } };
  expect(plan({ cards: 0, reported: 0 }, [theirs])).toBeNull();
  expect(plan({ cards: 1, reported: 0 }, [theirs])).toHaveProperty('create');
});

test('a broken answer fails loudly and touches no issue', async () => {
  const asked = [];
  const fetch_ = async (url, init) => { asked.push(init.method ?? 'GET'); return Response.json(url.includes('/api/todo') ? { problem: 'x' } : []); };
  await expect(run({ repo: 'a/b', token: 't', owner: 'o', fetch_ })).rejects.toThrow('two numbers');
  expect(asked).toEqual(['GET', 'GET']);
});

test('the issue is given to the owner', async () => {
  let sent;
  const fetch_ = async (url, init) => { if (init.method === 'POST') sent = JSON.parse(init.body); return Response.json(url.includes('/api/todo') ? { cards: 1, reported: 0 } : []); };
  await run({ repo: 'a/b', token: 't', owner: 'o', fetch_ });
  expect(sent.assignees).toEqual(['o']);
});
