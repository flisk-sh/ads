# 0006. From a hundred visitors a day to thousands

Status: Proposed (2026-12-25).

## In short

- We grow in four steps. Each has a gate, and we stop at a gate that is not passed.
- The course pages can take the traffic, because they are static files. Counting, signing in and answers from the model can not, on the free plan.
- Before about 2,000 visitors a day, Flisk needs the Cloudflare paid plan or a lighter way to count.

## Context

**What a visitor uses.** An estimate from the code, to be measured in step 1. Someone who opens 4 pages sends about 3 messages to Analytics for each: the view, the clicks and the scroll. That is **about 12 Worker requests**. The pages themselves use none.

| Visitors in a day | Requests for counting | Of the free 100,000, which all Flisk sites share |
| --- | --- | --- |
| 100 | 1,200 | 1% |
| 1,000 | 12,000 | 12% |
| 2,000 | 24,000 | 24% |
| 5,000 | 60,000 | 60% |

The limit was used up on 2026-12-21, without any campaign. When that happens, sign-in and the certificate check stop for everybody, on the day we paid for.

**Other limits that a campaign meets:**

| What | Limit today | Effect |
| --- | --- | --- |
| Page views that Analytics counts | About 30,000 a day, all sites (`DAILY_CAP`) | At 7,500 visitors with 4 pages each, later ones are not counted |
| Written answers on Ask | 60 a day, for everybody | Used up within the first hours. After that Ask shows passages from the docs |
| Check my app | About 300 a day, for everybody | Enough for these steps |

**What a visitor needs.** The course asks for a GitHub account, some JavaScript, Node.js and Git. Labs run on a computer, so a visitor on a phone can read and not build. Partners must reach people who already write some code.

## Decision

| Step | Visitors a day | Where they come from | Gate to the next step |
| --- | --- | --- | --- |
| 0. Ready | None added | | One person outside the team finishes the course and gets the certificate. Each code shows up in Analytics |
| 1. Free | Up to 100 | Our own ads (0002), communities, posts | 500 visits in total. 30% open a second lesson. 3% sign in |
| 2. Test | Up to 500 on the day of a mailing | Three small places (0004) | A known cost for each sign-in, at or below the owner's target, from at least two partners |
| 3. Grow | Up to 2,000 | The places that passed, and the first ten affiliates (0005) | Four weeks at the target. At least one certificate from each of three partners. The paid plan is on |
| 4. Thousands | 2,000 to 5,000 | More partners like the best ones | Checked each month |

The 30% and 3% are first guesses. Replace them with our own numbers after step 1.

**We stop buying the same day when:**

- Flisk has used 70% of its daily requests before 18:00 UTC;
- sign-in or the certificate check fails for more than 5% of people in an hour;
- more than half of a partner's visits neither scroll nor open a second page, or come from one network.

A mailing cannot be called back once it is sent. So no two mailings run on one day until step 4, and nobody deploys Learn or login on that day.

## The paid plan

It costs from [$5 a month](https://developers.cloudflare.com/workers/platform/pricing/) and includes 10 million requests a month, which is over 300,000 a day. That is the price of a few visits from an ad (0004), and it takes away the biggest risk here. Connectors ADR 0144 says that Flisk stays on the free plan, and [secrets ADR 0014](https://github.com/flisk-sh/secrets/blob/main/docs/adr/0014-rate-limiting-and-abuse-protection.md) says that the Workers plan is already paid. **The owner must say which is true.** If it stays free, we stop at step 3 with at most 1,000 visitors a day.

## Options

| Option | Good | Bad |
| --- | --- | --- |
| **Steps with gates (chosen)** | A mistake costs hundreds and not thousands | Thousands of visitors a day come after weeks |
| One big launch | Fast, and people talk about it | We would pay for visitors before we know whether they sign in |
| Free traffic only | Costs nothing | Hard to repeat, and slow to grow |

## Consequences

- Learn's own [roadmap](https://github.com/flisk-sh/learn/blob/main/docs/roadmap.md) says that nobody had finished the exam when it was scored. Step 0 is there because of that: paid visitors will not repair a course that nobody finishes.
- Every number marked as an estimate here gets a real one after step 1, in this file.
