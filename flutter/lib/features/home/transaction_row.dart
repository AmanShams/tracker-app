import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/format/money.dart';
import '../../core/theme/tokens.dart';
import '../../core/theme/typography.dart';
import '../../models/transaction.dart';
import '../../state/providers.dart';
import '../../widgets/action_popup.dart';
import '../../widgets/category_icon.dart';
import '../../widgets/zen_bottom_sheet.dart';

/// Port of `components/transaction-item.tsx`.
class TransactionRow extends ConsumerWidget {
  const TransactionRow({
    super.key,
    required this.tx,
    this.runningBalance,
    this.lastInGroup = false,
  });

  final Transaction tx;
  final double? runningBalance;
  final bool lastInGroup;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final colors = isDark ? ZenTheme.dark : ZenTheme.light;

    final isIncome = tx.isIncome;
    final isFromNotification = tx.categoryName == 'From Notifications';
    final isDimmed = tx.isCancelled;
    final isPending = tx.isPending;
    final isScheduled = tx.isScheduled;
    final accent = isIncome ? colors.green : colors.red;

    final amountColor = isDimmed ? colors.textTertiary : accent;
    final amountLabel = signedAmount(tx.amount, isIncome: isIncome);

    final row = Container(
      padding: const EdgeInsets.symmetric(vertical: 6),
      child: Row(
        children: [
          Container(
            width: 40,
            height: 40,
            margin: const EdgeInsets.only(right: 10),
            padding: const EdgeInsets.all(1),
            decoration: BoxDecoration(
              color: isPending ? accent.withValues(alpha: 0.08) : colors.surface,
              borderRadius: BorderRadius.circular(12),
              border: Border.all(
                color: isPending ? accent : (isDark ? const Color(0xFF1C1C1E) : const Color(0xFFF1F1F1)),
                width: 1,
              ),
            ),
            alignment: Alignment.center,
            child: CategoryIcon(
              name: tx.categoryIcon,
              size: 25,
              color: isFromNotification ? const Color(0xFFF59E0B) : categoryColor(tx.categoryColor),
            ),
          ),
          Expanded(
            child: Padding(
              padding: const EdgeInsets.only(right: 8),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    tx.name,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: ZType.txTitle.copyWith(color: isDimmed ? colors.textTertiary : colors.text),
                  ),
                  const SizedBox(height: 2),
                  Row(
                    children: [
                      if (isFromNotification) ...[
                        const Icon(Icons.error_outline, size: 12, color: Color(0xFFF59E0B)),
                        const SizedBox(width: 4),
                      ],
                      Expanded(
                        child: Text(
                          isFromNotification ? 'Uncategorized · ${tx.time}' : '${tx.categoryName} · ${tx.time}',
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: ZType.txSubtitle.copyWith(
                            color: isDimmed ? colors.textTertiary : colors.textSecondary,
                            fontWeight: isFromNotification ? FontWeight.w600 : FontWeight.w400,
                          ),
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),
          ),
          Column(
            crossAxisAlignment: CrossAxisAlignment.end,
            children: [
              if (runningBalance != null)
                Text(
                  'Rs ${grouped(runningBalance!)}',
                  style: ZType.runningBalance.copyWith(color: colors.textTertiary),
                ),
              Text(amountLabel, style: ZType.amountNegative.copyWith(color: amountColor)),
            ],
          ),
          if (isPending || isScheduled) const SizedBox(width: 48),
        ],
      ),
    );

    return Column(
      children: [
        Stack(
          children: [
            GestureDetector(
              behavior: HitTestBehavior.opaque,
              onTap: () => _openDetail(context),
              onLongPress: () {
                HapticFeedback.mediumImpact();
                _openActions(context, ref);
              },
              child: Opacity(opacity: isDimmed ? 0.5 : 1, child: row),
            ),
            if (isPending)
              Positioned(
                right: 0,
                top: 6,
                child: GestureDetector(
                  onTap: () {
                    HapticFeedback.selectionClick();
                    ref.read(transactionsProvider.notifier).markCompleted(tx.id);
                  },
                  child: Container(
                    width: 40,
                    height: 40,
                    decoration: BoxDecoration(
                      color: accent.withValues(alpha: 0.09),
                      shape: BoxShape.circle,
                      border: Border.all(color: accent, width: 1),
                    ),
                    alignment: Alignment.center,
                    child: Icon(
                      isIncome ? Icons.arrow_downward : Icons.check,
                      size: 18,
                      color: accent,
                    ),
                  ),
                ),
              ),
            if (isScheduled)
              Positioned(
                right: 0,
                top: 6,
                child: IgnorePointer(
                  child: Container(
                    width: 40,
                    height: 40,
                    decoration: BoxDecoration(
                      color: accent.withValues(alpha: 0.09),
                      shape: BoxShape.circle,
                      border: Border.all(color: accent, width: 1),
                    ),
                    alignment: Alignment.center,
                    child: Icon(Icons.schedule, size: 18, color: accent),
                  ),
                ),
              ),
          ],
        ),
        if (!lastInGroup)
          Container(
            height: 0.5,
            color: colors.separator,
            margin: const EdgeInsets.only(left: 50),
          ),
      ],
    );
  }

  void _openDetail(BuildContext context) {
    ZenBottomSheet.show(
      context,
      heightRatio: 0.42,
      child: Padding(
        padding: const EdgeInsets.fromLTRB(22, 8, 22, 22),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(tx.name, style: ZType.headingLarge.copyWith(color: _colors(context).text)),
            const SizedBox(height: 6),
            Text(
              '${tx.categoryName} · ${tx.date} ${tx.time}',
              style: ZType.bodySmall.copyWith(color: _colors(context).textSecondary),
            ),
            const SizedBox(height: 14),
            Text(
              signedAmount(tx.amount, isIncome: tx.isIncome),
              style: ZType.display.copyWith(
                fontSize: 34,
                height: 1.1,
                color: tx.isIncome ? _colors(context).green : _colors(context).red,
              ),
            ),
            const Spacer(),
            Text(
              'Detail sheet comes in the next step.',
              style: ZType.caption.copyWith(color: _colors(context).textTertiary),
            ),
          ],
        ),
      ),
    );
  }

