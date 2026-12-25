# 0003. Measure a campaign, not a person

Status: Proposed (2026-12-25). Part 3 needs an ADR in flisk-sh/connectors first, because one service calls another. Needs the owner's answer on the legal question below.

## In short

- Every place gets a link with a **campaign code**. The code names the place and never the visitor.
- We count four steps: visit, second lesson opened, sign-in, certificate.
- Only the last two can cost us money, because Learn's own server sees them. Anybody can fake a click.

## Context

- Flisk Analytics sets no cookie. It reads `utm_source`, `utm_medium` and `utm_campaign`, and drops known bots and visits from hosting networks. A visitor's code there changes every day, so it cannot follow a person from a visit on Monday to a certificate on Friday.
- The six labs of the course run on the learner's own computer (`runs_on: own` in Learn's lab files). Learn does not see them. What its server sees is the **sign-in** and the **certificate**, where Learn opens the learner's live app and checks it ([learn ADR 0022](https://github.com/flisk-sh/learn/blob/main/docs/adr/0022-a-certificate-for-a-working-app.md)).
- The course takes about six hours, so a certificate comes days after the click.

## Decision

### 1. The link

`https://learn.flisk.si/courses/node-react?utm_source=<partner>&utm_medium=partner&utm_campaign=<code>`

- `<code>` is one place on one date, for example `nw-0114-a`: up to 40 characters from `a-z 0-9 -`.
- It goes **straight to Learn**. We have no redirect address in between: it would cost a request, and a course link would stop when ads.flisk.si stops.
- The same code is never used for two places, or for one person.
- We refuse a partner who needs a click ID for each visitor or a pixel on our page.

### 2. From visit to certificate

1. Learn keeps the code in `sessionStorage` until the tab is closed.
2. At sign-in, Learn saves the code and the date with the account. The **last** partner code before the first sign-in counts. It never changes after that.
3. A certificate within **60 days** of that sign-in belongs to the code.
4. A person who comes back in a new tab without the link is counted as "no partner". So our numbers are **lower than the truth**, for every partner in the same way. The page after sign-in may ask "Where did you hear about us?", as an extra number only and never for payment.

### 3. What Learn tells Ads

One message for each result: the code, `sign_in` or `certificate`, the day, whether the GitHub account was at least 30 days old, and a result ID. The ID is an HMAC of the GitHub number and the result, made with a secret that only Learn has. Ads can see that an ID came twice, and cannot see who it is. No name, address or IP is sent.

The call uses the existing signed service token ([connectors ADR 0129](https://github.com/flisk-sh/connectors/blob/main/docs/adr/0129-service-tokens-are-jwt.md)) and a service binding. If Ads does not answer, Learn keeps the message and tries again; a sign-in never waits for it.

### 4. The numbers we look at

| Step | Source | Used for |
| --- | --- | --- |
| Visit | Analytics | Is the partner sending people at all? |
| Second lesson opened | An event in Analytics | Are they readers? |
| Sign-in | Learn's server | **Cost for each sign-in**, the main number in the first weeks |
| Certificate | Learn's server | **Cost for each certificate**, the number that decides |

Until part 3 is built, the first two are enough to start, with a table that a person fills in each week.

## The legal question

The European data protection board says that tracking links, and it names affiliate marketing, fall under the cookie rule, Article 5(3) ([Guidelines 2/2023](https://edpb.europa.eu/system/files/2024-10/edpb_guidelines_202302_technical_scope_art_53_eprivacydirective_v2_en_0.pdf), paragraphs 49 to 51). Our code names a place and not a person. That lowers the risk but may not remove the need for consent, above all for keeping the code in `sessionStorage`. This is our reading and not legal advice. Before part 2 goes live for visitors from the EU, somebody qualified must answer it. [Learn's privacy page](https://github.com/flisk-sh/learn/blob/main/PRIVACY.md) must change in the same pull request.

## Options

| Option | Good | Bad |
| --- | --- | --- |
| **A code for each place (chosen)** | Little data, and fits what Analytics promises | People who come back later are lost |
| A click ID for each visitor | Exact, and what big affiliate networks expect | Follows a person. Breaks the promise of cookieless analytics |
| A discount or invitation code | Works across devices | The course is free, so there is nothing to discount |
| Ask people only | Nothing to build | Few answer, and nobody can be paid from it |

## Consequences

- Learn needs two changes: keep the code, and report results.
- A partner sees counts for a code. No partner ever sees a person.
