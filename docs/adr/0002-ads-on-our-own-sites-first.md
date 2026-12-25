# 0002. Ads: our own places first, as static files

Status: Accepted for the part "Now" (2026-12-25, by the owner). The part "Later" is Proposed.

## In short

- The first ads are our own: the Node and React course, shown on other Flisk sites. They cost nothing.
- An ad is a small file in this repository. A merged pull request is the approval.
- Sites read a static JSON file, so a view never uses the shared daily request limit.
- Outside advertisers come later, with accounts, budgets and payment.

## Context

People already visit other Flisk sites. This is the cheapest traffic we have, and it shows which words work before we ask a partner to use them.

Files that a Worker serves as static assets are [free and unlimited](https://developers.cloudflare.com/workers/platform/pricing/). An endpoint that chooses an ad for each view would use a request each time.

## Decision

### Now: our own ads

1. **One file for each ad**, `ads/<id>.yaml`: title (up to 60 characters), text (up to 120), link, picture, places, start and end date, language.
2. **The build writes one file for each place**, `https://ads.flisk.si/p/<place>.json`. The site shows the first ad whose dates are right. An ad past its end date is not shown, even when nobody deploys.
3. **First places**, one for each site:

| Place | Where | Why |
| --- | --- | --- |
| `ranker-list` | A card in the list on ranker.flisk.si | People there look at developer projects |
| `readme-result` | Beside the score on readme.flisk.si | People there have a GitHub project |
| `grow-plan` | A card in the plan on grow.flisk.si | People there want to launch something |
| `tools-list` | A card in the list on tools.flisk.si | People there use GitHub, which the course needs |

4. **The label is honest.** Our own ad says "From Flisk". A partner's card in an exchange (0004) says "Partner". A paid one says "Sponsored". Never neither.
5. **An ad never breaks a page.** The site keeps its space free, waits at most one second, and shows nothing when the file is missing or wrong. Text is put in as text, never as HTML. A link must be `https`.
6. **Clicks come from Flisk Analytics**, which already counts a click to another site and the campaign of a visit ([tracker](https://github.com/flisk-sh/analytics/blob/main/docs/tracker.md)). We do not count views of an ad, because each would cost a request. The page views of the site are the nearest number.

### Later: outside advertisers

The roadmap's plan stays: brand, campaign, ad, a daily and a monthly cap, a yes from the advertiser and from us. It starts when both are true:

- one place has at least 1,000 page views a week for four weeks, so that there is something to sell;
- somebody has asked to buy it.

Then ads and budgets move into the Durable Object, and an approval writes the static file. How advertisers pay gets its own ADR.

## Options

| Option | Good | Bad |
| --- | --- | --- |
| **Static files, our own ads first (chosen)** | No database, no request for a view, works on the free plan | A change needs a merge, and views of an ad are not counted |
| Build the whole advertiser page first | It is the roadmap as written | Weeks of work before one more person sees the course |
| Write a banner into each site by hand | Fastest for one | Four places to change for every new text |

## Consequences

- Each of the four sites needs a small pull request, in its own repository.
- When clicks from a place stay under 0.2% of its page views for two weeks, change the words once. If that does not help, remove the place.
