// The exchange on this computer: Bun's SQLite in place of the Durable Object's. For the tests and `bun run dev`.
import { Database } from 'bun:sqlite';
import { Exchange } from '../worker/exchange.js';

export function memoryExchange({ fetch, now, file = ':memory:' } = {}) {
  const db = new Database(file, { create: true });
  const storage = {
    alarm: null,
    setAlarm: async (t) => { storage.alarm = t; },
    // Like Cloudflare's: takes ArrayBuffer for a BLOB, and refuses other kinds of value.
    // exec() runs at once, also when nobody reads the rows.
    sql: { exec: (q, ...v) => { const r = rows(db, q, v); return { toArray: () => r }; } },
  };
  const object = new Exchange({ storage }, {}, { fetch, now });
  return { object, storage, binding: { idFromName: (n) => n, get: () => ({ fetch: (u, init) => object.fetch(new Request(u, init)) }) } };
}

function rows(db, q, v) {
  for (const x of v) if (!(x === null || typeof x === 'string' || typeof x === 'number' || x instanceof ArrayBuffer)) throw new TypeError(`cannot store ${Object.prototype.toString.call(x)}`);
  return db.query(q).all(...v.map((x) => (x instanceof ArrayBuffer ? new Uint8Array(x) : x)));
}
