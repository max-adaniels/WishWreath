# 03 — App Flow

Roles: **Visitor**, **Member**, **Circle Owner** (defined in 01). "Signed-in" means verified-email Member or Owner.
Standard states unless noted: *loading* = skeleton blocks; *error* = inline message + Retry; *offline* = banner "You're offline".

## 1. Pages

### P1 `/` — Landing
- **Who:** Visitor (signed-in users are redirected to `/circles`).
- **Elements:** app name, one-line promise, "Create account", "Log in".
- **Actions:** Create account → `/signup`; Log in → `/login`.
- **Features:** F1, F2

### P2 `/signup`
- **Who:** Visitor.
- **Elements:** display name, email, password (show/hide, strength hint), submit.
- **Actions:** submit → `/verify-email`; link to `/login`. Carries `?next=` if coming from an invite.
- **States:** validation errors inline; success goes to P3; rate-limit message.
- **Features:** F1

### P3 `/verify-email`
- **Who:** Visitor / unverified user.
- **Elements:** "Check your inbox" message, Resend button (60 s cooldown).
- **Actions:** the emailed link → `/auth/confirm` → `next` or `/circles`.
- **States:** expired link shows "Send a new link".
- **Features:** F1

### P4 `/login`
- **Who:** Visitor.
- **Elements:** email, password, "Forgot password?", submit; TOTP code field appears when enabled.
- **Actions:** success → `next` or `/circles`; Forgot → `/forgot-password`.
- **States:** generic error "Email or password is incorrect"; locked-out message with wait time; unverified → `/verify-email`.
- **Features:** F2, F15

### P5 `/forgot-password` and P6 `/reset-password`
- **Who:** Visitor.
- **Elements:** P5 email field; P6 new password + confirm.
- **Actions:** P5 always shows "If that email exists, we've sent a link"; P6 success → `/login` with success toast.
- **States:** expired link error with link to P5.
- **Features:** F2

### P7 `/circles` — My Circles (home)
- **Who:** Member.
- **Elements:** list of Circle cards (name, member count, "x new" feed indicator), "Create Circle" button, account menu.
- **Actions:** card → P9; Create → P8; account menu → P13 / log out.
- **States:** *empty* "You're not in a Circle yet. Create one or open an invite link."
- **Features:** F3, F5

### P8 `/circles/new`
- **Who:** Member.
- **Elements:** Circle name field, Create button.
- **Actions:** success → P9 with prompt to create first invite.
- **States:** limit reached (10 owned) message.
- **Features:** F3

### P9 `/circles/[circleId]` — Circle home
- **Who:** Members of that Circle (others get 404).
- **Elements:** Circle name; "My list" card (item count by category); member cards (name, item count, "x bought" shown **only for others**); activity feed (latest 50); settings link for Owner.
- **Actions:** My list → P10; member card → P11; Settings (Owner) → P12; Leave Circle (Member) with confirmation.
- **States:** *empty feed* "Nothing yet — add your wishes or invite family."; live updates insert new feed rows with `aria-live`.
- **Features:** F6, F9, F11

### P10 `/circles/[circleId]/my-list` — My list
- **Who:** Member (own list only).
- **Elements:** four sections **Want / Need / Wear / Read**, each with items (title, note, link chips, price) and "Add item"; add/edit sheet with title, category, note, price, up to 5 link rows (URL + label).
- **Actions:** add, edit, delete (confirm), reorder. **No purchase status is ever shown here.**
- **States:** *empty section* prompt; validation errors on URL; saving spinner; deleted toast with Undo for 5 s.
- **Features:** F7, F8

### P11 `/circles/[circleId]/members/[userId]` — Someone's list
- **Who:** Members except when `userId` = self (redirects to P10).
- **Elements:** person's name; four category sections; each item: title, note, link chips (open in new tab), price, status (**"Available"** or **"Bought by {name} · date"**), button **"I bought this"** / **"Undo"** (only for the buyer).
- **Actions:** mark bought / undo → updates row instantly, posts to feed, queues emails.
- **States:** *empty* "{Name} hasn't added anything yet."; optimistic update with rollback + error toast; bought items greyed with tick.
- **Features:** F8, F9, F10, F11

### P12 `/circles/[circleId]/settings` — Circle settings
- **Who:** Circle Owner only.
- **Elements:** rename Circle; invite links table (created, expires, uses/max, status) with "New invite link", Copy, Share, Revoke; members table with Remove; Transfer ownership; Delete Circle (type name to confirm).
- **Actions:** each action confirms with a modal; remove member → P12 refreshed; delete → P7.
- **States:** *no active invites* prompt; one-time display of a new link with copy confirmation.
- **Features:** F4, F6, F16

### P13 `/account`
- **Who:** Member.
- **Elements:** display name, email change, password change, notification preference (instant/daily/off), two-factor setup, "Log out everywhere", Export my data, Delete my account.
- **Actions:** each saves with toast; delete requires password and confirmation → `/`.
- **Features:** F2, F12, F13, F15

### P14 `/join/[token]` — Accept invite
- **Who:** Anyone with a link.
- **Elements:** if Visitor → "Sign up or log in to join {Circle}" buttons (carry `next`); if signed-in → Circle name, Owner name, Join button.
- **Actions:** Join → P9; already member → P9.
- **States:** invalid/expired/revoked/full → generic "This invite isn't valid. Ask the Circle owner for a new link."
- **Features:** F5

### P15 `/offline` and P16 `404`
- Friendly static pages (no private data cached). **Features:** F14

## 2. Journeys

**J1 — New family member joins**
1. Owner shares link from P12.
2. Relative taps link → P14 shows sign-in prompt.
3. They sign up (P2) and verify email (P3).
4. They return to P14 automatically and tap Join.
5. They land on P9 and tap "My list".
6. They add first item on P10.

**J2 — Add a wish with several links**
1. P9 → My list.
2. Tap Add item in "Want".
3. Enter title, add up to 5 links, save.
4. Item appears in the Want section.

**J3 — Buy a gift and notify others**
1. P9 → tap member → P11.
2. Open a link, buy elsewhere.
3. Return and tap "I bought this".
4. Item shows "Bought by you"; other members' screens update within 3 s (except the owner's).
5. Other members get email per their preference; the recipient gets nothing.

**J4 — Owner removes someone**
1. P9 → Settings (P12).
2. Remove next to the member, confirm.
3. Member loses access; their items vanish; feed notes "{Name} left".

## 3. Navigation diagram
```mermaid
flowchart TD
  P1["P1 Landing"] --> P2["P2 Signup"]
  P1 --> P4["P4 Login"]
  P2 --> P3["P3 Verify email"]
  P3 --> P7
  P4 --> P7["P7 My Circles"]
  P4 --> P5["P5 Forgot password"] --> P6["P6 Reset password"] --> P4
  P14["P14 Join via invite"] -->|not signed in| P2
  P14 -->|not signed in| P4
  P14 -->|Join| P9
  P7 --> P8["P8 New Circle"] --> P9
  P7 --> P9["P9 Circle home"]
  P7 --> P13["P13 Account"]
  P9 --> P10["P10 My list"]
  P9 --> P11["P11 Member list"]
  P9 --> P12["P12 Settings (Owner)"]
  P12 -->|Delete Circle| P7
```

**Features with no v1 page:** F17 (reserved state) and F18 (countdown and archive) are "Later". When built they extend P11 and P9 respectively.
