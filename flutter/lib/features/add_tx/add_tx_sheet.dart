import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/format/dates.dart';
import '../../core/theme/tokens.dart';
import '../../core/theme/typography.dart';
import '../../core/utils/ids.dart';
import '../../models/category.dart';
import '../../models/transaction.dart';
import '../../models/wallet.dart';
import '../../state/providers.dart';
import '../../widgets/animated_wobble.dart';
import '../../widgets/category_glow.dart';
import '../../widgets/category_icon.dart';
import '../../widgets/zen_bottom_sheet.dart';

const _primary = Color(0xFFFBBF24);
const _gap = 10.0;
const _categoryGap = 8.0;
const _amountPad = 30.0;

/// Opens the create form, or the edit form with [editId].
/// The sheet closes itself, then shows the success sheet.
Future<void> showAddTxSheet(
  BuildContext context, {
  String? editId,
  TransactionType? initialType,
}) {
  final hostContext = context;
  final size = MediaQuery.sizeOf(context);
  final insets = MediaQuery.paddingOf(context);

  final keySize = math.min(88.0, ((size.width - 32 - _gap * 3) / 4).floorToDouble());
  final stripSize = ((size.width - 32 - _categoryGap * 4) / 5).floorToDouble();
  final keypadHeight = keySize * 4 + _gap * 3;
  final amountRowHeight = 8 + 56 + _amountPad * 2;
  final contentHeight = 6 +
      48 +
      amountRowHeight +
      10 +
      44 +
      10 +
      stripSize +
      12 +
      52 +
      12 +
      keypadHeight +
      8;
  final ratio = math.min(0.94, (contentHeight + 18 + math.max(insets.bottom, 12)) / size.height);

  return ZenBottomSheet.show(
    context,
    heightRatio: ratio,
    child: Material(
      child: AddTxSheet(
        editId: editId,
        initialType: initialType,
        hostContext: hostContext,
      ),
    ),
  );
}

class AddTxSheet extends ConsumerStatefulWidget {
  const AddTxSheet({
    super.key,
    this.editId,
    this.initialType,
    required this.hostContext,
  });

  final String? editId;
  final TransactionType? initialType;
  final BuildContext hostContext;

  @override
  ConsumerState<AddTxSheet> createState() => _AddTxSheetState();
}

class _AddTxSheetState extends ConsumerState<AddTxSheet> with SingleTickerProviderStateMixin {
  late final AnimationController _cursor = AnimationController(
    vsync: this,
    duration: const Duration(milliseconds: 2000),
  )..repeat();

  final TextEditingController _title = TextEditingController();
  final TextEditingController _notes = TextEditingController();
  bool _titleEdited = false;

  late TransactionType _type = widget.initialType ?? TransactionType.expense;
  String _raw = '';
  bool _pending = false;
  String? _categoryId;
  bool _hydrated = false;
  bool _saving = false;

  Transaction? get _editing {
    final id = widget.editId;
    if (id == null) return null;
    final list = ref.read(transactionsProvider).value ?? const <Transaction>[];
    for (final tx in list) {
      if (tx.id == id) return tx;
    }
    return null;
  }

  @override
  void initState() {
    super.initState();
    _hydrate();
  }

  void _hydrate() {
    if (_hydrated) return;
    final tx = _editing;
    if (tx == null) return;
    _hydrated = true;
    _type = tx.type;
    _raw = tx.amount == 0 ? '' : _trimAmount(tx.amount);
    _pending = tx.status == TransactionStatus.pending;
    _categoryId = tx.categoryId;
    _title.text = tx.name;
    _notes.text = tx.notes;
    _titleEdited = true;
  }

  static String _trimAmount(double value) {
    final text = value.toString();
    return text.endsWith('.0') ? text.substring(0, text.length - 2) : text;
  }

  @override
  void dispose() {
    _cursor.dispose();
    _title.dispose();
    _notes.dispose();
    super.dispose();
  }

  double get _amount => double.tryParse(_raw) ?? 0;
  bool get _isEmpty => _raw.isEmpty;

