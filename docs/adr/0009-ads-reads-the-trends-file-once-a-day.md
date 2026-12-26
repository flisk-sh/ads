# 0009. Ads reads the public Trends file once a day, and says what it knows

Status: Accepted (2026-12-26). The file contract was sent to the Trends session and may change in small ways; the reader drops what it does not know.

## In short

- The picker shows which topics **rise and fall**, from `https://trends.flisk.si/data/history.json`: a public static file, no key.
- Ads reads it only when a partner opens a page that has the picker, caches it for a day, and checks every field.
- If the file is missing, old, or a topic is under 5 people, the picker still works from the list and says **"not enough people yet"**. No number is ever made up.
- Popular is a suggestion, not a promise of views. The page says so.

## Context

[Trends ADR 0001](https://github.com/flisk-sh/trends) lets a number out only when **5 different people** met a topic in a week, and keeps no search, place or name. [ADR 0002](https://github.com/flisk-sh/trends) makes the file once a day. It says Trends has no Worker request of its own, so reading the file costs a static request, not a Worker run. Today only games and our own films can give numbers; search, maps, library and ranker are `none`. Trends may not be live yet.

## Decision

1. **The file.** `GET https://trends.flisk.si/data/history.json`, public, no key, no cookie, remade about every 3 hours. It is `[{"day":"2026-12-26","people":{"play-driving-racing":12}}]`, oldest first, up to 90 days: the people in the 7 days ending that day. Only labels (never a game or film), only 5 or more; a missing id means under 5. **Now** is the last entry; **before** is the newest entry at least 6 days older, or none. Agreed with the Trends session on December 26. We do not read `map.json`: our own list holds the labels and the tree.

   Trends ids are mapped from ours by one function (`trendsId` in `src/topics.js`): `play-<group>-<kind>` for kinds of game, `how-<word>`, `about-<subject>`, `watch-<subject>-<part>` for films (the subjects of Flisk Videos). Ids that are not ours (`game-`, `film-`, `tool-`, `made-`, `build-`) are ignored, because a title is not a topic. There is no "documentary" topic: it says how a film is made, not what it is about. We read only the number; the label comes from our own list, so the file cannot put new words on our page.
2. **When it is read.** Server side, when a signed-in partner opens the page of one of their sites (a few people a day). One `fetch` with a short timeout, kept for 24 hours in Cloudflare's cache. Not on any public page, not on `/api/place`. It adds no request to a page view of Flisk Games or Videos.
3. **What we check.** The status is 200, the body is under 256 KB, the file is a list, its last `day` is not more than 3 days old (else the numbers are called old and are not shown), `people` and `before` are whole numbers, and an id is used only if it is in our list. Anything else is dropped, never repaired.
4. **When there is no data.** The picker shows the whole list with the words *Not enough people yet* and no number. A partner can still pick any topic. The page says *We have no numbers from Flisk Trends right now* when the file is missing or old.
5. **What a partner sees.** Next to a topic with a number: *"12 people opened this in the last week"* and a small word, **Up**, **Down**, **Same** or **New**, against the week before. Wording rules: it is people, not views, and a topic adds up its games or films, so one person can count twice (never call it reach); it is one week; it is a count of what people **opened**, not of what they searched; it is a suggestion, not a promise. There is no ranking of partners and no forecast.
6. **No numbers of our own.** Ads does not count which topic a partner picks or which one wins a page. A card is still counted only as a total ([ADR 3](0003-measure-a-campaign-not-a-person.md)).
7. **Privacy text.** The partner's keywords are a part of the card, kept as long as the card is. The privacy page says so, and says that Ads reads a public file of Flisk Trends once a day and sends nothing to it. No visitor data is stored or sent.

## Considered options

| Option | Good | Bad |
| --- | --- | --- |
| **Read Trends' public file, server side, cached (chosen)** | No key, no new request on a page view, works with no data | Up to a day old |
| Browser reads the file | Nothing on the Worker | A new address in the page's CSP, and the numbers are not checked on our side |
| Call an Analytics API | Fresher | A key, raw paths, and a request per use (Trends ADR 0002 refused it) |
| Copy the file into this repository | No fetch | A hand-copied file that goes stale ([no hand-copied files](https://github.com/flisk-sh/.github)) |
| Hide the picker until Trends is live | Simple | The feature would not exist when the owner wants to use it |

## Consequences

- Good: the picker works on day one from the list, and numbers appear by themselves when the file does.
- Good: Trends and Ads share only a file shape, so either can change inside.
- Bad: a rise is shown a day late.
- Bad: with few people a topic comes and goes. The wording says "last week", not "popular".
