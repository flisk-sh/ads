# 0001. One repository, and the exchange comes first

Status: Accepted by the owner (2026-12-25), build steps 1 to 4, which are live. Step 5 is live too. The rest of the list, scored again the same day, is a proposal. The direction: partners show our ads and we show theirs, on a platform and without email, starting on Flisk Games and Flisk Videos. Nothing is bought.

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

ICE = Impact x Confidence x Ease, each from 1 to 10, as on the [Learn roadmap](https://github.com/flisk-sh/learn/blob/main/docs/roadmap.md). The scores are estimates.

**Live since 2026-12-25**

| Step | What | ICE | Done when | Is it? |
| --- | --- | --- | --- | --- |
| 1 | A card for the course on Games and Videos | 448 | A visit from it is seen in Analytics | The cards show. The visit is step 11 |
| 2 | Sign in, add a site, make a card, copy the snippet | 315 | One game author does it without help | No partner yet: step 10 |
| 3 | The daily check that our card is on the partner's page | 384 | Taking the snippet off stops the card | In tests. No partner yet |
| 4 | The owner says yes or no to a new card | 504 | No card shows without a yes | Yes |
| 5 | "Is this your game?" on each game's page | 336 | Three authors have joined | Nobody yet |

**Next, best first.** There is no partner yet, so what only helps partners we already have scores low.

| Step | What | I | C | E | ICE | Now or later |
| --- | --- | --- | --- | --- | --- | --- |
| 9 | Tell the owner when a card or a report waits ([0004](0004-an-exchange-that-partners-run-themselves.md), part 4) | 8 | 8 | 8 | 512 | Now. Without it the first partner waits for a yes that nobody knows about |
| 10 | One real page outside Flisk goes through all steps, on the live site | 8 | 7 | 8 | 448 | Now. It needs a person with a GitHub account and a page |
| 11 | Read in Analytics how many visits our own card brings to the course | 7 | 7 | 9 | 441 | Now. The first gate of [0006](0006-from-a-hundred-visitors-to-thousands.md) needs it |
| 12 | The same path as a test, in Cloudflare's own runtime and a browser, on each pull request | 6 | 8 | 6 | 288 | After step 10, which shows what the test must cover |
| 7 | More Flisk sites: tools, ranker, readme, grow | 6 | 6 | 6 | 216 | After step 11: it says if a card is worth a place |
| 6 | Numbers for the partner | 3 | 6 | 5 | 90 | Later: at three partners. Was 180 |
| 8 | Affiliate links and a class page | 3 | 4 | 6 | 72 | Later: when [0005](0005-affiliates-wait.md) says so. Was 150 |
| 13 | Follow a code from the visit to the certificate ([0003](0003-measure-a-campaign-not-a-person.md), parts 2 and 3) | 3 | 4 | 3 | 36 | Not now: too few visits to compare, and the consent question is open |

On 2026-12-25 the whole path was walked on a computer, in Cloudflare's runtime with a pretend partner page: sign in, card, paste, check, yes, and the card in the answer for Games. What is still unproven is the live site with a page that somebody else hosts.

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