  List<Category> _rankedCategories(List<Category> all, List<Transaction> txs) {
    final counts = <String, int>{};
    for (final tx in txs) {
      counts[tx.categoryId] = (counts[tx.categoryId] ?? 0) + 1;
    }
    final filtered = all
        .where((c) => c.type.name == _type.name && c.name != 'From Notifications' && !c.isArchived)
        .toList();
    filtered.sort((a, b) => (counts[b.id] ?? 0).compareTo(counts[a.id] ?? 0));
    return filtered;
  }

  void _appendDigit(String digit) {
    setState(() {
      if (_raw.contains('.')) {
        final decimals = _raw.split('.')[1];
        if (decimals.length >= 2) return;
      } else if (_raw.replaceAll('.', '').length >= 9) {
        return;
      }
      _raw = _raw == '0' ? digit : '$_raw$digit';
    });
  }

  void _appendDecimal() {
    setState(() {
      if (_raw.contains('.')) return;
      _raw = _raw.isEmpty ? '0.' : '$_raw.';
    });
  }

  void _appendDoubleZero() {
    setState(() {
      if (_raw.isEmpty || _raw == '0') return;
      if (_raw.contains('.')) {
        final parts = _raw.split('.');
        final decimals = parts[1];
        if (decimals.length >= 2) return;
        _raw = '${parts[0]}.${decimals.padRight(2, '0')}';
        return;
      }
      final room = 9 - _raw.length;
      if (room <= 0) return;
      _raw = _raw + List.filled(math.min(2, room), '0').join();
    });
  }

  void _backspace() => setState(() => _raw = _raw.isEmpty ? _raw : _raw.substring(0, _raw.length - 1));

  Future<void> _save(Category category, List<Wallet> wallets) async {
    if (_saving) return;
    _saving = true;

    final now = DateTime.now();
    final iso = now.toIso8601String();
    final name = _title.text.trim().isEmpty ? category.name : _title.text.trim();
    final existing = _editing;

    final tx = Transaction(
      id: existing?.id ?? generateId('tx'),
      walletId: existing?.walletId ?? (wallets.isEmpty ? '' : wallets.first.id),
      type: _type,
      status: _pending ? TransactionStatus.pending : TransactionStatus.completed,
      amount: _amount,
      currency: existing?.currency ?? 'INR',
      name: name,
      notes: _notes.text.trim(),
      tags: existing?.tags ?? const [],
      categoryId: category.id,
      categoryName: category.name,
      categoryIcon: category.icon,
      categoryColor: category.color,
      personId: existing?.personId,
      originalTxId: existing?.originalTxId,
      date: existing?.date ?? ymd(now),
      time: existing?.time ?? clockTime(now),
      executedAt: existing?.executedAt,
      scheduledDate: existing?.scheduledDate,
      clearedDate: existing?.clearedDate,
      isManual: existing?.isManual ?? true,
      createdAt: existing?.createdAt ?? iso,
      updatedAt: iso,
    );

    if (existing == null) {
      await ref.read(transactionsProvider.notifier).add(tx);
    } else {
      await ref.read(transactionsProvider.notifier).replaceTx(tx);
    }

    HapticFeedback.mediumImpact();
    if (!mounted) return;
    Navigator.of(context).pop();
    if (!widget.hostContext.mounted) return;
    await showSuccessSheet(
      widget.hostContext,
      name: name,
      amount: _amount,
      isIncome: _type == TransactionType.income,
      categoryName: category.name,
      pending: _pending,
      isEdit: existing != null,
    );
  }

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final colors = isDark ? ZenTheme.dark : ZenTheme.light;
    final surface = isDark ? colors.bg : Colors.white;
    final softKey = isDark ? const Color(0xFF2C2C2E) : const Color(0xFFF6F6F8);
    final keyText = isDark ? colors.text : const Color(0xFF111111);

    final categories = ref.watch(categoriesProvider).value ?? const <Category>[];
    final txs = ref.watch(transactionsProvider).value ?? const <Transaction>[];
    final wallets = ref.watch(walletsProvider).value ?? const <Wallet>[];
    final ranked = _rankedCategories(categories, txs);
    Category? selected;
    for (final c in ranked) {
      if (c.id == _categoryId) {
        selected = c;
        break;
      }
    }
    final canSubmit = _amount > 0 && selected != null;

