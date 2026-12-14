import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:share_plus/share_plus.dart';

import '../../core/theme/tokens.dart';
import '../../core/theme/typography.dart';
import '../../data/json_transfer.dart';
import '../../models/transaction.dart';
import '../../state/providers.dart';
import '../../widgets/app_icon.dart';
import '../../widgets/glass_menu.dart';
import '../../widgets/main_header.dart';
import '../../widgets/zen_bottom_sheet.dart';

// ─── Export ──────────────────────────────────────────────────────────────

Future<void> showExportSheet(BuildContext context) {
  return ZenBottomSheet.show(
    context,
    heightRatio: 0.62,
    child: const _ExportSheet(),
  );
}

// ─── Import ──────────────────────────────────────────────────────────────

Future<void> showImportSheet(BuildContext context) {
  return ZenBottomSheet.show(
    context,
    heightRatio: 0.66,
    child: const _ImportSheet(),
  );
}

/// Port of `app/(tabs)/profile.tsx`. Shows the data transfer rows now;
/// reminders and sound are LATER in REQUIREMENTS.md, so they are not shown.
class ProfileScreen extends ConsumerWidget {
  const ProfileScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final colors = isDark ? ZenTheme.dark : ZenTheme.light;
    final selectedCurrency = ref.watch(currencyCodeProvider);

