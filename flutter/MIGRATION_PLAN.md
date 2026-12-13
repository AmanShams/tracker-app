# Tracker — Flutter Migration Plan

Branch: `flutter`. Old code: `fixes` branch, folder `app/`, `components/`, `store/`.
Feature list and flags: `REQUIREMENTS.md` in this folder.

This file holds the build order, the package map, and the parity and performance rules. Read it before you write code.

---

## 1. Packages (installed or installing)

| Package | Job | Replaces |
|---|---|---|
| `flutter_riverpod` | State, one provider per store, `select()` for narrow rebuilds | zustand + React context |
| `go_router` | Routes, sheet routes, deep links | expo-router |
| `shared_preferences` | JSON strings under the same keys | AsyncStorage |
| `intl` | Dates, `Rs` number format | dayjs |
| `google_fonts` | Inter 400/500/600/700 | @expo-google-fonts/inter |
| `fl_chart` | Pie chart (LATER: stats screen only) | react-native-gifted-charts |
| `flutter_svg` | Brand icons and custom SVG | react-native-svg + @thesvg |
| `audioplayers` | `trx.mp3`, `spent.mp3` | expo-av |
| `awesome_notifications` + `awesome_notifications_schedules` | Reminders, summaries, typed reply (LATER). **Removed for now:** version 1.0.0 breaks the release build with Flutter 3.47 (AGP mismatch). Re-add a compatible version in the LATER phase. | @notifee/react-native |
| `flutter_timezone` | Correct time zone for schedules (LATER) | — |
| `path_provider`, `file_picker`, `share_plus` | Export and import files | expo-file-system, document picker |

Built into Flutter, no package: haptics (`HapticFeedback`), clipboard (`Clipboard`), date and time pickers, gradients, glass blur (`BackdropFilter`), animations, gestures, share of a text string.

If a package above is missing after the install, run:

```bash
cd flutter
flutter pub add flutter_riverpod go_router shared_preferences intl \
  google_fonts fl_chart flutter_svg audioplayers \
  awesome_notifications awesome_notifications_schedules flutter_timezone \
  path_provider file_picker share_plus
flutter pub get
```

Assets to copy:

```bash
mkdir -p assets/audio assets/images assets/icons
cp ../assets/trx.mp3 ../assets/spent.mp3 assets/audio/
cp ../assets/logo.png assets/images/
```

`pubspec.yaml` → under `flutter:` add:

```yaml
uses-material-design: true
assets:
  - assets/audio/
  - assets/images/
  - assets/icons/
```

---

## 2. Folder layout

```
flutter/lib/
  main.dart                       ProviderScope, storage init, notification init (LATER)
  app.dart                        MaterialApp.router, themes, router
  core/
    theme/tokens.dart             18 color tokens, light + dark maps
    theme/typography.dart         TextTheme built from the old scale
    theme/app_theme.dart          ThemeData for both modes
    format/money.dart             "Rs", Indian grouping, signed colors
    format/dates.dart             "MMM D, YYYY" in and out
    storage/keys.dart             the 9 storage keys + backup prefix
    storage/json_store.dart       read/write/remove JSON through SharedPreferences
    storage/migration.dart        schema version 1 → 2, backups
    utils/ids.dart                generateId (same format)
    utils/parse_expense_input.dart
  models/                         transaction, category, wallet, person, loan,
                                  recurring_template, reservation, reminder
  data/
    seed_categories.dart          34 defaults
    transaction_repository.dart
    category_repository.dart
    wallet_repository.dart
    (later: loan, person, recurring, reservation, reminder repositories)
  services/
    sound_service.dart
    haptics.dart
    notification_service.dart     LATER — empty stub is fine
    json_export_service.dart
  routing/app_router.dart
  features/
    home/        home_screen.dart, balance_card.dart, money_cards.dart,
                 filter_row.dart, category_filter_dropdown.dart,
                 transaction_list.dart, transaction_item.dart
    add_tx/      add_tx_sheet.dart, keypad.dart, category_strip.dart,
                 success_sheet.dart
    detail/      transaction_detail_sheet.dart
    categories/  categories_screen.dart, category_card.dart, type_filter.dart
    category_edit/ create_category_screen.dart, icon_picker.dart, color_picker.dart
    profile/     profile_screen.dart, settings_row.dart, toggle_switch.dart
    export/      export_screen.dart
    import/      import_screen.dart
    stats/       stats_screen.dart                    PLACEHOLDER
    reminders/   reminders_screen.dart                PLACEHOLDER
    reminders/   edit_reminder_screen.dart            PLACEHOLDER
  widgets/
    glass_tab_bar.dart  bottom_sheet.dart  action_popup.dart  confirm_modal.dart
    main_header.dart  glass_icon_button.dart  category_icon.dart
    animated_scale.dart  animated_wobble.dart  form_header.dart
```

