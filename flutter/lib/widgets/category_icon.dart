import 'package:flutter/material.dart';
import 'package:flutter_svg/flutter_svg.dart';

import '../core/theme/tokens.dart';
import 'app_icon.dart';

/// Port of `components/category-icon.tsx`.
///
/// Brand/category artwork is rendered from the SVGs in `assets/icons/`, which
/// were copied from the old `components/icons/*.tsx` files. Other keys fall back
/// to a Material glyph, so no category renders blank.
class CategoryIcon extends StatelessWidget {
  const CategoryIcon({
    super.key,
    required this.name,
    this.size = 20,
    this.color = const Color(0xFF111111),
  });

  final String? name;
  final double size;
  final Color color;

  static const Map<String, IconData> _icons = {
    // Income
    'cash-outline': Icons.account_balance_wallet_outlined,
    'salary-color': Icons.payments_outlined,
    'wallet-outline': Icons.account_balance_wallet_outlined,
    'laptop-outline': Icons.laptop_mac_outlined,
    'desktop-outline': Icons.desktop_mac_outlined,
    'freelance-color': Icons.work_outline,
    'cloud-outline': Icons.cloud_outlined,
    'briefcase-outline': Icons.business_center_outlined,

    // Transport
    'transport-color': Icons.directions_bus_filled_outlined,
    'bus-outline': Icons.directions_bus_outlined,
    'car-outline': Icons.directions_car_outlined,
    'train-outline': Icons.train_outlined,
    'airplane-outline': Icons.flight_takeoff,

    // Home / Rent
    'home-outline': Icons.house_outlined,
    'rent-color': Icons.home_work_outlined,
    'house-color': Icons.cottage_outlined,
    'sparkles-color': Icons.auto_awesome_outlined,
    'construct-outline': Icons.build_outlined,
    'hammer-outline': Icons.handyman_outlined,

    // Hygiene
    'water-outline': Icons.water_drop_outlined,

    // Charity
    'charity-color': Icons.volunteer_activism_outlined,
    'heart-outline': Icons.favorite_outline,

    // Food
    'food-color': Icons.restaurant_outlined,
    'fast-food-outline': Icons.lunch_dining_outlined,
    'pizza-outline': Icons.local_pizza_outlined,
    'cafe-outline': Icons.coffee_outlined,

    // Grocery / shopping
    'grocery-color': Icons.shopping_basket_outlined,
    'shopping-color': Icons.shopping_bag_outlined,
    'cart-outline': Icons.shopping_cart_outlined,
    'shirt-outline': Icons.checkroom_outlined,
    'pricetag-outline': Icons.local_offer_outlined,

    // Health
    'health-color': Icons.favorite_border,
    'medical-outline': Icons.medical_services_outlined,
    'fitness-outline': Icons.monitor_heart_outlined,
    'barbell-outline': Icons.fitness_center_outlined,

    // Education / entertainment
    'school-outline': Icons.school_outlined,
    'book-outline': Icons.menu_book_outlined,
    'entertainment-color': Icons.sports_esports_outlined,
    'game-controller-outline': Icons.sports_esports_outlined,
    'film-outline': Icons.movie_outlined,

    // Bills
    'receipt-outline': Icons.receipt_long_outlined,
    'card-outline': Icons.credit_card_outlined,
    'list-outline': Icons.list_alt_outlined,

    // Family & gifts
    'family-color': Icons.people_outline,
    'people-outline': Icons.people_outline,
    'gift-outline': Icons.card_giftcard_outlined,

    // Transfers
    'swap-horizontal-outline': Icons.swap_horiz_rounded,
    'repeat-outline': Icons.repeat_rounded,

    // Misc
    'sparkles-outline': Icons.auto_awesome_outlined,
    'diamond-outline': Icons.diamond_outlined,
    'gadgets-color': Icons.headphones_outlined,
    'headset-outline': Icons.headset_outlined,
    'wifi-outline': Icons.wifi_rounded,
    'flash-outline': Icons.bolt_outlined,
    'help-circle-outline': Icons.help_outline_rounded,
    'notifications-outline': Icons.notifications_none_rounded,
    'shapes-outline': Icons.category_outlined,
    'coins-outline': Icons.paid_outlined,
    'hamburger-color': Icons.lunch_dining_outlined,
    'tag-outline': Icons.sell_outlined,
  };

