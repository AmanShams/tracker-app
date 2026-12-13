import '../models/transaction.dart';

/// Sample rows for UI checks only. They are used when the store is empty and
/// the app is started with `--dart-define=DEMO_DATA=true`. Never written back.
Transaction _demo({
  required String id,
  required String name,
  required double amount,
  required bool income,
  required String categoryName,
  required String icon,
  required String color,
  required String date,
  required String time,
  TransactionStatus status = TransactionStatus.completed,
  String notes = '',
}) {
  return Transaction(
    id: id,
    walletId: 'wallet-main',
    type: income ? TransactionType.income : TransactionType.expense,
    status: status,
    amount: amount,
    name: name,
    notes: notes,
    categoryId: 'c-$id',
    categoryName: categoryName,
    categoryIcon: icon,
    categoryColor: color,
    date: date,
    time: time,
    createdAt: DateTime.now().toIso8601String(),
    updatedAt: DateTime.now().toIso8601String(),
  );
}

final List<Transaction> kDemoTransactions = [
  _demo(id: 'd1', name: 'Salary', amount: 85000, income: true, categoryName: 'Salary', icon: 'salary-color', color: '#10B981', date: '2026-12-01', time: '9:12 am'),
  _demo(id: 'd2', name: 'Rent', amount: 22000, income: false, categoryName: 'Rent', icon: 'rent-color', color: '#6366F1', date: '2026-12-02', time: '11:40 am'),
  _demo(id: 'd3', name: 'Groceries', amount: 4320, income: false, categoryName: 'Grocery', icon: 'grocery-color', color: '#22C55E', date: '2026-12-03', time: '6:05 pm'),
  _demo(id: 'd4', name: 'Freelance invoice', amount: 18000, income: true, categoryName: 'Freelance', icon: 'freelance-color', color: '#4C8EF8', date: '2026-12-04', time: '2:30 pm', status: TransactionStatus.pending),
  _demo(id: 'd5', name: 'Netflix', amount: 649, income: false, categoryName: 'Netflix', icon: 'brand:netflix', color: '#E50914', date: '2026-12-05', time: '8:00 am'),
  _demo(id: 'd6', name: 'Dinner', amount: 2350, income: false, categoryName: 'Food & Dining', icon: 'food-color', color: '#FAA615', date: '2026-12-06', time: '9:48 pm'),
  _demo(id: 'd7', name: 'Bus pass', amount: 1200, income: false, categoryName: 'Transport', icon: 'transport-color', color: '#FAA615', date: '2026-12-07', time: '7:20 am'),
  _demo(id: 'd8', name: 'Gym', amount: 3500, income: false, categoryName: 'Health', icon: 'health-color', color: '#EF4444', date: '2026-12-08', time: '6:10 am', status: TransactionStatus.scheduled),
  _demo(id: 'd9', name: 'Electric bill', amount: 5100, income: false, categoryName: 'Utilities', icon: 'flash-outline', color: '#F59E0B', date: '2026-12-09', time: '10:15 am', status: TransactionStatus.pending),
  _demo(id: 'd10', name: 'Refund', amount: 890, income: true, categoryName: 'Shopping', icon: 'shopping-color', color: '#7BE0A5', date: '2026-12-10', time: '1:05 pm'),
  _demo(id: 'd11', name: 'Coffee', amount: 320, income: false, categoryName: 'Food & Dining', icon: 'food-color', color: '#FAA615', date: '2026-12-11', time: '8:45 am'),
  _demo(id: 'd12', name: 'Spotify', amount: 119, income: false, categoryName: 'Spotify', icon: 'brand:spotify', color: '#1DB954', date: '2026-12-12', time: '12:00 am'),
].reversed.toList();
