# 02 — Technical Requirements

## 1. Stack (all decided)
| Layer | Choice | Why |
|---|---|---|
| Front end | **Next.js 15 (App Router) + TypeScript + React 19** | One codebase for pages and server code; strong PWA and routing support. |
| Styling | **Tailwind CSS v4** with design tokens from 04 | Fast, consistent, small CSS. |
| Database | **PostgreSQL via Supabase** | Row-Level Security lets the database itself enforce "recipient must not see purchases" (F10). |
| Auth | **Supabase Auth** (email + password, email confirmation required, optional TOTP) | Mature, secure defaults, no custom password handling. |
| Realtime | **Supabase Realtime** (subscribe to `activity` INSERTs only; see §5) | Gives F11 without running our own socket server. |
| Email | **Gmail SMTP** (an existing Gmail account with an App Password) | Free, no domain needed, ~500 emails/day is plenty for a family. Used by Supabase Auth (custom SMTP) and by the notification Edge Function. |
| Background jobs | **Supabase Edge Functions + pg_cron** | Sends instant emails and the daily digest. |
| Hosting | **Vercel** (app) + **Supabase** (data) | Zero-ops, preview deploys, HTTPS automatic. |
| Validation | **Zod** | One schema shared by form and server. |
| Testing | **Vitest** (unit), **Playwright** (end to end), **pgTAP** or SQL test scripts (RLS) | Covers the key privacy rule at every layer. |
| Package manager | **pnpm** | Fast, strict. |

Supabase region: **South Africa (Cape Town, `af-south-1`)**, nearest to the family. If it is not offered in the new-project list, use an EU region (London); POPIA section 72 allows storing data in countries with equivalent protection.

App address: the default Vercel domain (for example `wishwreath.vercel.app`, subject to availability). No custom domain for the app.

