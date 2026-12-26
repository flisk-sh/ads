# 0004. An exchange that partners run themselves

Status: Accepted by the owner (2026-12-25).

## In short

- **Your card shows on our sites while our card shows on yours.** That is the whole deal.
- A partner does everything at ads.flisk.si in about five minutes, without writing to us.
- One snippet does two jobs: it is our card, and it proves that the site is theirs.
- We look at the partner's page once a day. The owner of Flisk says yes once to each new card.

## Decision

### 1. What a partner does

1. **Sign in** with GitHub, through login.flisk.si.
2. **Add a site**: its address and its category (0007).
3. **Make a card**: title, text, picture and link. The page shows how it will look on Games and on Videos.
4. **Copy the snippet** into their page. It is plain HTML: a link, a picture and the word "Partner", with a link to the course that has their own campaign code (0003). No script, no cookie, and nothing that tracks their visitors.
5. **Press Check.** We open the page and look for the snippet. Found means that the site is theirs and that they are ready.
6. **Wait for a yes.** The page says "Waiting for a person to look at your card", then "Live" or "Not accepted", with the reason and what to change.

Everything is said on that page. We send no email and ask for none.

### 2. When a card shows

All must be true: a person at Flisk said yes, our card was on the partner's page at the last check, and the category fits the place.

Every live card gets **the same share**. It does not matter how many visitors a partner has. So:

- a small game author is worth as much as a big site, which is right for the partners we have;
- there are no points to collect, and no reason to send us false visits;
- a big partner may find it unfair. We look at that when the first one says so.

### 3. The daily check

- A Durable Object alarm opens each partner's page once a day, at most 12 in one run, because the free plan allows [50 outgoing requests](https://developers.cloudflare.com/workers/platform/limits/) for each run and one look can need four. When more are due, the next run starts a minute later. After 30 days without our card we stop looking until the partner presses Check.
- The snippet must be in the HTML that the server sends, and must be visible: not in a comment and not with `hidden`. We cannot find every trick. A person can report a site.
- Missing once: the partner's page says so. Missing two days in a row: their card stops. It starts again by itself when the snippet is back.
- **Safety:** only `https`, only a normal host name, never an IP address. At most three redirects, each checked again. 1 MB and 10 seconds at most.

### 4. The yes

- A new card, and any change of its words, picture or link, waits for the owner. The old version stays until then.
- The owner sees the card, the site and what the automatic check found, and presses Yes or No with a reason.
- **The owner is told** (proposed 2026-12-25). `/api/todo` gives two numbers: cards that wait and have our card on their page, and cards that were reported. A GitHub Action reads them every three hours, opens one issue in this repository for the owner, and closes it when nothing waits. GitHub sends the notice. The issue is public, so it never names a partner.
- Every card has a "Report" link. A reported card stays up until a person looks, except when three different signed-in people report it.
- One person can have 3 sites and one card for each.
- **Sites that we host for others are welcome** (since 2026-12-26): an app on Ship or a page of Founder, at `<name>.app.flisk.si`. Whose it is, our card on the page proves, as for any other site. Flisk's own addresses are still refused.

### 5. What we keep

| What | How long |
| --- | --- |
| GitHub name and number of the partner | Until they delete their account here |
| Site, category, card, and the results of the last 30 checks | Until they delete the site |
| Who said yes or no, when and why | Until they delete the site |

"Delete my site" removes the card from ads.flisk.si at once, and from our sites within about two hours, because they keep the answer. A privacy page says all this before the first partner can sign in.

## Options

| Option | Good | Bad |
| --- | --- | --- |
| **Same share while the snippet is there (chosen)** | Easy to explain, cheap, little reason to cheat | A big partner gives more than they get |
| Points: one view given is one view earned | Fair by size | Each view costs a request, and false views are easy to make |
| One click for one click | Fair by result | Invites false clicks, and arguments |
| A script on the partner's site that changes our card | We can change the card at any time | Partners must trust our code on their page. Look again when partners ask |
| Tell the owner by a GitHub issue (chosen) | Free, and no new service or address | Up to three hours late, more when GitHub is busy. Everybody can see how many wait |
| Tell the owner by email from the Worker | At once | Needs a mail service and an address to keep |
| Accept cards without a person | Nobody waits | One bad picture on Games is one too many |

## Consequences

- The owner has a small job: look at new cards. When nobody does it, partners wait and leave, so the owner is told.
- A page that is built only in the browser fails the check, because we read the HTML from the server. The page says so and shows where the snippet can go, such as `index.html`.
- Partners without a GitHub account cannot join yet.
