# 04 — Design Brief

## 1. Brand personality
**Warm, calm, trustworthy, a little festive.** Feels like a handwritten gift tag, not a shop. Friendly, plain language, short sentences, never pushy. Festive through colour and small touches (a ribbon-style accent), never glitter, snow animations or red-and-green clichés at full saturation.

Tone examples: "Add something you'd love", "Bought by Thandi · 2 Dec", "This invite isn't valid. Ask the Circle owner for a new link."

Name: **Wishwreath**. Logo: wordmark "Wishwreath" in Fraunces 600, single colour Pine on cream, with a small ribbon-bow mark above the "w" of "wreath"; the stand-alone mark is a Pine ring (wreath) with a cranberry bow.

## 2. Colour palette
| Token | Hex | Use |
|---|---|---|
| `--bg` | `#FBF6EE` | Page background (cream) |
| `--surface` | `#FFFFFF` | Cards, sheets, inputs |
| `--surface-alt` | `#F3EBDD` | Section headers, subtle fills |
| `--ink` | `#22201C` | Body text (contrast 15:1 on bg) |
| `--ink-muted` | `#5F584E` | Secondary text (6.4:1 on bg) |
| `--pine` | `#1F4D3A` | Primary buttons, links, headings accents (9:1 on bg; white on pine 9.6:1) |
| `--pine-hover` | `#173B2D` | Primary hover/pressed |
| `--cranberry` | `#A8323F` | Accent, "Want" category, destructive-adjacent emphasis (white on it 6.9:1) |
| `--gold` | `#8A5A0F` | "Wear" category text/icon (5.6:1 on bg); decorative gold `#C9923B` for borders only |
| `--denim` | `#2F5486` | "Read" category (7:1 on bg) |
| `--sage` | `#DCE8DF` | Success/bought background tint |
| `--success` | `#1E6B45` | Success text and ticks |
| `--error` | `#B3261E` | Errors, destructive buttons |
| `--border` | `#E3D9C8` | Dividers, input borders (focus uses Pine) |

Rules: Pine is the only primary-action colour. Cranberry is never used for buttons except destructive confirmation (use `--error` then). Text on tints uses `--ink`. Never convey state by colour alone (always icon + text).

**Dark mode:** follows system. `--bg #16140F`, `--surface #1F1C16`, `--surface-alt #2A261E`, `--ink #F3EDE2`, `--ink-muted #BDB4A5`, `--pine #7FC4A0` (buttons use dark text `#10241A`), `--cranberry #F0848E`, `--gold #E0B066`, `--denim #8FB4EA`, `--sage #24382C`, `--border #3A352B`.

### Category identity
| Category | Label | Icon (Lucide) | Colour |
|---|---|---|---|
| Want | "Want" | `gift` | cranberry |
| Need | "Need" | `home` | pine |
| Wear | "Wear" | `shirt` | gold |
| Read | "Read" | `book-open` | denim |

## 3. Typography
- **Headings:** Fraunces (Google Fonts), weights 600/700, optical size auto.
- **Body/UI:** Inter, weights 400/500/600.
- Fallbacks: `Georgia, serif` and `system-ui, sans-serif`. Self-host via `next/font`.
| Style | Size / line height | Font |
|---|---|---|
| Display (landing) | 36/42 mobile, 48/54 desktop | Fraunces 700 |
| H1 | 28/34 | Fraunces 600 |
| H2 | 22/28 | Fraunces 600 |
| H3 | 18/24 | Inter 600 |
| Body | 16/24 | Inter 400 |
| Small | 14/20 | Inter 400 |
| Button | 16/20 | Inter 600 |
Minimum text size 14 px. Line length max 70 characters.

## 4. Spacing and grid
- 4 px base unit; scale 4, 8, 12, 16, 24, 32, 48, 64.
- Mobile: 16 px side gutters, single column. Tablet (≥ 640 px): 24 px gutters. Desktop (≥ 1024 px): content max-width 960 px, centred; Circle home uses 2 columns (members left 60%, feed right 40%).
- Corner radius: 12 px cards and inputs, 999 px chips, 16 px bottom sheets.
- Shadow: one level only, `0 1px 2px rgba(34,32,28,.08), 0 4px 12px rgba(34,32,28,.06)`.

