/// Mirrors `Transaction` in the React Native `store/transactionStore.tsx`.
/// Dates stay strings ("YYYY-MM-DD" or "MMM D, YYYY") to keep old data intact.
enum TransactionType { income, expense }

enum TransactionStatus { completed, pending, scheduled, cancelled }

class Transaction {
  const Transaction({
    required this.id,
    required this.walletId,
    required this.type,
    required this.status,
    required this.amount,
    this.currency = 'INR',
    required this.name,
    this.notes = '',
    this.tags = const [],
    required this.categoryId,
    required this.categoryName,
    required this.categoryIcon,
    required this.categoryColor,
    this.personId,
    this.originalTxId,
    required this.date,
    required this.time,
    this.executedAt,
    this.scheduledDate,
    this.clearedDate,
    this.isManual = true,
    required this.createdAt,
    required this.updatedAt,
  });

  final String id;
  final String walletId;
  final TransactionType type;
  final TransactionStatus status;
  final double amount;
  final String currency;
  final String name;
  final String notes;
  final List<String> tags;
  final String categoryId;
  final String categoryName;
  final String categoryIcon;
  final String categoryColor;
  final String? personId;
  final String? originalTxId;
  final String date;
  final String time;
  final String? executedAt;
  final String? scheduledDate;
  final String? clearedDate;
  final bool isManual;
  final String createdAt;
  final String updatedAt;

  bool get isIncome => type == TransactionType.income;
  bool get isPending => status == TransactionStatus.pending;
  bool get isScheduled => status == TransactionStatus.scheduled;
  bool get isCancelled => status == TransactionStatus.cancelled;

  Transaction copyWith({
    String? walletId,
    TransactionType? type,
    TransactionStatus? status,
    double? amount,
    String? name,
    String? notes,
    List<String>? tags,
    String? categoryId,
    String? categoryName,
    String? categoryIcon,
    String? categoryColor,
    String? date,
    String? time,
    String? executedAt,
    String? scheduledDate,
    String? clearedDate,
    String? updatedAt,
  }) {
    return Transaction(
      id: id,
      walletId: walletId ?? this.walletId,
      type: type ?? this.type,
      status: status ?? this.status,
      amount: amount ?? this.amount,
      currency: currency,
      name: name ?? this.name,
      notes: notes ?? this.notes,
      tags: tags ?? this.tags,
      categoryId: categoryId ?? this.categoryId,
      categoryName: categoryName ?? this.categoryName,
      categoryIcon: categoryIcon ?? this.categoryIcon,
      categoryColor: categoryColor ?? this.categoryColor,
      personId: personId,
      originalTxId: originalTxId,
      date: date ?? this.date,
      time: time ?? this.time,
      executedAt: executedAt ?? this.executedAt,
      scheduledDate: scheduledDate ?? this.scheduledDate,
      clearedDate: clearedDate ?? this.clearedDate,
      isManual: isManual,
      createdAt: createdAt,
      updatedAt: updatedAt ?? this.updatedAt,
    );
  }

  static TransactionStatus _status(dynamic raw) {
    switch ('$raw') {
      case 'pending':
        return TransactionStatus.pending;
      case 'scheduled':
        return TransactionStatus.scheduled;
      case 'cancelled':
        return TransactionStatus.cancelled;
      default:
        return TransactionStatus.completed;
    }
  }

  static Transaction fromJson(Map<String, dynamic> json) {
    final tags = json['tags'];
    return Transaction(
      id: '${json['id'] ?? ''}',
      walletId: '${json['walletId'] ?? ''}',
      type: json['type'] == 'income' ? TransactionType.income : TransactionType.expense,
      status: _status(json['status']),
      amount: (json['amount'] as num?)?.toDouble() ?? 0,
      currency: '${json['currency'] ?? 'INR'}',
      name: '${json['name'] ?? ''}',
      notes: '${json['notes'] ?? ''}',
      tags: tags is List ? tags.map((e) => '$e').toList() : const [],
      categoryId: '${json['categoryId'] ?? ''}',
      categoryName: '${json['categoryName'] ?? ''}',
      categoryIcon: '${json['categoryIcon'] ?? 'tag-outline'}',
      categoryColor: '${json['categoryColor'] ?? '#9CA3AF'}',
      personId: json['personId'] as String?,
      originalTxId: json['originalTxId'] as String?,
      date: '${json['date'] ?? ''}',
      time: '${json['time'] ?? ''}',
      executedAt: json['executedAt'] as String?,
      scheduledDate: json['scheduledDate'] as String?,
      clearedDate: json['clearedDate'] as String?,
      isManual: json['isManual'] == null ? true : json['isManual'] == true,
      createdAt: '${json['createdAt'] ?? ''}',
      updatedAt: '${json['updatedAt'] ?? ''}',
    );
  }

  /// Same 19 keys that the old export screen writes.
  Map<String, dynamic> toJson() => {
        'name': name,
        'amount': amount,
        'type': type.name,
        'status': status.name,
        'currency': currency,
        'walletId': walletId,
        'categoryId': categoryId,
        'categoryName': categoryName,
        'categoryIcon': categoryIcon,
        'categoryColor': categoryColor,
        'personId': personId,
        'originalTxId': originalTxId,
        'date': date,
        'time': time,
        'scheduledDate': scheduledDate,
        'executedAt': executedAt,
        'clearedDate': clearedDate,
        'notes': notes,
        'tags': tags,
      };
}

/// Lightweight row model for charts (old `ChartTransaction`).
class ChartTransaction {
  const ChartTransaction({
    required this.id,
    required this.name,
    required this.amount,
    required this.type,
    required this.status,
    required this.date,
    required this.categoryName,
    required this.categoryColor,
  });

  final String id;
  final String name;
  final double amount;
  final TransactionType type;
  final TransactionStatus status;
  final String date;
  final String categoryName;
  final String categoryColor;

  factory ChartTransaction.fromTransaction(Transaction tx) => ChartTransaction(
        id: tx.id,
        name: tx.name,
        amount: tx.amount,
        type: tx.type,
        status: tx.status,
        date: tx.date,
        categoryName: tx.categoryName,
        categoryColor: tx.categoryColor,
      );
}
