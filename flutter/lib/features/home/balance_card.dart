import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/format/money.dart';
import '../../core/theme/tokens.dart';
import '../../core/theme/typography.dart';
import '../../models/transaction.dart';
import '../../state/providers.dart';
import '../../widgets/category_icon.dart';
import '../../widgets/sparkline.dart';
import 'home_state.dart';

/// Port of the old `BalanceCard` in `app/(tabs)/index.tsx`.
class BalanceCard extends ConsumerStatefulWidget {
  const BalanceCard({super.key});

  @override
  ConsumerState<BalanceCard> createState() => _BalanceCardState();
}

class _BalanceCardState extends ConsumerState<BalanceCard> {
  bool _expanded = false;

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final colors = isDark ? ZenTheme.dark : ZenTheme.light;

    // Narrow watches: summary for the headline, raw list for the breakdown.
    final summary = ref.watch(balanceSummaryProvider);
    final money = ref.watch(moneyStatsProvider);

    final loaded = summary != null;
    final balance = summary?.totalBalance ?? 0;
    final pendingIn = summary?.pendingIncome ?? 0;
    final pendingOut = summary?.pendingExpenses ?? 0;

    final pendingTxs = loaded
        ? (ref.watch(transactionsProvider).value ?? const <Transaction>[])
            .where((tx) => tx.status == TransactionStatus.pending)
            .toList()
        : const <Transaction>[];
    final scheduledTxs = loaded
        ? (ref.watch(transactionsProvider).value ?? const <Transaction>[])
            .where((tx) => tx.status == TransactionStatus.scheduled)
            .toList()
        : const <Transaction>[];

    final pendingIncomeTxs = pendingTxs.where((tx) => tx.isIncome).toList();
    final pendingExpenseTxs = pendingTxs.where((tx) => !tx.isIncome).toList();
    final scheduledIncomeTxs = scheduledTxs.where((tx) => tx.isIncome).toList();
    final scheduledExpenseTxs = scheduledTxs.where((tx) => !tx.isIncome).toList();
    final scheduledIn = scheduledIncomeTxs.fold(0.0, (sum, tx) => sum + tx.amount);
    final scheduledOut = scheduledExpenseTxs.fold(0.0, (sum, tx) => sum + tx.amount);

    final balanceStr = balance.abs().toStringAsFixed(2);
    final dot = balanceStr.indexOf('.');
    final integerPart = grouped(int.parse(balanceStr.substring(0, dot)));
    final decimals = balanceStr.substring(dot + 1);

    final innerCard = isDark ? const Color(0xFF232326) : const Color(0xFFF7F7FA);
    final innerBorder = isDark ? const Color(0x0DFFFFFF) : const Color(0x0A111111);

