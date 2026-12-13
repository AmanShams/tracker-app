/// Mirrors `Category` in the React Native `store/categoryStore.tsx`.
/// Field names and defaults are kept 1:1 so old JSON still loads.
enum CategoryType { income, expense }

class Category {
  const Category({
    required this.id,
    required this.name,
    required this.icon,
    required this.color,
    required this.type,
    this.parentId,
    this.isSystem = false,
    this.isArchived = false,
    this.sortOrder = 0,
    required this.createdAt,
  });

  final String id;
  final String name;
  final String icon;
  final String color;
  final CategoryType type;
  final String? parentId;
  final bool isSystem;
  final bool isArchived;
  final int sortOrder;

  /// Stored consistently as "Mon D, 'YY" in the old app.
  final String createdAt;

  bool get isIncome => type == CategoryType.income;

  Category copyWith({
    String? name,
    String? icon,
    String? color,
    CategoryType? type,
    String? parentId,
    bool? isSystem,
    bool? isArchived,
    int? sortOrder,
  }) {
    return Category(
      id: id,
      name: name ?? this.name,
      icon: icon ?? this.icon,
      color: color ?? this.color,
      type: type ?? this.type,
      parentId: parentId ?? this.parentId,
      isSystem: isSystem ?? this.isSystem,
      isArchived: isArchived ?? this.isArchived,
      sortOrder: sortOrder ?? this.sortOrder,
      createdAt: createdAt,
    );
  }

  static Category fromJson(Map<String, dynamic> json) {
    return Category(
      id: '${json['id'] ?? ''}',
      name: '${json['name'] ?? ''}',
      icon: '${json['icon'] ?? 'tag-outline'}',
      color: '${json['color'] ?? '#9CA3AF'}',
      type: json['type'] == 'income' ? CategoryType.income : CategoryType.expense,
      parentId: json['parentId'] as String?,
      isSystem: json['isSystem'] == true,
      isArchived: json['isArchived'] == true,
      sortOrder: (json['sortOrder'] as num?)?.toInt() ?? 0,
      createdAt: '${json['createdAt'] ?? ''}',
    );
  }

  Map<String, dynamic> toJson() => {
        'id': id,
        'name': name,
        'icon': icon,
        'color': color,
        'type': type.name,
        'parentId': parentId,
        'isSystem': isSystem,
        'isArchived': isArchived,
        'sortOrder': sortOrder,
        'createdAt': createdAt,
      };
}
