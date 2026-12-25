# 0004. The media buyer: partner places by exchange

Status: Proposed (2026-12-25).

## In short

- A partner shows our card, and we show theirs. Nobody pays.
- The media buyer is the list of partners, the calendar of exchanges and the count of what each brought.
- It proposes. A person writes to the partner.
- Buying a place is a later option. It is off.

## Context

Flisk's own sites have places to show a card (0002). That is something to offer. Many people who make free tools, newsletters, courses and open-source projects for developers also want visitors, and could agree to an exchange.

**What buying would cost**, so that nobody has to look it up again. Published prices, read on 2026-12-25: the smallest place is $200 in [Node Weekly](https://cooperpress.com/mediakit) and $250 in JavaScript Weekly, and [EthicalAds](https://www.ethicalads.io/advertisers/pricing/) starts at $1,000. None of them publishes how many clicks a place brings.

## Decision

### 1. Who is a partner

- Makes something free and useful for people who write code: a tool, a newsletter, a course, a community, an open-source project.
- Has a page we would show our own learners without feeling bad.
- Is not a casino, a coin, a "get rich" course, or a site with pop-ups.

### 2. What is exchanged

| We give | They give |
| --- | --- |
| Their card in one place on a Flisk site, for 14 days, marked "Partner" | Our card or link for the same 14 days, marked in their own way |
| A lesson or tool of theirs named where it helps the learner | The course named where it helps their reader |

The exchange is for days and not for clicks. Counting clicks against each other leads to arguments and to fake clicks.

### 3. How it works

1. A partner is one file, `partners/<id>.yaml`: public name, site, card, places, dates and campaign code. No contact and no email address: the repository is public.
2. A merged pull request is the approval. The build puts the card in the static file of the place (0002).
3. At most one partner card for each Flisk site at a time, so the sites stay good to use.
4. The software sends no messages. It may write a draft; a person reads it and sends it to one partner at a time.

### 4. How it judges

After the 14 days:

| Result | It says |
| --- | --- |
| At least 30 visits, and somebody opened a second lesson | Offer another exchange |
| At least 30 visits, and nobody went on | Change the words once |
| Fewer than 30 visits | Too small to judge. Stay friends, and try a different place |

### Later, if there is ever a budget

Buying needs a new ADR with at least: a monthly cap that only the owner can set, the full price reserved when a booking is approved, a person who pays, and our own numbers from the exchanges to say what a visit is worth.

## Options

| Option | Good | Bad |
| --- | --- | --- |
| **Exchange (chosen)** | Free. Both sides care about quality | Needs talking to people, one by one |
| Buy places | Fast | Not now: nothing is bought |
| Join a banner exchange network | Many partners at once | We cannot choose what our learners see |
| Post our link everywhere | Free | It is spam, and communities ban it |

## Consequences

- We need places of our own that people see. So 0002 comes first.
- A visitor of ours may leave to a partner. That is the price of an exchange.
