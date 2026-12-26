# 0007. Categories, and what we refuse

Status: Accepted by the owner (2026-12-25).

## In short

- A partner picks one category. Each of our places has a list of the categories that fit.
- Everything on Games and Videos must be fine for a child to see, because we do not know who is looking.
- We match a card to a **place**, never to a person.

## Decision

### 1. The categories

| Category | For example | Games | Videos |
| --- | --- | --- | --- |
| `games` | A browser game, a game studio | Yes | Yes |
| `learning` | A course, a science site, a language app | Yes | Yes |
| `video-and-film` | A documentary, a video channel | Yes | Yes |
| `art-and-music` | An illustrator, a free music library | Yes | Yes |
| `developer-tools` | A library, an editor, an API | Yes: many of the games are made with code by their authors | No |
| `books-and-news` | A magazine, a blog | No | Yes |
| `other` | What does not fit above | Not shown until the owner gives it a category | The same |

Voto (since 2026-12-26) takes every category except `other`, because products of every kind launch there. Ranker (the same day) takes `games`, `learning` and `developer-tools`, because people come there for open source products. Our own course is `learning`, so it fits all. A new Flisk site gets its own column when it joins.

### 2. What we refuse, everywhere

- Gambling, also with play money. Alcohol, tobacco, drugs, weapons.
- Anything sexual, cruel or hateful.
- Coins, trading, loans, "get rich" offers.
- Medicine and health promises. Politics and elections.
- Downloads that install something, fake buttons ("Play", "Download"), fake warnings.
- Sites with pop-ups or redirects. Sites that copy the work of others.
- Games and videos with a higher age limit than 12.

### 3. How it is checked

1. **By the software, at once:** the length of the text, the size and kind of the picture, `https`, and a list of words that need a careful look. It can stop a card, and it can never say yes.
2. **By a person, once for each version** of the card (0004): does it fit the category, and is the site behind it all right for a child?
3. **Later:** the daily check sees when the link starts to lead to another host. Then the card stops and waits for a person again.

### 4. No guessing about people

We do not use what somebody watched, played or clicked to choose a card. Every visitor of a place gets the same list. So there is no profile, and nothing new to ask consent for on our side.

## Options

| Option | Good | Bad |
| --- | --- | --- |
| **Seven categories and a table (chosen)** | A partner understands it in a minute | Rough: a chess site and a racing game are the same |
| Free tags | Exact | Ten words for one thing, and nothing to match on |
| Let a model choose | No work for the partner | Hard to explain a no, and it uses the shared daily limit |
| Show everything everywhere | More cards for each place | An API for developers beside a nature film helps nobody |

## Consequences

- When a category has no partner, the place shows our own card.
- The table is a file in this repository. A change is a pull request.
