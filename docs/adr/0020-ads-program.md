# 0020. Ads program: later, and first ask who would pay

Status: Proposed (2026-12-27). Not to be built before its gate ([0016](0016-four-growth-programs-and-their-order.md)). Taking money changes [0001](0001-one-home-for-ads-media-buying-and-affiliates.md), and needs the owner's yes then.

## In short

- A maker without a page for our card, or who wants more views, pays to show a card on Flisk sites, marked "Sponsored".
- First step: one button that says "I would pay to be seen". We count who presses it.
- Payments only if enough do. A payment company takes the money and sends the invoice. We keep no card data.

## Before

![Before: the only way to be seen is to swap cards](diagrams/0020-before.svg)

## After

![After: first measure demand, then paid cards](diagrams/0020-after.svg)

## The six questions (Zachman)

| Question | Answer |
| --- | --- |
| What | A paid place for a card |
| How | A button to show interest, later a checkout at a payment company |
| Where | Games, Videos, Voto and Ranker |
| Who | A maker who wants to be seen |
| When | When ten partners are live ([0006](0006-from-a-hundred-visitors-to-thousands.md)) and makers press the button |
| Why | To earn money from places that are ours |

## Build order

| Step | What | I | C | E | ICE | When |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | The button, and a count on the Review page | 5 | 6 | 9 | 270 | When ten partners are live |
| 2 | Paid cards with a checkout | 8 | 4 | 3 | 96 | When enough makers pressed it |

## Consequences

- Step 1 keeps the GitHub number of who pressed, and "What Ads keeps" must say so.
- Paid and swapped cards share the same places, so partners' cards get fewer views. Decide the share before step 2.
