# 0017. Partner program: bring more partners

Status: Proposed (2026-12-27). The order is accepted ([0016](0016-four-growth-programs-and-their-order.md)).

## In short

- The exchange works ([0004](0004-an-exchange-that-partners-run-themselves.md)). What it lacks is partners: one card was live on 2026-12-27.
- Next: after a launch on Voto, one button offers to show the product on Flisk sites too.

## Before

![Before: a maker has to find the exchange by themselves](diagrams/0017-before.svg)

## After

![After: Voto invites the maker, with the form filled in](diagrams/0017-after.svg)

## The six questions (Zachman)

| Question | Answer |
| --- | --- |
| What | An invitation from a Voto launch to the exchange |
| How | A link that opens the new-card form with the name and address filled in |
| Where | voto.flisk.si and partners.flisk.si |
| Who | A maker who just launched |
| When | Right after the launch, when the maker wants to be seen |
| Why | The exchange is only useful with partners, and we send no email |

## Build order

ICE = Impact x Confidence x Ease, each from 1 to 10. The scores are estimates.

| Step | What | I | C | E | ICE | Done when |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | The button on Voto, and a form that fills itself from the link | 7 | 5 | 7 | 245 | Three makers from Voto have a live card |
| 2 | Each partner sees how many clicks their card got, as a total ([0003](0003-measure-a-campaign-not-a-person.md)) | 6 | 4 | 5 | 120 | After a check of what Flisk Analytics can give |

## Consequences

- A change in two repositories: flisk-sh/voto and this one.
- If 30 days bring no partner from Voto, take the button away and ask makers why.