    return Column(
      key: const ValueKey('balance-card'),
      children: [
        GestureDetector(
          behavior: HitTestBehavior.opaque,
          onTap: loaded ? () => setState(() => _expanded = !_expanded) : null,
          child: Column(
            children: [
              Text(
                'Total Balance',
                style: ZType.balanceCardLabel.copyWith(color: colors.textSecondary),
                textAlign: TextAlign.center,
              ),
              if (loaded)
                Row(
                  mainAxisAlignment: MainAxisAlignment.center,
                  crossAxisAlignment: CrossAxisAlignment.baseline,
                  textBaseline: TextBaseline.alphabetic,
                  children: [
                    Text('Rs :', style: ZType.balanceCurrency.copyWith(color: colors.textSecondary)),
                    const SizedBox(width: 4),
                    Text(
                      '${balance < 0 ? '-' : ''}$integerPart',
                      style: ZType.balanceInteger.copyWith(color: balance < 0 ? colors.red : colors.text),
                    ),
                    Text(
                      '.$decimals',
                      style: ZType.balanceDecimal.copyWith(color: balance < 0 ? colors.red : colors.textSecondary),
                    ),
                  ],
                )
              else
                Container(
                  width: 170,
                  height: 46,
                  margin: const EdgeInsets.only(top: 6, bottom: 8),
                  decoration: BoxDecoration(
                    color: colors.border,
                    borderRadius: BorderRadius.circular(12),
                  ),
                ),
              if (loaded && (pendingOut > 0 || pendingIn > 0 || scheduledIn > 0 || scheduledOut > 0))
                Padding(
                  padding: const EdgeInsets.only(top: 6),
                  child: Wrap(
                    spacing: 16,
                    runSpacing: 4,
                    alignment: WrapAlignment.center,
                    children: [
                      if (pendingOut > 0)
                        _chip(Icons.arrow_upward, 'Rs ${grouped(pendingOut)}', colors.red),
                      if (pendingIn > 0)
                        _chip(Icons.arrow_downward, 'Rs ${grouped(pendingIn)}', colors.green),
                      if (scheduledOut > 0)
                        _chip(Icons.schedule, 'Rs ${grouped(scheduledOut)}', colors.red),
                      if (scheduledIn > 0)
                        _chip(Icons.schedule, 'Rs ${grouped(scheduledIn)}', colors.green),
                    ],
                  ),
                ),
              Padding(
                padding: const EdgeInsets.only(top: 16),
                child: LayoutBuilder(
                  builder: (context, constraints) {
                    final cardWidth = (constraints.maxWidth - 10) / 2;
                    return Row(
                      children: [
                        Expanded(
                          child: _MoneyCard(
                            title: 'Money In',
                            value: groupedIndian(money.moneyIn),
                            delta: '+${groupedIndian(money.inMonth)}',
                            accent: colors.green,
                            series: money.inSeries,
                            sparkWidth: cardWidth * 0.35,
                            background: innerCard,
                            border: innerBorder,
                            colors: colors,
                          ),
                        ),
                        const SizedBox(width: 10),
                        Expanded(
                          child: _MoneyCard(
                            title: 'Money Out',
                            value: groupedIndian(money.moneyOut),
                            delta: '-${groupedIndian(money.outMonth)}',
                            accent: colors.red,
                            series: money.outSeries,
                            sparkWidth: cardWidth * 0.35,
                            background: innerCard,
                            border: innerBorder,
                            colors: colors,
                          ),
                        ),
                      ],
                    );
                  },
                ),
              ),
            ],
          ),
        ),
        ClipRect(
          child: AnimatedAlign(
            alignment: Alignment.topCenter,
            duration: const Duration(milliseconds: 220),
            curve: Curves.easeInOut,
            heightFactor: _expanded && loaded ? 1 : 0,
            child: Container(
              margin: const EdgeInsets.only(top: 8),
              padding: const EdgeInsets.only(top: 6),
              decoration: BoxDecoration(
                border: Border(top: BorderSide(color: colors.separator, width: 0.5)),
              ),
              child: _Breakdown(
                colors: colors,
                pendingIncomeTxs: pendingIncomeTxs,
                pendingExpenseTxs: pendingExpenseTxs,
                scheduledIncomeTxs: scheduledIncomeTxs,
                scheduledExpenseTxs: scheduledExpenseTxs,
                pendingIncome: pendingIn,
                pendingExpenses: pendingOut,
                projected: (summary?.projectedIfSettled ?? 0) + scheduledIn - scheduledOut,
              ),
            ),
          ),
        ),
      ],
    );
  }

  Widget _chip(IconData icon, String label, Color color) {
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Icon(icon, size: 11, color: color),
        const SizedBox(width: 3),
        Text(
          label,
          style: ZType.caption.copyWith(
            fontSize: 13,
            color: color,
            fontWeight: FontWeight.w600,
            height: 1.0,
          ),
        ),
      ],
    );
  }
}

class _MoneyCard extends StatelessWidget {
  const _MoneyCard({
    required this.title,
    required this.value,
    required this.delta,
    required this.accent,
    required this.series,
    required this.sparkWidth,
    required this.background,
    required this.border,
    required this.colors,
  });

  final String title;
  final String value;
  final String delta;
  final Color accent;
  final List<double> series;
  final double sparkWidth;
  final Color background;
  final Color border;
  final ZenColors colors;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
      decoration: BoxDecoration(
        color: background,
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: border, width: 0.5),
      ),
      child: Stack(
        children: [
          Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(title, style: ZType.moneyTitle.copyWith(color: colors.textSecondary)),
              const SizedBox(height: 10),
              FittedBox(
                fit: BoxFit.scaleDown,
                alignment: Alignment.centerLeft,
                child: Text(value, style: ZType.moneyValue.copyWith(color: colors.text)),
              ),
              const SizedBox(height: 2),
              Text(delta, style: ZType.moneyDelta.copyWith(color: accent), maxLines: 1),
            ],
          ),
          Positioned(
            right: -14,
            bottom: 2,
            child: IgnorePointer(
              child: Sparkline(values: series, color: accent, width: sparkWidth),
            ),
          ),
        ],
      ),
    );
  }
}

class _Breakdown extends StatelessWidget {
  const _Breakdown({
    required this.colors,
    required this.pendingIncomeTxs,
    required this.pendingExpenseTxs,
    required this.scheduledIncomeTxs,
    required this.scheduledExpenseTxs,
    required this.pendingIncome,
    required this.pendingExpenses,
    required this.projected,
  });

  final ZenColors colors;
  final List<Transaction> pendingIncomeTxs;
  final List<Transaction> pendingExpenseTxs;
  final List<Transaction> scheduledIncomeTxs;
  final List<Transaction> scheduledExpenseTxs;
  final double pendingIncome;
  final double pendingExpenses;
  final double projected;

