# 0022. A partner with its own ad manager does it all on Partners

Status: Proposed (2026-12-28). Nothing is built before the owner's yes.

## In short

- Some sites place ads with their own ad manager. They cannot paste our HTML, so today they have to email us.
- They get the same account as everyone, with one page where they take our card materials and give theirs.
- Nobody writes an email. The owner still says yes to every card.

## Before

![Before: a partner without HTML has to email](diagrams/0022-before.svg)

## After

![After: the partner takes and gives on one page](diagrams/0022-after.svg)

## Context

The owner said on 2026-12-28 that a partner should not have to ask us for materials by email, and that the admin for it belongs in these systems. The case that showed it: a site that accepted a swap, asked for a title, a button text, a link and pictures in three sizes, and sent its own card the same way.

## The six questions (Zachman)

| Question | Answer |
| --- | --- |
| What | Our title, button text, link and pictures; their card; the page where ours shows |
| How | A choice "I have my own ad manager" when adding a site. Materials to copy and download, also in the API |
| Where | partners.flisk.si, on the site's page |
| Who | A site that places ads itself |
| When | From the first such partner, which is now |
| Why | Without it the swap needs email, and it does not grow |

## Decision

1. **A site can be "own ad manager".** It gets no HTML snippet.
2. **Materials** on the site's page and in `GET /v1/sites/{id}`: title (up to 60 characters), button text (up to 20), the link with `utm_source` of their site, and pictures of 600 x 500, 1456 x 180 and 640 x 200. No video.
3. **Their card** uses the form and rules everyone uses.
4. **Proof.** They give the page that shows our card. The daily look searches it for our link. An ad manager often draws with scripts, which the look cannot run; then the reviewer looks at the page and confirms, again every 30 days. Their card shows only while ours is proved.
5. **Sign-in stays with GitHub**, as for everyone.

## Not in this ADR

- A login for an affiliate: that is step 2 of [0018](0018-affiliate-program.md). It can be built next, without waiting for a first sale, if the owner says so.
- An account for a media buyer or a paying advertiser: [0019](0019-media-buying.md) and [0020](0020-ads-program.md). Nothing here takes or spends money.

## Options

ICE = Impact x Confidence x Ease, each from 1 to 10. The scores are estimates.

| Option | I | C | E | ICE | Why |
| --- | --- | --- | --- | --- | --- |
| **Account with materials and proof (chosen)** | 7 | 6 | 6 | 252 | No email, both cards in one place |
| A public page with our materials only | 4 | 6 | 8 | 192 | Their card and the proof still need email |
| Do each such partner by email | 3 | 7 | 7 | 147 | The owner does not want email |

## Consequences

- A person has to look at pages that draw with scripts. With a few partners that is minutes a month.
- We need our own card in the three picture sizes.
