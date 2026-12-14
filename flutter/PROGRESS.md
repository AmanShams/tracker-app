# Progress — Flutter migration

Branch: `flutter`. Source of truth for features: `REQUIREMENTS.md`.
Plan and rules: `MIGRATION_PLAN.md`.

Last update: phases 1-5 are up: shell, home, add/edit form, detail sheet,
categories, profile with JSON export/import.
App name: **Expense tracker** (Android label, iOS display name, `MaterialApp.title`,
Dart package `expense_tracker`).
App id: **`com.aman.expensetracker`** (Android `applicationId` and namespace, iOS
bundle id). The old React Native app uses `com.aman.tracker`, so both apps
install side by side and the old data is not touched.

## Run it

```bash
cd flutter
flutter pub get
flutter run --dart-define=DEMO_DATA=true
```

`DEMO_DATA=true` fills an empty database with 12 sample transactions. It never
writes them to disk. Without the flag, the app shows the real (empty) data.

## Checks that passed

| Check | Result |
|---|---|
| `flutter analyze` | 0 errors, 0 warnings (8 info lints remain) |
| `flutter build bundle --dart-define=DEMO_DATA=true` | builds; assets and 4 Inter fonts are in the bundle (re-checked after the form module) |
| `flutter pub get` | ok |
| `flutter build apk --release --dart-define=DEMO_DATA=true` | builds: `build/app/outputs/flutter-apk/app-release.apk`, 51 MB (first run downloaded Android SDK Platform 35) |
| Run on a phone | **not done** — no device/emulator here |

So: the code compiles and bundles, but I have not seen the screen. The UI is
unverified. Pixel parity, scroll smoothness and the glass blur must be checked
on your phone.

## What is built

### Data layer (SQLite)

- `lib/core/db/app_database.dart` — SQLite file `tracker.db`, WAL mode, schema v1.
  Tables: `transactions`, `categories`, `wallets`, `meta`. Indexes on date,
  status, category, wallet. Old JSON keys are kept in the model layer.
- `lib/data/daos.dart` — `TransactionDao`, `CategoryDao`, `WalletDao`, plus
  `LegacyImporter` (imports old shared_preferences JSON once, seeds the 34
  default categories on a fresh install).
- `lib/models/` — `Transaction`, `Category`, `Wallet` with tolerant `fromJson`
  and the same `toJson` keys as the old app.
- `lib/data/seed_categories.dart` — generated from `store/categoryStore.tsx`
  by `flutter/tool/gen_seed_categories.mjs`. Do not edit by hand.
- `lib/data/demo_transactions.dart` — sample rows for UI checks only.

### State

- `lib/state/providers.dart` — Riverpod: `databaseProvider`, `themeModeProvider`,
  `transactionsProvider`, `categoriesProvider`, `walletsProvider`,
  `balanceSummaryProvider`. Balance math matches `transactionStore.ts`
  (only completed rows count; pending income/expense tracked separately).
- `lib/features/home/home_state.dart` — `homeFilterProvider`, `homeRowsProvider`
  (flat row list), `moneyStatsProvider`, `runningBalanceProvider`,
  `homeCategoryNamesProvider` / `homeCategoryMetaProvider`.

### Shell

- `lib/routing/app_router.dart` — `StatefulShellRoute.indexedStack`, 4 branches,
  custom shell with the tab bar in a `Stack` (content goes under the bar).
- `lib/widgets/glass_tab_bar.dart` — 240×60 pill, radius 34, blur, rim,
  4×56 px slots, 58 px add button.
- `lib/widgets/app_icon.dart` — exact port of the old SVG paths (home, tag,
  chart, user, plus, filter, check, close, sun, moon, device), same viewBox 16 and
  stroke math. Brand logos: 13 SVGs in `assets/icons/brand-*.svg`, extracted from
  `node_modules/@thesvg/react-native` with `tool/extract_brand_svgs.mjs`.
  `CategoryIcon` tints the mono ones with the category color.
- Placeholders for Categories, Stats, Profile, and the add sheet.

### Add / edit transaction

