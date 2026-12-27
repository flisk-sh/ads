# 0010. The site looks and works like an ads manager

Status: Accepted. The owner asked for it on 2026-12-26: "it doesn't look like professional ads", "see how Facebook or TikTok looks", and "I like the Voto design that we've made". Part 4, and the choice among the options, are replaced by [0011](0011-the-pages-are-made-from-the-portal-template.md).

## In short

- Signed in, Flisk Ads is a tool: a side menu, a table of cards with their status, and a page for each card with steps.
- **The preview shows the card as each of our sites really shows it**: Games, Videos, Voto and Ranker.
- It gets the look of Voto, in the violet of its own icon: one flat bold colour, a tinted ground, white cards, round buttons, big tight headlines.
- We show no views, clicks or money, because we do not have them.

## Context

The first version was one long form in grey boxes. A partner could not see at a glance if a card was live, what to do next, or how the card would look on our sites. The keywords stood between the card and its Save button. A walk through it on the same day found twelve faults.

What people know from [TikTok](https://ads.tiktok.com/resources/help/article/ad-statuses-and-definitions-in-ads-manager) and Meta, and what we take from it:

| In their ads managers | Here |
| --- | --- |
| A side menu | Cards, Review for a reviewer, Rules, and the account at the bottom |
| A table of ads with one status for each | The table of cards: picture, status, where it shows, our card on the page, keywords |
| A status such as "Not approved" with its reason | The status and its reason at the top of the card's page |
| Making an ad in steps | Make your card, put ours on your page, a person says yes, live |
| A preview beside the form, for each placement | The same, with a tab for each of our sites that takes the category |
| Views, clicks, cost, charts | **Nothing.** See part 3 |

## Decision

### 1. The pages

- **Start page, signed out**: a headline, a picture of the exchange (our card on your site, your card on ours), the four real layouts, the steps, and the facts a partner asks about.
- **Cards** (`/`): three counts (live, waiting for a yes, needs you) and the table. Without a card yet, the form to add a site stands there at once. Another card is made at `/new`.
- **A card** (`/sites/<id>`): the status and the steps at the top, the form on the left, and the preview on the right, which stays in view. Keywords fold away and can be searched.
- **Review**: each waiting card with its facts and the decision side by side.

### 2. The look

- Voto's shapes: flat colour, radius 20 for cards, pills for buttons, headlines of weight 600 with tight tracking. The type is Flisk Sans.
- Our colours come from our icon: lilac `#B9A8FF` for the band, `#4A3AD9` for actions, `#F5F2FF` for the ground. Dark mode has a dark ground and the same lilac.
- No glow, no gradient, no movement. A state always has a word, never only a colour.
- The previews copy the layout of the four sites, with fixed colours. When a site changes its card, the preview here changes with it, by hand. Its look is in one place, `mock()` in `src/page.js`.

### 3. No numbers that we do not have

An ads manager lives on views and clicks. We count neither for a card, on purpose ([0003](0003-measure-a-campaign-not-a-person.md), [0004](0004-an-exchange-that-partners-run-themselves.md)), and the privacy page promises it. So there is no column, chart or "0" for them. If partners ask, counting clicks for each card is a decision of its own, because each one costs a request on the free plan and changes the privacy page.

### 4. How it is built

As before: pages from the server, one style sheet inside the page, and one small script that makes the form nicer. Everything but the live preview, the search and the counters works without the script.

## Options

| Option | Good | Bad |
| --- | --- | --- |
| **Same server pages, new look and layout (chosen)** | No new parts, light pages, the tests still hold | The look of Voto is written again in plain CSS, not shared |
| Astryx and React, as Voto uses | The same components as Voto | A build, a bundle and a rewrite of a site with five pages |
| The portal template of Business and Platform | A ready side menu | Built for many screens and an API. Too big for one table and one form |
| Only new colours | Quick | A long form in better colours is still a long form |

## Consequences

- A partner sees what a visitor sees, before a person looks at the card.
- Four previews have to follow four sites. A wrong preview is worse than none, so a change to a card on a site names this file.
- A switch to pause a card, as every ads manager has, does not exist yet. Today a partner deletes the site or takes our card down.