  /// Keys that have a real SVG asset extracted from the old `.tsx` icons.
  static const Map<String, String> _svgAssets = {
    'salary-color': 'salary',
    'charity-color': 'charity',
    'entertainment-color': 'entertainment',
    'family-color': 'family',
    'food-color': 'food',
    'freelance-color': 'freelance',
    'gadgets-color': 'gadgets',
    'grocery-color': 'grocery',
    'hamburger-color': 'hamburger',
    'health-color': 'health',
    'house-color': 'house',
    'rent-color': 'rent',
    'shopping-color': 'shopping',
    'sparkles-color': 'sparkles',
    'transport-color': 'transport',
  };

  /// Brand logos taken from `node_modules/@thesvg/react-native` (the same
  /// package the old app used). See `tool/extract_brand_svgs.mjs`.
  static const Map<String, String> _brandAssets = {
    'brand:openai': 'brand-openai',
    'brand:claude': 'brand-claude',
    'brand:notion': 'brand-notion',
    'brand:github': 'brand-github',
    'brand:youtube': 'brand-youtube',
    'brand:apple': 'brand-apple',
    'brand:netflix': 'brand-netflix',
    'brand:aws': 'brand-aws',
    'brand:deepseek': 'brand-deepseek',
    'brand:figma': 'brand-figma',
    'brand:spotify': 'brand-spotify',
    'brand:google': 'brand-google',
    'brand:adobe': 'brand-adobe',
  };

  /// Logos that are a single shape, so they follow the category color.
  static const Set<String> _monoBrands = {
    'brand:openai',
    'brand:claude',
    'brand:notion',
    'brand:github',
    'brand:youtube',
    'brand:apple',
    'brand:netflix',
    'brand:aws',
  };

  @override
  Widget build(BuildContext context) {
    final key = name ?? '';

    // Brand logos copied from the old app.
    final brand = _brandAssets[key];
    if (brand != null) {
      return SvgPicture.asset(
        'assets/icons/$brand.svg',
        width: size,
        height: size,
        fit: BoxFit.contain,
        colorFilter: _monoBrands.contains(key)
            ? ColorFilter.mode(color, BlendMode.srcIn)
            : null,
      );
    }

    // Real category SVG artwork copied from the old app.
    final svg = _svgAssets[key];
    if (svg != null) {
      return SvgPicture.asset(
        'assets/icons/$svg.svg',
        width: size,
        height: size,
        fit: BoxFit.contain,
      );
    }

    if (key.startsWith('brand:')) {
      return BrandGlyph(name: key, size: size, color: color);
    }
    return Icon(
      _icons[key] ?? Icons.category_outlined,
      size: size,
      color: color,
    );
  }
}

/// The exact key set the icon picker offers (old `PICKER_ICON_KEYS`).
const List<String> kPickerIconKeys = [
  'salary-color',
  'freelance-color',
  'transport-color',
  'rent-color',
  'house-color',
  'water-outline',
  'charity-color',
  'food-color',
  'grocery-color',
  'shopping-color',
  'health-color',
  'school-outline',
  'entertainment-color',
  'receipt-outline',
  'family-color',
  'brand:apple',
  'brand:google',
  'brand:notion',
  'brand:adobe',
  'brand:netflix',
  'brand:spotify',
  'brand:youtube',
  'brand:github',
  'brand:figma',
  'brand:openai',
  'brand:claude',
  'brand:aws',
  'brand:deepseek',
];

Color categoryColor(String? hex) =>
    hexColor(hex, fallback: const Color(0xFF9CA3AF));
