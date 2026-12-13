import 'package:flutter/material.dart';

import '../core/theme/tokens.dart';
import '../core/theme/typography.dart';

/// Port of `components/action-popup.tsx`: small sheet with a big icon, title,
/// subtitle and a red Delete row plus an Edit row.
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

    return Container(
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
            style: ZType.headingMedium.copyWith(color: colors.text, fontSize: 17),
            textAlign: TextAlign.center,
            maxLines: 2,
            overflow: TextOverflow.ellipsis,
          ),
          if (subtitle != null) ...[
            const SizedBox(height: 3),
            Text(
              subtitle!,
              style: ZType.txSubtitle.copyWith(color: colors.textSecondary),
              textAlign: TextAlign.center,
            ),
          ],
          const SizedBox(height: 18),
          _row(
            context,
            icon: Icons.edit_outlined,
            label: 'Edit',
            color: colors.text,
            onTap: onEdit,
            colors: colors,
          ),
          Container(height: 0.5, color: colors.separator, margin: const EdgeInsets.symmetric(vertical: 4)),
          _row(
            context,
            icon: Icons.delete_outline,
            label: 'Delete',
            color: colors.red,
            onTap: onDelete,
            colors: colors,
          ),
        ],
      ),
    );
  }

  Widget _row(
    BuildContext context, {
    required IconData icon,
    required String label,
    required Color color,
    required VoidCallback onTap,
    required ZenColors colors,
  }) {
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(14),
      child: Padding(
        padding: const EdgeInsets.symmetric(vertical: 13),
        child: Row(
          children: [
            Icon(icon, size: 19, color: color),
            const SizedBox(width: 10),
            Text(label, style: ZType.body.copyWith(color: color, fontWeight: FontWeight.w600)),
          ],
        ),
      ),
    );
  }
}
