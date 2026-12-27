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
3. **A page at the old address** goes to the new one with a small script (`public/moved.js`). Where an ad blocker stops that script, a text with a link shows after three seconds (`index.html`). Neither runs the Worker, as [0012](0012-the-pages-are-made-from-the-portal-template.md) wants.

## What it costs

- Two addresses to keep.
- With an ad blocker, an old link needs one more click.

## Options

| Option | Good | Bad |
| --- | --- | --- |
| **partners.flisk.si, and the old address stays (chosen)** | Works with an ad blocker, and nothing breaks on partners' pages | Two addresses |
| Stay, and ask people to allow us | Nothing to do | Most people leave |
| Ask EasyList for an exception | One address | Takes others' time, and the answer can be no |
| A redirect in the Worker | No text needed | Each page would run the Worker |
