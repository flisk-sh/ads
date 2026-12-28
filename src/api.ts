// What the pages ask the Worker (worker/index.js), and what they get.
import { useCallback, useEffect, useRef, useState } from 'react';
import { call, wordsOf } from '../kit/session.tsx';

export interface Card { title: string; text: string; link: string; image: string; by: string; state: string; reason: string | null }
export type Tone = 'success' | 'warning' | 'error' | 'neutral';
export interface Site {
  id: string; url: string; name: string; host: string; category: string; state: string; stateText: string; tone: Tone;
  places: string[]; placeKeys: string[]; proved: boolean; misses: number; checked: number | null; card: Card | null; keywords: string[];
  manager: boolean; page: string | null; paidUntil: string | null;
}
export interface Topic { id: string; label: string; note: 'unused' | null | { people: number; move: string } }
export interface Picker {
  most: number; chosen: string[]; intro: [string, string][]; status: string;
  rising: { id: string; label: string; people: number }[];
  groups: { id: string; label: string; topics: Topic[] }[];
}
export interface Detail extends Site { says: string; step: number; snippet: string; looks: { at: number; ok: boolean; note: string }[]; picker: Picker; asked: boolean; materials: Materials | null }
export interface Materials { title: string; button: string; link: string; pictures: { width: number; height: number; path: string }[] }
export interface PageToSee { id: string; login: string; page: string; link: string }
export interface Waiting { id: number; card: Card; login: string; created: number; proved: boolean; look: string[]; held: string | null; keywords: string[]; category: string; wantsToPay: boolean; paid: boolean }
export interface Running { id: string; card: Card; login: string; category: string; keywords: string[]; misses: number; held: string | null; reports: string[]; paid: boolean; proved: boolean }
export interface Reviews { categories: Record<string, string>; waiting: Waiting[]; running: Running[]; makers: number; pages: PageToSee[]; offers: Offer[] }

export interface Offer { id: string; login: string; name: string; title: string; accepted: boolean; amount: number | null; email: string | null; paidUntil: string | null }
export interface Buy { id: string; place: string; cost: string; visitors: number; sales: number; says: string }
export interface Spend { buys: Buy[]; best: string | null; most: number }
export interface Advertising { sites: { id: string; name: string; host: string; hasAd: boolean; accepted: boolean; title: string | null; text: string | null; image: string | null; places: string[]; offer: number | null; contact: string | null; paidUntil: string | null }[] }
export interface Code { id: string; code: string; label: string; sales: number }
export interface Product { id: string; name: string; url: string; reward: string; codes: Code[] }
export interface Products { products: Product[]; most: { products: number; codes: number } }

/** Something the menu counts may be different now. */
export const CHANGED = 'ads:changed';

/** What /api/sites answers: the ads, and what the menu says next to its other rows. `waiting` is only for a reviewer. */
export interface Sites { sites: Site[]; most: number; menu?: { products?: number; waiting?: number } }

const SHARED_MS = 10_000;
let shared: { at: number; answer: Promise<Sites> } | null = null;
/** The menu and the Cards page want the same answer when a page opens. They get it from one request. */
export function readSites(): Promise<Sites> {
  if (!shared || Date.now() - shared.at > SHARED_MS) {
    const answer = call<Sites>('/api/sites');
    const mine = { at: Date.now(), answer };
    shared = mine;
    answer.catch(() => { if (shared === mine) shared = null; });
  }
  return shared.answer;
}

/** One answer of the Worker. A reload keeps what is shown until the new one is here, so nothing on the page is built again. */
export function useLoad<T>(path: string) {
  const [data, setData] = useState<T>();
  const [error, setError] = useState('');
  const load = useCallback(async () => {
    try {
      const got = path === '/api/sites' ? await readSites() as T : await call<T>(path);
      setData(got);
      setError('');
      return got;
    } catch (e) {
      setError(wordsOf(e));
      return undefined;
    }
  }, [path]);
  useEffect(() => { void load(); }, [load]);
  return { data, error, load };
}

/** One form. A file goes with it as it is. The answer says where to go next, or it fails with words for the person. */
export async function send(path: string, fields: Record<string, string | Blob | string[] | null>) {
  const form = new FormData();
  for (const [name, value] of Object.entries(fields)) for (const v of Array.isArray(value) ? value : [value]) if (v !== null) form.append(name, v);
  const answer = await call<{ to: string }>(path, { method: 'POST', body: form });
  shared = null;
  dispatchEvent(new Event(CHANGED));
  return answer;
}

/** For what Enter can send twice: while it is on its way, a second press does nothing. */
export function useOnce(work: () => Promise<void>) {
  const busy = useRef(false);
  return async () => {
    if (busy.current) return;
    busy.current = true;
    try { await work(); } finally { busy.current = false; }
  };
}

export const day = (t: number) => `${new Date(t).toISOString().slice(0, 16).replace('T', ' ')} UTC`;
