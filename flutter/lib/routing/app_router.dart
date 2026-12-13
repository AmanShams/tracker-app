import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../core/theme/tokens.dart';
import '../features/home/home_screen.dart';
import '../features/placeholders/placeholder_screen.dart';
import '../widgets/glass_tab_bar.dart';
import '../widgets/zen_bottom_sheet.dart';

/// Shell with an IndexedStack behind a floating glass tab bar. Each tab keeps
/// its state and its scroll position.
class AppShell extends StatelessWidget {
  const AppShell({super.key, required this.shell});

  final StatefulNavigationShell shell;

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final colors = isDark ? ZenTheme.dark : ZenTheme.light;

    return Scaffold(
      backgroundColor: colors.bg,
      body: Stack(
        children: [
          shell,
          Positioned(
            left: 0,
            right: 0,
            bottom: 0,
            child: GlassTabBar(
              currentIndex: shell.currentIndex,
              onSelect: (index) => shell.goBranch(
                index,
                initialLocation: index == shell.currentIndex,
              ),
              onAdd: () => ZenBottomSheet.show(
                context,
                heightRatio: 0.34,
                child: ZenSheetMessage(
                  title: 'Add transaction',
                  message: 'The keypad form is the next build step. Home is ready '
                      'to list what it saves.',
                  onClose: () => Navigator.of(context).pop(),
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}

final appRouter = GoRouter(
  initialLocation: '/home',
  routes: [
    StatefulShellRoute.indexedStack(
      builder: (context, state, shell) => AppShell(shell: shell),
      branches: [
        StatefulShellBranch(
          routes: [GoRoute(path: '/home', builder: (_, _) => const HomeScreen())],
        ),
        StatefulShellBranch(
          routes: [
            GoRoute(
              path: '/categories',
              builder: (_, _) => const PlaceholderScreen(
                title: 'Categories',
                message: 'Grid, long-press menu and the category form come next.',
              ),
            ),
          ],
        ),
        StatefulShellBranch(
          routes: [
            GoRoute(
              path: '/stats',
              builder: (_, _) => const PlaceholderScreen(
                title: 'Stats',
                message: 'Charts and the heatmap are flagged LATER in REQUIREMENTS.md.',
              ),
            ),
          ],
        ),
        StatefulShellBranch(
          routes: [
            GoRoute(
              path: '/profile',
              builder: (_, _) => const PlaceholderScreen(
                title: 'Profile',
                message: 'Settings, import and export come after the home screen.',
              ),
            ),
          ],
        ),
      ],
    ),
  ],
);
