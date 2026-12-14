import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/format/dates.dart';
import '../../core/theme/tokens.dart';
import '../../core/theme/typography.dart';
import '../../core/utils/ids.dart';
import '../../models/category.dart';
import '../../state/providers.dart';
import '../../widgets/app_icon.dart';
import '../../widgets/category_icon.dart';
import '../../widgets/glass_icon_button.dart';
import '../../widgets/type_filter.dart';

/// Swatches shown in the form. Each one is drawn as a diagonal gradient.
const _presetColors = [
  '#10B981',
  '#22C55E',
  '#a3e635',
  '#ffd60a',
  '#faa615',
  '#ff9f0a',
  '#ff375f',
  '#f43f5e',
  '#c665fe',
  '#976aff',
  '#6366F1',
  '#4c8ef8',
  '#15d8fa',
  '#2dd4bf',
  '#64748B',
  '#ff8fab',
];

const _iconGap = 6.0;

/// Port of `app/create-category.tsx`. Opens as a full screen above the tabs.
Future<void> pushCategoryForm(BuildContext context, {String? editId}) {
  return Navigator.of(context, rootNavigator: true).push(
    MaterialPageRoute<void>(builder: (_) => CategoryFormScreen(editId: editId)),
  );
}

class CategoryFormScreen extends ConsumerStatefulWidget {
  const CategoryFormScreen({super.key, this.editId});

  final String? editId;

  @override
  ConsumerState<CategoryFormScreen> createState() => _CategoryFormScreenState();
}

