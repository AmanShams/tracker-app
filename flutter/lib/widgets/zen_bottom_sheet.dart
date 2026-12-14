import 'package:flutter/material.dart';

import '../core/theme/tokens.dart';
import '../core/theme/typography.dart';

/// Port of `components/ui/bottom-sheet.tsx`.
/// Spring-in, drag down 120 px or flick 0.8 to close, dimmed backdrop.
class ZenBottomSheet extends StatefulWidget {
  const ZenBottomSheet({
    super.key,
    required this.child,
    required this.onClose,
    this.heightRatio = 0.86,
    this.backgroundColor,
    this.fitContent = false,
  });

  final Widget child;
  final VoidCallback onClose;
  final double heightRatio;
  final Color? backgroundColor;

  /// When true, the sheet is as tall as its child (up to [heightRatio] of the
  /// screen) instead of always taking [heightRatio] of the screen.
  final bool fitContent;

  static Future<void> show(
    BuildContext context, {
    required Widget child,
    double heightRatio = 0.86,
    Color? backgroundColor,
    bool fitContent = false,
  }) {
    return showGeneralDialog(
      context: context,
      barrierDismissible: false,
      barrierColor: Colors.transparent,
      transitionDuration: Duration.zero,
      pageBuilder: (context, _, _) => ZenBottomSheet(
        heightRatio: heightRatio,
        backgroundColor: backgroundColor,
        fitContent: fitContent,
        onClose: () => Navigator.of(context).pop(),
        child: child,
      ),
    );
  }

  @override
  State<ZenBottomSheet> createState() => _ZenBottomSheetState();
}

class _ZenBottomSheetState extends State<ZenBottomSheet>
    with SingleTickerProviderStateMixin {
  late final AnimationController _controller = AnimationController(
    vsync: this,
    duration: const Duration(milliseconds: 220),
  );
  late final Animation<double> _backdrop = CurvedAnimation(
    parent: _controller,
    curve: Curves.easeOut,
  );
  late final Animation<double> _slide = Tween<double>(
    begin: 1,
    end: 0,
  ).animate(CurvedAnimation(parent: _controller, curve: Curves.easeOutCubic));

  double _drag = 0;

  @override
  void initState() {
    super.initState();
    _controller.forward();
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  void _close() {
    _controller.reverse().whenComplete(widget.onClose);
  }

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final colors = isDark ? ZenTheme.dark : ZenTheme.light;
    final media = MediaQuery.of(context);
    final height = media.size.height;
    final sheetHeight = (height * widget.heightRatio).clamp(
      0.0,
      height - media.padding.top - 16,
    );

    return AnimatedBuilder(
      animation: _controller,
      builder: (context, _) {
        final dragOffset = _drag < 0 ? 0.0 : _drag;
        return Stack(
          children: [
            Positioned.fill(
              child: GestureDetector(
                onTap: _close,
                child: ColoredBox(
                  color: Colors.black.withValues(alpha: 0.35 * _backdrop.value),
                ),
              ),
            ),
            Positioned(
              left: 0,
              right: 0,
              bottom: 0,
              child: Transform.translate(
                offset: Offset(0, (sheetHeight * _slide.value) + dragOffset),
                child: GestureDetector(
                  onVerticalDragStart: (_) => setState(() => _drag = 0),
                  onVerticalDragUpdate: (details) =>
                      setState(() => _drag += details.delta.dy),
                  onVerticalDragEnd: (details) {
                    final velocity = details.primaryVelocity ?? 0;
                    if (_drag > 120 || velocity > 800) {
                      _close();
                    } else {
                      setState(() => _drag = 0);
                    }
                  },
                  child: Container(
                    height: widget.fitContent ? null : sheetHeight,
                    constraints: widget.fitContent
                        ? BoxConstraints(maxHeight: sheetHeight)
                        : null,
                    decoration: BoxDecoration(
                      color: widget.backgroundColor ?? colors.bg,
                      borderRadius: const BorderRadius.vertical(
                        top: Radius.circular(28),
                      ),
                      boxShadow: [
                        BoxShadow(
                          color: Colors.black.withValues(alpha: 0.18),
                          blurRadius: 40,
                          offset: const Offset(0, -8),
                        ),
                      ],
                    ),
                    child: ClipRRect(
                      borderRadius: const BorderRadius.vertical(
                        top: Radius.circular(28),
                      ),
                      child: Column(
                        mainAxisSize: widget.fitContent
                            ? MainAxisSize.min
                            : MainAxisSize.max,
                        children: [
                          Padding(
                            padding: const EdgeInsets.only(top: 10, bottom: 6),
                            child: Container(
                              width: 38,
                              height: 5,
                              decoration: BoxDecoration(
                                color: colors.textTertiary.withValues(
                                  alpha: 0.5,
                                ),
                                borderRadius: BorderRadius.circular(3),
                              ),
                            ),
                          ),
                          if (widget.fitContent)
                            Flexible(
                              child: Material(
                                type: MaterialType.transparency,
                                child: widget.child,
                              ),
                            )
                          else
                            Expanded(
                              child: Material(
                                type: MaterialType.transparency,
                                child: widget.child,
                              ),
                            ),
                        ],
                      ),
                    ),
                  ),
                ),
              ),
            ),
          ],
        );
      },
    );
  }
}

/// Small helper for the "coming next" sheets of this phase.
class ZenSheetMessage extends StatelessWidget {
  const ZenSheetMessage({
    super.key,
    required this.title,
    required this.message,
    this.onClose,
  });

  final String title;
  final String message;
  final VoidCallback? onClose;

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final colors = isDark ? ZenTheme.dark : ZenTheme.light;
    return Padding(
      padding: const EdgeInsets.fromLTRB(22, 8, 22, 22),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(title, style: ZType.headingLarge.copyWith(color: colors.text)),
          const SizedBox(height: 8),
          Text(
            message,
            style: ZType.bodySmall.copyWith(color: colors.textSecondary),
          ),
          const SizedBox(height: 20),
          GestureDetector(
            onTap: onClose ?? () => Navigator.of(context).pop(),
            child: Container(
              height: 48,
              alignment: Alignment.center,
              decoration: BoxDecoration(
                color: colors.text,
                borderRadius: BorderRadius.circular(100),
              ),
              child: Text(
                'Close',
                style: ZType.actionLabel.copyWith(color: colors.bg),
              ),
            ),
          ),
        ],
      ),
    );
  }
}
