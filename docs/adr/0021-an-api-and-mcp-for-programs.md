# 0021. An API and an MCP server for programs

Status: Accepted by the owner (2026-12-28).

## In short

- A program or an agent can add a site, make its card and check the page. Until now only the pages could.
- One key for a person, made on `/developers`. A person still says yes to every new card.
- It follows [platform ADR 0022](https://github.com/flisk-sh/platform/blob/main/docs/adr/0022-every-product-has-an-api.md), so the Flisk SDK can add it ([0025](https://github.com/flisk-sh/platform/blob/main/docs/adr/0025-descriptions-first-then-one-sdk-on-npm.md)).

## Context

The owner asked on 2026-12-28 to put an ad up through an API, because Partners had none. 0022 says that a change to something public goes through Connectors, where a person says yes. Here the yes is already part of the product: no card shows before a person at Flisk accepts it.

## Decision

1. **`/v1` on partners.flisk.si**: categories (no key), and sites, card and check with `Authorization: Bearer partners_…`. Described in `public/openapi.json`; a test compares it with the routes.
2. **`/mcp`**: the same operations as tools. Listing them needs no key.
3. **One key for a person**, shown once and kept only as a hash. A new one stops the old one. "Delete everything" removes it.
4. **Limits**: the rules of the pages (3 sites, 10 checks an hour), 300 calls a day for a key and 3,000 for all keys together, because all Flisk Workers share 100,000 requests a day.
5. **Not in the API**: review, reports, deleting, affiliates.

## Options

ICE = Impact x Confidence x Ease, each from 1 to 10. The scores are estimates.

| Option | I | C | E | ICE | Why |
| --- | --- | --- | --- | --- | --- |
| **API and MCP with a key (chosen)** | 7 | 6 | 7 | 294 | Agents can do it; the SDK can follow |
| MCP only, through Connectors | 5 | 5 | 5 | 125 | Needs a connector and gives no SDK |
| Keep the pages only | 1 | 6 | 10 | 60 | Every ad is uploaded by hand |

## Consequences

- A key can change a person's cards. It cannot spend money, and a change waits for a yes.
- A change that breaks a caller needs `/v2` and notice (0022, rule 6).
