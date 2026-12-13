import 'dart:math';

/// Port of `utils/generateId.ts`: `"tx_lx3k9a1b2c"`.
/// Prefix makes IDs readable by entity type and keeps old data distinguishable.
String generateId([String prefix = 'id']) {
  final timestamp = DateTime.now().millisecondsSinceEpoch.toRadixString(36);
  final random = Random().nextInt(0x3FFFFFFF).toRadixString(36).padLeft(7, '0');
  return '${prefix}_$timestamp$random';
}
