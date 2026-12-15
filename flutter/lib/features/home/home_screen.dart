import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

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
/// - each part watches its own provider (`select`-style narrow watches).
class HomeScreen extends ConsumerStatefulWidget {
  const HomeScreen({super.key});

  @override
  ConsumerState<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends ConsumerState<HomeScreen> {
  final ScrollController _scroll = ScrollController();

  final GlobalKey _filterAnchor = GlobalKey();

  @override
  void dispose() {
    _scroll.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final colors = isDark ? ZenTheme.dark : ZenTheme.light;

    final txAsync = ref.watch(transactionsProvider);
    final rows = ref.watch(homeRowsProvider);
    final summary = ref.watch(balanceSummaryProvider);

    final isLoading = txAsync.isLoading && summary == null;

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

        ],
      ),
    );
  }
}
