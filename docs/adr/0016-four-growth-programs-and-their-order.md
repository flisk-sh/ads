# 0016. Four growth programs: partners and affiliates first

Status: The four programs and their order are accepted by the owner (2026-12-27). The build steps in [0017](0017-partner-program.md) to [0020](0020-ads-program.md) are proposals.

## In short

| Program | In plain words | Money | Now |
| --- | --- | --- | --- |
| [Partners](0017-partner-program.md) | You show our card, we show yours | None | Live |
| [Affiliates](0018-affiliate-program.md) | A person shares your product and gets a reward for each sale | You pay the person | Step 1 is live |
| [Media buying](0019-media-buying.md) | You pay an ad site to show your ad | You pay the ad site | Later |
| [Ads program](0020-ads-program.md) | Others pay us to show their card | They pay us | Later |

A "media buyer" who runs ads for a share of the sales is one kind of affiliate, so it needs no program of its own.

## Before

![Before: partners and affiliates exist, the other two are not planned](diagrams/0016-before.svg)

## After

![After: partners, then affiliates, then a gate before the two programs with money](diagrams/0016-after.svg)

## Context

- The owner said growth needs a partner, an affiliate, a media buyer and an ads program, and agreed on 2026-12-27 to do partners and affiliates first.
- Few visitors stay for a second page today. Paying to bring more of them would waste the money.
- [0001](0001-one-home-for-ads-media-buying-and-affiliates.md) left media buying unbuilt and says nothing here can spend. That still holds until [0019](0019-media-buying.md) or [0020](0020-ads-program.md) changes it with the owner's yes.

## The six questions (Zachman)

| Question | Answer |
| --- | --- |
| What | Four programs that bring people to a maker's product |
| How | Swap cards, reward a share, pay an ad site, sell a place |
| Where | partners.flisk.si, one sign-in, this repository |
| Who | Makers with a small product, and the people who share it |
| When | Partners and affiliates now. The other two after their gates |
| Why | To grow without spending money that brings no one who stays |

## Options

| Option | Good | Bad |
| --- | --- | --- |
| **Free programs first (chosen)** | No money at risk, and two already work | Growth is slow |
| All four now | Looks complete | Payments and ad accounts before anyone asks |
| A separate site for each | Each is simple | Four sign-ins and four places to keep running |

Diagrams: each `.dot` file in [diagrams](diagrams) is the source, and the `.svg` beside it is made with `dot -Tsvg name.dot -o name.svg`.
