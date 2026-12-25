# 0001. One home for ads, media buying and affiliates

Status: Proposed (2026-12-25). The owner has decided one part: **nothing is bought. Flisk's own network and the quality of the course bring people first** (2026-12-25).

## In short

- This repository holds three parts of one system: **Ads** (cards on our own sites), the **Media buyer** (places on partners' sites, by exchange) and **Affiliates** (people who recommend us).
- All three work without spending anything. Buying places and paying affiliates are written down as later options, and are off.
- Google, Meta and X are out.
- The first thing we send people to is the free course [Node and React](https://learn.flisk.si/courses/node-react).

## Context

- Before this change the repository had a README, a [roadmap](../../ROADMAP.md) and a smoke test. The roadmap describes a page where outside advertisers buy places on Flisk sites. It has no plan for bringing people **to** Flisk.
- A search of the flisk-sh repositories on 2026-12-25 found no media buyer and no affiliate system. [analytics](https://github.com/flisk-sh/analytics) already counts visits by campaign.
- Flisk has a network of its own: many free sites for people who build software. Each can show the course.
- Flisk stays on the Cloudflare free plan ([connectors ADR 0144](https://github.com/flisk-sh/connectors/blob/main/docs/adr/0144-login-keeps-users-in-a-durable-object.md)). That plan has limits that change the design:

| Limit | State | What it means here |
| --- | --- | --- |
| 10 D1 databases | All used (connectors ADR 0144) | The roadmap's "D1 database `ads`" cannot be created |
| 5 cron triggers | All used (`wrangler.toml` of founder) | No cron. A Durable Object alarm does timed work |
| 100,000 Worker requests a day, for all sites together | Used up once, on 2026-12-21 ([learn ADR 0001](https://github.com/flisk-sh/learn/blob/main/docs/adr/0001-one-learning-site.md)) | An ad must not cost a Worker request for each view |

## Decision

```mermaid
flowchart LR
  A["Ads: our own sites"] --> L["One link with a campaign code"]
  M["Media buyer: exchange with partners"] --> L
  F["Affiliates: people who recommend us"] --> L
  L --> C["Node and React course on Learn"]
  C --> R["Results: sign-in, certificate"]
  R --> P["Public certificates link back to the course"]
  P --> C
```

1. **One repository**, `ads.flisk.si`, with three parts. Each has its own ADR: [0002 Ads](0002-ads-on-our-own-sites-first.md), [0004 Media buyer](0004-partner-places-by-exchange.md), [0005 Affiliates](0005-affiliates-without-payouts.md).
2. **Files first.** Ads and partners' cards are files in this repository, and the site is static. When something must be stored, it goes into one Durable Object with SQLite, not D1.
3. **This repository is public.** Contacts and private talks with partners are never put in a file, an issue or a pull request.
4. **Good neighbours only.** No pop-ups, push notifications, forced redirects, paid-to-click, bought followers or mass messages. Those visits do not become learners, and they harm the name of a certificate.
5. **Nothing here can spend.** There is no card, no payment code and no payout. Adding any needs a new ADR that the owner accepts.

## Build order

ICE = Impact x Confidence x Ease, each from 1 to 10, as on the [Learn roadmap](https://github.com/flisk-sh/learn/blob/main/docs/roadmap.md). These are estimates to argue with.

| Order | What | I | C | E | ICE | ADR |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Tagged links and a weekly table | 7 | 8 | 9 | 504 | 0003 |
| 2 | Our own cards for the course on Flisk sites | 6 | 7 | 8 | 336 | 0002 |
| 3 | A link and a class page for teachers and authors | 7 | 6 | 7 | 294 | 0005 |
| 4 | Learn reports sign-ins and certificates for each campaign | 8 | 7 | 5 | 280 | 0003 |
| 5 | Exchange cards with the first three partners | 6 | 5 | 7 | 210 | 0004 |
| Later | Outside advertisers buy places on Flisk sites | 4 | 4 | 3 | 48 | 0002 |

## Options

| Option | Good | Bad |
| --- | --- | --- |
| **One repository, three parts, nothing bought (chosen)** | Costs nothing, and every visitor chose to come | Grows slower than bought traffic |
| Buy places from partners now | Visitors in days | Costs real money before we know whether visitors sign in |
| Three repositories | Clear borders | Three copies of the partners, and calls between services that need keys |
| An affiliate product from another company | Ready in a day | A monthly price, and its own tracking cookies |

## Consequences

- The roadmap changes with this ADR: files and a Durable Object instead of D1, our own network first, no Google, Meta or X.
- Selling ads to others moves to the end. We first need the visitors that an advertiser would want.
