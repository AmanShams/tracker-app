import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/format/dates.dart';
import '../../core/format/money.dart';
import '../../core/theme/tokens.dart';
import '../../core/theme/typography.dart';
import '../../models/transaction.dart';
import '../../models/wallet.dart';
import '../../state/providers.dart';
import '../../widgets/category_icon.dart';
import '../../widgets/zen_bottom_sheet.dart';
import '../add_tx/add_tx_sheet.dart';

/// Port of `app/transaction.tsx`: the detail sheet for one transaction.
Future<void> showTxDetailSheet(BuildContext context, String txId) {
  return ZenBottomSheet.show(
    context,
    heightRatio: 0.84,
    child: TxDetailSheet(txId: txId),
  );
}

class TxDetailSheet extends ConsumerWidget {
  const TxDetailSheet({super.key, required this.txId});

  final String txId;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final colors = isDark ? ZenTheme.dark : ZenTheme.light;

    final list = ref.watch(transactionsProvider).value ?? const <Transaction>[];
    Transaction? tx;
    for (final item in list) {
      if (item.id == txId) {
        tx = item;
        break;
      }
    }

    if (tx == null) {
      return Padding(
        padding: const EdgeInsets.fromLTRB(24, 20, 24, 28),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Text(
              'Transaction not found',
              style: ZType.headingMedium.copyWith(color: colors.text),
            ),
            const SizedBox(height: 4),
            Text(
              'It may have been deleted.',
              style: ZType.bodySmall.copyWith(color: colors.textSecondary),
            ),
          ],
        ),
      );
    }

    final wallets = ref.watch(walletsProvider).value ?? const <Wallet>[];
    Wallet? wallet;
    for (final item in wallets) {
      if (item.id == tx.walletId) {
        wallet = item;
        break;
      }
    }

    final isIncome = tx.isIncome;
    final statusColor = _statusColor(tx.status, colors);
    final statusLabel = _statusLabel(tx.status);
    final canComplete =
        tx.status == TransactionStatus.pending ||
        tx.status == TransactionStatus.scheduled;
    final iconColor = tx.categoryColor.isEmpty
        ? colors.accent
        : categoryColor(tx.categoryColor);
    final amountLabel = signedAmount(
      tx.amount,
      isIncome: isIncome,
      symbol: ref.watch(currencySymbolProvider),
    );

    final dateSource = tx.status == TransactionStatus.scheduled
        ? ((tx.scheduledDate ?? '').isEmpty ? tx.date : tx.scheduledDate!)
        : tx.date;
    final days = tx.status == TransactionStatus.scheduled
        ? daysUntil(dateSource)
        : null;
    final suffix = (days != null && days >= 0)
        ? ' (in $days ${days == 1 ? 'day' : 'days'})'
        : '';

    final glassBg = isDark ? const Color(0x1AFFFFFF) : const Color(0x12111111);
    final glassRim = isDark ? const Color(0x29FFFFFF) : const Color(0x14111111);

    return ListView(
      padding: const EdgeInsets.fromLTRB(20, 4, 20, 14),
      physics: const BouncingScrollPhysics(),
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            GestureDetector(
              onTap: canComplete
                  ? () {
                      HapticFeedback.selectionClick();
                      ref
                          .read(transactionsProvider.notifier)
                          .markCompleted(tx!.id);
                    }
                  : null,
              child: Container(
                padding: const EdgeInsets.symmetric(
                  horizontal: 12,
                  vertical: 7,
                ),
                decoration: BoxDecoration(
                  color: statusColor.withValues(alpha: 0.12),
                  borderRadius: BorderRadius.circular(999),
                ),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Container(
                      width: 7,
                      height: 7,
                      decoration: BoxDecoration(
                        color: statusColor,
                        shape: BoxShape.circle,
                      ),
                    ),
                    const SizedBox(width: 6),
                    Text(
                      statusLabel,
                      style: TextStyle(
                        fontFamily: ZType.family,
                        fontSize: 12,
                        fontWeight: FontWeight.w600,
                        letterSpacing: -0.1,
                        color: statusColor,
                      ),
                    ),
                    if (canComplete) ...[
                      const SizedBox(width: 6),
                      Icon(
                        Icons.keyboard_arrow_down,
                        size: 12,
                        color: statusColor,
                      ),
                    ],
                  ],
                ),
              ),
            ),
            GestureDetector(
              onTap: () {
                Navigator.of(context).pop();
                showAddTxSheet(context, editId: tx!.id);
              },
              child: Container(
                height: 40,
                padding: const EdgeInsets.symmetric(horizontal: 16),
                decoration: BoxDecoration(
                  color: glassBg,
                  borderRadius: BorderRadius.circular(100),
                  border: Border.all(color: glassRim, width: 0.5),
                ),
                alignment: Alignment.center,
                child: Text(
                  'Edit',
                  style: TextStyle(
                    fontFamily: ZType.family,
                    fontSize: 14,
                    fontWeight: FontWeight.w600,
                    letterSpacing: -0.2,
                    color: colors.text,
                  ),
                ),
              ),
            ),
          ],
        ),
        const SizedBox(height: 10),
        Column(
          children: [
            Container(
              width: 86,
              height: 86,
              decoration: BoxDecoration(
                color: iconColor.withValues(alpha: 0.12),
                shape: BoxShape.circle,
              ),
              alignment: Alignment.center,
              child: CategoryIcon(
                name: tx.categoryIcon,
                size: 40,
                color: iconColor,
              ),
            ),
            const SizedBox(height: 14),
            Text(
              tx.name,
              maxLines: 2,
              textAlign: TextAlign.center,
              overflow: TextOverflow.ellipsis,
              style: ZType.display.copyWith(
                fontSize: 26,
                letterSpacing: -0.8,
                color: colors.text,
              ),
            ),
            const SizedBox(height: 3),
            Text(
              tx.categoryName,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: ZType.bodySmall.copyWith(
                fontSize: 14,
                letterSpacing: -0.2,
                color: colors.textSecondary,
              ),
            ),
          ],
        ),
        const SizedBox(height: 16),
        Container(
          padding: const EdgeInsets.symmetric(horizontal: 16),
          decoration: BoxDecoration(
            color: colors.surface,
            borderRadius: BorderRadius.circular(18),
          ),
          child: Column(
            children: [
              _InfoRow(
                label: 'Amount',
                value: amountLabel,
                colors: colors,
                valueColor: isIncome ? colors.green : colors.red,
              ),
              _Divider(colors: colors),
              _InfoRow(
                label: 'Date',
                value: '${formatDisplayDate(dateSource)} · ${tx.time}$suffix',
                colors: colors,
              ),
              _Divider(colors: colors),
              _InfoRow(
                label: 'Type',
                value: isIncome ? 'Income' : 'Expense',
                colors: colors,
              ),
              if (tx.notes.isNotEmpty) ...[
                _Divider(colors: colors),
                _InfoRow(label: 'Notes', value: tx.notes, colors: colors),
              ],
            ],
          ),
        ),
        const SizedBox(height: 10),
        _PillRow(
          label: 'Category',
          colors: colors,
          leading: Icon(
            Icons.sell_outlined,
            size: 14,
            color: colors.textTertiary,
          ),
          dot: iconColor,
          value: tx.categoryName,
        ),
        const SizedBox(height: 10),
        _PillRow(
          label: 'Wallet',
          colors: colors,
          leading: Icon(
            Icons.account_balance_wallet_outlined,
            size: 14,
            color: colors.textTertiary,
          ),
          value: wallet?.name ?? 'Main Account',
        ),
      ],
    );
  }

  static Color _statusColor(TransactionStatus status, ZenColors colors) {
    switch (status) {
      case TransactionStatus.completed:
        return colors.green;
      case TransactionStatus.pending:
        return const Color(0xFFF59E0B);
      case TransactionStatus.scheduled:
        return const Color(0xFF3B82F6);
      case TransactionStatus.cancelled:
        return colors.textTertiary;
    }
  }

  static String _statusLabel(TransactionStatus status) {
    switch (status) {
      case TransactionStatus.completed:
        return 'Completed';
      case TransactionStatus.pending:
        return 'Pending';
      case TransactionStatus.scheduled:
        return 'Scheduled';
      case TransactionStatus.cancelled:
        return 'Cancelled';
    }
  }
}

