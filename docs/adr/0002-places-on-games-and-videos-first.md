# 0002. Places for cards: Games and Videos first

Status: Accepted by the owner (2026-12-25), who also named the first two sites.

## In short

- One card in a list on Flisk Games and one on Flisk Videos.
- It looks like the cards around it, and has a label.
- Never inside a game, and never beside or over somebody's video.
- The sites ask ads.flisk.si for all visitors together, so a view costs nothing.

## Decision

### 1. The places

| Place | Where | Where not |
| --- | --- | --- |
| `games-list` | One card in the list on games.flisk.si, after the first 8 games. Also in the list of a kind, when a partner chose it as a keyword ([ADR 8](0008-keywords-are-topics-from-a-list-and-match-the-page.md)) | The page where a game is played |
| `videos-home` | One card between two rows on the home page of videos.flisk.si | The watch page. The players and films belong to others, and some players have their own rules on ads |
| `voto-board` (since 2026-12-26) | One card under the board on voto.flisk.si, in every category | Between launches, on a listing, in results or near a vote. Voto promises that no slot is worth buying ([Voto ADR 0015](https://github.com/flisk-sh/voto/blob/main/docs/features/voto/adr/0015-show-one-partner-card-under-the-board.md)), and a product gets no card there on its launch day |
| `ranker-side` (since 2026-12-26) | The marked box beside the list on the home page of ranker.flisk.si | In the list, on a product's page or in a badge. Nobody can buy a rank there ([Ranker ADR 0003](https://github.com/flisk-sh/ranker/blob/main/docs/adr/0003-one-partner-card-in-the-marked-box.md)) |

One card for each page. More sites come after these two work (0001, step 7).

### 2. The card

| Part | Rule |
| --- | --- |
| Title | Up to 40 characters |
| Text | Up to 90 characters |
| Picture | 16:9, PNG, JPEG or WebP, up to 100 KB. We keep a copy, so a partner cannot change it later or count our visitors with it. No SVG and no animation |
| Link | One `https` address on the partner's own site |
| Label | "Partner" on a partner's card, "From Flisk" on ours |

It is text and one picture. A partner's code never runs on a Flisk site. The link has `rel="sponsored noopener"`: Google counts too many exchanged links as [spam](https://developers.google.com/search/docs/essentials/spam-policies) unless they are marked.

### 3. How a site gets it

1. `GET https://ads.flisk.si/api/place/<place>` answers with up to 20 cards that may show there. It is the same answer for everybody and says nothing about the visitor. It may be kept for an hour.
2. **Both sites have a Worker, so it asks** for all visitors together and keeps the answer: Games for an hour, Videos for ten minutes, in each Cloudflare location. On Games the card comes with `/api/me`, which every page asks for anyway. (Until 2026-12-25 each visitor's browser asked, which cost a request each.)
3. The page picks one card at random, among those whose keywords match when there are some ([ADR 8](0008-keywords-are-topics-from-a-list-and-match-the-page.md)). When there is no partner's card, it shows ours.
4. The page waits at most one second. If ads.flisk.si does not answer, it shows no card and nothing jumps.

What it costs: a card adds no request for a visitor on either site. The exchange gets at most 24 requests a day from each location for Games, and 144 for Videos.

### 4. Counting

Flisk Analytics already counts clicks to other sites. We do not count views of a card, because each would cost a request.

## Options

| Option | Good | Bad |
| --- | --- | --- |
| **A card in the list (chosen)** | Fits the page, works on a phone | One place, so few cards show at a time |
| A banner at the top or bottom | Seen more | People learn to look past it, and it pushes the games down |
| A video ad before a film, or an ad between levels | Seen most | Annoys people, and the films and games are not ours |
| A script for each site that draws the card | Change it in one place | One mistake there breaks every site |

## Consequences

- Games and Videos each need one small pull request.
- A partner's card is a way out of our site. That is the exchange.
