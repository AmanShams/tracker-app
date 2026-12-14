import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:share_plus/share_plus.dart';

import '../../core/theme/tokens.dart';
import '../../core/theme/typography.dart';
import '../../data/json_transfer.dart';
import '../../models/transaction.dart';
import '../../models/wallet.dart';
import '../../state/providers.dart';
import '../../widgets/main_header.dart';
import '../../widgets/zen_bottom_sheet.dart';

/// Port of `app/(tabs)/profile.tsx`. Shows the data transfer rows now;
/// reminders and sound are LATER in REQUIREMENTS.md, so they are not shown.
class ProfileScreen extends ConsumerWidget {
  const ProfileScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final colors = isDark ? ZenTheme.dark : ZenTheme.light;
    final wallets = ref.watch(walletsProvider).value ?? const <Wallet>[];
    final selectedCurrency = wallets.isNotEmpty
        ? wallets.first.currency
        : 'INR';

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
            children: [
              Container(
                width: 64,
                height: 64,
                decoration: BoxDecoration(
                  color: colors.accent.withValues(alpha: 0.07),
                  borderRadius: BorderRadius.circular(20),
                  border: Border.all(
                    color: isDark
                        ? const Color(0xFF1C1C1E)
                        : const Color(0xFFF8F8F8),
                  ),
                ),
                alignment: Alignment.center,
                child: Text(
                  'AD',
                  style: ZType.headingMedium.copyWith(color: colors.accent),
                ),
              ),
              const SizedBox(width: 14),
              Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    'Aman Dev',
                    style: ZType.headingMedium.copyWith(color: colors.text),
                  ),
                  const SizedBox(height: 6),
                  _CurrencyRow(
                    currency: selectedCurrency,
                    onChange: (newCurr) {
                      if (newCurr != null) {
                        ref.read(prefsProvider).setString('currency', newCurr);
                      }
                    },
                  ),
                  Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 10,
                      vertical: 4,
                    ),
                    decoration: BoxDecoration(
                      color: colors.accent.withValues(alpha: 0.08),
                      borderRadius: BorderRadius.circular(999),
                    ),
                    child: Text(
                      'Premium Plan',
                      style: ZType.caption.copyWith(
                        fontWeight: FontWeight.w600,
                        color: colors.accent,
                      ),
                    ),
                  ),
                ],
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
  const _AppearanceCard({required this.colors, required this.isDark});

  final ZenColors colors;
  final bool isDark;

  static const List<(ThemeMode, String, IconData)> _options = [
    (ThemeMode.system, 'System', Icons.phone_iphone),
    (ThemeMode.light, 'Light', Icons.light_mode_outlined),
    (ThemeMode.dark, 'Dark', Icons.dark_mode_outlined),
  ];

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final mode = ref.watch(themeModeProvider);

    return Container(
      padding: const EdgeInsets.all(6),
      decoration: BoxDecoration(
        color: colors.surface,
        borderRadius: BorderRadius.circular(18),
      ),
      child: Row(
        children: [
          for (final option in _options)
            Expanded(
              child: _pill(
                label: option.$2,
                icon: option.$3,
                selected: mode == option.$1,
                onTap: () {
                  HapticFeedback.selectionClick();
                  ref.read(themeModeProvider.notifier).set(option.$1);
                },
              ),
            ),
        ],
      ),
    );
  }

  Widget _pill({
    required String label,
    required IconData icon,
    required bool selected,
    required VoidCallback onTap,
  }) {
    final foreground = selected ? colors.bg : colors.textSecondary;
    return GestureDetector(
      onTap: onTap,
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 160),
        curve: Curves.easeOut,
        height: 44,
        margin: const EdgeInsets.symmetric(horizontal: 2),
        alignment: Alignment.center,
        decoration: BoxDecoration(
          color: selected ? colors.text : Colors.transparent,
          borderRadius: BorderRadius.circular(14),
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(icon, size: 15, color: foreground),
            const SizedBox(width: 6),
            Text(
              label,
              style: ZType.bodySmall.copyWith(
                fontWeight: FontWeight.w500,
                color: foreground,
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _CurrencyRow extends StatelessWidget {
  const _CurrencyRow({required this.currency, required this.onChange});

  final String currency;
  final void Function(String?) onChange;

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final colors = isDark ? ZenTheme.dark : ZenTheme.light;
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
      decoration: BoxDecoration(
        color: isDark ? const Color(0xFF1C1C1E) : const Color(0xFFF5F5F7),
        borderRadius: BorderRadius.circular(999),
        border: Border.all(color: colors.border),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Text(
            currency,
            style: ZType.body.copyWith(
              fontWeight: FontWeight.w500,
              color: colors.text,
            ),
          ),
          const SizedBox(width: 6),
          PopupMenuButton<String>(
            icon: Icon(
              Icons.arrow_drop_down,
              size: 16,
              color: colors.textTertiary,
            ),
            onSelected: (String? newCurr) {
              onChange(newCurr);
            },
            itemBuilder: (_) => [
              PopupMenuItem(value: 'INR', child: const Text('INR')),
              PopupMenuItem(value: 'USD', child: const Text('USD')),
              PopupMenuItem(value: 'EUR', child: const Text('EUR')),
            ],
          ),
        ],
      ),
    );
  }
}

class _MenuRow extends StatelessWidget {
  const _MenuRow({
    required this.icon,
    required this.title,
    required this.colors,
    required this.isDark,
    required this.onTap,
  });

  final IconData icon;
  final String title;
  final ZenColors colors;
  final bool isDark;
  final VoidCallback onTap;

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

// ─── Export ──────────────────────────────────────────────────────────────

Future<void> showExportSheet(BuildContext context) {
  return ZenBottomSheet.show(
    context,
    heightRatio: 0.62,
    child: const _ExportSheet(),
  );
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

// ─── Import ──────────────────────────────────────────────────────────────

Future<void> showImportSheet(BuildContext context) {
  return ZenBottomSheet.show(
    context,
    heightRatio: 0.66,
    child: const _ImportSheet(),
  );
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
  void dispose() {
    _input.dispose();
    super.dispose();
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
}

class _SheetButton extends StatelessWidget {
  const _SheetButton({
    required this.label,
    required this.background,
    required this.foreground,
    required this.onTap,
    this.border,
  });

  final String label;
  final Color background;
  final Color foreground;
  final Color? border;
  final VoidCallback? onTap;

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