class _InfoRow extends StatelessWidget {
  const _InfoRow({
    required this.label,
    required this.value,
    required this.colors,
    this.valueColor,
  });

  final String label;
  final String value;
  final ZenColors colors;
  final Color? valueColor;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 12),
      child: Row(
        children: [
          Text(
            label,
            style: TextStyle(
              fontFamily: ZType.family,
              fontSize: 13,
              letterSpacing: -0.1,
              color: colors.textSecondary,
            ),
          ),
          const SizedBox(width: 16),
          Expanded(
            child: Text(
              value,
              maxLines: 2,
              textAlign: TextAlign.right,
              overflow: TextOverflow.ellipsis,
              style: TextStyle(
                fontFamily: ZType.family,
                fontSize: 14,
                fontWeight: FontWeight.w500,
                letterSpacing: -0.3,
                color: valueColor ?? colors.text,
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _Divider extends StatelessWidget {
  const _Divider({required this.colors});

  final ZenColors colors;

  @override
  Widget build(BuildContext context) =>
      Container(height: 0.5, color: colors.separator);
}

class _PillRow extends StatelessWidget {
  const _PillRow({
    required this.label,
    required this.colors,
    required this.leading,
    required this.value,
    this.dot,
  });

  final String label;
  final ZenColors colors;
  final Widget leading;
  final String value;
  final Color? dot;

  @override
  Widget build(BuildContext context) {
    return Container(
      height: 54,
      padding: const EdgeInsets.symmetric(horizontal: 16),
      decoration: BoxDecoration(
        color: colors.surface,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: colors.border, width: 0.5),
      ),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Text(
            label,
            style: TextStyle(
              fontFamily: ZType.family,
              fontSize: 13,
              color: colors.textSecondary,
            ),
          ),
          const SizedBox(width: 12),
          Flexible(
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                leading,
                const SizedBox(width: 7),
                if (dot != null) ...[
                  Container(
                    width: 7,
                    height: 7,
                    decoration: BoxDecoration(
                      color: dot,
                      shape: BoxShape.circle,
                    ),
                  ),
                  const SizedBox(width: 7),
                ],
                Flexible(
                  child: Text(
                    value,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: TextStyle(
                      fontFamily: ZType.family,
                      fontSize: 14,
                      fontWeight: FontWeight.w500,
                      letterSpacing: -0.2,
                      color: colors.text,
                    ),
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
