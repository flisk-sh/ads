// Reads the public history file of Flisk Trends (docs/adr/0009). It is checked field by field; what does not fit is dropped, never repaired.
import { BY_TRENDS } from './topics.js';

export const TRENDS_URL = 'https://trends.flisk.si/data/history.json';
const DAY = 24 * 3600_000;
const OLD = 3 * DAY;
const whole = (n) => Number.isInteger(n) && n >= 0 && n < 1e7;

/**
 * history.json is [{ day, people: { id: n } }], oldest first. A topic in "people" has at least 5 in the 7 days ending that day; a missing id is under 5.
 * Now is the last entry. Before is the newest entry at least 6 days older, or null.
 * @returns {{ state: 'ok' | 'old' | 'none', updated: string | null, numbers: Record<string, { people: number, before: number | null }> }}
 */
export function readTrends(data, now = Date.now()) {
  const none = { state: 'none', updated: null, numbers: {} };
  if (!Array.isArray(data) || !data.length) return none;
  const days = data.slice(-120).filter((e) => e && typeof e.day === 'string' && Number.isFinite(Date.parse(e.day)) && e.people && typeof e.people === 'object' && !Array.isArray(e.people));
  const last = days.at(-1);
  if (!last) return none;
  const at = Date.parse(last.day);
  if (now - at > OLD) return { state: 'old', updated: last.day, numbers: {} };
  const older = days.findLast((e) => at - Date.parse(e.day) >= 6 * DAY);
  const numbers = {};
  for (const [tid, n] of Object.entries(last.people).slice(0, 2000)) {
    const id = Object.hasOwn(BY_TRENDS, tid) ? BY_TRENDS[tid] : null;
    if (!id || !whole(n) || n < 5) continue; // under 5 people is never shown, and a missing id is never worked out
    const b = older && Object.hasOwn(older.people, tid) ? older.people[tid] : null;
    numbers[id] = { people: n, before: whole(b) && b >= 5 ? b : null };
  }
  return { state: 'ok', updated: last.day, numbers };
}

/** One fetch with a short wait, kept by Cloudflare for a day. Any failure, also a 404 before the site is live, means "no numbers". */
export async function loadTrends(get = fetch, now = Date.now()) {
  try {
    const res = await get(TRENDS_URL, { cf: { cacheTtl: 86400, cacheEverything: true }, signal: AbortSignal.timeout(2000), headers: { accept: 'application/json', 'user-agent': 'flisk-ads/1.0' } });
    if (res.status !== 200 || Number(res.headers.get('content-length') || 0) > 262_144) return readTrends(null);
    const text = await res.text();
    return readTrends(text.length > 262_144 ? null : JSON.parse(text), now);
  } catch {
    return readTrends(null);
  }
}

/** The word for a topic against the week before. */
export const move = ({ people, before }) => (before === null ? 'New' : people > before ? 'Up' : people < before ? 'Down' : 'Same');
