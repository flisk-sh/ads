# 0001. One repository, and the exchange comes first

Status: Accepted by the owner (2026-12-25), build steps 1 to 4. Steps 5 to 8 are proposals. The direction: partners show our ads and we show theirs, on a platform and without email, starting on Flisk Games and Flisk Videos. Nothing is bought.

## In short

- We build one thing: an **ad exchange** at ads.flisk.si. A partner puts our card on their site, and their card appears on ours.
- Partners do it all themselves: sign in, add a site, make a card, copy a snippet. No email.
- **Three repositories are not needed.** This one is enough. A media buyer has nothing to do while nothing is bought, and affiliates can wait.
- The first partners are close: the authors of the 72 games that are already on Flisk Games.

## Context

- This repository had a README, a [roadmap](../../ROADMAP.md) and a smoke test. No repository of flisk-sh holds a media buyer or an affiliate system (searched on 2026-12-25).
- [games.flisk.si](https://games.flisk.si) lists 72 games by other people, who host them on their own sites. [videos.flisk.si](https://videos.flisk.si) shows documentaries and open video. Neither shows ads today.
- The first thing we send people to is the free course [Node and React](https://learn.flisk.si/courses/node-react).
- Flisk stays on the Cloudflare free plan ([connectors ADR 0144](https://github.com/flisk-sh/connectors/blob/main/docs/adr/0144-login-keeps-users-in-a-durable-object.md)), which has limits:

| Limit | State | What it means here |
| --- | --- | --- |
| 10 D1 databases | All used (connectors ADR 0144) | The roadmap's "D1 database `ads`" cannot be created. We use a Durable Object |
| 5 cron triggers | All used (`wrangler.toml` of founder) | Daily checks run from a Durable Object alarm |
| 100,000 Worker requests a day, for all sites together | Used up once, on 2026-12-21 ([learn ADR 0001](https://github.com/flisk-sh/learn/blob/main/docs/adr/0001-one-learning-site.md)) | A view of an ad must not cost a request |

## Decision

```mermaid
flowchart LR
  P["Partner's site"] -- "shows our card" --> L["Node and React course"]
  G["Flisk Games and Videos"] -- "show the partner's card" --> P
  X["ads.flisk.si: sites, cards, categories, daily check"] --- P
  X --- G
```

| Part | Now | ADR |
| --- | --- | --- |
| **Exchange** | Built first | [0004](0004-an-exchange-that-partners-run-themselves.md) |
| **Places on our sites** | Games and Videos | [0002](0002-places-on-games-and-videos-first.md) |
| **Categories** | Decide which card fits which site | [0007](0007-categories-and-what-we-refuse.md) |
| Affiliates | Wait until the exchange works | [0005](0005-affiliates-wait.md) |
| Media buyer | Not built. It needs something to buy | A new ADR, if that day comes |

1. **One Worker** with one Durable Object (SQLite) in this repository.
2. **Nothing here can spend.** No card, no payment code, no payout.
3. **This repository is public.** Nothing about a partner that they did not put on their public card goes into a file, an issue or a pull request.

## Build order

ICE = Impact x Confidence x Ease, each from 1 to 10, as on the [Learn roadmap](https://github.com/flisk-sh/learn/blob/main/docs/roadmap.md). The scores are estimates. Steps 1 to 4 are the smallest thing that works.

| Step | What | I | C | E | ICE | Done when |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | A card for the course on Games and Videos, served by ads.flisk.si | 7 | 8 | 8 | 448 | The card shows on both sites, and a visit from it is seen in Analytics |
| 2 | Sign in, add a site, make a card, copy the snippet | 9 | 7 | 5 | 315 | One game author does it without help |
| 3 | The daily check that our card is on the partner's page | 8 | 8 | 6 | 384 | Taking the snippet off stops the partner's card within a day |
| 4 | A list where the owner says yes or no to a new card | 8 | 9 | 7 | 504 | No card shows without a yes |
| 5 | An invitation on each game's page: "Is this your game? Get it shown" | 7 | 6 | 8 | 336 | Three authors have joined |
| 6 | Numbers for the partner: visits sent and clicks received | 6 | 6 | 5 | 180 | A partner sees both on their page |
| 7 | More Flisk sites: tools, ranker, readme, grow | 6 | 6 | 6 | 216 | Each has a place and its categories |
| 8 | Affiliate links and a class page | 5 | 5 | 6 | 150 | See 0005 |

The steps are in the order they can be built. Steps 2, 3 and 4 go live together: without the check there is no exchange, and without the list anybody could put anything on our sites.

## Options

| Option | Good | Bad |
| --- | --- | --- |
| **One repository, the exchange first (chosen)** | One sign-in, one list of partners, one deploy | A mistake here can stop the cards on all sites |
| Three repositories: ads, media buyer, affiliates | Clear borders | Two of them would be empty. Later, three copies of the same partners |
| Exchange by email and by hand | Nothing to build | The owner does not want email, and it does not grow |
| Join a banner exchange that exists | Ready today | We cannot choose what our visitors see, and it brings its own tracking |

## Consequences

- The roadmap's advertiser page with budgets waits. The exchange uses the same pieces: brand, card, place, approval.
- The exchange gives only as much as our sites have visitors. Games and Videos must stay good on their own.
