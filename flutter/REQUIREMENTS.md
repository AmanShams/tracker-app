# Tracker — Flutter Migration Requirements

Source app: `fixes` branch (React Native + Expo, `app/`, `components/`, `store/`).
Target: Flutter app in `flutter/`.

App name: **Expense tracker**.

Status: phase 1 (shell) and phase 2 (home) are built. See `PROGRESS.md`.

Data store: **SQLite** (`sqflite`, file `tracker.db`, WAL, indexes). Shared
preferences is kept only for the theme flag and for a one-time import of old
JSON.

## How to read this file

Every feature from the old app is in a table below. Each row has a flag:

| Flag | Meaning |
|---|---|
| **NOW** | Build in this migration. |
| **LATER** | Skip for now. Keep the data and the code hooks. Do not build the UI. |

No feature gets removed from this list. A **LATER** feature is only delayed.

## Rules (apply to every screen)

- R1. The UI must look the same as the old app: same colors, type sizes, letter spacing, radii, spacing, shadows.
- R2. Use the old theme tokens only. No new colors.
- R3. Light and dark theme both work, and the choice is saved.
- R4. Amounts use the currency symbol picked in Profile (default `Rs`), with thousands separators. Negative amounts are red. Every screen reads the same provider, so changing the currency updates Home, the detail sheet, the add-form success sheet and Stats.
- R5. Haptics on tab press, category select, and long press.
- R6. No UI jank: 60 fps on scroll and on any sheet open/close. See `MIGRATION_PLAN.md` §5.
- R7. Data written by the old app must load in the new app with the same JSON keys.
- R8. All data lives in SQLite. No JSON blob as the primary store.
- R9. No sound in this phase (see P3 and N9).

---

## 1. App shell

| ID | Feature | Flag | Details from `fixes` |
|---|---|---|---|
| G1 | Light/dark theme | **NOW** | 18 color tokens (`bg`, `surface`, `text`, `textSecondary`, `textTertiary`, `border`, `cardBorder`, `primary`, `separator`, `accent`, `green`, `red`, `navBg`, `navActive`, `navInactive`, `beltBg`, `beltInnerBg`, `beltBorder`). Mode is saved. |
| G2 | Typography | **NOW** | Inter 400/500/600/700. Scale: display 46/-2.2, headingLarge 20, headingMedium 15, bodyLarge 16, body 15, caption 9–12. Tight tracking. |
| G3 | Floating glass tab bar | **NOW** | 240×60 pill, radius 34, blur 20/30, hairline rim, 4 slots, active pill background, scale 0.88 on press, haptic. Plus a 58px round `+` button next to it. |
| G4 | Status bar + safe areas | **NOW** | Light content in dark mode. Insets on every screen. |
| G5 | Bottom sheets | **NOW** | Drag-to-close sheet, fit to content or a height ratio, dim overlay, radius and grab handle. |
| G6 | Action popup | **NOW** | Small sheet with icon, title, subtitle, Edit and Delete rows. |
| G7 | Confirm modal | **NOW** | Title, message, Cancel / Confirm (red). |
| G8 | Loading states | **NOW** | Balance skeleton bars, "Loading transactions…", "Loading more…". |
| G9 | Haptics | **NOW** | Selection on taps, medium impact on long press. |
| G10 | Fonts and icons | **NOW** | Inter files in the app. Icon set from `components/icons` and `AppIcon` (home, tag, chart, user, plus, check, filter, sun, moon, device). All 13 brand logos come from the same `@thesvg/react-native` package the old app used: openai, claude, notion, github, youtube, apple, netflix, aws, deepseek, figma, spotify, google, adobe. They are extracted to `flutter/assets/icons/brand-*.svg` by `tool/extract_brand_svgs.mjs`. |

## 2. Home tab

