// A page that breaks in the browser reaches Flisk Traces (flisk-sh/gel ADR 0098).
import { expect, test } from 'bun:test';
import worker from '../worker/index.js';
import { traceScript } from '../scripts/trace-script.ts';

async function report(origin: string) {
  const rows: Record<string, unknown>[] = [], work: Promise<unknown>[] = [];
  const env = { PUBLIC_ORIGIN: 'https://partners.flisk.si', TRACES: { report: async (r: Record<string, unknown>) => { rows.push(r); return { ok: true }; } } };
  const body = JSON.stringify({ name: 'TypeError', message: 'is not a function', file: 'https://partners.flisk.si/assets/a.js', line: 2, col: 3, page: '/sites/abc' });
  const res = await worker.fetch(new Request('https://partners.flisk.si/api/trace', { method: 'POST', headers: { origin, 'content-length': String(body.length) }, body }), env as never, { waitUntil: (p: Promise<unknown>) => { work.push(p); } } as never);
  await Promise.all(work);
  return { res, rows };
}

test('a report from our own page becomes a row, one from elsewhere does not', async () => {
  const own = await report('https://partners.flisk.si');
  expect(own.res.status).toBe(204);
  expect(own.rows).toHaveLength(1);
  expect(JSON.stringify(own.rows[0])).not.toContain('abc');
  expect((await report('https://elsewhere.example')).rows).toEqual([]);
});

test('the built site has the script as a file, and the page loads it', async () => {
  let made: { fileName?: string; source?: string | Uint8Array } = {};
  const hook = traceScript().generateBundle as unknown as (this: { emitFile(f: typeof made): void }) => Promise<void>;
  await hook.call({ emitFile: (f) => { made = f; } });
  expect(made.fileName).toBe('trace.js');
  expect(String(made.source)).toContain("sendBeacon('/api/trace'");
  expect(await Bun.file(new URL('../index.html', import.meta.url)).text()).toContain('<script src="/trace.js" defer></script>');
});
