# 0008. Keywords are topics from a fixed list, and they match the page

Status: Accepted (2026-12-26), corrected the same day. Works on: Flisk Videos (the film of the day) and Flisk Games (the list of a kind).

**Correction.** The first version let a site send `?about=<topic>` and put matching cards first in the answer. That could never work: both sites choose one card **at random** from the answer ([ADR 2](0002-places-on-games-and-videos-first.md), part 3), so its order means nothing, and Games has no card on the page of a game. `?about=` is gone. Now each card comes with its keywords and the site chooses. The tests looked at the order of the answer and not at the card a visitor sees; now they do, in the repository of the site.

## In short

- A partner may give a card up to **3 keywords**. A keyword is a **topic from a fixed list** that Flisk Trends also uses (for example `kind:racing`, `about:sea`, `watch:space-moon`). Never free text, never a raw search.
- A keyword is about **what the page shows**, the film of the day on Flisk Videos, or the list of a kind on Flisk Games. It never says anything about the visitor.
- When cards match, the page chooses among those. When none does, every card has the same chance. A keyword never gives a card a place its category does not have.
- Every version of a card, with its keywords, is still looked at by a person ([ADR 4](0004-an-exchange-that-partners-run-themselves.md), [ADR 7](0007-categories-and-what-we-refuse.md)).

## Context

The owner wants the keywords of a card to follow what people are into, as [Flisk Trends](https://github.com/flisk-sh/trends) shows it. Today a card is matched to a **place** (`games-list`, `videos-home`) by its category. That is coarse: a chess site and a racing game are the same ([ADR 7](0007-categories-and-what-we-refuse.md), options).

Rules that stay as they are:

- Every visitor of a place gets the same answer, and it is cached ([ADR 3](0003-measure-a-campaign-not-a-person.md), ADR 7 part 4). No cookie, no profile, nothing per person.
- The Cloudflare account has 100,000 Worker requests a day ([GEL ADR 0019](https://github.com/flisk-sh/gel/blob/main/docs/adr/0019-the-account-stays-under-the-workers-limit.md)). A page view must not cost one more request.
- On December 25 free text from a search box was shown in public for a few hours ([Trends ADR 0001](https://github.com/flisk-sh/trends)). A list we wrote cannot do that.

## Decision

1. **What a keyword is.** An id from `src/topics.js`: a list we write, in this repository, that follows the topic ids of Trends and the labels of the games catalogue. Each topic belongs to one place (a kind of game is for `games-list`, a subject of films for `videos-home`); a subject such as `about:sea` fits both. The server accepts only ids that are in the list. Nothing a partner types ever becomes a keyword.
2. **Up to 3 per card.** Chosen on the card form, saved with the card, so a change waits for a person like any other change to the card. The card that was accepted keeps its keywords until then.
3. **How it chooses which card shows.** `GET /api/place/<place>` stays one cached answer for everybody. Each partner's card has `topics`, its keywords (they are public with that). The site knows what its page shows and chooses at random **among the cards that share a topic with it**, or among all cards when none does. On Flisk Videos the page is the home page and the topics are those of the **film of the day**: `watch:<subject>-<part>`, and the shared subject where there is one (`about:space`). The film is the same for everybody, so nothing about a visitor is used. On Flisk Games the main list has no single subject, so it stays as it was. The list of a **kind** (Racing, or Driving and flying) shows a card only when a partner chose that kind: after 8 games or at the end of a shorter list, never with fewer than 3 games, and never our own card. The page chooses from the answer it already has, so nobody is told which list a visitor opened.
4. **No extra request, and no more cached answers.** The sites ask for the same address as before.
5. **When nothing matches.** The page does what it did before: any card of the place, and our own card when there is no partner.
6. **Fair between partners.** Keywords are free and everybody may pick 3. On a day with a match, only matching cards show, so a card without that keyword waits until the next day; on every other day all have the same chance. That is a real advantage for a card that matches, and we say so to partners. The film changes daily, so no card keeps it. If one partner's card shows much more than the others, this rule is looked at again.
7. **Categories and refusals first.** A card shows at a place only when its category is taken there ([ADR 7](0007-categories-and-what-we-refuse.md)); a keyword is checked only among those cards. A keyword cannot get round a refusal: the person who reviews a card sees its keywords next to the card and says no to the whole card if they do not fit.
8. **Topics we never offer.** Adult, health, religion, politics, hate, weapons and violence, gambling, drugs, money and trading. Concretely the labels `shooter`, `survivor`, `fighting`, `brawler`, `destruction`, `adult` and `money` are left out of the list, and a test fails if a label of the list is added that the `LOOK` words of [`rules.js`](../../src/rules.js) catch. A topic that Trends sends and that is not in our list is not shown.
9. **The picker is a plain form.** Without a script a partner still ticks keywords in a list. With the script the list is a dive: a broad topic opens to narrower ones (games, then kinds of games). See ADR 9.
10. **Pages stay as they are.** The pages of Ads keep no dependencies and no build, like the Worker today (one Worker, one Durable Object). Moving to Astryx would add a build and a dependency to a Worker with none, and one picker does not need it. Trends uses Astryx; here the look follows it (Flisk Sans, dark and light, blue for watching, yellow for playing) with no shared code. A move of the whole site is a separate decision.

## Considered options

| Option | Good | Bad |
| --- | --- | --- |
| **A fixed list, matched to the page (chosen)** | Same answer for all, cached, nothing to leak, easy to review | A partner cannot name a niche that is not in the list |
| Free-text keywords | Exact | Anything can be written; it needs a filter that will fail once; a way around ADR 7 |
| Match to the visitor's history | More clicks | A profile, consent, a cookie: refused in ADR 3 and 7 |
| Keywords as a hard **filter** (never show a card on a page that does not match) | Simple to explain | A card with a rare topic would almost never show; breaks the promise "your card shows on our sites" |
| The site sends its topic and Ads sorts (the first version) | The rule is in one place | No effect with a random choice, and one more cached answer for each topic |
| Take the keywords from Trends automatically | No work for the partner | A partner would not decide; popular topics get all the cards |
| Move Ads to Astryx first | One look for all sites | A build step and a dependency for one form |

## Consequences

- Good: no new data about a person, no new request on a page view, no new place that can be filled with free text.
- Good: a card with no keywords works as before. Nothing needs a migration but one column on the card.
- Bad: a keyword works only where a site chooses by it. `keywords` in [`src/places.js`](../../src/places.js) says which do, the words for partners follow it, and it is set to true only after that site's release is live. Topics that no site uses are marked "Not used yet".
- The list of a kind on Games is a new place for a card. The owner said yes on December 26, 2026 ([games#79](https://github.com/flisk-sh/games/pull/79)). Shared subjects (`about:`) and ways to play (`play:`) match nothing on Games, so the picker marks those that no site uses.
- Bad: the list must follow Trends and the catalogues. A test fails when a topic of Trends is shown that is not in our list, so a mistake is loud.
