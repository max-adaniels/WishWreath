# Wishwreath

Every Christmas my family did the same dance. Someone asked "what do you want?" in the group chat, the answers got buried under forty other messages, and two people bought the same thing anyway. So I built Wishwreath: a private gift-list app where everyone in the family lists what they'd like, and when someone buys a gift, everyone else can see it's taken. The person it's for can't. The surprise stays a surprise.

Two families use it.

![Three Wishwreath screens with demo data: a family circle, Mum's list with a gift marked bought by Dad, and Mia's list](docs/images/screens.png)

<sub>Screenshots use a made-up family. Real lists never leave the app.</sub>

## What it does

- **Circles.** A family joins a Circle from an invite link or a short join code. You can be in more than one (your family, your in-laws).
- **Four kinds of wish.** Something you want, something you need, something to wear, something to read. Each wish can have a note, a price and up to five shop links.
- **"I bought this."** One tap marks a gift as bought. Everyone else in the Circle sees it straight away. The person receiving it sees nothing.
- **Live updates and email.** An activity feed shows what changed, and an email digest (daily, instant or off) keeps people in the loop without nagging.
- **Installable.** It's a web app you add to your home screen, so a whole family can join from one link without an app store.
- **Strict sign-in.** Verified email, breached-password checks, optional authenticator-app two-factor, and "sign out of all devices".

## The rule that matters

The whole app exists for one rule: **you never see who bought what on your own list.** Hiding it in the interface isn't enough, because anyone can open the browser tools and ask the database directly. So the rule lives in Postgres row-level security, and the database itself refuses to hand a purchase to the person it's for.

That rule has its own tests (`tests/db/privacy.test.ts`). They run the real migrations in an in-memory Postgres (PGlite), sign in as different family members, and check that the recipient gets nothing back, whichever way they ask. Two-factor works the same way: until you've entered your code, the database treats you as signed out.

## How I built it

I started with the docs, not the code. Before writing anything I wrote down what the app had to do, the screens, the design, the database and the legal side. They're in [`docs/`](docs/README.md) if you want the full reasoning. Then I built it in phases, test first, with Claude Code as a pair programmer.

| Part             | What I used                                              | Why                                                              |
| ---------------- | -------------------------------------------------------- | ---------------------------------------------------------------- |
| App              | Next.js 15, React 19, TypeScript                         | One codebase for pages and server code                           |
| Styling          | Tailwind CSS 4                                           | Design tokens from the design brief, nothing hand-tuned per page |
| Data and sign-in | Supabase (Postgres, Auth, Realtime)                      | Row-level security can enforce the privacy rule in the database  |
| Email            | Gmail SMTP via Nodemailer, sent by a daily Vercel cron   | Free, and plenty for a family                                    |
| Hosting          | Vercel, with the database in Supabase's Cape Town region | Close to the family, and covers POPIA                            |
| Tests            | Vitest, PGlite, Playwright with axe                      | Unit, database and end-to-end, with accessibility checks         |

Some decisions I'd make again:

- **Invite links are strict instead of having an approval step.** They're unguessable, expire after 7 days, stop after 20 uses, and the Circle owner can revoke them.
- **Only the buyer can undo "I bought this."** Otherwise anyone could quietly clear someone else's purchase.
- **If a buyer deletes their account, their purchases stay but their name goes,** so nobody suddenly double-buys in December.
- **No native apps.** A web app you install from a link was the only way to get grandparents on board.

## Run it yourself

You'll need Node 22, pnpm and Docker (for a local Supabase).

```bash
pnpm install
npx supabase init          # once; keep the existing supabase/migrations folder
npx supabase start         # local Postgres, Auth and Realtime in Docker
cp .env.example .env.local # paste the local API URL and anon key from the start output
pnpm dev
```

Open http://localhost:3000 and sign up. Local email lands in Mailpit at http://localhost:54324.

```bash
pnpm test       # unit and database tests (no Docker needed)
pnpm test:e2e   # Playwright, mobile and desktop
pnpm lint && pnpm typecheck && pnpm format:check
```

## Project layout

```
src/app/        pages: sign-in, circles, lists, activity, account, legal
src/components/ UI, grouped by feature (circles, wishes, purchases, live)
src/lib/        Supabase clients, auth, validation, email
supabase/       SQL migrations: tables, row-level security, functions
tests/db/       database tests, including the privacy rule
e2e/            Playwright tests
docs/           requirements, design brief, schema and the build plan
```

## Privacy

Wishwreath is invite-only and built for families, not the public. It follows South Africa's POPIA: it collects only a name and an email, anyone can delete their account, Circle owners can download a backup, and deleted accounts are removed from purchases. The privacy notice and terms are in the app.

## Licence

All rights reserved. You're welcome to read the code and learn from it. Please ask before reusing it.

Made by [Max Daniels](https://max-daniels.vercel.app).
