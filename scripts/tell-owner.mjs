// Tells the owner that a card or a report waits: opens one issue here, and closes it when nothing waits (docs/adr/0004, part 4).
// GitHub then notifies the person the issue is assigned to. The issue is public, so it holds two numbers and a link, never a partner.
const TITLE = 'Cards are waiting for a yes or no';
const BOT = 'github-actions[bot]';
const many = (n, one, more) => `${n} ${n === 1 ? one : more}`;

/** What to do, from the numbers and the open issues. Only our own issue counts: anybody can open one with the same title. */
export function plan({ cards, reported, offers = 0 }, issues) {
  if (![cards, reported, offers].every((n) => Number.isInteger(n) && n >= 0)) throw new Error('partners.flisk.si did not answer with two numbers.');
  const open = issues.find((i) => i.title === TITLE && i.user?.login === BOT);
  if (!cards && !reported && !offers) return open ? { close: open.number } : null;
  const body = `${many(cards, 'card waits', 'cards wait')} for a yes or no, and ${many(reported, 'card is', 'cards are')} reported.${offers ? ` ${many(offers, 'site wants', 'sites want')} to pay to be shown.` : ''}\n\n[Open the review page](https://partners.flisk.si/review)\n\nThis issue closes by itself when nothing waits.`;
  if (!open) return { create: { title: TITLE, body } };
  return open.body === body ? null : { update: open.number, body };
}

export async function run({ repo, token, owner, fetch_ = fetch }) {
  const ask = async (url, init = {}) => {
    const res = await fetch_(url, { ...init, signal: AbortSignal.timeout(20_000) });
    if (!res.ok) throw new Error(`${new URL(url).pathname} answered ${res.status}`);
    return res.json();
  };
  const github = (path, method = 'GET', body) => ask(`https://api.github.com/repos/${repo}/issues${path}`, {
    method, body: body && JSON.stringify(body), headers: { authorization: `Bearer ${token}`, accept: 'application/vnd.github+json', 'user-agent': 'flisk-ads' },
  });
  const todo = await ask('https://partners.flisk.si/api/todo');
  const next = plan(todo, await github(`?state=open&creator=${encodeURIComponent(BOT)}&per_page=100`));
  if (next?.create) await github('', 'POST', { ...next.create, assignees: [owner] });
  if (next?.update) await github(`/${next.update}`, 'PATCH', { body: next.body });
  if (next?.close) await github(`/${next.close}`, 'PATCH', { state: 'closed' });
  return next;
}

if (import.meta.main) {
  const did = await run({ repo: process.env.GITHUB_REPOSITORY, token: process.env.GITHUB_TOKEN, owner: process.env.OWNER });
  console.log(did ? JSON.stringify(did) : 'Nothing to do.');
}
