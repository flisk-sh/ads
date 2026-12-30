# ads

An ad exchange at https://partners.flisk.si. A partner puts our card on their site, and their card shows on [Flisk Games](https://games.flisk.si), [Flisk Videos](https://videos.flisk.si), [Voto](https://voto.flisk.si) and [Flisk Ranker](https://ranker.flisk.si). No money and no tracking.

## How it works

1. A partner signs in with GitHub, adds a site and makes a card.
2. They paste one piece of plain HTML into their page and press Check.
3. The owner says yes or no at `/review`. An issue here tells them when something waits ([tell-owner.yml](.github/workflows/tell-owner.yml)).
4. The card is live while ours is on their page. We look once a day; missing two days in a row stops it.

Why it is built this way: [docs/adr](docs/adr), from [ADR 1](docs/adr/0001-one-home-for-ads-media-buying-and-affiliates.md). What comes next: [ROADMAP.md](ROADMAP.md).

## Cards for a Flisk site

`GET https://partners.flisk.si/api/place/<place>` answers with `cards` (up to 20: Flisk Ship and the partners, or the course when there is no partner) and `own` (the course, for a site that got no card). It is the same for every visitor and may be kept for an hour. Places and their categories are in [worker/places.js](worker/places.js).

## Work on it

```sh
bun install
bun run dev        # sign in with the button: you are "dev", who may review
bun run check      # lint, types, tests, build

# a partner's whole path, in Cloudflare's runtime and Chrome
bun run build && bun build worker/index.js --outfile=e2e/out/index.js && cd e2e && npm ci && npm test
```

The pages are made from [flisk-sh/portal-template](https://github.com/flisk-sh/portal-template): [Astryx](https://astryx.atmeta.com) only, no HTML, and `kit/` is changed there and never here (`bun run kit update`). They are static files. One Cloudflare Worker with one Durable Object (SQLite) answers the JSON they ask for, and what other sites read ([ADR 12](docs/adr/0012-the-pages-are-made-from-the-portal-template.md)). A push to `main` deploys it. The GitHub numbers of the people who may say yes are in `REVIEWERS` in [wrangler.toml](wrangler.toml).
