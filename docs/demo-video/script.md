# Wishwreath demo video: script

Draft for Max's approval. Narration is spoken by the AI voice word for word (it becomes the
guides' caption lines). Timings assume about 2.5 spoken words per second.

Demo data: Mum, Dad, Mia and Gran in the Circle "Christmas 2026" (`scripts/demo-video/family.ts`).

## Main cut (~80 s)

### 1. Hook and problem (0:00–0:13), Mum's take

On screen: the "Christmas 2026" Circle home, with everyone's lists.

| Narration | On-screen text |
|---|---|
| Every December, my family asks "what do you want?" in the group chat. | |
| The answers get buried, and two people buy the same gift. | |
| So I built Wishwreath: a private gift list for families. | **Wishwreath** · a private gift list for families |

### 2. Create a Circle (0:13–0:26), Mum's take

On screen: My Circles → New Circle → "Circle name": *The in-laws* → Create Circle → Settings →
New invite → the 8-digit code.

| Narration | On-screen text |
|---|---|
| A family shares a Circle, and you can be in more than one. | Create a Circle |
| Invite people with a link or an 8-digit code. | |
| Invites expire after seven days and stop after twenty people. | |

### 3. Add wishes (0:26–0:41), Mum's take

On screen: back to "Christmas 2026" → My list → Wear → "What would you like?": *Silk scarf*,
"Note": *Deep green, nothing too thin.*, "Estimated price in rand": *450*, "Link 1 address":
a shop link → Add to my list.

| Narration | On-screen text |
|---|---|
| Back in our family Circle, I add what I'd like. | Add wishes |
| Something to want, need, wear or read. | |
| With a note, a price, and up to five shop links. | |

### 4. Secrecy (0:41–1:01), split screen: Dad's take (left) and Mum's take (right)

Left, Dad: Mum's list in "Christmas 2026" → *Cast-iron casserole pot* → **I bought this** →
"Bought by you". Right, Mum: My list → the same pot, no mark at all.

| Narration | On-screen text |
|---|---|
| Dad buys Mum's casserole pot and taps "I bought this." *(Dad's take)* | Dad sees · Mum sees |
| Everyone else in the Circle can see it's taken. *(Dad's take)* | |
| But Mum's own list shows nothing. The surprise stays a surprise. *(Mum's take)* | |
| That rule lives in the database, so not even the browser's dev tools can reveal it. *(Mum's take)* | **Enforced by Postgres row-level security, and tested.** |

### 5. Backup (1:01–1:11), Mum's take

On screen: Christmas 2026 → Settings → the Backup card → Download a backup.

| Narration | On-screen text |
|---|---|
| Circle owners can download a backup of the whole Circle. | Backup |
| And even the backup leaves out the gifts bought for them. | |

### 6. Call to action (1:11–1:22), Mum's take, then end card

On screen: the Circle home, then the end card.

| Narration | On-screen text |
|---|---|
| Two families use Wishwreath this Christmas. | |
| I designed and built it end to end. See the code and more of my work below. | End card: Wishwreath · built by Max Daniels · max-daniels.vercel.app · github.com/max-adaniels/WishWreath |

## Square LinkedIn cut (~25 s), muted-first

Scene 4 only, Dad's view stacked above Mum's, with captions always on.

| Time | On-screen text | Narration |
|---|---|---|
| 0:00–0:03 | **Your family can see it. You can't.** | (none) |
| 0:03–0:22 | Scene 4 as above, with labels Dad sees / Mum sees and captions | Scene 4 lines |
| 0:22–0:27 | **Enforced by Postgres row-level security, and tested.** then *Wishwreath · max-daniels.vercel.app* | (none) |

## Fact check (every claim against the code)

| Claim | Where it's true |
|---|---|
| A family shares a Circle; you can be in more than one | `circle_members` table; README "What it does" |
| Link or 8-digit code | `settings/page.tsx`: "Each invite has an 8-digit code and a link" |
| Seven days, twenty people | defaults in `new-invite-form.tsx` (7, 20) and `circle_invites` (7 days, 20 uses) |
| Want, need, wear, read | `item_category` enum; `src/lib/wishes/categories.ts` |
| Note, price, up to five links | `item-form.tsx`; `enforce_max_links` trigger |
| "I bought this", "Bought by you" | `bought-button.tsx`; `buyerLabel` in `src/lib/purchases/status.ts` |
| Everyone else sees it | `privacy.test.ts`: "other members (buyer and bystander) do see the purchase" |
| Mum's own list shows nothing; the database enforces it | purchases RLS in `20261110120000_init.sql`; `privacy.test.ts` |
| Tested | `tests/db/privacy.test.ts` and `src/lib/purchases/secrecy-guard.test.ts` |
| Owners can download a backup that leaves out gifts bought for them | `settings/page.tsx` Backup card; `buildCircleBackup` in `src/lib/circles/backup.ts` |
| Two families use it | README intro |

## Notes for Max

- The voice says "my family" and "I built" in first person, but it's an AI voice. Keep it in first
  person, or switch to third person ("Max built…")?
- The end card shows the GitHub link only if the repo is public.