    final width = MediaQuery.sizeOf(context).width;
    final keySize = math.min(88.0, ((width - 32 - _gap * 3) / 4).floorToDouble());
    final stripSize = ((width - 32 - _categoryGap * 4) / 5).floorToDouble();

    final amountFontSize = _formatted.length > 9 ? 40.0 : 54.0;
    final amountColor = _isEmpty ? colors.textTertiary : colors.text;

    return ColoredBox(
      color: surface,
      child: SingleChildScrollView(
        padding: const EdgeInsets.fromLTRB(16, 6, 16, 12),
        physics: const ClampingScrollPhysics(),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Row(
              children: [
                Expanded(
                  child: _TypePill(
                    label: 'Expense',
                    active: _type == TransactionType.expense,
                    activeColor: _primary,
                    tintColor: colors.red,
                    isDark: isDark,
                    textColor: keyText,
                    onTap: () {
                      if (_type == TransactionType.expense) return;
                      HapticFeedback.selectionClick();
                      setState(() {
                        _type = TransactionType.expense;
                        _categoryId = null;
                      });
                    },
                  ),
                ),
                const SizedBox(width: _gap),
                Expanded(
                  child: _TypePill(
                    label: 'Income',
                    active: _type == TransactionType.income,
                    activeColor: _primary,
                    tintColor: colors.green,
                    isDark: isDark,
                    textColor: keyText,
                    onTap: () {
                      if (_type == TransactionType.income) return;
                      HapticFeedback.selectionClick();
                      setState(() {
                        _type = TransactionType.income;
                        _categoryId = null;
                      });
                    },
                  ),
                ),
              ],
            ),
            Container(
              constraints: const BoxConstraints(minHeight: 56),
              margin: const EdgeInsets.only(top: 8),
              padding: const EdgeInsets.symmetric(vertical: _amountPad),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.center,
                crossAxisAlignment: CrossAxisAlignment.end,
                children: [
                  Padding(
                    padding: const EdgeInsets.only(right: 2, bottom: 8),
                    child: Text(r'$', style: TextStyle(
                      fontFamily: ZType.family,
                      fontSize: 26,
                      fontWeight: FontWeight.w500,
                      color: colors.textTertiary,
                    )),
                  ),
                  Text(
                    _formatted,
                    style: TextStyle(
                      fontFamily: ZType.family,
                      fontSize: amountFontSize,
                      fontWeight: FontWeight.w700,
                      letterSpacing: -2.4,
                      height: 1,
                      color: amountColor,
                    ),
                  ),
                  RepaintBoundary(
                    child: AnimatedBuilder(
                      animation: _cursor,
                      builder: (context, child) => Opacity(
                        opacity: _cursor.value < 0.5 ? 1 : 0,
                        child: child,
                      ),
                      child: Container(
                        width: 3,
                        height: 50,
                        margin: const EdgeInsets.only(left: 3, bottom: 5),
                        decoration: BoxDecoration(
                          color: colors.text,
                          borderRadius: BorderRadius.circular(1.5),
                        ),
                      ),
                    ),
                  ),
                ],
              ),
            ),
            Row(
              children: [
                Expanded(
                  child: Container(
                    height: 44,
                    padding: const EdgeInsets.symmetric(horizontal: 14),
                    decoration: BoxDecoration(
                      color: softKey,
                      borderRadius: BorderRadius.circular(14),
                    ),
                    alignment: Alignment.centerLeft,
                    child: TextField(
                      controller: _title,
                      maxLength: 60,
                      textInputAction: TextInputAction.next,
                      onChanged: (value) {
                        setState(() => _titleEdited = value.isNotEmpty);
                      },
                      style: TextStyle(
                        fontFamily: ZType.family,
                        fontSize: 15,
                        fontWeight: FontWeight.w500,
                        color: colors.text,
                      ),
                      decoration: InputDecoration(
                        isDense: true,
                        counterText: '',
                        border: InputBorder.none,
                        enabledBorder: UnderlineInputBorder(borderSide: BorderSide.none),
                        focusedBorder: UnderlineInputBorder(borderSide: BorderSide.none),
                        contentPadding: EdgeInsets.zero,
                        hintText: selected?.name ?? 'Title',
                        hintStyle: TextStyle(
                          fontFamily: ZType.family,
                          fontSize: 15,
                          fontWeight: FontWeight.w500,
                          color: colors.textTertiary,
                        ),
                      ),
                    ),
                  ),
                ),
                const SizedBox(width: 8),
                GestureDetector(
                  onTap: () {
                    HapticFeedback.selectionClick();
                    setState(() => _pending = !_pending);
                  },
                  child: Container(
                    height: 44,
                    padding: const EdgeInsets.symmetric(horizontal: 10),
                    decoration: BoxDecoration(
                      color: _pending
                          ? (isDark ? const Color(0x2EFBBF24) : const Color(0xFFFFF0BC))
                          : colors.surface,
                      borderRadius: BorderRadius.circular(14),
                      border: Border.all(
                        color: _pending ? _primary : colors.border,
                        width: 0.5,
                      ),
                    ),
                    child: Row(
                      children: [
                        Text('Pending', style: TextStyle(
                          fontFamily: ZType.family,
                          fontSize: 13,
                          fontWeight: FontWeight.w600,
                          color: colors.text,
                        )),
                        const SizedBox(width: 6),
                        Container(
                          width: 38,
                          height: 22,
                          padding: const EdgeInsets.all(2),
                          alignment: _pending ? Alignment.centerRight : Alignment.centerLeft,
                          decoration: BoxDecoration(
                            color: _pending ? _primary : colors.border,
                            borderRadius: BorderRadius.circular(11),
                          ),
                          child: Container(
                            width: 18,
                            height: 18,
                            decoration: const BoxDecoration(
                              color: Colors.white,
                              shape: BoxShape.circle,
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              ],
            ),
            SizedBox(
              height: stripSize,
              child: ListView.separated(
                scrollDirection: Axis.horizontal,
                padding: const EdgeInsets.only(top: 10),
                itemCount: ranked.length,
                separatorBuilder: (_, _) => const SizedBox(width: _categoryGap),
                itemBuilder: (context, index) {
                  final category = ranked[index];
                  final active = category.id == _categoryId;
                  return GestureDetector(
                    onTap: () {
                      HapticFeedback.selectionClick();
                      setState(() {
                        _categoryId = category.id;
                        if (!_titleEdited) _title.text = category.name;
                      });
                    },
                    child: Container(
                      width: stripSize,
                      height: stripSize - 10,
                      decoration: BoxDecoration(
                        color: softKey,
                        borderRadius: BorderRadius.circular(16),
                        border: Border.all(
                          color: active
                              ? _primary
                              : (isDark ? const Color(0x0DFFFFFF) : const Color(0x0A111111)),
                          width: active ? 2 : 0.5,
                        ),
                      ),
                      child: Stack(
                        children: [
                          Positioned.fill(child: CategoryGlow(color: category.color)),
                          Center(
                            child: CategoryIcon(
                              name: category.icon,
                              size: (stripSize * 0.64).roundToDouble(),
                              color: hexColor(category.color),
                            ),
                          ),
                        ],
                      ),
                    ),
                  );
                },
              ),
            ),
            const SizedBox(height: 12),
            Container(
              height: 52,
              padding: const EdgeInsets.symmetric(horizontal: 14),
              decoration: BoxDecoration(
                color: softKey,
                borderRadius: BorderRadius.circular(14),
              ),
              alignment: Alignment.centerLeft,
              child: TextField(
                controller: _notes,
                maxLength: 120,
                textInputAction: TextInputAction.done,
                style: TextStyle(
                  fontFamily: ZType.family,
                  fontSize: 15,
                  fontWeight: FontWeight.w500,
                  color: colors.text,
                ),
                decoration: InputDecoration(
                  isDense: true,
                  counterText: '',
                  border: InputBorder.none,
                  enabledBorder: UnderlineInputBorder(borderSide: BorderSide.none),
                  focusedBorder: UnderlineInputBorder(borderSide: BorderSide.none),
                  contentPadding: EdgeInsets.zero,
                  hintText: 'Description',
                  hintStyle: TextStyle(
                    fontFamily: ZType.family,
                    fontSize: 15,
                    fontWeight: FontWeight.w500,
                    color: colors.textTertiary,
                  ),
                ),
              ),
            ),
            const SizedBox(height: 12),
            Row(
              mainAxisAlignment: MainAxisAlignment.center,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Column(
                  children: [
                    for (final row in const [
                      ['1', '2', '3'],
                      ['4', '5', '6'],
                      ['7', '8', '9'],
                    ]) ...[
                      Row(
                        children: [
                          for (var i = 0; i < row.length; i++) ...[
                            if (i > 0) const SizedBox(width: _gap),
                            _DigitKey(
                              label: row[i],
                              size: keySize,
                              background: softKey,
                              textColor: keyText,
                              onTap: () => _appendDigit(row[i]),
                            ),
                          ],
                        ],
                      ),
                      const SizedBox(height: _gap),
                    ],
                    Row(
                      children: [
                        _PlainKey(
                          label: '00',
                          size: keySize,
                          background: softKey,
                          textColor: keyText,
                          onTap: _appendDoubleZero,
                        ),
                        const SizedBox(width: _gap),
                        _DigitKey(
                          label: '0',
                          size: keySize,
                          background: softKey,
                          textColor: keyText,
                          onTap: () => _appendDigit('0'),
                        ),
                        const SizedBox(width: _gap),
                        _PlainKey(
                          label: '.',
                          size: keySize,
                          background: softKey,
                          textColor: keyText,
                          onTap: _appendDecimal,
                        ),
                      ],
                    ),
                  ],
                ),
                const SizedBox(width: _gap),
                Column(
                  children: [
                    AnimatedWobble(
                      wobbleDeg: 20,
                      onTap: _backspace,
                      child: Container(
                        width: keySize,
                        height: keySize,
                        margin: const EdgeInsets.only(bottom: _gap),
                        decoration: BoxDecoration(
                          color: isDark ? const Color(0xFF5A2A22) : const Color(0xFFFDE4DC),
                          borderRadius: BorderRadius.circular(22),
                        ),
                        alignment: Alignment.center,
                        child: Icon(Icons.backspace_outlined, size: 26, color: keyText),
                      ),
                    ),
                    GestureDetector(
                      onTap: canSubmit ? () => _save(selected!, wallets) : null,
                      child: Container(
                        width: keySize,
                        height: keySize * 3 + _gap * 2,
                        decoration: BoxDecoration(
                          color: canSubmit
                              ? (isDark ? _primary : const Color(0xFF000000))
                              : (isDark ? const Color(0xFF3A3A3C) : const Color(0xFFD1D1D6)),
                          borderRadius: BorderRadius.circular(22),
                        ),
                        alignment: Alignment.center,
                        child: Icon(
                          Icons.check,
                          size: 34,
                          color: canSubmit
                              ? (isDark ? const Color(0xFF111111) : Colors.white)
                              : Colors.white,
                        ),
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }

  /// `1,234.5` style, like `formatAmount` in the old form.
  String get _formatted {
    if (_raw.isEmpty) return '0.00';
    final parts = _raw.split('.');
    final intPart = parts.first.isEmpty ? '0' : parts.first;
    final grouped = intPart.replaceAllMapped(
      RegExp(r'\B(?=(\d{3})+(?!\d))'),
      (match) => ',',
    );
    return _raw.contains('.') ? '$grouped.${parts[1]}' : grouped;
  }
}

class _TypePill extends StatelessWidget {
  const _TypePill({
    required this.label,
    required this.active,
    required this.activeColor,
    required this.tintColor,
    required this.isDark,
    required this.textColor,
    required this.onTap,
  });

  final String label;
  final bool active;
  final Color activeColor;
  final Color tintColor;
  final bool isDark;
  final Color textColor;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        height: 48,
        decoration: BoxDecoration(
          color: active
              ? activeColor
              : tintColor.withValues(alpha: isDark ? 0.15 : 0.08),
          borderRadius: BorderRadius.circular(999),
          border: Border.all(color: active ? activeColor : Colors.transparent, width: 1.5),
        ),
        alignment: Alignment.center,
        child: Text(
          label,
          style: TextStyle(
            fontFamily: ZType.family,
            fontSize: 15,
            fontWeight: FontWeight.w600,
            letterSpacing: -0.2,
            color: active ? const Color(0xFF111111) : textColor,
          ),
        ),
      ),
    );
  }
}

class _DigitKey extends StatelessWidget {
  const _DigitKey({
    required this.label,
    required this.size,
    required this.background,
    required this.textColor,
    required this.onTap,
  });

  final String label;
  final double size;
  final Color background;
  final Color textColor;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return AnimatedWobble(
      wobbleDeg: 22,
      onTap: onTap,
      child: Container(
        width: size,
        height: size,
        decoration: BoxDecoration(
          color: background,
          borderRadius: BorderRadius.circular(22),
        ),
        alignment: Alignment.center,
        child: Text(
          label,
          style: TextStyle(
            fontFamily: ZType.family,
            fontSize: 30,
            fontWeight: FontWeight.w500,
            color: textColor,
          ),
        ),
      ),
    );
  }
}

class _PlainKey extends StatelessWidget {
  const _PlainKey({
    required this.label,
    required this.size,
    required this.background,
    required this.textColor,
    required this.onTap,
  });

  final String label;
  final double size;
  final Color background;
  final Color textColor;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: () {
        HapticFeedback.selectionClick();
        onTap();
      },
      child: Container(
        width: size,
        height: size,
        decoration: BoxDecoration(
          color: background,
          borderRadius: BorderRadius.circular(22),
        ),
        alignment: Alignment.center,
        child: Text(
          label,
          style: TextStyle(
            fontFamily: ZType.family,
            fontSize: 30,
            fontWeight: FontWeight.w500,
            color: textColor,
          ),
        ),
      ),
    );
  }
}

/// Success sheet after a save (old `success` BottomSheet).
Future<void> showSuccessSheet(
  BuildContext context, {
  required String name,
  required double amount,
  required bool isIncome,
  required String categoryName,
  required bool pending,
  required bool isEdit,
}) {
  return ZenBottomSheet.show(
    context,
    heightRatio: 0.46,
    child: Material(
      child: Padding(
      padding: const EdgeInsets.fromLTRB(24, 0, 24, 12),
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          Builder(builder: (context) {
            final colors = Theme.of(context).brightness == Brightness.dark
                ? ZenTheme.dark
                : ZenTheme.light;
            return Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                Container(
                  width: 80,
                  height: 80,
                  margin: const EdgeInsets.only(bottom: 18),
                  decoration: BoxDecoration(color: colors.green, shape: BoxShape.circle),
                  child: const Icon(Icons.check, size: 42, color: Colors.white),
                ),
                Text(
                  isEdit ? 'Transaction updated' : 'Transaction added',
                  style: ZType.headingLarge.copyWith(
                    fontSize: 21,
                    letterSpacing: -0.5,
                    color: colors.text,
                  ),
                ),
                const SizedBox(height: 8),
                Text(
                  '${isIncome ? '+' : '−'}Rs ${amount.toStringAsFixed(0)}',
                  style: TextStyle(
                    fontFamily: ZType.family,
                    fontSize: 26,
                    fontWeight: FontWeight.w700,
                    letterSpacing: -0.8,
                    color: isIncome ? colors.green : colors.red,
                  ),
                ),
                const SizedBox(height: 4),
                Text(
                  '$categoryName · ${pending ? 'Pending' : 'Completed'}',
                  style: ZType.bodySmall.copyWith(fontSize: 14, color: colors.textSecondary),
                ),
                const SizedBox(height: 28),
                GestureDetector(
                  onTap: () => Navigator.of(context).pop(),
                  child: Container(
                    width: double.infinity,
                    height: 54,
                    decoration: BoxDecoration(
                      color: colors.text,
                      borderRadius: BorderRadius.circular(18),
                    ),
                    alignment: Alignment.center,
                    child: Text(
                      'Done',
                      style: ZType.actionLabel.copyWith(fontSize: 16, color: colors.bg),
                    ),
                  ),
                ),
              ],
            );
          }),
        ],
      ),
    ),
    ),
  );
}
