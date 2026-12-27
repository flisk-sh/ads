# 0012. The pages are made from the portal template

Status: Accepted. The owner asked for it on 2026-12-27: why does Flisk Ads not use Astryx under the hood, like Ship and Platform? It also replaces [0011](0011-the-start-page-shows-the-routing.md): the start page of 0011 was merged while this was built, and the owner, asked which to keep, said "build template page". It replaces part 4 of [0010](0010-the-site-looks-and-works-like-an-ads-manager.md), which an earlier session chose and not the owner.

## In short

- The pages of ads.flisk.si are made from [flisk-sh/portal-template](https://github.com/flisk-sh/portal-template), with Astryx and nothing else, as Platform and Business are.
- They are static files. The Worker answers only the data they ask for, so a page runs it no more often than before.
- The pages look and work as 0010 says: the Voto look in our violet, the preview of the card on each of our sites, four steps, and the Review page.

## Context

0010 kept hand-written server pages and one style sheet of 57 long lines. Ship, Platform and Business are made of Astryx. A change to the look of the family did not reach Ads, and everything it had, such as the menu, dark mode, tables and fields, was its own to keep right.

## Decision

1. **The pages come from the template**: its frame, menu, sign-in and search, its coloured top and cards, and its lint, which refuses HTML. `kit/` is a copy that nobody edits here.
2. **The Worker speaks JSON** (`worker/index.js`). The words that a page shows about a site (its state, what keywords do) are still made in one place, `worker/words.js`.
3. **A page does not run the Worker more than before:**

   | | Before | Now |
   | --- | --- | --- |
   | A visitor's page | 1 | 0 |
   | A signed-in person's page | 1 | 1 |

   For that, who is signed in is also in a second cookie that the page can read. It gives no right: every answer needs the session cookie, which no page can read. If Cloudflare sends a robot that does not say it is a browser to the Worker, the Worker gives it the same file.
4. **The card previews are a static page of their own** (`public/preview.html` and `preview.js`), shown in a frame. They copy the look of four other sites, which Astryx cannot draw. It takes the card in a message and puts every word in as text.
5. `/api/place/<place>`, `/api/todo`, `/i/<id>`, the Durable Object and its data are unchanged.

The template got four things for this: sign-in from a cookie, a question before an unsaved form is left, a form with a file in `call()`, and a page of the portal in a frame.

## What it costs

- A build step, and packages to keep up to date. Before there were none.
- A bundle of about 1.2 MB of JavaScript (about 380 KB compressed) and 390 KB of styles before a page shows. Before, a page was a few tens of KB.
- Without JavaScript there is only a short text. Before, everything but the live preview and the search worked without it.
- A JSON API beside the pages, that has to stay in step with them.
- The browser's own checks of a form (a required field) are now answers of the Worker.

## Options

| Option | Good | Bad |
| --- | --- | --- |
| **The portal template (chosen)** | One look and one set of parts with the other portals; a fix in the kit reaches Ads | The costs above |
| Server pages, as before | Light, no build | The family's look written a second time |
| React and Astryx without the template | No kit to follow | Its own frame, menu and sign-in, which is what drifts |
