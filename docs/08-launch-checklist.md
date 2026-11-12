# 08 — Launch checklist (Wishwreath)

Status as of Phase 7 work. "Done" means built and tested in the repo; "You" means it needs you in a dashboard or a decision.

## Done in the repo
- [x] Privacy Notice at `/privacy` and Terms at `/terms`, public, linked from the landing and sign-in pages. They read their facts from `src/lib/legal.ts`.
- [x] Security headers on every page: no framing, no content sniffing, Referrer-Policy, Permissions-Policy, `X-Powered-By` removed. HSTS is already sent by Vercel. Invite pages keep `no-referrer`.
- [x] Content Security Policy in **report-only** mode (production only). It blocks nothing; it logs anything it would block.
- [x] Load check: a Circle of 33 people with 20 wishes each (`tests/db/scale.test.ts`). Privacy rules still hold and the queries answer well under 2 seconds.
- [x] Legal details filled in (Max Daniels, London data region). No launch date: it is a family app, so the pages show the day the text was written.
- [x] **Backups:** the Circle owner can download a JSON copy of the Circle from Settings (members, everyone's wishes and links, bought marks except on the owner's own wishes; no invite codes or emails). Only the owner can; it needs the two-factor step if enabled.
- [x] **Error monitoring:** decided no Sentry. Vercel's own logs show server errors.
- [x] CI runs format, lint, typecheck, unit and database tests, build and Playwright.

## You (needs your input)
- [ ] **Read both legal pages once** at `/privacy` and `/terms`. They are plain-language drafts, not legal advice.
- [ ] **CSP.** Use every page of the live app with the browser console open. If no "Content Security Policy" warnings appear, change `Content-Security-Policy-Report-Only` to `Content-Security-Policy` in `src/lib/security-headers.ts`.
- [ ] **Email.** Confirm a "someone bought a gift" email reaches a third account set to "Straight away", and check it is not in spam (Gmail, Outlook, iCloud).
- [ ] **Supabase settings.** `activity` is in the `supabase_realtime` publication; migration `20261113090000_cancel_unsent_on_unbuy.sql` is applied; TOTP is enabled (Authentication, Sign In / Providers, Multi-Factor) if you want two-factor.
- [ ] **Soft launch** with one family; collect feedback; fix the top issues.

## Known open items
- iPhone installed app: a blur at the top of the screen on iOS 26, not seen in Safari. Unresolved.
- An email job cut off mid-send could lose that email (low risk at this size).
