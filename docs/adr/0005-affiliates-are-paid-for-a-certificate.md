# 0005. Affiliates are paid for a certificate

Status: Proposed (2026-12-25). The amounts, the country and the currency are the owner's to decide.

## In short

- An affiliate shares a link and is paid when a person they sent **earns the certificate**.
- Not for clicks and not for sign-ins: both are easy to fake.
- We invite the first ten by hand. Payment is once a month, by invoice, after a 30-day wait.

## Context

The course is free, so there is no sale to share. We would pay from our own budget for a person who learned something. The certificate is the strongest proof we have: Learn's server opened a live app that belongs to that GitHub account ([learn ADR 0022](https://github.com/flisk-sh/learn/blob/main/docs/adr/0022-a-certificate-for-a-working-app.md)). It is also a hard result, about six hours of work, so few visitors will reach it.

That ADR also says what the check does not stop: somebody can deploy another person's code as their own. With money in it, somebody will try.

## Decision

### 1. Who

By invitation: teachers, authors, community owners, schools. An affiliate signs in with GitHub on `ads.flisk.si/partners`, accepts the terms and gets a link for each place where they share it (0003). Open sign-up comes after three months without a serious case of fraud.

### 2. What is paid

| Result | Paid | Why |
| --- | --- | --- |
| Click or visit | No | Bots |
| Sign-in | No, but the affiliate sees the count | A GitHub account is free to make |
| **Certificate** | **A fixed amount, once for each person** | A server saw a working app |

The amount is written into the affiliate's terms. A change counts only for people who sign in after it. A partner with a large audience who does not want to wait for certificates gets a fixed-price booking (0004), and never both for the same place.

### 3. When a certificate counts

All of these must be true:

- it came within 60 days of a sign-in with the affiliate's code;
- the GitHub account was at least 30 days old at that sign-in;
- the person is not the affiliate;
- this person was never counted before, for any affiliate;
- the app still answers when it is checked again after 30 days.

A person looks at the case, and payment waits, when more than five certificates of one affiliate come in one day, or when several apps have the same code. The second needs a check in Learn that does not exist yet. An affiliate is always told the reason and can answer.

### 4. Payment

1. `counted → waiting 30 days → approved → paid`, or `refused` with a reason.
2. The whole amount is reserved in the ledger when the certificate is counted. When the month's cap is reached, new links are paused and affiliates are told **the same day**. What was already earned is still paid.
3. Once a month, from a minimum that the owner sets, a person pays against an invoice. The system never moves money.
4. Names, invoices and tax papers stay out of this public repository and out of the ads database. The database has a payment number only.

### 5. What an affiliate must do

- **Say that it is a paid link**, next to the link and in plain words. The US regulator says that "affiliate link" alone may not be understood, and that an advertiser needs a reasonable program to train and monitor its partners ([FTC](https://www.ftc.gov/business-guidance/resources/ftcs-endorsement-guides-what-people-are-asking)). So we give them the sentence, and look at each affiliate's pages once a month.
- Not promise a job, or say that the certificate is an official exam. It says itself that nobody supervised the work.
- Not buy ads on the name Flisk, send spam, or pay people to take the course.

The first break gets a warning. A second one, or any fraud, ends the agreement.

## Options

| Option | Good | Bad |
| --- | --- | --- |
| **Pay for a certificate (chosen)** | Hard to fake, and close to what we want | Slow and rare, so some partners will say no |
| Pay for a sign-in | Partners like it | A script can make accounts |
| Pay when the app first goes live | Sooner than a certificate | Easier to copy. **Try this next** if fewer than 3 of the first 10 affiliates bring a certificate in 60 days |
| A share of sales | Usual, and pays for itself | Nothing is sold yet. Look again when something is |
| Join an affiliate network | Many partners at once | Fees, click IDs for each person, and visits that we cannot check |

## Consequences

- Learn needs the second check after 30 days, and the check for the same code in many apps.
- We can say exactly what a certificate costs us.