Rule: one file per widget that is used twice. Files stay under about 400 lines. `home_screen.dart` must not grow to the old 1126 lines.

---

## 3. Build order

| Phase | Work | Result |
|---|---|---|
| 0 | Scaffold, packages, assets, Android ids and permissions, `flutter analyze` clean | Empty app runs |
| 1 | `core/theme` + `core/format` + `widgets` primitives | A theme demo page matches the old tokens |
| 2 | Models, JSON store, repositories, seed categories, migration | Data loads from files written by the old app |
| 3 | Router + glass tab bar + FAB + themes | 4 empty tabs, correct bar |
| 4 | Home: balance card, breakdown, money cards, filters, list, paging, long press | Home matches the old screen |
| 5 | Add/edit sheet: keypad, category strip, pending, notes, success | Can add and edit transactions |
| 6 | Detail sheet: status pill, rows, edit | Can open and settle a transaction |
| 7 | Categories grid + popup + create/edit category | Categories work |
| 8 | Profile + export + import | Full data round trip |
| 9 | LATER: stats, reminders, notifications, wallet management | Delayed |

Do not start phase N+1 before phase N passes its checks.

---

## 4. Data rules

1. Keep every JSON key. Read the old app with the same field names.
2. Dates stay strings in the same formats: `YYYY-MM-DD` and `"Apr 19, '26"`. The format module converts both.
3. Category snapshots stay denormalized on each transaction (`categoryName`, `categoryIcon`, `categoryColor`). Do not join on read.
4. Wallet balance = sum of completed transactions for that wallet. Recalc on load, not per row.
5. `chart_cache_data` is not needed until the stats screen. Ignore it now.
6. Backups: before a schema upgrade, copy each key to `backup_1_*`.

---

## 5. Performance rules (the reason for the rewrite)

| Problem in the old app | Fix in Flutter |
|---|---|
| A zustand/context change rebuilds the whole screen | Each widget watches one provider field: `ref.watch(totalBalanceProvider)`. Use `select` for lists and objects. |
| All list rows mount at once (`ScrollView` + `.map`) | `ListView.builder` with `itemExtent` when rows have a fixed height |
| 19 `BlurView` layers slow down scrolling on Android | One `BackdropFilter` on the tab bar, one per open sheet. Static translucent color everywhere else. Never a blur inside a scrolling list. |
| Scroll handler runs JS work on every frame | Scroll-linked effects use `AnimationController` + `AnimatedBuilder`. No `setState` on scroll. |
| Tabs lose state and re-render | `StatefulShellRoute` from `go_router` + `IndexedStack` keeps each tab alive |
| Animations on the whole card | `AnimatedScale` / `AnimationController` on the smallest widget that moves |
| Text and icons rebuild on every parent build | `const` constructors, no inline closures in item builders, keys on list items |
| Charts on every frame | Charts are LATER. When built, precompute points in a repository, not in `build()`. |

Fast-typing rules that matter here:

- 60 fps target. Test with DevTools → Performance overlay on a mid-range Android phone, not an emulator.
- No `Opacity` widget in a list row. Use color with alpha.
- No `MediaQuery.of(context)` inside list items when `MediaQuery.sizeOf` is enough.
- Sound: preload both MP3s once. Do not create a player on each save.

---

## 6. Visual parity checklist (run for each screen)

- Colors match the tokens in dark and light.
- Type: same size, weight, letter spacing, line height.
- Radii: 34 tab bar, 18 group cards, 16 pills, 14 cards, 999 pills, 12 icon boxes.
- Paddings: 14–20 horizontal, 8 gaps in grids, 110 bottom scroll inset for the tab bar.
- Sheet height and drag behavior match.
- Haptics fire on the same actions.
- Number formatting identical: `Rs 1,23,456`, `+Rs` / `−Rs`, red for negative.
- Empty, loading and error states exist.

---

## 7. Android setup

`flutter/android/app/build.gradle.kts`:

- `minSdk = 24`, `compileSdk = 36`, `targetSdk = 36`
- `applicationId = "com.aman.tracker"`, namespace `com.aman.tracker`

`AndroidManifest.xml`:

- `POST_NOTIFICATIONS`, `SCHEDULE_EXACT_ALARM`, `USE_EXACT_ALARM`, `RECEIVE_BOOT_COMPLETED`
- The `awesome_notifications` receivers can wait until the LATER phase. Add the permissions now, so a later build does not need a manifest merge debug session.

Icon and splash: use `assets/images/logo.png`. Dark splash background `#000000`, light `#FFFFFF`.

---

## 8. Checks

```bash
cd flutter
flutter analyze
flutter run --release    # on a real phone for scroll and blur checks
```

Definition of done is in `REQUIREMENTS.md`. A screen is done only when its parity checklist passes and the performance overlay stays at 60 fps while scrolling.