| ID | Feature | Flag | Details |
|---|---|---|---|
| H1 | Balance card | **NOW** | Left-aligned `Total Balance` label and amount (`Rs :`, big integer part, small decimals, red when negative). On the right of the same row, in the free space of the total, one small line chart with two smooth lines in the same box on a shared scale (green `In`, red `Out`), each line from the last 6 monthly totals, with a small `In` / `Out` legend under it. The small cards keep the bar charts. Skeleton while loading. |
| H2 | Balance breakdown, expandable | **NOW** | Tap card to expand (ease animation). Shows pending expense and income rows with per-row amounts and totals, a SCHEDULED section (income green with `+`, expense red with `-`), "All settled — no pending or scheduled transactions" empty text, and an "If settled" projected total. |
| H3 | Income / Expense cards (current month) | **NOW** | Two small cards. Each shows the **current calendar month** total for that type, not an all-time total: title (`Income` / `Expense`), month total with the currency symbol, a `Mon · ±N%` change against last month, and a **standing bar chart of the last 6 monthly totals** on the right side of the card (current month darkest). No smooth sparkline. Old label was the generic `Money In` / `Money Out`. |
| H4 | Filter pills | **NOW** | `All` / `Expense` / `Income`. Active pill has a filled glass background. |
| H5 | Category filter dropdown | **NOW** | Glass panel anchored under the filter icon. Lists all category names with icon and color. Tap toggles hidden (strike-through + dim). "Show all" resets. Icon shows active state. |
| H6 | Transaction list | **NOW** | Grouped by date with a date header. Each row: category icon, name, category name, time, amount, pending/scheduled dot, cancelled badge, running balance. |
| H7 | Paging | **NOW** | 30 rows first. Load 30 more near the bottom, with a 320 ms guard. |
| H8 | Collapsing header | **NOW** | Scroll past 50 px: compact pinned header (total + filters) fades in. Back below 12 px: it fades out. |
| H9 | Long press transaction | **NOW** | Medium haptic, then Action popup: Edit (opens form) or Delete. |
| H10 | Empty state | **NOW** | No transactions → clean empty list, no broken layout. |

## 3. Add / edit transaction

| ID | Feature | Flag | Details |
|---|---|---|---|
| T1 | Bottom sheet form | **NOW** | Opens over the tabs. Edit mode opens with the same sheet. |
| T2 | Type pills | **NOW** | Expense / Income. Active pill is amber. Type sets the amount color. |
| T3 | Amount display | **NOW** | Large number, blinking cursor, `$` prefix in the old build (keep or change — decision needed), shrink to 40 pt over 9 chars. |
| T4 | Keypad | **NOW** | 1–9, `00`, `0`, `.`, backspace, tall check button. Haptic + wobble on key press. Submit is disabled until the amount is valid. |
| T5 | Title field | **NOW** | Auto-fills with the selected category name until the user types. Max 60. |
| T6 | Pending toggle | **NOW** | Amber pill. Sets `status = pending` instead of `completed`. |
| T7 | Category strip | **NOW** | Horizontal bubbles ranked by use count. Color glow behind the icon. Active bubble has a 2 px amber border. |
| T8 | Description field | **NOW** | Optional notes, max 120. |
| T9 | Save flow | **NOW** | Save → the tall check key turns green and its check pops, then the sheet closes. No success sheet. (Sound is **LATER**.) |
| T10 | Edit mode | **NOW** | Prefills all fields from the transaction, keeps the original `createdAt`. |
| T11 | Natural language parse | **NOW** | `parseExpenseInput("Lunch 500")` → name + amount. Needed by the notification reply. Build the function now, the UI link is **LATER**. |

## 4. Transaction detail

| ID | Feature | Flag | Details |
|---|---|---|---|
| D1 | Detail sheet | **NOW** | Opens from a row tap. Height fits the content. |
| D2 | Status pill | **NOW** | Completed (green), Pending (amber), Scheduled (blue), Cancelled (grey). Tap on Pending/Scheduled → completed, with sound. |
| D3 | Edit button | **NOW** | Opens the form with this transaction. |
| D4 | Hero block | **NOW** | 86 px category icon circle, name, category name. |
| D5 | Info rows | **NOW** | Amount (signed, colored), Date (with time, and "in N days" for scheduled), Type, Notes. |
| D6 | Category and wallet rows | **NOW** | Pills with icon, color dot, name. |
| D7 | Missing state | **NOW** | Deleted transaction → "Transaction not found. It may have been deleted." |

## 5. Categories tab

