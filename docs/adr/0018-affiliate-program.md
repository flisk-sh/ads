# 0018. Affiliate program: the next two steps

Status: Step 1 is live ([0015](0015-affiliates-section-codes-and-sales.md)). Steps 2 and 3 are proposed, with the scores of 0015.

## In short

- A maker writes down who shares the product (by code) and what each code sold. We handle no money.
- Next, when a code has a sale: the person who shares it gets a private page with their number.

## Before

![Before: only the maker sees the codes and sales](diagrams/0018-before.svg)

## After

![After: a private page per code, and later a public page to ask to share](diagrams/0018-after.svg)

## The six questions (Zachman)

| Question | Answer |
| --- | --- |
| What | A reward for each sale that a person brings |
| How | A discount code that the maker makes in their own checkout |
| Where | The maker's checkout sells. partners.flisk.si keeps the codes and numbers |
| Who | A maker with a paid product, and people who like it |
| When | Step 2 when a maker has a sale. Step 3 when two makers use step 1 |
| Why | A maker pays only when something is sold |

## Build order

| Step | What | ICE | When |
| --- | --- | --- | --- |
| 1 | Products, codes and sales, for the maker only | 280 | Built 2026-12-27 |
| 2 | A private page for each code | 175 | When a maker has a sale |
| 3 | A public page where people ask to share a product | 100 | When two makers use step 1 |

Importing sales and paying the people stay as in 0015. A "media buyer" who runs ads for a share is a person with a code, and needs nothing more.

## Consequences

- Whoever shares a code must say that they get something for it.
- If no maker adds a product in 30 days, take Affiliates off the menu (0015).
