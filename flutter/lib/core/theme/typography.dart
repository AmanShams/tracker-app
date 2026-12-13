import 'package:flutter/widgets.dart';

/// Type scale from `constants/typography.ts`. Colors are applied per widget,
/// so these styles keep only family, size, weight, spacing and line height.
class ZType {
  const ZType._();

  static const String family = 'Inter';

  static const TextStyle display = TextStyle(
    fontFamily: family,
    fontSize: 46,
    fontWeight: FontWeight.w700,
    letterSpacing: -2.2,
    height: 52 / 46,
  );

  static const TextStyle headingLarge = TextStyle(
    fontFamily: family,
    fontSize: 20,
    fontWeight: FontWeight.w600,
    letterSpacing: -1.5,
    height: 28 / 20,
  );

  static const TextStyle headingMedium = TextStyle(
    fontFamily: family,
    fontSize: 15,
    fontWeight: FontWeight.w600,
    letterSpacing: -0.4,
    height: 20 / 15,
  );

  static const TextStyle bodyLarge = TextStyle(
    fontFamily: family,
    fontSize: 16,
    fontWeight: FontWeight.w500,
    letterSpacing: -0.3,
    height: 22 / 16,
  );

  static const TextStyle body = TextStyle(
    fontFamily: family,
    fontSize: 15,
    fontWeight: FontWeight.w500,
    letterSpacing: -0.2,
    height: 20 / 15,
  );

  static const TextStyle bodySmall = TextStyle(
    fontFamily: family,
    fontSize: 13,
    fontWeight: FontWeight.w400,
    height: 18 / 13,
  );

  static const TextStyle caption = TextStyle(
    fontFamily: family,
    fontSize: 11,
    fontWeight: FontWeight.w400,
    letterSpacing: 0,
    height: 14 / 11,
  );

  static const TextStyle statAmount = TextStyle(
    fontFamily: family,
    fontSize: 18,
    fontWeight: FontWeight.w600,
    letterSpacing: -0.6,
    height: 22 / 18,
  );

  static const TextStyle statLabel = TextStyle(
    fontFamily: family,
    fontSize: 12,
    fontWeight: FontWeight.w500,
    letterSpacing: -0.1,
    height: 16 / 12,
  );

  static const TextStyle actionLabel = TextStyle(
    fontFamily: family,
    fontSize: 13,
    fontWeight: FontWeight.w600,
    letterSpacing: -0.2,
    height: 18 / 13,
  );

  static const TextStyle txTitle = TextStyle(
    fontFamily: family,
    fontSize: 15,
    fontWeight: FontWeight.w600,
    letterSpacing: -0.5,
    height: 20 / 15,
  );

  static const TextStyle txSubtitle = TextStyle(
    fontFamily: family,
    fontSize: 12,
    fontWeight: FontWeight.w400,
    letterSpacing: -0.2,
    height: 16 / 12,
  );

  static const TextStyle amountPositive = TextStyle(
    fontFamily: family,
    fontSize: 14,
    fontWeight: FontWeight.w600,
    letterSpacing: -0.4,
    height: 18 / 14,
  );

  static const TextStyle amountNegative = amountPositive;

  static const TextStyle balanceLabel = TextStyle(
    fontFamily: family,
    fontSize: 13,
    fontWeight: FontWeight.w500,
    letterSpacing: -0.2,
    height: 18 / 13,
  );

  static const TextStyle filterInactive = TextStyle(
    fontFamily: family,
    fontSize: 13,
    fontWeight: FontWeight.w500,
    letterSpacing: -0.3,
    height: 18 / 13,
  );

  static const TextStyle filterActive = TextStyle(
    fontFamily: family,
    fontSize: 13,
    fontWeight: FontWeight.w600,
    letterSpacing: -0.3,
    height: 18 / 13,
  );

  static const TextStyle link = TextStyle(
    fontFamily: family,
    fontSize: 13,
    fontWeight: FontWeight.w500,
    letterSpacing: -0.2,
    height: 18 / 13,
  );

  static const TextStyle logo = TextStyle(
    fontFamily: family,
    fontSize: 20,
    fontWeight: FontWeight.w700,
    letterSpacing: -1.2,
  );

  // Inline styles used directly in the old screens.
  static const TextStyle balanceInteger = TextStyle(
    fontFamily: family,
    fontSize: 40,
    fontWeight: FontWeight.w700,
    letterSpacing: -1.6,
    height: 48 / 40,
  );

  static const TextStyle balanceDecimal = TextStyle(
    fontFamily: family,
    fontSize: 22,
    fontWeight: FontWeight.w400,
    letterSpacing: -0.4,
    height: 48 / 22,
  );

  static const TextStyle balanceCurrency = TextStyle(
    fontFamily: family,
    fontSize: 20,
    fontWeight: FontWeight.w500,
    letterSpacing: -0.4,
    height: 48 / 20,
  );

  static const TextStyle balanceCardLabel = TextStyle(
    fontFamily: family,
    fontSize: 13,
    fontWeight: FontWeight.w400,
    letterSpacing: -0.2,
  );

  static const TextStyle moneyTitle = TextStyle(
    fontFamily: family,
    fontSize: 12,
    fontWeight: FontWeight.w500,
    letterSpacing: -0.1,
  );

  static const TextStyle moneyValue = TextStyle(
    fontFamily: family,
    fontSize: 21,
    fontWeight: FontWeight.w400,
    letterSpacing: -0.8,
  );

  static const TextStyle moneyDelta = TextStyle(
    fontFamily: family,
    fontSize: 11,
    fontWeight: FontWeight.w400,
    letterSpacing: -0.1,
  );

  static const TextStyle breakdownName = TextStyle(
    fontFamily: family,
    fontSize: 12,
    fontWeight: FontWeight.w400,
  );

  static const TextStyle breakdownAmount = TextStyle(
    fontFamily: family,
    fontSize: 11,
    fontWeight: FontWeight.w500,
  );

  static const TextStyle breakdownTotal = TextStyle(
    fontFamily: family,
    fontSize: 13,
    fontWeight: FontWeight.w700,
    letterSpacing: -0.3,
  );

  static const TextStyle runningBalance = TextStyle(
    fontFamily: family,
    fontSize: 10,
    fontWeight: FontWeight.w400,
    letterSpacing: -0.2,
  );

  static const TextStyle dateHeader = TextStyle(
    fontFamily: family,
    fontSize: 13,
    fontWeight: FontWeight.w400,
    letterSpacing: -0.3,
  );
}