| ID | Feature | Flag | Details |
|---|---|---|---|
| C1 | Grid | **NOW** | 3 columns, 8 px gap, 16 px side padding. |
| C2 | Type tabs | **NOW** | Expense / Income. |
| C3 | Category card | **NOW** | Icon, name, transaction count. Brand icons sort after normal icons. The tile background is a diagonal gradient of the category color (pale tint → deeper tint), same idea as the SubGrid reference. |
| C4 | Header action | **NOW** | `+` glass button → create category. |
| C5 | Long press card | **NOW** | Haptic, then popup with Edit / Delete. |
| C6 | Empty state | **NOW** | "No categories yet". |
| C7 | Seed categories | **NOW** | All 34 default categories with the same IDs, names, icons, colors and sort order, copied from `store/categoryStore.tsx`: Salary, Freelance, Transport, Rent, Monthly Hygiene, Charity, Food & Dining, Grocery, Shopping, iCloud, Google One, Notion, Adobe, SaaS, and the rest. |

## 6. Create / edit category

| ID | Feature | Flag | Details |
|---|---|---|---|
| CC1 | Name field | **NOW** | "Category name here". |
| CC2 | Type | **NOW** | Income / expense. |
| CC3 | Icon picker | **NOW** | Grid of icons plus brand icons. |
| CC4 | Color picker | **NOW** | 16 preset colors, each shown as a diagonal gradient swatch (pale → full color). |
| CC5 | Save | **NOW** | Create or update. System categories cannot be archived. Deleting a category keeps old transactions (category snapshot). |

## 7. Profile tab

| ID | Feature | Flag | Details |
|---|---|---|---|
| P1 | Profile card | **NOW** | Avatar with initials, name, currency pill and "Premium Plan" pill (static). The currency pill opens the same glass dropdown as the other filters and lists 60+ currencies (code + symbol). |
| P2 | Settings rows | **NOW** | Icon box, title, chevron or toggle. |
| P3 | Sound Effects toggle | **LATER** | Flagged non-important by the owner. Row hidden for now. |
| P4 | Reminders row | **LATER** | Route exists, screen is not built. Show the row, disabled or "coming soon". |
| P5 | Import JSON row | **NOW** | Opens import screen. |
| P6 | Export JSON row | **NOW** | Opens export screen. |
| P7 | Theme buttons | **NOW** | Sun / moon buttons, active has accent border. |
| P8 | Footer | **NOW** | "Sign Out" (no auth, no-op) and version text. |

## 8. Data import / export

| ID | Feature | Flag | Details |
|---|---|---|---|
| E1 | Export shape | **NOW** | Array of 18 fields: `name, amount, type, status, currency, walletId, categoryId, categoryName, categoryIcon, categoryColor, personId, originalTxId, date, time, scheduledDate, executedAt, clearedDate, notes, tags`. Pretty printed with 2 spaces. |
| E2 | Copy | **NOW** | Copy the JSON to the clipboard, then a "Copied" state for 1.6 s. |
| E3 | Share | **NOW** | System share sheet with the JSON text. |
| E4 | Empty guard | **NOW** | "Nothing to export". |
| E5 | Import | **NOW** | Paste JSON array. Validate: root is an array, every item has a string `name` and a number `amount`. Fill defaults (`currency INR`, `status completed`, category `Imported`). Import into the default wallet. Error text under the field. |
| E6 | Import success | **NOW** | Alert with the count, then back. |

## 9. Stats tab

| ID | Feature | Flag | Details |
|---|---|---|---|
| S1 | Screen + header | **NOW** | Header is the same as the Categories tab (`MainHeader`, 28 pt title). On the right, a glass pill shows the current range and a chevron; it opens the range dropdown. No Income/Expense total tiles. |
| S2 | Range selector | **NOW** | Glass dropdown under the header button, same panel as the Home category filter. Rows: This month / Last 3 months / This year / All time, check mark on the active one. |
| S3 | Cash flow chart | **LATER** | Bicolor area chart, running balance, "Start" point, net badge, tap tooltip. |
| S4 | Pinch zoom + slider | **LATER** | Zoom 0.5–3×, pinch gesture, minimum 8 px per point. |
| S5 | Income and expense treemaps | **NOW** | Replaces the pie charts. One SubGrid-style squarified treemap per type (Expense, then Income), full width with no card and no side padding, biggest category top-left. Each tile is tinted with the category gradient and shows its icon, name, percentage and short amount. No transaction list under the grid. |
| S6 | Category tooltip | **LATER** | Tap a pie slice → card with category, count, total, and the transaction list. |
| S7 | Financial activity heatmap | **LATER** | GitHub style, 1-year grid, weekday rows, month labels, auto-scroll to today. |
| S8 | Category filter | **LATER** | Same dropdown as the home screen. |

