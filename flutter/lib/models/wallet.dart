/// Mirrors `Wallet` in the React Native `store/walletStore.tsx`.
class Wallet {
  const Wallet({
    required this.id,
    required this.name,
    required this.type,
    required this.icon,
    required this.color,
    this.balance = 0,
    this.currency = 'INR',
    this.isDefault = false,
    this.sortOrder = 0,
    this.isArchived = false,
    required this.createdAt,
    this.archivedAt,
  });

  final String id;
  final String name;

  /// 'cash' | 'bank' | 'digital' | 'savings'
  final String type;
  final String icon;
  final String color;
  final double balance;
  final String currency;
  final bool isDefault;
  final int sortOrder;
  final bool isArchived;
  final String createdAt;
  final String? archivedAt;

  static Wallet fromJson(Map<String, dynamic> json) {
    return Wallet(
      id: '${json['id'] ?? ''}',
      name: '${json['name'] ?? ''}',
      type: '${json['type'] ?? 'cash'}',
      icon: '${json['icon'] ?? 'cash-outline'}',
      color: '${json['color'] ?? '#16A34A'}',
      balance: (json['balance'] as num?)?.toDouble() ?? 0,
      currency: '${json['currency'] ?? 'INR'}',
      isDefault: json['isDefault'] == true,
      sortOrder: (json['sortOrder'] as num?)?.toInt() ?? 0,
      isArchived: json['isArchived'] == true,
      createdAt: '${json['createdAt'] ?? ''}',
      archivedAt: json['archivedAt'] as String?,
    );
  }

  Map<String, dynamic> toJson() => {
        'id': id,
        'name': name,
        'type': type,
        'icon': icon,
        'color': color,
        'balance': balance,
        'currency': currency,
        'isDefault': isDefault,
        'sortOrder': sortOrder,
        'isArchived': isArchived,
        'createdAt': createdAt,
        'archivedAt': archivedAt,
      };
}