## 5. Components
- **Primary button:** Pine fill, white text, 48 px tall, radius 12, full width on mobile forms. Hover `--pine-hover`; disabled 40% opacity with `aria-disabled`.
- **Secondary button:** white fill, 1.5 px Pine border, Pine text.
- **Destructive button:** `--error` fill, white text; always behind a confirm dialog.
- **Text button/link:** Pine, underlined on hover and focus.
- **Inputs:** 48 px tall, white, 1 px `--border`, label above (never placeholder-only), error text below in `--error` with an alert icon, helper text in muted.
- **Focus ring:** 3 px `#2F5486` outline with 2 px offset on every interactive element (visible in both modes).
- **Cards:** white, radius 12, 16 px padding, shadow; tappable cards have chevron.
- **Item card:** title (Body 600), note (Small muted), link chips (host name + external-link icon), price right aligned. Bought state: `--sage` background, check icon, "Bought by {name} · {date}", title with no strikethrough (stays readable).
- **Category section header:** icon + label in category colour on `--surface-alt`, count badge.
- **Bottom navigation (mobile, inside a Circle):** 3 tabs — Circle, My list, Settings (Owner only; Members see 2). 56 px tall, icon + label.
- **Top bar:** page title left, account avatar (initials on Pine circle) right; back arrow on sub-pages.
- **Sheets/modals:** bottom sheet on mobile, centred 480 px modal on desktop; focus trapped; Esc closes.
- **Toasts:** bottom, 4 s, `role="status"`; Undo action where relevant.
- **Feed row:** 40 px initial avatar, sentence ("Thandi bought *Blue wool scarf* for Sam"), relative time.

## 6. Imagery and iconography
- Icons: **Lucide**, 24 px, 1.75 stroke, `currentColor`.
- No photography in v1. Empty states use a simple 120 px line illustration (gift box, open book, scarf) drawn in Pine and Gold on transparent; alt text empty (decorative).
- Decorative accent: a thin 4 px ribbon stripe in alternating Pine and Cranberry at the top of the landing and auth pages only.
- App icon: Pine rounded square with cream ribbon-circle mark, 512 and 192 px plus maskable.

## 7. Responsive behaviour
- Design mobile first at 360 px; tap targets ≥ 44×44 px with 8 px spacing.
- ≥ 640 px: forms centred 480 px wide; lists become 2-column grids for member cards.
- ≥ 1024 px: bottom nav becomes a left sidebar (240 px) inside Circle pages.
- Support landscape phones; no horizontal scroll at 320 px.
- Respect safe-area insets for bottom nav on iOS.

## 8. Accessibility targets
- WCAG 2.2 AA minimum; text contrast ≥ 4.5:1, UI components ≥ 3:1.
- Keyboard: logical tab order, skip-to-content link, visible focus ring.
- Screen readers: landmarks, labelled inputs, live region for purchase updates, buttons say what they do ("Mark Blue scarf as bought").
- Motion: transitions ≤ 200 ms; none under `prefers-reduced-motion`.
- Language set to `en`; dates written out ("2 Dec"), never only numeric.

## 9. Per-page consistency notes
- **Auth pages (P2–P6, P14):** centred card, ribbon stripe, one primary button, same error style.
- **P7:** card list, FAB-style "Create Circle" as a secondary button in top bar on desktop, full-width primary below list on mobile.
- **P9:** member cards identical in structure; feed always below members on mobile.
- **P10 vs P11:** identical item card layout and category section order (Want, Need, Wear, Read); P10 has edit controls, P11 has bought controls. P10 never shows bought UI.
- **P12 / P13:** table-like rows with destructive actions grouped at bottom in a "Danger zone" card with `--error` border.
- Order of categories is always Want, Need, Wear, Read.