- `lib/features/add_tx/add_tx_sheet.dart` — one sheet for create and edit:
  expense/income pills, big amount with blinking cursor and `1,234.56` grouping,
  title field with category-name hint, Pending switch, ranked category strip
  with glow, description field, 4-column keypad (`1-9`, `00`, `0`, `.`,
  backspace, tall check), and the success sheet
  (`Transaction added/updated` → amount → category · status → Done).
  Write path: `transactions.add` / `replaceTx` (SQLite). Edit keeps `createdAt`.
- Opens from the tab bar `+` and from long-press → Edit on a row.
- `lib/widgets/animated_wobble.dart`, `category_glow.dart`, `lib/core/utils/ids.dart`.
- Sound is **off** (LATER). The success haptic remains.

### Transaction detail sheet

- `lib/features/tx_detail/tx_detail_sheet.dart` — port of `app/transaction.tsx`:
  status pill (colour per status, chevron and tap-to-complete for pending or
  scheduled), Edit pill, 86 px category circle, title, amount / date / type /
  notes rows, then the Category and Wallet pills. Opens on a row tap.
- Date helpers `formatDisplayDate`, `daysUntil` added to `core/format/dates.dart`.

### Categories

- `lib/features/categories/categories_screen.dart` — pinned header with the
  `+` button, shared `TypeFilter`, 3-column grid of square cards, long-press
  menu (Edit / Delete), empty state.
- `lib/features/categories/category_form.dart` — Create / Edit Category page:
  type pills, name field, 28-icon picker, 9 preset colours, save button.
  Saves through `categoriesProvider.add` / `replaceCategory` (createdAt kept).
- Reusable widgets: `lib/widgets/type_filter.dart`, `lib/widgets/category_card.dart`.

### Profile and data transfer

- `lib/features/profile/profile_screen.dart` — avatar block plus the two data
  rows. Reminders and sound are not shown (LATER).
- **Export:** bottom sheet with selectable JSON, `Copy` and `Share`
  (share_plus). Format matches the old `app/export-json.tsx` keys.
- **Import:** bottom sheet with a paste box, `Paste` and `Import`. Reads the old
  app's JSON list, creates missing categories by name and type, points every
  row at the default wallet, then inserts in one batch
  (`lib/data/json_transfer.dart`).
- Migration path from the old app: old app → Profile → Export JSON → copy →
  new app → Profile → Import JSON → Paste → Import.

### Home screen

- `lib/features/home/home_screen.dart` — `CustomScrollView` + `SliverList.builder`,
  collapse-to-pinned header at 50 px / 12 px, animated on its own
  `AnimationController` (no `setState` per frame).
- `balance_card.dart` — total with integer/decimal split, red when negative,
  skeleton while loading, pending + scheduled chips, expandable breakdown
  (pending/scheduled lists, totals, "All settled", "If settled"), Income /
  Expense cards that show the current calendar month total, a `Mon · ±N%`
  change against last month, and the tapered sparkline.
- `filter_row.dart` — All / Expense / Income pills and the glass category
  dropdown (218 wide, radius 26, strike-through for hidden, "Show all").
- `transaction_row.dart` — icon box, title, category · time, running balance,
  signed amount, cancelled dim + badge, pending complete circle, scheduled
  clock, long-press action popup (Edit placeholder, Delete works).
- Theme: `lib/core/theme/tokens.dart` (all 18 tokens), `typography.dart`
  (full scale), `app_theme.dart`. Fonts are bundled Inter 400/500/600/700.

## Build fix (2026-12-13)

The release build failed for two reasons:

1. **Corrupt Gradle cache.**
   `C:\Users\aman\.gradle\caches\journal-1\file-access.bin` reported
   `CorruptedCacheException` and blocked every build.
   Fix:
   ```bash
   # stop only Gradle daemons (safe):
   powershell.exe -NoProfile -ExecutionPolicy Bypass -File tool/stop_gradle_daemons.ps1
   rm -rf ~/.gradle/caches/journal-1
   ```
   If it still fails, delete the whole `~/.gradle/caches` folder. Gradle
   downloads the files again (a few minutes).

