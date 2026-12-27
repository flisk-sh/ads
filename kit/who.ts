// Reads what kit/server/who.js wrote: "<id>.<login>" and then any marks.
export interface Person { id: number; login: string; marks?: string[] }

export function readWho(cookies: string, slug: string): Person | null {
  const value = new RegExp(`(?:^|;\\s*)(?:__Host-)?flisk_${slug}_who=([A-Za-z0-9.-]+)`).exec(cookies)?.[1];
  const [id, login, ...marks] = value?.split('.') ?? [];
  return login && /^[1-9]\d*$/.test(id ?? '') ? { id: Number(id), login, ...(marks.length ? { marks } : {}) } : null;
}