  bool get _isEmpty =>
      pendingIncomeTxs.isEmpty &&
      pendingExpenseTxs.isEmpty &&
      scheduledIncomeTxs.isEmpty &&
      scheduledExpenseTxs.isEmpty;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        if (_isEmpty)
          Padding(
            padding: const EdgeInsets.symmetric(vertical: 6),
            child: Opacity(
              opacity: 0.7,
              child: Text(
                'All settled — no pending or scheduled transactions',
                style: ZType.caption.copyWith(fontSize: 11, color: colors.textTertiary, height: 1.3),
                textAlign: TextAlign.center,
              ),
            ),
          ),
        for (var i = 0; i < pendingIncomeTxs.length; i++)
          _txRow(context, pendingIncomeTxs[i],
              first: i == 0, amountColor: colors.textSecondary, prefix: ''),
        if (pendingIncomeTxs.isNotEmpty) ...[
          _border(),
          _total('+Rs ${grouped(pendingIncome)}', colors.green),
        ],
        for (var i = 0; i < pendingExpenseTxs.length; i++)
          _txRow(context, pendingExpenseTxs[i],
              first: i == 0, amountColor: colors.textSecondary, prefix: ''),
        if (pendingExpenseTxs.isNotEmpty) ...[
          _border(),
          _total('-Rs ${grouped(pendingExpenses)}', colors.red),
        ],
        if (scheduledIncomeTxs.isNotEmpty || scheduledExpenseTxs.isNotEmpty) ...[
          const SizedBox(height: 10),
          Text(
            'SCHEDULED',
            style: ZType.caption.copyWith(
              color: colors.textTertiary,
              fontSize: 9,
              letterSpacing: 1,
              height: 1.2,
            ),
          ),
          const SizedBox(height: 4),
          for (final tx in scheduledIncomeTxs) _txRow(context, tx, amountColor: colors.green, prefix: '+'),
          if (scheduledIncomeTxs.isNotEmpty) ...[
            _border(),
            _total(
              '+Rs ${grouped(scheduledIncomeTxs.fold(0.0, (s, tx) => s + tx.amount))}',
              colors.green,
            ),
          ],
          if (scheduledIncomeTxs.isNotEmpty && scheduledExpenseTxs.isNotEmpty)
            const SizedBox(height: 6),
          for (final tx in scheduledExpenseTxs) _txRow(context, tx, amountColor: colors.textSecondary, prefix: ''),
          if (scheduledExpenseTxs.isNotEmpty) ...[
            _border(),
            _total(
              '-Rs ${grouped(scheduledExpenseTxs.fold(0.0, (s, tx) => s + tx.amount))}',
              colors.red,
            ),
          ],
        ],
        if (!_isEmpty) ...[
          Container(height: 0.5, color: colors.separator, margin: const EdgeInsets.only(top: 4, bottom: 3)),
          Padding(
            padding: const EdgeInsets.symmetric(vertical: 10),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.end,
              children: [
                Text('If settled', style: ZType.caption.copyWith(fontSize: 11, color: colors.textTertiary)),
                const SizedBox(width: 6),
                Text('Rs ${grouped(projected)}',
                    style: ZType.breakdownTotal.copyWith(color: colors.text)),
              ],
            ),
          ),
        ],
      ],
    );
  }

  Widget _border() => Container(height: 0.5, color: colors.separator, margin: const EdgeInsets.symmetric(vertical: 3));

  Widget _total(String label, Color color) => Padding(
        padding: const EdgeInsets.symmetric(vertical: 2),
        child: Row(
          mainAxisAlignment: MainAxisAlignment.end,
          children: [Text(label, style: ZType.breakdownTotal.copyWith(color: color))],
        ),
      );

  Widget _txRow(
    BuildContext context,
    Transaction tx, {
    bool first = false,
    required Color amountColor,
    required String prefix,
  }) {
    return Padding(
      padding: EdgeInsets.only(top: first ? 4 : 0, bottom: 3, left: 4, right: 0),
      child: Row(
        children: [
          scheduledPrefix(tx, prefix, colors) ??
              Container(width: 6, height: 6, margin: const EdgeInsets.only(right: 5), decoration: BoxDecoration(color: hexColor(tx.categoryColor), shape: BoxShape.circle)),
          Expanded(
            child: Text(
              tx.name,
              style: ZType.breakdownName.copyWith(color: colors.text, height: 1.3),
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
            ),
          ),
          Text(
            '$prefix Rs ${grouped(tx.amount)}',
            style: ZType.breakdownAmount.copyWith(color: amountColor, height: 1.3),
          ),
        ],
      ),
    );
  }
}

/// Scheduled rows use the category glyph, pending rows use a color dot.
Widget? scheduledPrefix(Transaction tx, String prefix, ZenColors colors) {
  if (prefix.isEmpty) return null;
  return Padding(
    padding: const EdgeInsets.only(right: 2),
    child: CategoryIcon(name: tx.categoryIcon, size: 11, color: hexColor(tx.categoryColor)),
  );
}
