# 0023. Media buying and paid ads: a log of what you paid, and an offer you make us

Status: Accepted (2026-12-28). The owner asked for both to be built now, ahead of the gates in [0016](0016-four-growth-programs-and-their-order.md), [0019](0019-media-buying.md) and [0020](0020-ads-program.md).

## In short

- **Ads you paid for** (media buying): you pay another company, such as Google or Reddit, to show your ad. Here you write what you paid, the visitors and the sales. We work out what one visitor and one sale cost. No ad account is connected and no money passes through us.
- **Pay to be shown** (our ads program): you pay Flisk, and your ad shows on Flisk sites without our ad on your site. You name a price for a month and leave an email address. We write to you and send an invoice. When the money has arrived, a person writes the date it is paid to, and the ad shows until then, marked "Sponsored".

## Before

![Before: ads are only swapped, and nobody can write down what a bought ad brought](diagrams/0023-before.svg)

## After

![After: a log of bought ads, and paid ads beside swapped ones](diagrams/0023-after.svg)

## The six questions (Zachman)

| Question | Answer |
| --- | --- |
| What | Ads you paid for: place, money, visitors, sales. Pay to be shown: amount, email address, paid-until date |
| How | Two pages and the Review page. The invoice and the money stay outside this site |
| Where | partners.flisk.si. Paid ads show on Games, Videos, Voto and Ranker |
| Who | A maker writes the log or the offer. A person at Flisk says yes to the ad, sends the invoice and writes the date |
| When | Now |
| Why | All four growth programs in one place, and a way to earn from places that are ours |

## Decisions

- **No checkout in this code.** There is no account at a payment company yet, and an invoice by hand needs none. We never see card data. A checkout comes when offers by hand become too many.
- **This changes [0001](0001-one-home-for-ads-media-buying-and-affiliates.md):** money is now taken, outside the site. Swapping stays free.
- **A paid ad gets the same chance as any other**, never a better place. The rules and the yes of a person hold for it too. A report or a stop ends it like any other; what to pay back is then settled by email.
- **A paid ad says so.** Its label is `Sponsored`, and our sites no longer say "nobody paid for it" about a card with that label.
- **No view counts**, as before, so the page promises no number of visitors.

## Consequences

- We keep a new kind of personal data: the email address of who offers to pay. It goes when the offer is taken back or the site is deleted.
- Paid ads share the places with swapped ones, so each swapped ad is shown a little less. With few partners this does not matter yet; decide a share when it does.
- If nobody writes a log or makes an offer in 60 days, take the page off the menu.