## 10. Reminders

| ID | Feature | Flag | Details |
|---|---|---|---|
| R1 | Reminders screen | **LATER** | 4 generic cards in a 2×2 grid: title, time, day dots, toggle. |
| R2 | Summary bars | **LATER** | Weekly and Monthly summary rows with a toggle. |
| R3 | Edit reminder | **LATER** | Hour and minute inputs, linked category (optional), frequency daily/weekly/monthly, day chips, date of month, recurring switch, Save. |
| R4 | Default reminders | **LATER** | 4 generic slots + 2 summary reminders, same IDs and defaults. |
| R5 | Scheduling | **LATER** | Re-sync all notifications when a reminder changes. |

## 11. Notifications

| ID | Feature | Flag | Details |
|---|---|---|---|
| N1 | Permission request | **LATER** | Ask on first use. |
| N2 | Channels | **LATER** | Two high-importance channels (recurring, summary). |
| N3 | Scheduled transaction reminder | **LATER** | Fire at the reminder time, with title/body from the transaction. |
| N4 | Weekly summary | **LATER** | Weekly totals notification. |
| N5 | Monthly summary | **LATER** | Monthly totals notification. |
| N6 | Reply action → new expense | **LATER** | Typed reply from the notification creates an expense via `parseExpenseInput`. |
| N7 | Tap action | **LATER** | Opens the app. |
| N8 | Cancel + re-sync | **LATER** | Cancel all, then schedule again from the reminder list. |
| N9 | Sounds | **LATER** | `trx.mp3` and `spent.mp3` are copied into `assets/audio/` but playback is off. Non-important. |

## 12. Data model — keep all of it

| ID | Model | Flag | Notes |
|---|---|---|---|
| M1 | Transaction | **NOW** | 4 statuses, category snapshot fields, `walletId`, `personId`, `originalTxId`, `scheduledDate`, `executedAt`, `clearedDate`, `isManual`, timestamps. |
| M2 | Category | **NOW** | `parentId`, `isSystem`, `isArchived`, `sortOrder`, `createdAt` as `"Mon D, 'YY"`. |
| M3 | Wallet | **LATER (UI)** | Model + default wallet are needed **NOW** (the form and detail use it). Wallet management screens are **LATER**. |
| M4 | Person | **LATER** | Model only. No screens in the old app. |
| M5 | Loan | **LATER** | Model only. No screens. |
| M6 | Recurring template | **LATER** | Model only. No screens. |
| M7 | Reservation | **LATER** | Model only. No screens. |
| M8 | Reminder | **LATER** | Model only. |
| M9 | JSON keys + SQLite | **NOW** | SQLite is the store. The old keys (`transactions_data`, `categories_data`, `wallets_data`, `loans_data`, `persons_data`, `recurring_templates_data`, `reservations_data`, `reminders_data_v2`) stay for import and export only. |
| M10 | Schema migration | **NOW** | Version key, version 1 → 2 upgrade, backups (`1_transactions`, `1_categories`, `1_reminders`, `1_balance`), remove old `budgets_data`, `savings_data`, `balance_data`. |
| M11 | Balances | **NOW** | Recalculate wallet balances from completed transactions. `totalBalance`, `pendingExpenses`, `pendingIncome`, `upcomingAmount`. |
| M12 | Chart cache | **LATER** | `chart_cache_data`. Not needed until the stats screen. |

## 13. Not in scope

| ID | Feature | Flag | Why |
|---|---|---|---|
| X1 | Web build | **LATER** | Old app runs on web. Flutter target is Android and iOS first. |
| X2 | Profile simulation dashboard (web only) | **LATER** | Debug tool for notifications. |
| X3 | Sign Out | **LATER** | Button exists, no auth behind it. |

---

## Definition of done (per screen)

1. Pixel parity with the old screen (same tokens, spacing, type).
2. Both themes look correct.
3. No rebuild of the whole screen on one value change.
4. Data survives an app restart.
5. Long press, tap, sheet drag and back button all work.
6. `flutter analyze` shows no warnings for the new code.

## Open decisions

1. Amount prefix: old build shows `$` in the form and `Rs` everywhere else. Pick one.
2. Start screen order: Home → Add form → Categories → Profile → Export/Import, then LATER items.
3. Old JSON compatibility: keep it (recommended, it is R7).
