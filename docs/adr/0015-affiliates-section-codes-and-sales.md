# 0015. The Affiliates section starts with codes and sales

Status: Accepted by the owner (2026-12-27). Step 1 is built.

## In short

- A signed-in maker adds a product, makes a discount code for each person who shares it, and writes down the sales of each code.
- Flisk handles no money, follows no buyer and sends no email.
- This changes part 3 of [0013](0013-affiliates-for-makers-start-by-hand.md): the section no longer waits for the trial.

## Context

- 0013 said: try it by hand with one maker first. The trial started with an email to a maker. On 2026-12-27 the owner asked for fewer emails, so no maker was asked and the trial has not started.
- The owner then said "do it add adrs". We read this as: build the section, and write down how.
- Nobody has asked for it yet. That is the main risk, and why the first step is small.
- The maker makes each code in their own checkout. We cannot make or check a code there.

## Decision

1. **One new part of the menu, Affiliates**, on partners.flisk.si ([0014](0014-flisk-ads-is-at-partners-flisk-si.md)), with the same sign-in ([0001](0001-one-home-for-ads-media-buying-and-affiliates.md)).
2. **A maker sees their products.** A product has a name, a public https address and the reward in words. A person can have 3.
3. **A product has codes**, at most 10. A code is the text the maker made in their checkout, a short label, and a number of sales that the maker writes.
4. **No buyer and no affiliate account.** The label is not a person's name, and we say so beside the field. We keep no email, click or visit ([0003](0003-measure-a-campaign-not-a-person.md)).
5. **No money.** The maker pays the people directly. The page says that whoever shares a code must say they get something for it.
6. **Kept and deleted** like a site: until the maker deletes it, and "Delete everything" removes it too. The page "What Ads keeps" says this in the same change.
7. **Storage** is two tables in the Durable Object we have. No new service, and no request from a visitor.

## Build order

ICE = Impact x Confidence x Ease, each from 1 to 10. The scores are estimates.

| Step | What | I | C | E | ICE | When |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Products, codes and sales, for the maker only | 7 | 5 | 8 | 280 | Built 2026-12-27 |
| 2 | A private page for each code, so the person who shares it sees the number | 5 | 5 | 7 | 175 | When a maker has a sale |
| 3 | A public page where people ask to share a product | 5 | 4 | 5 | 100 | When two makers use step 1 |
| 4 | Import sales from a checkout's file | 5 | 3 | 4 | 60 | When a maker says typing is too much |
| 5 | We pay the affiliates | 5 | 3 | 2 | 30 | Not now (0013) |

## Options

| Option | Good | Bad |
| --- | --- | --- |
| **Codes and typed numbers first (chosen)** | Small, no money and no tracking | The numbers are only what the maker writes |
| Keep waiting for the trial (0013) | Nothing built that nobody wants | It does not start while we send no email |
| Tracked links with a cookie | Counts by itself | Follows a buyer (0003), and each visit costs a request |

## Consequences

- The section can stay empty. If no maker adds a product in 30 days after it is live, we take it off the menu. The Review page shows how many people have a product.
- A maker who sells through Lemon Squeezy, Creem or Gumroad has affiliates there already, and does not need this.
