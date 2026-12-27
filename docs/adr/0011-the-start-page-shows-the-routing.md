# 0011. The start page shows the routing, in the shared style of the Flisk product sites

Status: Replaced by [0012](0012-the-pages-are-made-from-the-portal-template.md) the same day: the owner chose the template's start page. Its preview that works without an account, and saying that nothing is ranked, stay. The owner asked for it on 2026-12-27 ("make also this new cool redesign for ads as well"), as part of a batch for which they said to deploy what is ready first, without a mock.

## In short

- The start page gets the look that Fleet, Host, Inference, Code and Run My Agents get: a paper-like page with frame lines, one phrase in pixel letters, a solid object with lines to where things go.
- **One idea carries it: you make one card, and it is routed.** The first screen sends a card of each category to the sites that take it.
- A visitor can type a card and see it on all four sites before they sign in.
- It says plainly what this is not: no bids, no ranking, no outside platforms.

## Context

The owner described Ads as a router: you give your ad with its preview and your website, and it goes to Flisk Videos, Games, Ranker and others. That is how the code works, with four differences, and the page has to say the true version:

| The idea | What the code does |
| --- | --- |
| An ad | One card, in exchange for ours on the partner's page. Nobody pays ([0004](0004-an-exchange-that-partners-run-themselves.md)) |
| Routed to many places | To the sites that take its category: four at most, all of them Flisk's ([0007](0007-categories-and-what-we-refuse.md)) |
| Ranked | Not ranked. One card at random among those that fit. On Flisk Videos and in the lists of a kind on Flisk Games, a keyword narrows them first ([0008](0008-keywords-are-topics-from-a-list-and-match-the-page.md)) |
| Goes out at once | A person says yes to each card first |

## Decision

1. **The first screen is the routing table in motion.** A category stands on the line to the tile, and lines light up to every site that takes it. The tile is our own mark, two cards that change places.
2. **The preview comes second and works without an account.** It uses `mock()`, the same four layouts as the signed-in form ([0010](0010-the-site-looks-and-works-like-an-ads-manager.md)). What is typed and the picture stay in the browser.
3. **Every claim comes from the code.** Categories, places, keywords and limits are read from `places.js`, `topics.js`, `rules.js` and `store.js`, and `test/home.test.js` holds the page to them.
4. **We say that nothing is ranked.** Choosing by a bid or by quality would be a decision of its own.
5. **The header and the footer are the shared scripts** `bar.js` and `footer.js`.
6. **Nothing new comes from a third party.** three.js, the pixel typeface Handjet and the logos are served from `/site/`, so the policy gains only `font-src 'self'`. The 3D library (600 KB, about 150 KB on the wire) loads after the page. Before that, and without WebGL, the icon stands in its place.
7. **Without a script the page says everything**, and all seven tables are open. Motion has a Pause button, and with `prefers-reduced-motion` nothing moves.
8. **The other pages take the same paper colours**, so that signing in does not feel like another site. Their layout stays as in 0010. This replaces the start page, the lilac ground and the round buttons of 0010.

## Options

| Option | Good | Bad |
| --- | --- | --- |
| **Server page with the shared style (chosen)** | No build, no dependency, the exchange and the page share one source | The style is copied by hand, as on the other sites |
| Say "router and ranker", as the owner put it | Closest to their words | Not true: nothing is ranked |
| Restyle only the colours | Quick | It would not look like the other sites |

## Consequences

- The page itself grows, and the files it loads later add about 640 KB, kept by the browser for 30 days.
- When a site is added to `places.js` it needs a logo in `public/site/logos` and a `spot`. The page then shows it by itself.
- A change to the shared style has to be made on each site.