class _CategoryFormScreenState extends ConsumerState<CategoryFormScreen> {
  final TextEditingController _name = TextEditingController();
  CategoryType _type = CategoryType.expense;
  String _icon = kPickerIconKeys.first;
  String _color = _presetColors.first;
  bool _hydrated = false;
  bool _saving = false;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_hydrated) return;
    final id = widget.editId;
    if (id == null) {
      _hydrated = true;
      return;
    }
    final list = ref.read(categoriesProvider).value ?? const <Category>[];
    for (final cat in list) {
      if (cat.id != id) continue;
      _hydrated = true;
      _name.text = cat.name;
      _type = cat.type;
      _icon = cat.icon;
      _color = cat.color;
      break;
    }
  }

  @override
  void dispose() {
    _name.dispose();
    super.dispose();
  }

  Future<void> _save() async {
    final name = _name.text.trim();
    if (name.isEmpty || _saving) return;
    _saving = true;

    final notifier = ref.read(categoriesProvider.notifier);
    final existing = widget.editId;
    if (existing != null) {
      final list = ref.read(categoriesProvider).value ?? const <Category>[];
      Category? original;
      for (final cat in list) {
        if (cat.id == existing) original = cat;
      }
      final base =
          original ??
          Category(
            id: existing,
            name: name,
            icon: _icon,
            color: _color,
            type: _type,
            createdAt: '',
          );
      await notifier.replaceCategory(
        base.copyWith(name: name, icon: _icon, color: _color, type: _type),
      );
    } else {
      await notifier.add(
        Category(
          id: generateId('cat'),
          name: name,
          icon: _icon,
          color: _color,
          type: _type,
          createdAt: shortStoredDate(DateTime.now()),
        ),
      );
    }

    HapticFeedback.selectionClick();
    if (!mounted) return;
    Navigator.of(context).pop();
  }

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final colors = isDark ? ZenTheme.dark : ZenTheme.light;
    final isEdit = widget.editId != null;
    final width = MediaQuery.sizeOf(context).width;
    final iconCell = ((width - 48 - _iconGap * 4) / 5).floorToDouble();

    return Scaffold(
      backgroundColor: colors.bg,
      body: SafeArea(
        bottom: false,
        child: Column(
          children: [
            Padding(
              padding: const EdgeInsets.fromLTRB(16, 10, 16, 15),
              child: Row(
                children: [
                  GlassIconButton(
                    name: AppIconName.close,
                    onTap: () => Navigator.of(context).pop(),
                    accessibilityLabel: 'Close',
                  ),
                  Expanded(
                    child: Text(
                      isEdit ? 'Edit Category' : 'Create Category',
                      textAlign: TextAlign.center,
                      style: ZType.headingMedium.copyWith(
                        fontSize: 18,
                        color: colors.text,
                      ),
                    ),
                  ),
                  const SizedBox(width: 40),
                ],
              ),
            ),
            Expanded(
              child: ListView(
                padding: const EdgeInsets.fromLTRB(24, 0, 24, 24),
                children: [
                  TypeFilter(
                    value: _type,
                    onChange: (next) => setState(() => _type = next),
                  ),
                  const SizedBox(height: 22),
                  Container(
                    decoration: BoxDecoration(
                      border: Border(bottom: BorderSide(color: colors.border)),
                    ),
                    padding: const EdgeInsets.only(bottom: 4),
                    child: TextField(
                      controller: _name,
                      maxLength: 40,
                      textCapitalization: TextCapitalization.words,
                      onChanged: (_) => setState(() {}),
                      style: TextStyle(
                        fontFamily: ZType.family,
                        fontSize: 16,
                        fontWeight: FontWeight.w600,
                        letterSpacing: -0.2,
                        color: colors.text,
                      ),
                      decoration: InputDecoration(
                        counterText: '',
                        border: InputBorder.none,
                        hintText: 'Category name here',
                        hintStyle: TextStyle(
                          fontFamily: ZType.family,
                          fontSize: 16,
                          fontWeight: FontWeight.w600,
                          color: colors.textSecondary,
                        ),
                        contentPadding: const EdgeInsets.symmetric(
                          vertical: 10,
                        ),
                      ),
                    ),
                  ),
                  const SizedBox(height: 18),
                  Container(
                    decoration: BoxDecoration(
                      border: Border(bottom: BorderSide(color: colors.border)),
                    ),
                    padding: const EdgeInsets.only(bottom: 4),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          'Icon',
                          style: ZType.caption.copyWith(
                            fontSize: 13,
                            color: colors.textSecondary,
                          ),
                        ),
                        const SizedBox(height: 6),
                        Wrap(
                          spacing: _iconGap,
                          runSpacing: _iconGap,
                          children: [
                            for (final key in kPickerIconKeys)
                              GestureDetector(
                                onTap: () => setState(() => _icon = key),
                                child: Container(
                                  width: iconCell,
                                  height: 46,
                                  decoration: BoxDecoration(
                                    color: _icon == key
                                        ? (isDark
                                              ? const Color(0xFF1C1C1E)
                                              : const Color(0xFFF2F2F7))
                                        : Colors.transparent,
                                    borderRadius: BorderRadius.circular(14),
                                  ),
                                  alignment: Alignment.center,
                                  child: CategoryIcon(
                                    name: key,
                                    size: 30,
                                    color: _icon == key
                                        ? colors.text
                                        : colors.textSecondary,
                                  ),
                                ),
                              ),
                          ],
                        ),
                        const SizedBox(height: 8),
                      ],
                    ),
                  ),
                  const SizedBox(height: 18),
                  Container(
                    decoration: BoxDecoration(
                      border: Border(bottom: BorderSide(color: colors.border)),
                    ),
                    padding: const EdgeInsets.only(bottom: 4),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          'Color',
                          style: ZType.caption.copyWith(
                            fontSize: 13,
                            color: colors.textSecondary,
                          ),
                        ),
                        const SizedBox(height: 6),
                        Wrap(
                          spacing: 4,
                          runSpacing: 4,
                          children: [
                            for (final hex in _presetColors)
                              GestureDetector(
                                onTap: () => setState(() => _color = hex),
                                child: Container(
                                  width: 34,
                                  height: 34,
                                  decoration: BoxDecoration(
                                    gradient: swatchGradient(hexColor(hex)),
                                    shape: BoxShape.circle,
                                    border: Border.all(
                                      color: _color == hex
                                          ? colors.text
                                          : colors.bg,
                                      width: _color == hex ? 2.5 : 2,
                                    ),
                                  ),
                                ),
                              ),
                          ],
                        ),
                        const SizedBox(height: 8),
                      ],
                    ),
                  ),
                  const SizedBox(height: 24),
                  GestureDetector(
                    onTap: _save,
                    child: Container(
                      height: 54,
                      decoration: BoxDecoration(
                        color: _name.text.trim().isEmpty
                            ? colors.border
                            : colors.primary,
                        borderRadius: BorderRadius.circular(16),
                      ),
                      alignment: Alignment.center,
                      child: Text(
                        isEdit ? 'Update Category' : 'Create Category',
                        style: ZType.actionLabel.copyWith(
                          fontSize: 16,
                          color: isDark ? Colors.black : Colors.white,
                        ),
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}