2. **`awesome_notifications` 1.0.0 does not build with Flutter 3.47.**
   Its `android/build.gradle.kts` casts the source set to
   `AndroidLibrarySourceSet`, which the AGP bundled with Flutter 3.47 does not
   provide. The error was:
   `DefaultAndroidSourceSet_Decorated cannot be cast to AndroidLibrarySourceSet`.

   Action: removed `awesome_notifications`, `awesome_notifications_schedules`
   and `flutter_timezone` from `pubspec.yaml`. Notifications are **LATER**, so
   nothing in the current UI needs them. When that phase starts, pick a version
   that builds with the project's AGP (or raise AGP), test a release build,
   then add the manifest receivers back.

Result: `flutter build apk --release --dart-define=DEMO_DATA=true` finished with
exit 0 (51 MB APK). The first build also installed Android SDK Platform 35,
which a dependency asks for. A harmless warning says Cupertino icon fonts are
missing; the app uses Material icons, so it does not matter.

## Known gaps (fix in the next steps)

1. **Category glyphs are approximations.** The old app used theSVG "glass"
   icons and 13 brand logos. Now they map to Material icons in
   `lib/widgets/category_icon.dart`. Layout and colors are right, the glyphs
   are not exact. Port the SVGs as assets and swap the widget.
2. **No paging.** The old list loaded 30 rows at a time. `SliverList` is lazy,
   so there is no jank; if a huge list appears, add paging back.
3. **No sound.** Flagged LATER by request. `assets/audio/*.mp3` are bundled but
   unused, and Profile has no toggle yet.
4. ~~Detail sheet is a stub.~~ Done: `tx_detail_sheet.dart`.
5. **Notification packages are removed** (build blocker). Re-add in the LATER
   phase with a compatible version.
6. **Form amount prefix is `$`.** Parity with the old form. Decide `Rs` before release.
6. Database tables exist only for transactions, categories, wallets. Loans,
   persons, recurring templates, reservations, reminders stay LATER.
7. Theme is stored in `flutter_theme_mode`. The old zustand key
   (`theme-storage-vfinal-5`) is not parsed yet; default is light.
8. `LegacyImporter` can read old JSON only where the old app wrote to
   shared_preferences (iOS/web/dev). On Android, the old data lives in
   AsyncStorage and needs the JSON export/import path (not built yet).
9. Info lints: `unnecessary_underscores` in a few builders.

## Next steps (in order)

1. Real device test of install, add, edit, detail, categories, import.
2. Theme switch (dark/light) in Profile — the theme already follows the system.
3. Decide the `$` vs `Rs` prefix in the form.
3. Profile + export/import JSON (files and clipboard).
4. Then the LATER block: stats, reminders, notifications, wallet management.

## Build commands

```bash
flutter run --dart-define=DEMO_DATA=true
flutter build apk --release --dart-define=DEMO_DATA=true   # build/app/outputs/flutter-apk/app-release.apk
```

Disk note: the release build needs a few GB free. On 2026-12-13 the drive was
full and file writes failed; the build output folder was deleted to recover.

## Rules for the next agent

- Do not invent colors. Use `ZenTheme.light/dark`. All 18 tokens are final.
- Do not rename storage keys or JSON keys (`lib/core/storage/keys.dart`).
- Watch one provider per widget. Avoid `ref.watch(transactionsProvider)` in big
  screens; use the derived providers in `home_state.dart`.
- One `BackdropFilter` per screen maximum, never inside a scrolling list.
- `flutter analyze` must stay at 0 errors and 0 warnings.
- Test on a real Android phone for scroll and blur. Do not trust the emulator
  for frame timing.
- Check `REQUIREMENTS.md` flags before you build anything: Stats, Reminders,
  Notifications, Sound, Loans, Persons, Recurring, Reservations = LATER.

## Open decisions

1. Form amount prefix: old form showed `$`, everything else shows `Rs`.
2. Keep ISO dates (`2026-12-13`) for new rows, or switch to `"Dec 13, '26"`?
   The reader handles both.
3. Start release builds only after phase 3; the APK size and splash are unset.