## 2. Third-party services
- Supabase (database, auth, realtime, edge functions).
- Gmail SMTP (email). Decision: send through an existing Gmail account (owner's choice) using a Google **App Password** (needs 2-step verification on that account). Host `smtp.gmail.com`, port 465 (SSL) or 587 (STARTTLS). The Gmail address and App Password live only in Supabase's SMTP settings and in Edge Function secrets, never in the repo. Emails show the Gmail address as sender. Limit about 500 emails per day; the app stays far below that. A custom domain is not needed. Because an existing personal account sends the mail, family members will see its address as the sender and Google may lock it if it sees unusual sending; keep volume low, and if it is locked, create a fresh Gmail and update the secrets.
- Vercel (hosting).
- No analytics or ad trackers in v1. Error monitoring: **Sentry** (scrub emails and URLs from reports).

## 3. Authentication and sessions ("strict login")
- Email + password only. No social login, no magic-link-only login, no anonymous browsing.
- Email confirmation mandatory before any data access.
- Password: ≥ 8 characters (owner's choice; set Supabase minimum length to 8), rejected if in the HaveIBeenPwned k-anonymity range check.
- Rate limits: **decided in Phase 2: use Supabase Auth's built-in limits** (Authentication, Rate Limits in the dashboard) instead of our own counter. The publishable key is public, so anyone can call Supabase's login endpoint directly and skip any lockout we build in the web form; only Supabase's own limits protect that endpoint. Our defences are therefore: those limits, 8+ character passwords checked against breached-password lists, and identical error messages. Add Supabase's CAPTCHA (Turnstile) later if abuse ever appears.
- Session: Supabase auth cookies, `SameSite=Lax`, `Secure` in production, `Max-Age` 14 days; the middleware re-sets them on every visit, so the 14 days run from the last visit. (Supabase Pro has a dedicated inactivity timeout; the free plan does not.) "Sign out of all devices" calls `signOut({ scope: "global" })`.
- Email links: confirm-sign-up and reset-password emails link to `/auth/confirm?token_hash=...`, which works from any device. This needs the email templates edited once in Supabase; see `supabase-email-templates.md`.
- Breached-password check: the first 5 characters of the password's SHA-1 are sent to the Have I Been Pwned range API (the password never leaves the server); if that service is down, sign-up still works.
- Identical responses: sign-up for an existing address, reset for an unknown address, and a wrong password all look the same to the visitor.
- Optional TOTP second factor (F15).
- Every Circle route checks membership on the server and the database repeats the check via RLS (defence in depth).
- Generic error text for login, reset, sign-up and invalid invites so accounts and Circles cannot be enumerated.

## 4. Invite links
- Token: 32 random bytes, base64url. Only a SHA-256 hash is stored.
- Joining happens through one `join_circle(token)` database function (security definer) that checks expiry, revocation, max uses and verified email, then inserts the membership in a single transaction.
- Limit join attempts: 10/hour/user.

## 5. The privacy rule for purchases (critical)
The item's owner must never learn a purchase exists. Enforced in layers:
1. **RLS** on `purchases` and `activity` excludes rows whose item/subject is the current user (see 05).
2. **Realtime:** Postgres change streams do not filter DELETE events by RLS, so the client subscribes **only to `activity` INSERT events** (which RLS does filter) and refetches purchase state. Never subscribe to `purchases` directly.
3. **Email jobs** query recipients excluding the item owner.
4. **API responses** never join `purchases` onto the item owner's own items.
5. **Automated tests** (see 06) log in as the recipient and assert zero purchase rows via SQL, API, realtime and email.

## 4b. Other security
- HTTPS only, HSTS, strict Content-Security-Policy, `X-Frame-Options: DENY`, `Referrer-Policy: same-origin`.
- Validate all inputs with Zod on the server; parameterised queries only.
- URLs in wish links: allow `http`/`https` only, max 2000 chars, normalised; shown as plain anchors (no iframes, no server-side fetching in v1, avoiding SSRF).
- CSRF: server actions with same-site cookies and origin checks.
- Secrets in Vercel/Supabase env settings, never in the repo. Service-role key used only in Edge Functions.
- Dependency audit in CI (`pnpm audit`), Dependabot enabled.

## 6. Performance targets
- Largest Contentful Paint < 2.5 s on mid-range phone, 4G.
- Realtime update visible < 3 s.
- A Circle of 30 members with 20 items each loads its list pages in < 1 s server time.
- JS bundle per route < 200 KB gzipped.

## 7. Accessibility
WCAG 2.2 AA: keyboard navigable, visible focus, semantic landmarks, labels on all inputs, contrast ≥ 4.5:1 text, tap targets ≥ 44×44 px, status changes announced via `aria-live="polite"`, respects `prefers-reduced-motion` and dark mode setting.

## 8. Browser and device support
Last 2 versions of Safari (iOS 16+), Chrome, Edge, Firefox, Samsung Internet. Design from 360 px width up. PWA install on iOS 16.4+ and Android.

## 9. Privacy and compliance
- Personal data held: name, email, wish lists, purchase records, IP in auth logs.
- Country: **South Africa**, so **POPIA** applies. Use is for the owner's own family. POPIA section 6(1)(a) exempts processing in the course of a purely personal or household activity, so formal duties (such as registering an Information Officer) are unlikely to apply. The app is still built to POPIA principles: minimal data, a plain privacy notice, data export and deletion (F13), a breach process, and processors (Supabase, Vercel, Google/Gmail) that are reputable and contractually bound.
- Invite-only: the app is never open to the public, even if it appears in a portfolio. A portfolio entry uses screenshots or a demo Circle with fake data, never real family data.
- No children's accounts in v1; terms state minimum age 16. Children's wishes are entered by a parent on their own account.
- Cookies: only strictly necessary auth cookies, so no consent banner is needed in v1.
- Privacy Notice and Terms: drafted in `07-legal-drafts.md` (plain language, not legal advice).

## 10. Environments
| Env | Purpose | Data |
|---|---|---|
| Local | Dev with Supabase CLI (Docker) | Seed data |
| Preview | One per pull request on Vercel + shared "staging" Supabase project | Fake data |
| Production | Live | Real |

CI (GitHub Actions): install, Prettier check, lint, typecheck, unit tests, RLS tests, build, Playwright smoke.

## 11. Decided vs open
**Decided:** everything in §1–§10 above.
**Open:** owner confirms the Gmail account has 2-step verification on and creates an App Password (see §2). Everything else (region, app address, jurisdiction, name, email route, legal drafts) is decided.
