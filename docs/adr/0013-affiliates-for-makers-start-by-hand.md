# 0013. Affiliates for makers start with a trial by hand

Status: Accepted by the owner (2026-12-27): the direction and the trial. [0015](0015-affiliates-section-codes-and-sales.md) changes part 3: step 1 of the Affiliates section is built and no longer waits for the trial.

## In short

- A maker who sells a small product gives three people a discount code each, and sees which code brings sales. We try this by hand first.
- If it works, it becomes a section of ads.flisk.si, free and without payouts.
- We do not build a media buying tool.

## Context

- [0005](0005-affiliates-wait.md) is about people who recommend our free course. It still holds. This is about makers who recommend **their own paid products** through others.
- On 2026-12-27 we read the pages of 24 affiliate and advertising services. Of those that state a price, affiliate tools that work with any product start at $49 a month ([Rewardful](https://rewardful.com/pricing), [FirstPromoter](https://firstpromoter.com/pricing)).
- Some checkout services include affiliates: [Lemon Squeezy](https://docs.lemonsqueezy.com/help/affiliates-for-merchants/fees) (3% of each such order), [Creem](https://docs.creem.io/features/affiliate-program) and [Gumroad](https://gumroad.com/help/article/333-affiliates-on-gumroad). So only makers with another checkout need us, and we do not know how many want this.
- Tools that buy ads for small teams exist from $45 a month ([Madgicx](https://madgicx.com/pricing)).

## Decision

1. **The trial.** One maker, three people, one discount code each, 30 days. The maker counts the sales of each code and pays the people directly.
2. **A code, not a cookie.** The code names a person who agreed to share it, and never a buyer. We get totals only, so [0003](0003-measure-a-campaign-not-a-person.md) holds. Whoever shares a code says that they get something for it.
3. **When to build.** When a code brings a sale, or the maker asks to keep going. If three makers say no, we do not build it.
4. **Where.** In this repository and on ads.flisk.si, as [0001](0001-one-home-for-ads-media-buying-and-affiliates.md) says. Nothing here can spend or pay out.

## Build order

ICE = Impact x Confidence x Ease, each from 1 to 10. The scores are estimates.

| Step | What | I | C | E | ICE | When |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | The trial by hand | 7 | 7 | 9 | 441 | Now |
| 2 | Affiliates section: links, codes and counts, no payouts | 7 | 5 | 6 | 210 | After part 3 says yes |
| 3 | Sponsor places on Flisk sites at a fixed price | 5 | 4 | 6 | 120 | When one site has 10,000 views a month. Needs its own ADR |
| 4 | We pay the affiliates for the maker | 5 | 3 | 2 | 30 | Not now: tax forms, refunds and fraud |
| 5 | We buy ads on Google and Meta for others | 6 | 2 | 2 | 24 | No |

## Options

| Option | Good | Bad |
| --- | --- | --- |
| **A trial by hand first (chosen)** | Costs nothing, and shows if anybody wants it | Slow: 30 days for one answer |
| Build the section now | Ready when they come | No maker has asked for it |
| A click ID or a cookie | Exact, and nobody has to count | Follows a person ([0003](0003-measure-a-campaign-not-a-person.md)) |
| Separate sites for affiliates and media buying | Clear borders | The same partners kept in three places |

## Consequences

- The affiliate has to trust the maker's numbers. That is the weak point of codes, and the trial shows if it matters.
- Sales without the code are not counted, so the numbers are lower than the truth.
