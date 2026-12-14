import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../core/theme/tokens.dart';
import '../core/theme/typography.dart';

/// Port of `components/action-popup.tsx`: small sheet with a big icon, title,
/// subtitle and an Edit button next to a hold-to-delete button.
class ActionPopup extends StatelessWidget {
  const ActionPopup({
    super.key,
    required this.icon,
    required this.title,
    this.subtitle,
    required this.onEdit,
    required this.onDelete,
  });

  final Widget icon;
  final String title;
  final String? subtitle;
  final VoidCallback onEdit;
  final VoidCallback onDelete;

  static Future<void> show(
    BuildContext context, {
    required Widget icon,
    required String title,
    String? subtitle,
    required VoidCallback onEdit,
    required VoidCallback onDelete,
  }) {
    return showGeneralDialog(
      context: context,
      barrierDismissible: true,
      barrierLabel: 'Close',
      barrierColor: Colors.black.withValues(alpha: 0.35),
      transitionDuration: const Duration(milliseconds: 180),
      pageBuilder: (context, _, _) => Align(
        alignment: Alignment.bottomCenter,
        child: ActionPopup(
          icon: icon,
          title: title,
          subtitle: subtitle,
          onEdit: () {
            Navigator.of(context).pop();
            onEdit();
          },
          onDelete: () {
            Navigator.of(context).pop();
            onDelete();
          },
        ),
      ),
      transitionBuilder: (context, animation, _, child) => SlideTransition(
        position: Tween(begin: const Offset(0, 1), end: Offset.zero).animate(
          CurvedAnimation(parent: animation, curve: Curves.easeOutCubic),
        ),
        child: child,
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final colors = isDark ? ZenTheme.dark : ZenTheme.light;
    final bottomInset = MediaQuery.paddingOf(context).bottom;

    return Material(
      type: MaterialType.transparency,
      child: Container(
        width: double.infinity,
        margin: const EdgeInsets.all(10),
        padding: EdgeInsets.fromLTRB(20, 22, 20, bottomInset + 18),
        decoration: BoxDecoration(
          color: colors.surface,
          borderRadius: BorderRadius.circular(26),
        ),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            icon,
            const SizedBox(height: 12),
            Text(
              title,
              style: ZType.headingMedium.copyWith(
                color: colors.text,
                fontSize: 17,
                decoration: TextDecoration.none,
              ),
              textAlign: TextAlign.center,
              maxLines: 2,
              overflow: TextOverflow.ellipsis,
            ),
            if (subtitle != null) ...[
              const SizedBox(height: 3),
              Text(
                subtitle!,
                style: ZType.txSubtitle.copyWith(
                  color: colors.textSecondary,
                  decoration: TextDecoration.none,
                ),
                textAlign: TextAlign.center,
              ),
            ],
            const SizedBox(height: 18),
            Row(
              children: [
                Expanded(
                  child: _EditButton(
                    color: colors.text,
                    background: isDark
                        ? const Color(0x14FFFFFF)
                        : const Color(0x0A111111),
                    border: isDark
                        ? const Color(0x29FFFFFF)
                        : const Color(0x14111111),
                    onTap: onEdit,
                  ),
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: _HoldDeleteButton(
                    color: colors.red,
                    background: colors.red.withValues(alpha: 0.10),
                    border: colors.red.withValues(alpha: 0.22),
                    onComplete: onDelete,
                  ),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}

class _EditButton extends StatelessWidget {
  const _EditButton({
    required this.color,
    required this.background,
    required this.border,
    required this.onTap,
  });

  final Color color;
  final Color background;
  final Color border;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final radius = BorderRadius.circular(100);
    return Material(
      color: background,
      borderRadius: radius,
      child: InkWell(
        onTap: onTap,
        borderRadius: radius,
        child: Container(
          height: 48,
          alignment: Alignment.center,
          decoration: BoxDecoration(
            borderRadius: radius,
            border: Border.all(color: border, width: 0.5),
          ),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              Icon(Icons.edit_outlined, size: 18, color: color),
              const SizedBox(width: 7),
              Text(
                'Edit',
                style: ZType.body.copyWith(
                  color: color,
                  fontWeight: FontWeight.w500,
                  decoration: TextDecoration.none,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

/// Delete button that only acts after a 2.5 s hold. A red fill grows from the
/// left while the finger stays down, then the label turns to "Deleted".
class _HoldDeleteButton extends StatefulWidget {
  const _HoldDeleteButton({
    required this.color,
    required this.background,
    required this.border,
    required this.onComplete,
  });

  final Color color;
  final Color background;
  final Color border;
  final VoidCallback onComplete;

  @override
  State<_HoldDeleteButton> createState() => _HoldDeleteButtonState();
}

class _HoldDeleteButtonState extends State<_HoldDeleteButton>
    with SingleTickerProviderStateMixin {
  static const Duration _holdDuration = Duration(milliseconds: 2500);

  late final AnimationController _progress = AnimationController(
    vsync: this,
    duration: _holdDuration,
  );

  bool _done = false;
  bool _fired = false;

  @override
  void initState() {
    super.initState();
    _progress.addStatusListener(_onStatus);
  }

  @override
  void dispose() {
    _progress
      ..removeStatusListener(_onStatus)
      ..dispose();
    super.dispose();
  }

  void _onStatus(AnimationStatus status) {
    if (status != AnimationStatus.completed || _fired) return;
    _fired = true;
    HapticFeedback.mediumImpact();
    setState(() => _done = true);

    Future<void>.delayed(const Duration(milliseconds: 700), () {
      if (!mounted) return;
      widget.onComplete();
    });
  }

  void _start(PointerDownEvent _) {
    if (_fired) return;
    HapticFeedback.selectionClick();
    _progress.forward(from: _progress.value);
  }

  void _cancel() {
    if (_fired || _progress.status == AnimationStatus.completed) return;
    _progress.animateBack(0, duration: const Duration(milliseconds: 180));
  }

  @override
  Widget build(BuildContext context) {
    final radius = BorderRadius.circular(100);

    return Listener(
      onPointerDown: _start,
      onPointerUp: (_) => _cancel(),
      onPointerCancel: (_) => _cancel(),
      child: AnimatedBuilder(
        animation: _progress,
        builder: (context, _) {
          final value = _progress.value;
          final color = _done ? const Color(0xFF16A34A) : widget.color;
          final label = _done ? 'Deleted' : (value > 0 ? 'Holding…' : 'Delete');
          final icon = _done
              ? Icons.check_circle_outline
              : Icons.delete_outline;

          return Container(
            height: 48,
            clipBehavior: Clip.antiAlias,
            decoration: BoxDecoration(
              color: widget.background,
              borderRadius: radius,
              border: Border.all(
                color: _done ? color.withValues(alpha: 0.35) : widget.border,
                width: 0.5,
              ),
            ),
            child: Stack(
              children: [
                if (value > 0)
                  Align(
                    alignment: Alignment.centerLeft,
                    child: FractionallySizedBox(
                      widthFactor: value.clamp(0.0, 1.0),
                      heightFactor: 1,
                      child: ColoredBox(
                        color: color.withValues(alpha: _done ? 0.16 : 0.22),
                      ),
                    ),
                  ),
                Center(
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Icon(icon, size: 18, color: color),
                      const SizedBox(width: 7),
                      Text(
                        label,
                        style: ZType.body.copyWith(
                          color: color,
                          fontWeight: FontWeight.w500,
                          decoration: TextDecoration.none,
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          );
        },
      ),
    );
  }
}
