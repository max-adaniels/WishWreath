# 08 — Launch checklist (Wishwreath)

Status as of Phase 7 work. "Done" means built and tested in the repo; "You" means it needs you in a dashboard or a decision.

## Done in the repo
- [x] Privacy Notice at `/privacy` and Terms at `/terms`, public, linked from the landing and sign-in pages. They read their facts from `src/lib/legal.ts`.
- [x] Security headers on every page: no framing, no content sniffing, Referrer-Policy, Permissions-Policy, `X-Powered-By` removed. HSTS is already sent by Vercel. Invite pages keep `no-referrer`.
- [x] Content Security Policy in **report-only** mode (production only). It blocks nothing; it logs anything it would block.
- [x] Load check: a Circle of 33 people with 20 wishes each (`tests/db/scale.test.ts`). Privacy rules still hold and the queries answer well under 2 seconds.
- [x] CI runs format, lint, typecheck, unit and database tests, build and Playwright.

## You (needs your input)
- [ ] **Fill in `src/lib/legal.ts`**: your name, a contact email, the Supabase data region, and the launch date. Until then the two pages show bracketed placeholders.
- [ ] **Read both legal pages once.** They are plain-language drafts, not legal advice.
- [ ] **Backups.** The free Supabase plan has no automatic backups or point-in-time restore. Options: (a) upgrade to Pro for daily backups, (b) accept the risk for a small family app, (c) take a manual export from the Supabase dashboard before Christmas. Decide, then do a restore drill once if you pick (a).
- [ ] **Error monitoring (Sentry).** Optional for a one-family app. Vercel's own logs show server errors. Decide yes or no.
- [ ] **CSP.** Use every page of the live app with the browser console open. If no "Content Security Policy" warnings appear, change `Content-Security-Policy-Report-Only` to `Content-Security-Policy` in `src/lib/security-headers.ts`.
- [ ] **Email.** Confirm a "someone bought a gift" email reaches a third account set to "Straight away", and check it is not in spam (Gmail, Outlook, iCloud).
- [ ] **Supabase settings.** `activity` is in the `supabase_realtime` publication; migration `20261113090000_cancel_unsent_on_unbuy.sql` is applied; TOTP is enabled (Authentication, Sign In / Providers, Multi-Factor) if you want two-factor.
- [ ] **Soft launch** with one family; collect feedback; fix the top issues.

## Known open items
- iPhone installed app: a blur at the top of the screen on iOS 26, not seen in Safari. Unresolved.
- An email job cut off mid-send could lose that email (low risk at this size).
