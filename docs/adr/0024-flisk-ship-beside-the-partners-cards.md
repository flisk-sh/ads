# 0024. Flisk Ship beside the partners' cards

Status: Accepted (2026-12-30). The owner asked for an ad about Flisk Ship, deploy in one click, on all platforms.

## In short

- Every place (Games, Videos, Voto, Ranker) now has a second card of ours: **Deploy in one click**, to ship.flisk.si.
- It takes **one share**, the same as one partner. The sites pick one of `cards` at random.
- The free course keeps its place: with no partner it shares with Ship.

## Why

Our own card showed only when there was no partner. With one live partner nobody saw it, so a second card shown the same way would never show either.

## Decision

`/api/place/<place>` puts the Ship card into `cards`, labelled "From Flisk". No site needs a change: each already takes a card with that label, and checks that its picture comes from here.

- The link names the place in `utm_campaign`, never the visitor (0003).
- It has no keywords, so a partner's card that matches a film or a kind of game still wins.
- `own` is still the course, and the snippet on partners' sites is unchanged.
- It shows on all four places, whatever their categories: the categories of 0007 are for partners.

## Options

| Option | Good | Bad |
| --- | --- | --- |
| **One share among the partners (chosen)** | It is seen, and no site changes | A partner is shown a little less often |
| Only when there is no partner | Partners lose nothing | Nobody sees it today |
| Replace the course | No site changes | Loses the course, and still unseen |
