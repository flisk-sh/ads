// The script that tells Traces when a script of a page fails (flisk-sh/gel ADR 0098), written into the built site as /trace.js. It is a
// static file, so a page view costs no Worker request; only a report does (POST /api/trace).
import type { Plugin } from 'vite';
import { fromBrowser } from '../kit/server/trace.js';

const script = async () => (await fromBrowser(new Request('https://site.invalid/api/trace.js'), {}, {}))!.text();

export const traceScript = (): Plugin => ({
  name: 'trace-script',
  async generateBundle() { this.emitFile({ type: 'asset', fileName: 'trace.js', source: await script() }); },
  configureServer(server) {
    server.middlewares.use('/trace.js', async (_req, res) => { res.setHeader('content-type', 'text/javascript; charset=utf-8'); res.end(await script()); });
  },
});
