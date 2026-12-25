# 0005. Affiliates, without payouts

Status: Proposed (2026-12-25).

## In short

- An affiliate is a teacher, an author, a community or a learner who recommends the course because it is good.
- They get no money. They get things that are useful to them: a link of their own, their numbers, thanks in public, and a ready page for a class.
- The strongest affiliates are our own graduates: a public certificate links back to the course.

## Context

The course is free, so there is no sale to share, and nothing is paid out. An affiliate system without money must answer one question: why would somebody share this?

| Who | Why they would share |
| --- | --- |
| A teacher or a school | A complete course with labs and a certificate, free for a whole class |
| An author or a video maker | Something real to show, with an app at the end |
| A learner with a certificate | Shows their own work. They shared the certificate, and the course comes with it |
| A community | A project to do together |

A public certificate already has a page anyone can check, a picture for LinkedIn and a link to the course ([learn ADR 0022](https://github.com/flisk-sh/learn/blob/main/docs/adr/0022-a-certificate-for-a-working-app.md)). It says what a server saw, which is why it is worth sharing.

## Decision

### 1. What an affiliate gets

1. **A link of their own**, with a campaign code (0003). One file, `affiliates/<id>.yaml`, added by a pull request or by us when they ask.
2. **Their numbers**: visits, sign-ins and certificates for their code. Counts only, never people. A count under 5 is shown as "fewer than 5".
3. **Thanks in public**: a name and a link on a page of ads.flisk.si, if they want it. In alphabetical order, not a ranking: a ranking without a prize still invites fake visits.
4. **A page for a class**: the course with a plan for four weeks, what to prepare, and what the certificate proves. Any teacher can use it without asking.

### 2. The learner's share

- After somebody makes a certificate public, Learn offers the text and the picture, as it does today. The link to the course in it gets the code `certificate`.
- We do not ask before the work is done, and never send a reminder.
- Nothing in the course is held back until somebody shares.

### 3. The rules

- An affiliate says only what is true: no promise of a job, and not "an official exam".
- No spam, and no visits made by a script. We take the link down when it happens.
- When somebody gets anything of value from us for recommending, they must say so. A place on the thanks page may count, so we give them the sentence: "Flisk lists me as a supporter." The US regulator explains such [connections](https://www.ftc.gov/business-guidance/resources/ftcs-endorsement-guides-what-people-are-asking).

### Later, if there is ever a budget

Pay only for a **certificate**, never for a click or a sign-in, because a server saw the work. That needs a new ADR with checks against fraud: one payment for each person, a GitHub account at least 30 days old, and a second look at the app after 30 days. Learn ADR 0022 says what its check does not stop: somebody can deploy another person's code. With money in it, somebody would.

## Options

| Option | Good | Bad |
| --- | --- | --- |
| **Useful things instead of money (chosen)** | Free. People who share mean it. Little reason to cheat | Fewer affiliates than with money |
| Pay for each certificate | A clear reason to share | Not now: nothing is paid out |
| Points or levels for bringing people | Cheap | Invites fake accounts |
| No affiliates | Nothing to build | Teachers and graduates are the best way to reach learners |

## Consequences

- The class page is the first thing to write. It needs no code.
- Everything depends on the course being good enough to recommend. So its first problems are fixed before anybody is asked to share it (0006, step 0).
