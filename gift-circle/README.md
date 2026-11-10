# Wishwreath — Docs Pack

A private, login-only mobile-friendly web app where families join a **Circle**, list Christmas wishes in four categories (Want, Need, Wear, Read) with multiple product links, and mark gifts as bought. Everyone except the recipient sees the purchase; the recipient never does.

## Reading order
1. [01-product-requirements.md](01-product-requirements.md) — what and why, features F1–F18
2. [02-technical-requirements.md](02-technical-requirements.md) — stack, security, privacy
3. [03-app-flow.md](03-app-flow.md) — pages, journeys, navigation
4. [04-design-brief.md](04-design-brief.md) — colours, type, components
5. [05-backend-schema.md](05-backend-schema.md) — database SQL, RLS, permissions
6. [06-implementation-plan.md](06-implementation-plan.md) — phases with agent prompts
7. [07-legal-drafts.md](07-legal-drafts.md) — draft Privacy Notice and Terms (extra, not legal advice)

## Answers you gave
- Recipient does **not** see purchase status.
- Joining is by **invite link only** (no approval step).
- Platform: **mobile-friendly web app (PWA)**.
- Updates: **in-app live feed + email**.

## Decisions made for you
- Stack: Next.js, Supabase (Postgres, Auth, Realtime), Gmail SMTP for email, Vercel.
- "Strict" login = verified email, 8+ character passwords (checked against known breached passwords), rate limiting, 14-day idle sessions, optional authenticator-app 2FA.
- Because joining is link-only, links are made strict instead: unguessable, expire in 7 days, max 20 uses, revocable by the Circle Owner, and joining requires a verified account.
- One list per person per Circle; fixed four categories; up to 5 links per item.
- Purchases are enforced as secret at the database level, not just hidden in the UI.
- Brand: warm cream, pine green and cranberry; Fraunces + Inter.

## Assumptions (change if wrong)
- No children's accounts; minimum age 16.
- Default email setting is a daily digest; users can pick instant or off.
- Once marked bought, only the buyer can undo.
- Wish lists persist year to year until archived (archiving is "Later").
- No payments, price tracking, chat or Secret Santa in v1.

## Answered
- Country: South Africa (POPIA). Family use only; portfolio shows screenshots or a fake-data demo.
- Name: Wishwreath. App address: default Vercel domain.
- Terms and Privacy: drafted in [07-legal-drafts.md](07-legal-drafts.md) (not legal advice).
- Supabase region: Cape Town (`af-south-1`), falling back to EU (London).

## Open questions
1. Email goes through your existing Gmail account (App Password; needs 2-step verification on). Emails will show that Gmail address as the sender. See 02 §2.
2. Should purchases be allowed to be "reserved" before buying (F17)? Currently Later.
