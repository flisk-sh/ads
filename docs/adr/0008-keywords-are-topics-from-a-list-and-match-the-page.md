# 0008. Keywords are topics from a fixed list, and they match the page

Status: Accepted (2026-12-26). The owner asked for keywords that follow Flisk Trends. Games and Videos pass `?about=` in later pull requests; the Games one waits for [games#72](https://github.com/flisk-sh/games/pull/72) (the label list).

## In short

- A partner may give a card up to **3 keywords**. A keyword is a **topic from a fixed list** that Flisk Trends also uses (for example `kind:racing`, `about:sea`, `watch:space-moon`). Never free text, never a raw search.
- A keyword says **which page** the card likes to sit on: the kind or subject of the game or film on screen. It never says anything about the visitor.
- A keyword only **moves a card up** on a page that matches. It never keeps a card off any page, and never gives a card a place its category does not have.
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
3. **How it chooses where a card shows.** `GET /api/place/<place>` stays one cached answer for everybody. Flisk Games and Flisk Videos may add `?about=<topic id>` with the kind or subject of the game or film on screen. The Worker answers with the cards of that place, **matching cards first**, then the others, in the same daily order as today ([`cards()`](../../src/store.js)). An id that is not in the list is ignored, so the cache holds at most one answer per topic and place, which is a number we choose. The site picks the page's topic, not the visitor's: two people on the same game page see the same cards. If a site passes no topic, nothing changes from today.
4. **No extra request.** The sites already ask once per place. The topic is a part of that address, not a second call. The cache key includes the topic.
5. **When nothing matches.** The page shows what it shows today: the cards of the place in daily order, and our own card. A topic with no card is not an error.
6. **Fair between partners.** A keyword gives **no extra slot, no longer time and no payment**. Matching decides only the order of the first cards; every card of a place still has the same chance on every page that does not match, and the daily order stays the tie-break among equals. A partner with 3 keywords is not ahead of one with none on pages where neither matches. A partner cannot pick a topic that has no page (the list holds only topics that have one).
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
| Keywords as a **filter** (show only on matching pages) | Simple to explain | A card with a rare topic would almost never show; unfair; breaks the promise "your card shows on our sites" |
| Take the keywords from Trends automatically | No work for the partner | A partner would not decide; popular topics get all the cards |
| Move Ads to Astryx first | One look for all sites | A build step and a dependency for one form |

## Consequences

- Good: no new data about a person, no new request on a page view, no new place that can be filled with free text.
- Good: a card with no keywords works as before. Nothing needs a migration but one column on the card.
- Bad: Games and Videos must pass `?about=` for it to have an effect. Until they do, keywords are saved and shown to reviewers and do nothing. That is a small pull request in each of those repositories, after the label list ([games `kinds.json`](https://github.com/flisk-sh/games)) is merged there.
- Bad: the list must follow Trends and the catalogues. A test fails when a topic of Trends is shown that is not in our list, so a mistake is loud.
