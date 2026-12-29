# Partners roadmap

partners.flisk.si is where advertisers manage ads that show across Flisk products.
First placements: **ranker** (ranker.flisk.si) and **grow** (grow.flisk.si).

## How it is built (same shape as founder)

- Cloudflare Worker (`worker/index.js`) with one Durable Object for the data. Not D1: all 10 databases of the free plan are used ([ADR 1](docs/adr/0001-one-home-for-ads-media-buying-and-affiliates.md)).
- The pages: made from [flisk-sh/portal-template](https://github.com/flisk-sh/portal-template), static files with Astryx ([ADR 12](docs/adr/0012-the-pages-are-made-from-the-portal-template.md)).
- The shared Flisk top bar (`https://flisk.si/assets/bar.js`, product "Partners").
- Sign-in through login.flisk.si (public key only) and a signed session cookie; `/auth/dev` only on localhost.
- Local preview with `bun scripts/dev.mjs` (Bun + SQLite), tests with `bun test`.
- The plan also goes into an openspec change (`openspec/changes/add-ads-manager/`: proposal, design, tasks, specs).

## Now: the manager UI

- [ ] Sign in with the shared Flisk login.
- [ ] Three steps in plain words: create a **brand**, then a **campaign**, then an **ad** (title, short text, link, logo).
- [ ] Each campaign sets a daily and a monthly budget with a hard cap; nothing spends past it.
- [ ] Nothing goes live without approval: the advertiser says yes to the budget, and an admin approves the ad.
- [ ] Edit, pause and delete at any time.
- [ ] Pick placements: ranker, grow (one or both).
- [ ] Per-ad stats: impressions, clicks, CTR, by placement and by day.
- [ ] Admin review queue: an ad shows only after it is approved.

## Next: serve ads into ranker and grow

- [ ] Small public endpoint that returns the ad for a placement (cached at the edge, no cookies).
- [ ] Ranker: a clearly labelled "Sponsored" slot in the list.
- [ ] Grow: a "Sponsored" tool or service in the plan, matched to the pasted product's audience.
- [ ] Count impressions and clicks without tracking people (no third-party scripts).

## Then: brands from ranker

Ranker lists products; a **brand** is the company or maker behind one or more of them.

- [ ] Create a brand page from ranker entries: logo, link, the products it owns.
- [ ] Brands are mainly for listings around **launches**: a brand launching a product gets a launch listing (ranker + grow) it can boost with an ad.
- [ ] Claim a brand: the maker proves ownership (GitHub org or domain) and then manages its ads here.
- [ ] Launch calendar: upcoming launches by brand, shown on ranker.

## More placements: tools, studio, readme-score, labs, learn

Same "Sponsored" card and the same edge endpoint as ranker and grow, one placement id per site.

- [ ] [awesome-claude-skills](https://github.com/flisk-sh/awesome-claude-skills) (tools.flisk.si): a sponsored tool card in the store list, matched to the tool's category.
- [ ] [studio](https://github.com/flisk-sh/studio) (studio.flisk.si): one quiet card after a batch finishes, never during the work.
- [ ] [readme-score](https://github.com/flisk-sh/readme-score) (readme.flisk.si): a sponsored tip next to the score, for dev tools that fix a miss.
- [ ] [learn.flisk.si](https://learn.flisk.si/): a sponsored card beside lessons and at the end of a lab, for courses and tools for learners.
- [ ] Advertisers pick any of these in the placement list; stats split per site.

## Four growth programs

Partners and affiliates first, then media buying and an ads program, each after its gate ([ADR 16](docs/adr/0016-four-growth-programs-and-their-order.md), with [17](docs/adr/0017-partner-program.md), [18](docs/adr/0018-affiliate-program.md), [19](docs/adr/0019-media-buying.md) and [20](docs/adr/0020-ads-program.md)).

## First: the ad exchange

This comes before everything else on this page. A partner shows our card, we show theirs, and nobody pays. Google, Meta and X are not used. The build order with its ICE scores is in [ADR 1](docs/adr/0001-one-home-for-ads-media-buying-and-affiliates.md). The owner said yes to steps 1 to 4.

- [x] Places on Flisk Games and Flisk Videos ([ADR 2](docs/adr/0002-places-on-games-and-videos-first.md)).
- [x] A platform that partners use themselves, without email ([ADR 4](docs/adr/0004-an-exchange-that-partners-run-themselves.md)).
- [x] Categories, and what we refuse ([ADR 7](docs/adr/0007-categories-and-what-we-refuse.md)).
- [x] The owner is told when a card waits ([ADR 4](docs/adr/0004-an-exchange-that-partners-run-themselves.md)).
- [x] Links with a campaign code ([ADR 3](docs/adr/0003-measure-a-campaign-not-a-person.md)).
- [x] Keywords for a card, picked from Flisk Trends topics ([ADR 8](docs/adr/0008-keywords-are-topics-from-a-list-and-match-the-page.md), [ADR 9](docs/adr/0009-ads-reads-the-trends-file-once-a-day.md)). Videos chooses by the film of the day, Games in the list of a kind.
- [ ] Results from Learn, once there are three partners and 500 visits ([ADR 3](docs/adr/0003-measure-a-campaign-not-a-person.md)).
- [ ] Growth in steps, with a gate after each ([ADR 6](docs/adr/0006-from-a-hundred-visitors-to-thousands.md)).
- [ ] Later: affiliates, without payouts ([ADR 5](docs/adr/0005-affiliates-wait.md)).
- [x] Affiliates, step 1: a maker's products, discount codes and typed sales ([ADR 15](docs/adr/0015-affiliates-section-codes-and-sales.md)).
- [ ] A trial by hand with one maker ([ADR 13](docs/adr/0013-affiliates-for-makers-start-by-hand.md)), then the later steps of ADR 15.

## Budgets and payments (with founder)

founder.flisk.si already has monthly spend caps per kind (`llm`, `ads`, `infra`, `mail`); `ads` starts at $0, so ads are off until the owner sets a cap.

- [ ] Each campaign has a daily and a monthly budget; it stops serving the moment either is spent.
- [ ] Founder can buy ads here: a spend is approved against founder's `ads` cap and reserved at once, so two approvals cannot go over the cap together.
- [ ] The founder brain never starts ad spend by itself; the owner approves every ad budget.
- [ ] Payments: top up a prepaid balance (card), invoices, refunds of unspent balance.
- [ ] Spend report per campaign and per placement, matching what founder shows.

## Quality, north star and scale

- [ ] North star: paid clicks that reach a launch page each week (tracked as a number, no personal data).
- [ ] GEL on the repo from day one (`gel init`), every guard set to block; the GEL score shows in the README.
- [ ] Ad serving is a cached edge endpoint, so ranker and grow traffic spikes never hit the database on every view.
- [ ] Rate limits and fraud checks on clicks (repeat clicks and bots are not billed).

## Later

- [ ] More placements (chat, pages).
- [ ] Ad formats beyond a text card (logo strip, launch banner).

## Rules

- Every ad is labelled "Sponsored". Company names always show their logo.
- No personal tracking; stats are counts only.
