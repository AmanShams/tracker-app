import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/format/money.dart';
import '../../core/theme/tokens.dart';
import '../../core/theme/typography.dart';
import '../../state/providers.dart';
import '../../widgets/main_header.dart';
import 'balance_card.dart';
import 'filter_row.dart';
import 'home_state.dart';
import 'transaction_row.dart';

/// Port of `app/(tabs)/index.tsx`.
///
/// Performance shape:
/// - one lazy sliver list, no `Column` of every row;
/// - the header collapse animates on its own controller (no setState per frame);
/// - each part watches its own provider (`select`-style narrow watches).
class HomeScreen extends ConsumerStatefulWidget {
  const HomeScreen({super.key});

  @override
  ConsumerState<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends ConsumerState<HomeScreen>
    with SingleTickerProviderStateMixin {
  final ScrollController _scroll = ScrollController();
  late final AnimationController _collapse = AnimationController(
    vsync: this,
    duration: const Duration(milliseconds: 220),
  );

  final GlobalKey _filterAnchor = GlobalKey();
  final GlobalKey _compactFilterAnchor = GlobalKey();

  bool _collapsed = false;

  @override
  void initState() {
    super.initState();
    _scroll.addListener(_onScroll);
  }

  @override
  void dispose() {
    _scroll
      ..removeListener(_onScroll)
      ..dispose();
    _collapse.dispose();
    super.dispose();
  }

  void _onScroll() {
    final offset = _scroll.offset;
    if (!_collapsed && offset > 50) {
      _collapsed = true;
      setState(() {});
      _collapse.forward();
    } else if (_collapsed && offset < 12) {
      _collapsed = false;
      setState(() {});
      _collapse.reverse();
    }
  }

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final colors = isDark ? ZenTheme.dark : ZenTheme.light;
    final symbol = ref.watch(currencySymbolProvider);

    final txAsync = ref.watch(transactionsProvider);
    final rows = ref.watch(homeRowsProvider);
    final summary = ref.watch(balanceSummaryProvider);

    final isLoading = txAsync.isLoading && summary == null;
    final balanceStr = (summary?.totalBalance ?? 0).abs().toStringAsFixed(2);
    final dot = balanceStr.indexOf('.');
    final integerPart = grouped(int.parse(balanceStr.substring(0, dot)));
    final decimals = balanceStr.substring(dot + 1);
    final negative = (summary?.totalBalance ?? 0) < 0;

    return ColoredBox(
      color: colors.bg,
      child: Stack(
        children: [
          CustomScrollView(
            controller: _scroll,
            slivers: [
              SliverToBoxAdapter(
                child: Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 16),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      const MainHeader(),
                      const SizedBox(height: 10),
                      const BalanceCard(),
                      Padding(
                        padding: const EdgeInsets.only(top: 10, bottom: 4),
                        child: Padding(
                          padding: const EdgeInsets.symmetric(horizontal: 0),
                          child: FilterRow(anchorKey: _filterAnchor),
                        ),
                      ),
                    ],
                  ),
                ),
              ),
              if (isLoading)
                SliverToBoxAdapter(
                  child: Padding(
                    padding: const EdgeInsets.only(top: 20),
                    child: Center(
                      child: Text(
                        'Loading transactions…',
                        style: ZType.caption.copyWith(
                          fontSize: 12,
                          color: colors.textTertiary,
                        ),
                      ),
                    ),
                  ),
                )
              else
                SliverPadding(
                  padding: const EdgeInsets.symmetric(horizontal: 14),
                  sliver: SliverList.builder(
                    itemCount: rows.length,
                    itemBuilder: (context, index) {
                      final row = rows[index];
                      switch (row) {
                        case DateRow():
                          return DateGroupHeader(label: row.label);
                        case TxRow():
                          return TransactionRow(
                            tx: row.tx,
                            runningBalance: row.runningBalance,
                            lastInGroup: row.lastInGroup,
                          );
                        case SizedBoxRow():
                          return const SizedBox(height: 6);
                      }
                    },
                  ),
                ),
              if (!isLoading && rows.isEmpty)
                SliverToBoxAdapter(
                  child: Padding(
                    padding: const EdgeInsets.only(top: 40),
                    child: Center(
                      child: Text(
                        'No transactions found',
                        style: TextStyle(
                          fontFamily: ZType.family,
                          fontSize: 14,
                          color: colors.textTertiary,
                        ),
                      ),
                    ),
                  ),
                ),
              const SliverToBoxAdapter(child: SizedBox(height: 150)),
            ],
          ),

          // Pinned compact header: total + filters, fades in after 50 px.
          Positioned(
            top: 0,
            left: 0,
            right: 0,
            child: IgnorePointer(
              ignoring: !_collapsed,
              child: AnimatedBuilder(
                animation: _collapse,
                builder: (context, child) {
                  final t = _collapse.value;
                  return Opacity(
                    opacity: t,
                    child: Transform.translate(
                      offset: Offset(0, -12 * (1 - t)),
                      child: child,
                    ),
                  );
                },
                child: Container(
                  color: colors.bg,
                  padding: EdgeInsets.only(
                    top: MediaQuery.paddingOf(context).top + 4,
                    bottom: 4,
                  ),
                  child: Column(
                    children: [
                      Padding(
                        padding: const EdgeInsets.symmetric(horizontal: 14),
                        child: Row(
                          crossAxisAlignment: CrossAxisAlignment.baseline,
                          textBaseline: TextBaseline.alphabetic,
                          children: [
                            Text(
                              '$symbol :',
                              style: ZType.balanceCurrency.copyWith(
                                color: colors.textSecondary,
                              ),
                            ),
                            const SizedBox(width: 4),
                            Text(
                              '${negative ? '-' : ''}$integerPart',
                              style: ZType.balanceInteger.copyWith(
                                color: negative ? colors.red : colors.text,
                              ),
                            ),
                            Text(
                              '.$decimals',
                              style: ZType.balanceDecimal.copyWith(
                                color: negative
                                    ? colors.red
                                    : colors.textSecondary,
                              ),
                            ),
                          ],
                        ),
                      ),
                      Padding(
                        padding: const EdgeInsets.only(
                          left: 14,
                          right: 14,
                          top: 2,
                        ),
                        child: FilterRow(anchorKey: _compactFilterAnchor),
                      ),
                    ],
                  ),
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}