  void _openActions(BuildContext context, WidgetRef ref) {
    ActionPopup.show(
      context,
      icon: Container(
        width: 60,
        height: 60,
        decoration: BoxDecoration(
          color: categoryColor(tx.categoryColor).withValues(alpha: 0.12),
          borderRadius: BorderRadius.circular(20),
        ),
        alignment: Alignment.center,
        child: CategoryIcon(name: tx.categoryIcon, size: 30, color: categoryColor(tx.categoryColor)),
      ),
      title: tx.name,
      subtitle: '${tx.categoryName} · ${tx.time}',
      onEdit: () {
        ZenBottomSheet.show(
          context,
          heightRatio: 0.32,
          child: ZenSheetMessage(
            title: 'Edit transaction',
            message: 'The form is the next build step.',
            onClose: () => Navigator.of(context).pop(),
          ),
        );
      },
      onDelete: () => ref.read(transactionsProvider.notifier).delete(tx.id),
    );
  }

  ZenColors _colors(BuildContext context) =>
      Theme.of(context).brightness == Brightness.dark ? ZenTheme.dark : ZenTheme.light;
}

/// Date group header: label on the left, hairline to the right.
class DateGroupHeader extends StatelessWidget {
  const DateGroupHeader({super.key, required this.label});

  final String label;

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final colors = isDark ? ZenTheme.dark : ZenTheme.light;
    return Padding(
      padding: const EdgeInsets.only(top: 4, bottom: 4),
      child: Row(
        children: [
          Text(label, style: ZType.dateHeader.copyWith(color: colors.textSecondary)),
          const SizedBox(width: 12),
          Expanded(child: Container(height: 0.5, color: colors.separator)),
        ],
      ),
    );
  }
}