    return Container(
      color: colors.bg,
      child: ListView(
        padding: const EdgeInsets.fromLTRB(16, 0, 16, 120),
        children: [
          const MainHeader(),
          Text(
            'Profile',
            style: ZType.headingLarge.copyWith(
              fontSize: 28,
              height: 34 / 28,
              color: colors.text,
            ),
          ),
          const SizedBox(height: 18),
          Row(
            crossAxisAlignment: CrossAxisAlignment.center,
            children: [
              Container(
                width: 64,
                height: 64,
                padding: const EdgeInsets.all(4),
                decoration: BoxDecoration(
                  color: colors.surface,
                  borderRadius: BorderRadius.circular(22),
                  border: Border.all(
                    color: isDark
                        ? const Color(0xFF1C1C1E)
                        : const Color(0xFFF8F8F8),
                  ),
                ),
                child: Container(
                  alignment: Alignment.center,
                  decoration: BoxDecoration(
                    color: colors.accent.withValues(alpha: 0.12),
                    borderRadius: BorderRadius.circular(18),
                  ),
                  child: Text(
                    'AD',
                    style: ZType.headingMedium.copyWith(
                      fontSize: 17,
                      color: colors.accent,
                    ),
                  ),
                ),
              ),
              const SizedBox(width: 14),
              Expanded(
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Aman Shams',
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: ZType.headingMedium.copyWith(
                        fontSize: 18,
                        letterSpacing: -0.6,
                        color: colors.text,
                      ),
                    ),
                    const SizedBox(height: 8),
                    Row(
                      children: [
                        _CurrencyPill(
                          currency: selectedCurrency,
                          colors: colors,
                          isDark: isDark,
                        ),
                        const SizedBox(width: 8),
                        Container(
                          height: 26,
                          padding: const EdgeInsets.symmetric(horizontal: 10),
                          alignment: Alignment.center,
                          decoration: BoxDecoration(
                            color: colors.accent.withValues(alpha: 0.10),
                            borderRadius: BorderRadius.circular(100),
                          ),
                          child: Text(
                            'Premium Plan',
                            style: ZType.caption.copyWith(
                              fontSize: 11,
                              fontWeight: FontWeight.w600,
                              letterSpacing: -0.1,
                              color: colors.accent,
                            ),
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
            ],
          ),
          const SizedBox(height: 22),
          Text(
            'Appearance',
            style: ZType.bodySmall.copyWith(
              fontWeight: FontWeight.w500,
              color: colors.textSecondary,
            ),
          ),
          const SizedBox(height: 8),
          _AppearanceCard(colors: colors, isDark: isDark),
          const SizedBox(height: 18),
          Container(
            decoration: BoxDecoration(
              color: colors.surface,
              borderRadius: BorderRadius.circular(18),
            ),
            child: Column(
              children: [
                _MenuRow(
                  icon: Icons.download_outlined,
                  title: 'Import Transactions (JSON)',
                  colors: colors,
                  isDark: isDark,
                  onTap: () => showImportSheet(context),
                ),
                Container(
                  height: 0.5,
                  margin: const EdgeInsets.only(left: 58),
                  color: colors.separator,
                ),
                _MenuRow(
                  icon: Icons.share_outlined,
                  title: 'Export Transactions (JSON)',
                  colors: colors,
                  isDark: isDark,
                  onTap: () => showExportSheet(context),
                ),
              ],
            ),
          ),
          const SizedBox(height: 18),
          Text(
            'Expense tracker · offline · SQLite',
            textAlign: TextAlign.center,
            style: ZType.caption.copyWith(color: colors.textTertiary),
          ),
        ],
      ),
    );
  }
}

/// Light / Dark / System switch. The choice is saved in prefs.
class _AppearanceCard extends ConsumerWidget {
  static const List<(ThemeMode, String, AppIconName)> _options = [
    (ThemeMode.system, 'System', AppIconName.device),
    (ThemeMode.light, 'Light', AppIconName.sun),
    (ThemeMode.dark, 'Dark', AppIconName.moon),
  ];

  static const Color _rimLight = Color(0x14111111);
  static const Color _rimDark = Color(0x29FFFFFF);

  static const Color _fillLight = Color(0x0A111111);

  static const Color _fillDark = Color(0x14FFFFFF);
  static const Color _activeLight = Color(0x24111111);
  static const Color _activeDark = Color(0x38FFFFFF);
  final ZenColors colors;
  final bool isDark;
  const _AppearanceCard({required this.colors, required this.isDark});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final mode = ref.watch(themeModeProvider);

    return Row(
      children: [
        for (var i = 0; i < _options.length; i++) ...[
          if (i > 0) const SizedBox(width: 8),
          Expanded(
            child: _pill(
              label: _options[i].$2,
              icon: _options[i].$3,
              selected: mode == _options[i].$1,
              onTap: () {
                HapticFeedback.selectionClick();
                ref.read(themeModeProvider.notifier).set(_options[i].$1);
              },
            ),
          ),
        ],
      ],
    );
  }

  /// Same glass pill as the Home filter buttons.
  Widget _pill({
    required String label,
    required AppIconName icon,
    required bool selected,
    required VoidCallback onTap,
  }) {
    final rim = isDark ? _rimDark : _rimLight;
    final fill = isDark ? _fillDark : _fillLight;
    final active = isDark ? _activeDark : _activeLight;
    final foreground = selected ? colors.text : colors.textSecondary;
    const radius = BorderRadius.all(Radius.circular(100));

    return GestureDetector(
      onTap: onTap,
      child: Container(
        height: 40,
        decoration: BoxDecoration(
          color: fill,
          borderRadius: radius,
          border: Border.all(color: rim, width: 0.5),
        ),
        child: Stack(
          children: [
            if (selected)
              Positioned.fill(
                child: DecoratedBox(
                  decoration: BoxDecoration(
                    color: active,
                    borderRadius: radius,
                  ),
                ),
              ),
            Center(
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  AppIcon(
                    name: icon,
                    size: 15,
                    color: foreground,
                    strokeWidth: selected ? 1.4 : 1.1,
                  ),
                  const SizedBox(width: 6),
                  Text(
                    label,
                    style:
                        (selected ? ZType.filterActive : ZType.filterInactive)
                            .copyWith(color: foreground),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

/// Small currency pill. Tapping it opens the glass dropdown.
class _CurrencyPill extends ConsumerStatefulWidget {
  final String currency;

  final ZenColors colors;
  final bool isDark;
  const _CurrencyPill({
    required this.currency,
    required this.colors,
    required this.isDark,
  });

  @override
  ConsumerState<_CurrencyPill> createState() => _CurrencyPillState();
}

class _CurrencyPillState extends ConsumerState<_CurrencyPill> {
  final GlobalKey _anchor = GlobalKey();

  @override
  Widget build(BuildContext context) {
    final colors = widget.colors;
    final isDark = widget.isDark;
    final symbol = kCurrencySymbols[widget.currency] ?? 'Rs';

    return GestureDetector(
      key: _anchor,
      onTap: _open,
      child: Container(
        height: 26,
        padding: const EdgeInsets.only(left: 10, right: 6),
        decoration: BoxDecoration(
          color: isDark ? const Color(0x14FFFFFF) : const Color(0x0A111111),
          borderRadius: BorderRadius.circular(100),
          border: Border.all(
            color: isDark ? const Color(0x29FFFFFF) : const Color(0x14111111),
            width: 0.5,
          ),
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Text(
              '${widget.currency} · $symbol',
              style: ZType.caption.copyWith(
                fontSize: 11,
                fontWeight: FontWeight.w600,
                letterSpacing: -0.1,
                color: colors.text,
              ),
            ),
            const SizedBox(width: 3),
            Icon(
              Icons.keyboard_arrow_down_rounded,
              size: 14,
              color: colors.textSecondary,
            ),
          ],
        ),
      ),
    );
  }

  void _open() {
    HapticFeedback.selectionClick();
    showGlassMenu(
      context,
      anchorKey: _anchor,
      selected: widget.currency,
      items: [
        for (final entry in kCurrencySymbols.entries)
          GlassMenuItem(
            value: entry.key,
            label: entry.key,
            trailing: entry.value,
          ),
      ],
      onPick: (code) => ref.read(currencyCodeProvider.notifier).set(code),
    );
  }
}

class _ExportSheet extends ConsumerWidget {
  const _ExportSheet();

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final colors = isDark ? ZenTheme.dark : ZenTheme.light;
    final txs = ref.watch(transactionsProvider).value ?? const <Transaction>[];
    final json = exportTransactionsJson(txs);

    return Padding(
      padding: const EdgeInsets.fromLTRB(20, 0, 20, 14),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Text(
            'Export JSON',
            style: ZType.headingMedium.copyWith(color: colors.text),
          ),
          const SizedBox(height: 4),
          Text(
            '${txs.length} transactions. Copy this text, or share it to yourself.',
            style: ZType.bodySmall.copyWith(color: colors.textSecondary),
          ),
          const SizedBox(height: 12),
          Expanded(
            child: Container(
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(
                color: colors.surface,
                borderRadius: BorderRadius.circular(14),
                border: Border.all(color: colors.border, width: 0.5),
              ),
              child: SingleChildScrollView(
                child: SelectableText(
                  json,
                  style: TextStyle(
                    fontFamily: 'monospace',
                    fontSize: 11,
                    height: 1.45,
                    color: colors.textSecondary,
                  ),
                ),
              ),
            ),
          ),
          const SizedBox(height: 14),
          Row(
            children: [
              Expanded(
                child: _SheetButton(
                  label: 'Copy',
                  background: colors.surface,
                  foreground: colors.text,
                  border: colors.border,
                  onTap: () async {
                    await Clipboard.setData(ClipboardData(text: json));
                    HapticFeedback.selectionClick();
                  },
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: _SheetButton(
                  label: 'Share',
                  background: colors.text,
                  foreground: colors.bg,
                  onTap: () async {
                    await SharePlus.instance.share(
                      ShareParams(
                        text: json,
                        subject: 'Expense tracker backup',
                      ),
                    );
                  },
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }
}

class _ImportSheet extends ConsumerStatefulWidget {
  const _ImportSheet();

  @override
  ConsumerState<_ImportSheet> createState() => _ImportSheetState();
}

class _ImportSheetState extends ConsumerState<_ImportSheet> {
  final TextEditingController _input = TextEditingController();
  String? _message;
  bool _isError = false;
  bool _busy = false;

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final colors = isDark ? ZenTheme.dark : ZenTheme.light;

    return Padding(
      padding: const EdgeInsets.fromLTRB(20, 0, 20, 14),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Text(
            'Import JSON',
            style: ZType.headingMedium.copyWith(color: colors.text),
          ),
          const SizedBox(height: 4),
          Text(
            'Paste the JSON exported from the old app, then press Import.',
            style: ZType.bodySmall.copyWith(color: colors.textSecondary),
          ),
          const SizedBox(height: 12),
          Expanded(
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
              decoration: BoxDecoration(
                color: colors.surface,
                borderRadius: BorderRadius.circular(14),
                border: Border.all(color: colors.border, width: 0.5),
              ),
              child: TextField(
                controller: _input,
                maxLines: null,
                expands: true,
                textAlignVertical: TextAlignVertical.top,
                style: TextStyle(
                  fontFamily: 'monospace',
                  fontSize: 11,
                  height: 1.45,
                  color: colors.text,
                ),
                decoration: InputDecoration(
                  border: InputBorder.none,
                  hintText: '[ { "name": "Coffee", "amount": 120, ... } ]',
                  hintStyle: TextStyle(
                    fontFamily: 'monospace',
                    fontSize: 11,
                    color: colors.textTertiary,
                  ),
                ),
              ),
            ),
          ),
          if (_message != null) ...[
            const SizedBox(height: 8),
            Text(
              _message!,
              style: ZType.caption.copyWith(
                fontWeight: FontWeight.w600,
                color: _isError ? colors.red : colors.green,
              ),
            ),
          ],
          const SizedBox(height: 14),
          Row(
            children: [
              Expanded(
                child: _SheetButton(
                  label: 'Paste',
                  background: colors.surface,
                  foreground: colors.text,
                  border: colors.border,
                  onTap: _paste,
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: _SheetButton(
                  label: _busy ? 'Importing…' : 'Import',
                  background: colors.text,
                  foreground: colors.bg,
                  onTap: _busy ? null : _import,
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }

  @override
  void dispose() {
    _input.dispose();
    super.dispose();
  }

  Future<void> _import() async {
    if (_busy) return;
    final raw = _input.text.trim();
    if (raw.isEmpty) {
      setState(() {
        _message = 'Paste the JSON first.';
        _isError = true;
      });
      return;
    }
    setState(() => _busy = true);
    final db = ref.read(databaseProvider).requireValue;
    final result = await importTransactionsJson(db, raw);
    if (!mounted) return;

    if (!result.ok) {
      setState(() {
        _busy = false;
        _message = result.error;
        _isError = true;
      });
      return;
    }

    ref.invalidate(transactionsProvider);
    ref.invalidate(categoriesProvider);
    HapticFeedback.mediumImpact();
    setState(() {
      _busy = false;
      _isError = false;
      _message = 'Imported ${result.imported} transactions.';
    });
  }

  Future<void> _paste() async {
    final data = await Clipboard.getData(Clipboard.kTextPlain);
    if (!mounted || data?.text == null) return;
    _input.text = data!.text!;
    setState(() {
      _message = null;
      _isError = false;
    });
  }
}

class _MenuRow extends StatelessWidget {
  final IconData icon;

  final String title;
  final ZenColors colors;
  final bool isDark;
  final VoidCallback onTap;
  const _MenuRow({
    required this.icon,
    required this.title,
    required this.colors,
    required this.isDark,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(18),
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 12),
        child: Row(
          children: [
            Container(
              width: 34,
              height: 34,
              decoration: BoxDecoration(
                color: isDark
                    ? const Color(0xFF1C1C1E)
                    : const Color(0xFFF5F5F7),
                borderRadius: BorderRadius.circular(11),
                border: Border.all(color: colors.border),
              ),
              alignment: Alignment.center,
              child: Icon(icon, size: 17, color: colors.text),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Text(
                title,
                style: ZType.body.copyWith(
                  fontWeight: FontWeight.w500,
                  color: colors.text,
                ),
              ),
            ),
            Icon(Icons.chevron_right, size: 16, color: colors.textTertiary),
          ],
        ),
      ),
    );
  }
}

class _SheetButton extends StatelessWidget {
  final String label;

  final Color background;
  final Color foreground;
  final Color? border;
  final VoidCallback? onTap;
  const _SheetButton({
    required this.label,
    required this.background,
    required this.foreground,
    required this.onTap,
    this.border,
  });

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        height: 52,
        decoration: BoxDecoration(
          color: background,
          borderRadius: BorderRadius.circular(16),
          border: border == null
              ? null
              : Border.all(color: border!, width: 0.5),
        ),
        alignment: Alignment.center,
        child: Text(
          label,
          style: ZType.actionLabel.copyWith(fontSize: 15, color: foreground),
        ),
      ),
    );
  }
}
