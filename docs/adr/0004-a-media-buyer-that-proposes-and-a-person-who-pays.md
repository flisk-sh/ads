# 0004. A media buyer that proposes, and a person who pays

Status: Proposed (2026-12-25).

## In short

- The media buyer keeps a list of partners, works out what a place is worth, and **proposes** bookings.
- The owner approves each one. A person books and pays it.
- It compares what each partner brought and says: book again, change, or stop.
- It buys fixed-price places in developer newsletters and communities first, and starts with the smallest ones.

## Context

Published prices, read on 2026-12-25. Check them again before booking.

| Partner | Reach it states | Smallest place | Biggest place |
| --- | --- | --- | --- |
| [Node Weekly](https://cooperpress.com/mediakit) | 58,612 subscribers, 36% open | $200, classified | $1,460 |
| [React Status](https://cooperpress.com/mediakit) | 53,257 subscribers, 39% open | $200, classified | $1,265 |
| [JavaScript Weekly](https://cooperpress.com/mediakit) | 160,669 subscribers, 37% open | $250, classified | $3,680 |
| [This Week In React](https://thisweekinreact.com/sponsor) | 39,297 subscribers | €800, second sponsor | €1,500, one issue |
| [EthicalAds](https://www.ethicalads.io/advertisers/pricing/), ads without tracking | Priced for each 1,000 views | $1,000 minimum at $4.35 for each 1,000 (JavaScript) | More views |

None of them publishes how many clicks a place brings. The one number we found is a click rate of about 0.12% for EthicalAds, [reported by a competitor](https://dupple.com/learn/developer-advertising-channels-compared). With it, $1,000 buys about 230,000 views and 275 clicks, or roughly **$3.60 a click**.

So "thousands of people" has a price. This is arithmetic and not a forecast:

| Price of one visit | 1,000 visits | 5,000 visits |
| --- | --- | --- |
| $1 | $1,000 | $5,000 |
| $2 | $2,000 | $10,000 |
| $3.60 | $3,600 | $18,000 |

We do not know our own price of a visit. Finding it cheaply is the first job.

## Decision

### 1. What it keeps

| Record | Holds |
| --- | --- |
| Partner | Name, site, kind, audience, language, contact, how it was checked |
| Place | Partner, format, listed price, rules, last date the price was checked |
| Booking | Place, date, code, words, agreed price, state |
| Ledger | One line for each reservation, payment or refund, in cents and with a currency. Lines are added and never changed |

A booking goes `proposed → approved → booked → running → finished → reviewed`. It can be cancelled before `running`.

### 2. The rules on money

1. There is one monthly cap for the whole system, $0 until the owner sets it. Affiliate payouts count in the same cap.
2. Approving a booking reserves its **full** price at once. If it does not fit in the cap, it cannot be approved.
3. Only the owner can approve or change the cap: a signed-in person, never an API key or an agent.
4. The media buyer has **no card, no bank account and no way to send a message**. It writes the text; a person sends it, pays, and records the invoice.

### 3. How it chooses

For each place: `most we should pay = visits we expect x share that signs in x what a sign-in is worth to us`.

- What a sign-in is worth is a number that the owner sets. Without it nothing is proposed.
- Without our own numbers for a partner, it uses the average of our finished bookings. Without any, it may propose **only the smallest place** of a partner.
- One partner gets at most 40% of a month's cap, after the first month.

### 4. How it judges

Seven days after a place ran:

| Result | It says |
| --- | --- |
| Cost for a sign-in at or below the target, and at least 10 sign-ins | Book again, or take the next bigger place |
| Between one and two times the target | Try once more with other words |
| More than two times the target, or no sign-in from 100 visits | Stop |
| Fewer than 30 visits | Too small to judge. Say so, and do not guess |

Certificates correct this after 60 days.

### 5. Checks before the first payment to a partner

- Ask for the clicks of the last three sponsors, counted without bots.
- Agree in writing that the place is marked as an ad, and what happens if it does not run.
- No partner that sells pop-ups, forced redirects or paid-to-click visits.

### First round

One classified place in each of Node Weekly, React Status and JavaScript Weekly: **$650 at the listed prices**. The three have the same publisher and format, so the difference between them is the audience. It tells us our real price of a visit before anything bigger is booked. The owner has not approved this.

## Options

| Option | Good | Bad |
| --- | --- | --- |
| **Propose, a person pays (chosen)** | No mistake can spend money | Slower: a person is needed for each booking |
| Buy automatically below a limit | Fast | These partners sell by email and invoice, so there is little to automate. One bug costs real money |
| An agency | Knows the market | A fee, and the knowledge stays with them |
| A sheet instead of a product | Free and ready today | Right for the first round. Not safe for a shared budget later |

## Consequences

- The first round needs only a sheet and tagged links. The media buyer is built when it shows that a partner is worth a second booking.
- Work at a set time, such as the check after seven days, uses a Durable Object alarm, because all cron triggers are taken.
