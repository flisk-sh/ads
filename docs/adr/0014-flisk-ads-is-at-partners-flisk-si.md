# 0014. Flisk Ads is at partners.flisk.si

Status: Accepted by the owner (2026-12-27), who could not approve a card because the Review page was blank.

## In short

- The pages move from ads.flisk.si to **partners.flisk.si**. The name stays Flisk Ads.
- ads.flisk.si stays for good. It sends people to the same page at the new address, and answers our sites and partners' pages as before.

## Context

EasyList, which many ad blockers use, has the rule `://ads.$~image,~xmlhttprequest` with a list of exceptions. ads.flisk.si is not one of them. The rule stops scripts and styles of our own pages, so a person with an ad blocker sees an empty page. Partners are makers and developers, and many of them have one. It does not stop pictures and data.

## Decision

1. **Pages and sign-in are at partners.flisk.si.** No rule of EasyList or EasyPrivacy matched that name on 2026-12-27. People sign in once more, because a session belongs to one address.
2. **ads.flisk.si keeps answering** `/api/place/<place>`, `/api/todo`, `/i/<id>` and `/course.png`. Partners pasted a card that takes its picture from there. Our sites ask there for cards, and Voto and Ranker refuse a card whose picture has another address than the one they asked. So an answer uses the address that was asked.
3. **The server sends a page at the old address to the new one** (301, with path and query, because the move is for good and a search engine takes a 302 as "away for now"). The owner asked for this on 2026-12-27. A script cannot do it for everyone, because ad blockers stop scripts at the old address. `public/moved.js` and the text with a link in `index.html` stay for addresses the Worker does not catch.

## What it costs

- Two addresses to keep.
- The addresses of pages now run the Worker, on both hosts, unlike [0012](0012-the-pages-are-made-from-the-portal-template.md). Each costs a request, and when the account has used up its requests for a day, these pages do not open. Ads has few visitors.

## Options

| Option | Good | Bad |
| --- | --- | --- |
| **partners.flisk.si, the old address stays and redirects (chosen)** | Works with an ad blocker, and nothing breaks on partners' pages | Two addresses |
| Stay, and ask people to allow us | Nothing to do | Most people leave |
| Ask EasyList for an exception | One address | Takes others' time, and the answer can be no |
| A script only, no Worker redirect | Pages stay files | With an ad blocker, an old link needs one more click |
