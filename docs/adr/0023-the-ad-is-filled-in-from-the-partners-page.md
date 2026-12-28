# 23. The ad is filled in from the partner's own page

Date: 2026-12-28

## Status

Accepted. The owner asked for it on 2026-12-28.

## Context

A game author who is invited has to write a title and a line of text and find a picture. Their page already says all three, in the tags that other sites read when a link is shared.

## Decision

When a site has no ad yet, the card form reads the site's own page and fills in what is empty: the name (`og:title` or the title), the text (`og:description` or the description) and the picture (`og:image`, else the logo). Words from an invitation come first, and what the person types stays. Nothing is saved until they press the button.

The page is read in the Durable Object, like the check. The picture comes through the Worker, so the page's own policy stays as it is. Only the address that the site's page names is fetched, on https and a public host, without redirects, at most 5 MB, and only PNG, JPEG or WebP.

## Consequences

- One click is enough after "Add site", when the page has these tags.
- A page drawn by scripts, or one that turns programs away, gives nothing. The form is then as before.
- A person still looks at every new ad.
