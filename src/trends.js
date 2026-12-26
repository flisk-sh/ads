// Reads the public file of Flisk Trends (docs/adr/0009). It is checked field by field; what does not fit is dropped, never repaired.
import { isTopic } from './topics.js';

export const TRENDS_URL = 'https://trends.flisk.si/data/trends.json';
const OLD = 3 * 24 * 3600_000;
const whole = (n) => Number.isInteger(n) && n >= 0 && n < 1e7;

/** @returns {{ state: 'ok' | 'old' | 'none', updated: string | null, numbers: Record<string, { people: number, before: number | null }> }} */
export function readTrends(data, now = Date.now()) {
  const none = { state: 'none', updated: null, numbers: {} };
  if (!data || typeof data !== 'object' || data.version !== 1 || !Array.isArray(data.topics)) return none;
  const at = Date.parse(data.updated);
  if (!Number.isFinite(at)) return none;
  if (now - at > OLD) return { state: 'old', updated: data.updated, numbers: {} };
  const numbers = {};
  for (const t of data.topics.slice(0, 500)) {
    if (!t || typeof t.id !== 'string' || !isTopic(t.id) || !whole(t.people) || t.people < 5) continue; // under 5 people is never shown
    numbers[t.id] = { people: t.people, before: whole(t.before) && t.before >= 5 ? t.before : null };
  }
  return { state: 'ok', updated: data.updated, numbers };
}

/** One fetch with a short wait. The answer stays in Cloudflare's cache for a day. Any failure means "no numbers". */
export async function loadTrends(get = fetch, now = Date.now()) {
  try {
    const res = await get(TRENDS_URL, { cf: { cacheTtl: 86400, cacheEverything: true }, signal: AbortSignal.timeout(2000), headers: { accept: 'application/json' } });
    if (res.status !== 200 || Number(res.headers.get('content-length') || 0) > 65_536) return readTrends(null);
    const text = await res.text();
    return readTrends(text.length > 65_536 ? null : JSON.parse(text), now);
  } catch {
    return readTrends(null);
  }
}

/** The word for a topic against the week before. */
export const move = ({ people, before }) => (before === null ? 'New' : people > before ? 'Up' : people < before ? 'Down' : 'Same');
