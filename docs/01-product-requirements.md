# 01 — Product Requirements: Wishwreath

## 1. Problem and goal
Families coordinating Christmas gifts rely on group chats and memory. Wishes get lost, links are scattered, and two people buy the same thing.

**Goal:** a private, login-only web app where a family joins a **Circle**, each member lists what they would like for Christmas in four **Categories**, and when someone buys a gift every *other* member sees it is taken, while the **recipient is never told** (surprise preserved).

## 2. Users and roles
| Role | Description |
|---|---|
| **Visitor** | Not signed in. Can only see sign-up, login, password reset, and a join-link landing prompt. Sees no circle data. |
| **Member** | Signed-in, email-verified user who belongs to a Circle. Manages their own list, views others' lists, marks gifts bought. |
| **Circle Owner** | A Member who created the Circle. Everything a Member can do, plus creates/revokes invite links, removes members, renames/deletes the Circle. Exactly one Owner per Circle (transferable). |

A person can belong to many Circles (e.g. "Smith Family", "In-laws") and has a separate list per Circle.

## 3. Categories (fixed in v1)
Every wish item has exactly one category:
1. **Want** — "something I want"
2. **Need** — "something I need"
3. **Wear** — "something to wear"
4. **Read** — "something to read"

## 4. Success measures
- A new user goes from invite link to first item added in under 3 minutes.
- 100% of purchase marks are invisible to the item's recipient (verified by automated tests).
- ≥ 90% of Circle members add at least one item before 15 December (measure once live).
- Zero duplicate purchases reported by users in the first season (survey).

## 5. Scope
**In scope (v1):** strict login, Circles, invite links, four-category wish lists with multiple links per item, bought marking with hidden-from-recipient rule, live updates, activity feed, email notifications, installable mobile web app.

**Out of scope (v1):** native app-store apps, in-app payments, price tracking or scraping product pages, Secret Santa draws, group-gift cost splitting, chat/comments, custom categories, social login, push notifications, multiple languages.

## 6. Features

### F1 — Sign up with email verification
- **Description:** Create an account with email + password. The account is unusable until the email is verified.
- **Story:** As a family member, I want to create a secure account so only people I trust can see our lists.
- **Acceptance:**
  - Fields: display name, email, password (min 8 characters, checked against known breached passwords).
  - Verification email sent; clicking its link activates the account; link expires in 24 h and can be re-sent.
  - Unverified users cannot reach any Circle page.
  - Duplicate email shows a generic message that does not reveal whether the email exists.
- **Priority:** Must

### F2 — Login, logout, password reset
- **Description:** Strict session handling.
- **Story:** As a member, I want to sign in and out safely and recover my password.
- **Acceptance:**
  - All app pages except those listed for Visitors redirect to login.
  - Failed logins are rate-limited by Supabase Auth's built-in per-IP limits (see 02 §3) and always show the same neutral error message.
  - The session cookie lasts 14 days from the last visit; "Sign out of all devices" is available on the Account page.
  - Password reset by emailed one-time link valid 1 h.
- **Priority:** Must

### F3 — Create a Circle
- **Description:** Any verified user can create a Circle and becomes its Owner.
- **Story:** As a parent, I want to create a Circle for my family.
- **Acceptance:** Name required (2–50 chars). Creator is added as Owner. Circle appears on their Circles page. A user may own up to 10 Circles.
- **Priority:** Must

### F4 — Invite link (create, copy, revoke)
- **Description:** Owner generates a join link for the Circle.
- **Story:** As an Owner, I want to send one link to my family so they can join.
- **Acceptance:**
  - Link contains an unguessable token (≥ 128 bits). Default expiry 7 days, optional max uses (default 20).
  - Owner can copy, share (device share sheet), and revoke at any time; revoked/expired links stop working immediately.
  - Only the Owner sees the invite list and use counts.
- **Priority:** Must

### F5 — Join a Circle via link
- **Description:** A signed-in, verified user opens a link and joins.
- **Story:** As a relative, I want to tap the link and land in the family Circle.
- **Acceptance:**
  - Visitor opening a link is sent to sign up / log in, then returned to the link.
  - Valid link shows Circle name and Owner name with a "Join" button; joining adds the user as Member and logs "joined" in the feed.
  - Expired, revoked, full, or invalid links show one generic "This invite isn't valid" page.
  - Already-a-member opens the Circle directly.
- **Priority:** Must

### F6 — Manage members and leave
- **Description:** Owner can remove members; members can leave.
- **Story:** As an Owner, I want to remove someone who shouldn't be in the Circle.
- **Acceptance:**
  - Removed/leaving user loses all access to the Circle immediately and their wish items in it are deleted.
  - Purchases they made for others remain, shown as "a former member".
  - Owner cannot leave until ownership is transferred or the Circle is deleted; deleting a Circle requires typing its name.
- **Priority:** Must

