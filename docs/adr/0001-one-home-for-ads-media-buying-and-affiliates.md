# 0001. One home for ads, media buying and affiliates

Status: Proposed (2026-12-25). Nothing here is built, and nothing is bought before the owner accepts it.

## In short

- This repository holds three parts of one system: **Ads** (our own places to show an ad), the **Media buyer** (places we pay a partner for) and **Affiliates** (partners we pay for a result).
- They share one list of partners, one kind of link, one count of results and one budget.
- We buy from partners directly. Google, Meta and X are out.
- The first thing we send people to is the free course [Node and React](https://learn.flisk.si/courses/node-react).

## Context

- Before this change the repository had a README, a [roadmap](../../ROADMAP.md) and a smoke test. The roadmap describes a page where outside advertisers buy places on Flisk sites. It has no plan for bringing people **to** Flisk.
- A search of the flisk-sh repositories on 2026-12-25 found no media buyer and no affiliate system. [founder](https://github.com/flisk-sh/founder) has a monthly spending cap for ads, which starts at $0. [analytics](https://github.com/flisk-sh/analytics) already counts visits by campaign.
- Flisk stays on the Cloudflare free plan ([connectors ADR 0144](https://github.com/flisk-sh/connectors/blob/main/docs/adr/0144-login-keeps-users-in-a-durable-object.md), but see the open question in [0006](0006-from-a-hundred-visitors-to-thousands.md)). That plan has limits that change the design:

| Limit | State | What it means here |
| --- | --- | --- |
| 10 D1 databases | All used (connectors ADR 0144) | The roadmap's "D1 database `ads`" cannot be created |
| 5 cron triggers | All used (`wrangler.toml` of founder) | No cron. A Durable Object alarm does timed work |
| 100,000 Worker requests a day, for all sites together | Used up once, on 2026-12-21 ([learn ADR 0001](https://github.com/flisk-sh/learn/blob/main/docs/adr/0001-one-learning-site.md)) | An ad must not cost a Worker request for each view |

## Decision

```mermaid
flowchart LR
  A["Ads: our own sites"] --> L["One link with a campaign code"]
  M["Media buyer: paid partners"] --> L
  F["Affiliates: paid per result"] --> L
  L --> C["Node and React course on Learn"]
  C --> R["Results: sign-in, certificate"]
  R --> B["One ledger and one budget"]
  B --> M
  B --> F
```

1. **One repository and one Worker**, `ads.flisk.si`, with three parts. Each has its own ADR: [0002 Ads](0002-ads-on-our-own-sites-first.md), [0004 Media buyer](0004-a-media-buyer-that-proposes-and-a-person-who-pays.md), [0005 Affiliates](0005-affiliates-are-paid-for-a-certificate.md).
2. **Storage is one Durable Object with SQLite**, not D1. One object does one thing at a time, so two approvals cannot pass a budget together.
3. **This repository is public.** Partner names under negotiation, prices we agreed, contacts and payouts are kept in the Durable Object, never in a file, an issue or a pull request.
4. **Partners only.** Newsletters, creators, communities, course lists, schools, job sites and developer ad networks that work without tracking. Not Google, Meta or X. Not pop-ups, push notifications, forced redirects, paid-to-click or bought followers: those visits do not become learners, and they harm the name of a certificate.
5. **Spending starts at $0.** The owner sets a monthly cap and approves every booking.

## Build order

ICE = Impact x Confidence x Ease, each from 1 to 10, as on the [Learn roadmap](https://github.com/flisk-sh/learn/blob/main/docs/roadmap.md). These are estimates to argue with.

| Order | What | I | C | E | ICE | ADR |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Tagged links and a weekly table, with no new code | 7 | 8 | 9 | 504 | 0003 |
| 2 | Our own ads for the course on Flisk sites | 6 | 7 | 8 | 336 | 0002 |
| 3 | Learn reports sign-ins and certificates for each campaign | 9 | 7 | 5 | 315 | 0003 |
| 4 | Media buyer: partners, proposals, approval, ledger | 8 | 6 | 5 | 240 | 0004 |
| 5 | Affiliates: partner page, results, payouts | 7 | 5 | 4 | 140 | 0005 |
| 6 | Outside advertisers buy places on Flisk sites | 4 | 4 | 3 | 48 | 0002 |

## Options

| Option | Good | Bad |
| --- | --- | --- |
| **One repository, three parts (chosen)** | One budget and one count of results. One sign-in and one deploy | A mistake in one part can stop the others |
| Three repositories | Clear borders | Three copies of partners and money, and calls between services that need keys |
| Put it in founder | It has caps and approvals | founder runs one person's businesses. Partners must not sign in there |
| Buy an affiliate product | Ready in a day | A monthly price, its own tracking cookies, and our partners' data at one more company |

## Consequences

- The roadmap changes with this ADR: Durable Object instead of D1, partners first, no Google, Meta or X.
- Selling ads to others moves to the end. We first need the visitors that an advertiser would pay for.
- If Flisk moves to the paid plan (from $5 a month, [prices](https://developers.cloudflare.com/workers/platform/pricing/)), decision 2 still holds, because of the budget rule.
