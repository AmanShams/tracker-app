import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../core/theme/tokens.dart';
import '../models/category.dart';

/// Port of `components/type-filter.tsx`: the amber Expense / Income pills.
/// Shared by the categories screen and the category form.
class TypeFilter extends StatelessWidget {
  const TypeFilter({
    super.key,
    required this.value,
    required this.onChange,
    this.outsidePadding = 0,
  });

  final CategoryType value;
  final ValueChanged<CategoryType> onChange;
  final double outsidePadding;

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final colors = isDark ? ZenTheme.dark : ZenTheme.light;

    return Padding(
      padding: EdgeInsets.symmetric(horizontal: outsidePadding),
      child: Row(
        children: [
          Expanded(
            child: _Pill(
              label: 'Expense',
              active: value == CategoryType.expense,
              tint: colors.red,
              isDark: isDark,
              textColor: colors.text,
              onTap: () => _pick(CategoryType.expense),
            ),
          ),
          const SizedBox(width: 10),
          Expanded(
            child: _Pill(
              label: 'Income',
              active: value == CategoryType.income,
              tint: colors.green,
              isDark: isDark,
              textColor: colors.text,
              onTap: () => _pick(CategoryType.income),
            ),
          ),
        ],
      ),
    );
  }

  void _pick(CategoryType next) {
    if (next == value) return;
    HapticFeedback.selectionClick();
    onChange(next);
  }
}

class _Pill extends StatelessWidget {
  const _Pill({
    required this.label,
    required this.active,
    required this.tint,
    required this.isDark,
    required this.textColor,
    required this.onTap,
  });

  final String label;
  final bool active;
  final Color tint;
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
          color: active ? const Color(0xFFFBBF24) : tint.withValues(alpha: isDark ? 0.15 : 0.08),
          borderRadius: BorderRadius.circular(999),
          border: Border.all(
            color: active ? const Color(0xFFFBBF24) : Colors.transparent,
            width: 1.5,
          ),
        ),
        alignment: Alignment.center,
        child: Text(
          label,
          style: TextStyle(
            fontFamily: 'Inter',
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
