# 0006. From a hundred visitors a day to thousands, without buying any

Status: Accepted by the owner (2026-12-26).

## In short

- Quality comes first: people come back and tell others only when the course works from start to end.
- We grow in four steps. Each has a gate, and we stop at a gate that is not passed.
- The course pages can take thousands of visitors on the free plan, because they are static files. Counting them cannot, so it must get lighter first.

## Context

**Where free visitors come from**

| Source | How it grows |
| --- | --- |
| Flisk's own sites (0002) | With every site that shows the card |
| Search and AI answers | With each lesson that answers a question people really type |
| Public certificates (0005) | With every graduate |
| The exchange (0004) | With every partner who puts our card on their site |
| Teachers and classes (0005), later | 20 to 30 people at a time |
| A launch post in a developer community | Once, and only when the course is ready |

**What a visitor uses.** An estimate from the code, to be measured in step 1. Someone who opens 4 pages sends about 3 messages to Analytics for each: the view, the clicks and the scroll. That is **about 12 Worker requests**. The pages themselves use none ([prices](https://developers.cloudflare.com/workers/platform/pricing/)).

| Visitors in a day | Requests today | Of the free 100,000, which all Flisk sites share | With one message for each page |
| --- | --- | --- | --- |
| 100 | 1,200 | 1% | 0.4% |
| 1,000 | 12,000 | 12% | 4% |
| 5,000 | 60,000 | 60% | 20% |

The limit was used up on 2026-12-21, without any campaign. When that happens, sign-in and the certificate check stop for everybody.

**Other limits that a busy day meets**

| What | Limit today | Effect |
| --- | --- | --- |
| Page views that Analytics counts | About 30,000 a day, all sites (`DAILY_CAP`) | At 7,500 visitors with 4 pages each, later ones are not counted |
| Written answers on Ask | 60 a day, for everybody | After that Ask shows passages from the docs |
| Check my app | About 300 a day, for everybody | Enough for these steps |

**What a visitor needs.** A GitHub account, some JavaScript, Node.js and Git. Labs run on a computer, so a visitor on a phone can read and not build. We look for people who already write some code.

## Decision

| Step | Visitors a day | What we do | Gate to the next step |
| --- | --- | --- | --- |
| 0. Good | None added | Finish the course as a stranger would, and fix what breaks | One person outside the team finishes and gets the certificate without help |
| 1. Our own network | Up to 100 | Our card on Games and Videos (0002) | 500 visits in total. 30% open a second lesson. 3% sign in |
| 2. Neighbours | Up to 1,000 | The exchange with the first ten partners (0004), one launch post | Ten public certificates from people outside the team. Analytics sends one message for each page |
| 3. Thousands | 1,000 to 5,000 | More of what worked best | Checked each month |

The 30% and 3% are first guesses. Replace them with our own numbers after step 1.

**Lighter counting** is a change in flisk-sh/analytics: when a page is left, clicks and scroll go in the same message as the view, or only a part of the visits send them. It gets its own ADR there.

**On a busy day** nobody deploys Learn or login. When Flisk has used 70% of its daily requests before 18:00 UTC, our cards are turned off until the next day, and sign-in keeps working.

## Options

| Option | Good | Bad |
| --- | --- | --- |
| **Our own network, in steps (chosen)** | Free. Each step shows what to fix before more people see it | Thousands a day may take months, and nobody can promise it |
| One big launch now | People talk about it | A first visit cannot be repeated. The course is one day old |
| Buy visitors | Fast | Not now: nothing is bought |

## Consequences

- Learn's own [roadmap](https://github.com/flisk-sh/learn/blob/main/docs/roadmap.md) says that nobody had finished the exam when it was scored. Step 0 is there because of that.
- Every number marked as an estimate here gets a real one after step 1, in this file.
