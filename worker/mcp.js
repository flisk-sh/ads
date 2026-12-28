// The same operations as the API (worker/api.js) as MCP tools, over Streamable HTTP without a session, answered as plain JSON
// (docs/adr/0021). Listing the tools needs no key; calling one does.
import { caller, categories, failed, operations, readJson } from './api.js';
import { LIMITS, Problem } from './rules.js';

export const SERVER_INFO = { name: 'flisk-partners', title: 'Flisk Partners', version: '1.0.0' };
const MODERN = '2026-07-28';
const LEGACY = ['2025-06-18', '2025-03-26', '2024-11-05'];
const VERSIONS = [MODERN, ...LEGACY];
const META_VERSION = 'io.modelcontextprotocol/protocolVersion';
const META_SERVER = 'io.modelcontextprotocol/serverInfo';
const CACHE = { ttlMs: 3600_000, cacheScope: 'public' };
const INSTRUCTIONS = 'Flisk Partners swaps cards: a site shows our card, and its own card shows on Flisk sites. To add one: list_sites, then add_site, then save_card, then give the person the snippet to paste on their page, then check_site. A site that places ads itself is added with ownAdManager true: give the person its materials, not the snippet, and pass check_site the page that shows them. A person at Flisk says yes to every new card before it shows. Calls need the API key from https://partners.flisk.si/developers as a Bearer token.';

const id = { type: 'string', description: 'The id of the site, from list_sites or add_site.' };
const object = (properties, required = []) => ({ type: 'object', properties, required, additionalProperties: false });
const reads = { readOnlyHint: true, destructiveHint: false, openWorldHint: false };
const writes = { readOnlyHint: false, destructiveHint: false, openWorldHint: true };

export const TOOLS = [
  { name: 'list_categories', title: 'List categories', description: 'Use before add_site to pick a category. Returns each category with the Flisk sites that show it. Needs no key.', inputSchema: object({}), annotations: reads },
  { name: 'list_sites', title: 'List my sites', description: 'Use to see the sites and cards of this key, their state, what to do next and the HTML snippet to paste.', inputSchema: object({}), annotations: reads },
  { name: 'add_site', title: 'Add a site', description: `Use to add the page that will show our card. Returns the site with its id and snippet. One person can have ${LIMITS.sites} sites.`,
    inputSchema: object({ url: { type: 'string', description: 'The https address of the page that will show our card.' }, category: { type: 'string', description: 'A category id from list_categories.' }, ownAdManager: { type: 'boolean', description: 'True when the site places ads itself and cannot paste our HTML. The site then comes with materials: title, button text, link and pictures.' } }, ['url', 'category']), annotations: writes },
  { name: 'save_card', title: 'Save the card of a site', description: 'Use to create or change the card that shows on Flisk sites. It waits for a yes from a person at Flisk; an accepted card keeps showing until then.',
    inputSchema: object({ id, title: { type: 'string', maxLength: LIMITS.title, description: 'What it is called.' }, text: { type: 'string', maxLength: LIMITS.text, description: 'One line that says why to open it.' },
      link: { type: 'string', description: 'Where a click goes: a page on the same host as the site. Without it, the link stays; a first card links to the site.' }, image: { type: 'string', description: 'A PNG, JPEG or WebP picture as base64, at most 100 KB, best 16:9. Needed for the first card.' },
      keywords: { type: 'array', items: { type: 'string' }, maxItems: 3, description: 'Up to 3 ids from keywordChoices of the site.' } }, ['id', 'title', 'text']), annotations: { ...writes, destructiveHint: true } },
  { name: 'check_site', title: 'Check our card is on the page', description: `Use after the snippet is pasted, or after an own ad manager shows our card. Opens the page and looks for our card. At most ${LIMITS.checksAnHour} times an hour.`, inputSchema: object({ id, page: { type: 'string', description: 'Only with ownAdManager: the page that shows our card. Without it, the last one.' } }, ['id']), annotations: writes },
];

const RUN = {
  list_sites: (op) => op.listSites(),
  add_site: (op, args) => op.addSite(args),
  save_card: (op, args) => op.saveCard(args.id, args),
  check_site: (op, args) => op.checkSite(args.id, args),
};

const HEADERS = { 'cache-control': 'no-store', 'x-robots-tag': 'noindex', 'content-security-policy': "default-src 'none'; frame-ancestors 'none'" };
const send = (body, status = 200, headers = {}) => Response.json(body, { status, headers: { ...HEADERS, ...headers } });
const rpcError = (rid, code, message, status = 200, data) => send({ jsonrpc: '2.0', id: rid ?? null, error: { code, message, ...(data && { data }) } }, status);

export async function mcp(request, env, call) {
  // No event stream: a server without sessions has nothing to send on its own.
  if (request.method !== 'POST') return send({ error: { code: 'method_not_allowed', message: 'Send MCP messages with POST.' } }, 405, { allow: 'POST' });
  let message;
  try { message = await readJson(request); } catch (e) { return rpcError(null, -32700, e.message, 400); }
  if (!message || typeof message !== 'object' || Array.isArray(message) || typeof message.method !== 'string') return rpcError(message?.id, -32600, 'Send one JSON-RPC request.', 400);
  const { id: rid, method, params } = message;
  if (rid === undefined) return new Response(null, { status: 202, headers: HEADERS });
  const version = params?._meta?.[META_VERSION] ?? request.headers.get('mcp-protocol-version') ?? undefined;
  const asked = params?._meta?.[META_VERSION];
  if (asked !== undefined && !VERSIONS.includes(asked)) return rpcError(rid, -32022, `Unsupported protocol version: ${asked}`, 400, { supported: VERSIONS, requested: asked });
  const modern = version === MODERN;
  const ok = (result, extra = {}) => send({ jsonrpc: '2.0', id: rid, result: modern ? { resultType: 'complete', ...result, ...extra, _meta: { [META_SERVER]: SERVER_INFO } } : result });

  if (method === 'server/discover') return send({ jsonrpc: '2.0', id: rid, result: { resultType: 'complete', supportedVersions: VERSIONS, capabilities: { tools: {} }, instructions: INSTRUCTIONS, _meta: { [META_SERVER]: SERVER_INFO }, ...CACHE } });
  if (method === 'initialize') return ok({ protocolVersion: LEGACY.includes(params?.protocolVersion) ? params.protocolVersion : LEGACY[0], capabilities: { tools: {} }, serverInfo: SERVER_INFO, instructions: INSTRUCTIONS });
  if (method === 'ping') return ok({});
  if (method === 'tools/list') return ok({ tools: TOOLS }, CACHE);
  if (method !== 'tools/call') return rpcError(rid, -32601, 'Method not found', modern ? 404 : 200);

  const name = params?.name;
  const result = (value, isError = false) => ok({ content: [{ type: 'text', text: isError ? value : JSON.stringify(value) }], ...(!isError && { structuredContent: value }), isError });
  if (name === 'list_categories') return result(categories());
  if (!Object.hasOwn(RUN, name)) return rpcError(rid, -32602, `There is no tool ${String(name)}.`);
  try {
    const who = await caller(request, call);
    return result(await RUN[name](operations(call, who, env.PUBLIC_ORIGIN), params?.arguments ?? {}));
  } catch (e) {
    // A missing key is for the client to repair, so it is an HTTP error. What a rule refuses is for the model to read.
    if (!(e instanceof Problem) || e.status === 401) return failed(e);
    return result(e.message, true);
  }
}
