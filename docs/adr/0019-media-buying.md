# 0019. Media buying: later, and first only a log

Status: Step 1 is built by [0023](0023-ads-you-paid-for-and-pay-to-be-shown.md) (2026-12-28), at the owner's ask, before its gate.

## In short

- Media buying is paying an ad site, such as Google or Reddit, to show your ad, and checking that it pays off.
- The first step, when its time comes, is a log: where you paid, how much, what it brought. It shows the cost of one sale.
- We open no ad account and no money goes through us.

## Before

![Before: cost and sales live in separate places](diagrams/0019-before.svg)

## After

![After: an ad log that shows the cost of one sale](diagrams/0019-after.svg)

## The six questions (Zachman)

| Question | Answer |
| --- | --- |
| What | A log of ad buys and the cost of one sale |
| How | The maker types each buy. We divide cost by sales |
| Where | partners.flisk.si, next to Affiliates |
| Who | A maker who already pays for ads, or Flisk |
| When | When visitors stay for a second page and a product earns money |
| Why | To stop ads that cost more than they bring |

## Build order

| Step | What | I | C | E | ICE | When |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | The ad log | 5 | 4 | 7 | 140 | After the gate |
| 2 | Run ads through Google's and Meta's APIs | 6 | 2 | 2 | 24 | Not planned: both decide who may use their API ([Google](https://developers.google.com/google-ads/api/docs/api-policy), [Meta](https://developers.facebook.com/docs/marketing-api/get-started/authorization)), and it would spend other people's money |

## Consequences

- Nothing is built now.
- Flisk's own ad spend stays off until the owner sets a budget.
