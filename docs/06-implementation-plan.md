# 06 — Implementation Plan

Effort assumes one developer working with a coding agent. Files referenced are the six docs in this folder (`01`–`05`). Pages are P1–P16 from 03; features F1–F18 from 01.

## Phase 0 — Foundations (≈ 1–2 days)
- **Goal:** empty app deploys with CI, design tokens and a local database.
- **Tasks:** create Next.js + TypeScript + Tailwind repo; ESLint, Prettier, Vitest, Playwright; GitHub Actions per 02 §10; Supabase local project; Vercel + staging; design tokens and fonts from 04 §2–4; base components (button, input, card, sheet, toast).
- **Dependencies:** accounts for GitHub, Vercel, Supabase, and a Gmail App Password (added in Phase 2).
- **Acceptance:** `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build` pass in CI; preview URL loads a styled home page in light and dark mode.
- **Agent prompt:** "Read 02-technical-requirements.md §1, §10 and 04-design-brief.md §2–§5. Scaffold the Next.js 15 App Router TypeScript project with Tailwind v4, pnpm, ESLint, Prettier, Vitest and Playwright. Implement the colour tokens (light and dark), Fraunces and Inter via next/font, and Button, Input, Card, Sheet and Toast components exactly as specified. Add the GitHub Actions workflow. Show me the commands and output for lint, typecheck, test and build."

## Phase 1 — Database and security core (≈ 2–3 days)
- **Goal:** schema and the privacy rule exist and are proven by tests before any UI.
- **Tasks:** migrations from 05 (tables, helper functions, join/mark/unmark/create_circle functions, triggers, RLS, grants); seed data (3 users, 1 Circle); RLS test suite.
- **Dependencies:** Phase 0.
- **Acceptance (F10 core):** SQL tests pass: recipient selects 0 `purchases` rows for own items; recipient sees no `item_bought`/`item_unbought` activity about themselves; non-member sees nothing; member cannot insert into `purchases` directly; expired, revoked, full invite tokens fail; 6th link on an item rejected; non-owner cannot touch `circle_invites`.
- **Agent prompt:** "Read 05-backend-schema.md. Create Supabase migrations implementing every table, function, trigger and RLS policy exactly as written (fix only syntax errors and tell me what you changed). Write SQL tests that log in as different seeded users and assert each rule in 02 §5 and the permissions matrix in 05 §3. Show the test command and output."

## Phase 2 — Authentication (F1, F2, F15) (≈ 3 days)
- **Goal:** strict signup, verification, login, reset, sessions.
- **Tasks:** pages P2–P6, `/auth/confirm`; Supabase Auth config (email confirmation on, password rules, rate limits); route protection middleware; "log out everywhere"; generic errors; TOTP enrol/login (F15, should-level, may slip to Phase 6).
- **Dependencies:** Phases 0–1.
- **Acceptance:** unverified user cannot reach `/circles`; 6th wrong password is blocked; reset link single use; Playwright test of full sign-up→verify (using Inbucket locally)→login.
- **Agent prompt:** "Read 03-app-flow.md pages P2–P6 and 02 §3. Implement email/password auth with Supabase Auth, mandatory email confirmation, middleware protecting all non-public routes, rate limiting, and generic error messages. Follow 04 for auth page styling. Add Playwright tests for sign-up, verification, login, lockout and reset."

## Phase 3 — Circles and invites (F3, F4, F5, F6, F16) (≈ 4 days)
- **Goal:** create a Circle, invite by link, join, manage members.
- **Tasks:** P7, P8, P9 (members and empty feed only), P12, P14; server actions calling `create_circle`, invite create/revoke (hash token, show once), `join_circle`; leave/remove; delete Circle with typed confirmation; transfer ownership.
- **Dependencies:** Phase 2.
- **Acceptance:** J1 and J4 pass in Playwright; revoked link shows the generic invalid page; non-member gets 404 on `/circles/[id]`; removed member loses access immediately.
- **Agent prompt:** "Read 01 features F3–F6 and F16, 03 pages P7, P8, P9, P12, P14, and 05 (circles, circle_members, circle_invites, join_circle). Implement these pages and server actions using the existing database functions. Tokens must be generated server-side and only their SHA-256 hash stored. Add Playwright tests for journeys J1 and J4."

## Phase 4 — Wish lists (F7, F8, F9) (≈ 4 days)
- **Goal:** members create lists and browse others'.
- **Tasks:** P10 with four category sections, add/edit/delete sheet, up to 5 links with URL validation (Zod, http/https only), undo-delete toast, reordering (should-level); P11 read-only view (no bought controls yet); item card component.
- **Dependencies:** Phase 3.
- **Acceptance:** J2 passes; `javascript:` link rejected client and server; only item owner can edit (tested via API as another member); P10 and P11 share layout per 04 §9.
- **Agent prompt:** "Read 01 F7–F9, 03 pages P10 and P11, 04 §5 (item card, category headers) and 05 (items, item_links). Build the My list and Member list pages with the four categories in order Want, Need, Wear, Read. Validate links with Zod (http/https only, max 5). Add Playwright test for journey J2 and an API-level test that another member cannot edit my item."