### F7 — Wish list items in four categories
- **Description:** Each Member keeps a list per Circle; items are grouped under Want / Need / Wear / Read.
- **Story:** As a member, I want to record what I'd like so relatives can choose.
- **Acceptance:**
  - Add / edit / delete own items. Fields: title (required, ≤ 120), category (required), note (optional, ≤ 500, for size/colour/etc.), estimated price (optional).
  - List displays four category sections, empty sections show a prompt.
  - Items can be reordered within a category (should-level; default order newest first).
  - Only the owner of an item can change it.
- **Priority:** Must

### F8 — Multiple links per item
- **Description:** Each item can have several product links.
- **Story:** As a member, I want to add a few shops for the same thing so people can pick.
- **Acceptance:**
  - Up to 5 links per item; each has URL (http/https only) and optional label (≤ 40).
  - Non-http(s) schemes (e.g. `javascript:`) are rejected.
  - Links open in a new tab with `rel="noopener noreferrer"`; the host name is shown next to the label.
- **Priority:** Must

### F9 — View another member's list
- **Description:** Members browse other members' lists in the same Circle.
- **Story:** As a gift-giver, I want to see one person's wishes by category.
- **Acceptance:** Circle page lists members; tapping opens their list with category sections, links, and purchase status (for everyone except that person). Non-members get a 404.
- **Priority:** Must

### F10 — Mark as bought / undo (hidden from recipient)
- **Description:** A Member marks someone else's item as bought; any Member except the item's owner sees "Bought by {name}".
- **Story:** As a gift-giver, I want to flag what I bought so nobody duplicates it.
- **Acceptance:**
  - Button on other people's items only; never on one's own.
  - Marked items show buyer name and date to all Members **except the item owner**.
  - Only the buyer can undo. If the buyer leaves the Circle, the mark stays (see F6).
  - The item owner cannot read purchase data through the UI, API, realtime channel, email or notification, enforced at database level (see 05).
  - Bought items stay visible (greyed with a tick), not removed.
- **Priority:** Must

### F11 — Live updates and activity feed
- **Description:** Changes appear without refreshing; each Circle has a feed.
- **Story:** As a gift-giver, I want to see right away if someone else just bought something.
- **Acceptance:**
  - A purchase or undo shows on other members' open screens within 3 seconds.
  - Feed lists: member joined, item bought / un-bought (hidden from the item's owner), new item added (shown to all except the person who added it).
  - Feed shows the latest 50 entries with "load more".
- **Priority:** Must

### F12 — Email notifications
- **Description:** Email when a gift is marked bought.
- **Story:** As a member, I want an email so I know not to buy that item.
- **Acceptance:**
  - Sent to all Circle members except the item owner and the buyer.
  - Per-user preference: instant / daily digest / off (default daily digest).
  - Email never goes to the recipient and never mentions a recipient's own purchases.
  - Unsubscribe link in each email.
- **Priority:** Must

### F13 — Account and privacy controls
- **Description:** Edit display name, change password/email, delete account, export data.
- **Story:** As a user, I want control over my personal data.
- **Acceptance:** Deleting an account removes profile, memberships, items, and links; purchases it made are kept anonymised. Data export downloads JSON of the user's own data. Delete requires password re-entry and is blocked while the user still owns a Circle (transfer ownership or delete the Circle first).
- **Priority:** Must

### F14 — Installable mobile web app (PWA)
- **Description:** Add to home screen, app-like display, offline shell.
- **Story:** As a phone user, I want an icon on my home screen.
- **Acceptance:** Valid manifest and icons; installs on iOS/Android; offline shows a friendly "You're offline" page (no cached private data).
- **Priority:** Should

### F15 — Two-factor authentication (TOTP)
- **Description:** Optional authenticator-app second factor.
- **Story:** As a security-minded member, I want a second factor.
- **Acceptance:** Enrol/disable in Account; login prompts for the code when enabled; recovery codes shown once.
- **Priority:** Should

### F16 — Transfer ownership
- **Description:** Owner hands the Circle to another Member.
- **Acceptance:** Select a member, confirm with password; roles swap; both are notified by feed entry.
- **Priority:** Should

### F17 — "Gift reserved" (planning) state
- **Description:** Mark "I'm planning to buy this" before purchase.
- **Priority:** Later

### F18 — Christmas countdown and Circle archive
- **Description:** Countdown on Circle page; archive Circles after Christmas and clear purchase marks for next year.
- **Priority:** Later

## 7. Open questions
1. Country: **South Africa (POPIA)** — decided. Family-only use.
2. Will children under 16 be members? Assumed **no** in v1; a parent enters a child's wishes on their own list.
3. Name **Wishwreath**; app address is the default Vercel domain — decided. Still needed: a cheap domain used only for sending email (see 02 §2).
4. Should wish lists carry over year to year? Assumed yes until archived (F18).