## Phase 5 — Bought, live updates, notifications (F10, F11, F12) (≈ 4–5 days)
- **Goal:** the core promise works and stays secret from the recipient.
- **Tasks:** "I bought this"/Undo on P11 via `mark_bought` / `unmark_bought`; optimistic UI; activity feed on P9; Supabase Realtime subscription to `activity` INSERT only, refetch purchases on event; Edge Function sending instant emails and pg_cron daily digest via Gmail SMTP from `notification_outbox`; preference UI on P13 (basic); unsubscribe link; email templates.
- **Dependencies:** Phases 1, 4.
- **Acceptance (critical):** with three browser sessions A (recipient), B (buyer), C (other): B marks item → C's screen updates in < 3 s, A's screen and network log contain no purchase info; C gets email, A and B do not; undo reverses for C; test asserts A cannot read `purchases` via REST either; J3 passes.
- **Agent prompt:** "Read 01 F10–F12, 02 §5, 03 page P11 and P9, 05 (purchases, activity, notification_outbox and functions). Implement buying and un-buying through the RPC functions, a realtime subscription that listens ONLY to INSERTs on `activity`, and an Edge Function that emails the outbox via Gmail SMTP using secrets from the environment (instant or daily digest per profile). Write Playwright tests with three users proving the recipient never sees any purchase state or receives any email, including in network responses."

## Phase 6 — Account, PWA, polish (F13, F14, F15) (≈ 3–4 days)
- **Goal:** account controls, installable app, accessibility pass.
- **Tasks:** P13 complete (name, email, password, preference, 2FA, log out everywhere, export JSON, delete account with owner block); manifest, icons, service worker with offline page (P15) and no private-data caching; 404 (P16); empty states and illustrations; keyboard and screen-reader audit; Lighthouse ≥ 90 accessibility; dark mode check.
- **Dependencies:** Phase 5.
- **Acceptance:** deleting an account removes the profile and items, leaves purchases anonymised; installable on iOS and Android; axe-core finds zero serious violations on every page.
- **Agent prompt:** "Read 01 F13–F15, 03 P13, P15, P16, 04 §6–§8. Finish the Account page, add the PWA manifest and a service worker that caches only static assets and an offline page, add empty-state illustrations, and run axe-core in Playwright on every page. Fix all serious findings."

## Phase 7 — Launch (≈ 3 days)
- **Goal:** safe production launch.
- **Tasks:** production Supabase (Cape Town `af-south-1`, or EU/London if not offered), PITR backups, confirm the Gmail App Password is set in Supabase SMTP settings and Edge Function secrets, env secrets, Sentry, publish the privacy notice and terms from `07-legal-drafts.md` after you read and edit them, security headers, load test with 30 members × 20 items, restore drill, soft launch with one family.
- **Acceptance:** launch checklist below is fully ticked.

## Later (not scheduled): F17 reserved state, F18 countdown and yearly archive
Extend P11 (add "I'm planning to buy this" state, hidden from recipient by the same policies) and P9 (countdown, archive action).

## Risks
| Risk | Impact | Mitigation |
|---|---|---|
| Recipient learns about a purchase via realtime DELETE events | Breaks surprise | Subscribe to `activity` INSERT only; test in Phase 5 |
| iOS PWA quirks (install, no web push) | Poor mobile feel | Email notifications chosen; test on real devices in Phase 6 |
| Email deliverability to spam | Missed updates | Existing Gmail account used for this app, low volume, plain-text version, in-app feed as fallback; Google may lock the account, so keep a spare Gmail ready |
| Invite link shared too widely | Strangers join | Expiry, max uses, instant revoke, owner member list |
| Two people buy simultaneously | Duplicate gift | `purchases.item_id` primary key rejects second mark; UI shows "Already bought by X" |
| Legal text missing | Cannot launch | Owner supplies Terms and Privacy before Phase 7 |

## Testing plan
- **Unit (Vitest):** validators, token hashing, category ordering, URL normalisation.
- **Database tests:** every RLS rule and function (Phase 1, run in CI).
- **End to end (Playwright):** J1–J4; privacy test with three users; lockout; mobile viewport (360×800) and desktop.
- **Accessibility:** axe-core per page; manual keyboard and VoiceOver pass.
- **Manual device test:** iPhone Safari, Android Chrome.

## Launch checklist
- [ ] Prettier check, lint, typecheck, unit, DB tests, build, Playwright all green in CI
- [ ] Privacy-rule test passes against production-like data
- [ ] Email confirmation, reset and notification emails arrive (not spam) in Gmail, Outlook, iCloud
- [ ] Gmail App Password stored only in Supabase and Edge Function secrets (not in the repo)
- [ ] Security headers verified; HTTPS and HSTS on
- [ ] Backups on; restore drill done
- [ ] Sentry receiving, PII scrubbed
- [ ] Terms and Privacy published; account deletion and export work
- [ ] Soft launch with one family; collect feedback; fix top issues
