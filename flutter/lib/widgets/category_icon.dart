import 'package:flutter/material.dart';
import 'package:flutter_svg/flutter_svg.dart';

import '../core/theme/tokens.dart';
import 'app_icon.dart';

/// Port of `components/category-icon.tsx`.
///
/// Brand/category artwork comes from two places: the SVGs in `assets/icons/`
/// copied from the old `components/icons/*.tsx` files, and the line icons in
/// `assets/icons/gen/` from the IconMCP library (MIT). Only an unknown key
/// falls back to a Material glyph, so no category renders blank.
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

  /// Keys drawn by the IconMCP library (https://iconmcp.com), fetched by
  /// `tool/fetch_iconmcp_icons.py` into `assets/icons/gen/<key>.svg`. The file
  /// is one ink colour, so the app tints it with the category colour.
  static const Set<String> _mcpAssets = {
    // Income
    'cash-outline',
    'wallet-outline',
    'laptop-outline',
    'desktop-outline',
    'cloud-outline',
    'briefcase-outline',

    // Transport
    'bus-outline',
    'car-outline',
    'train-outline',
    'airplane-outline',

    // Home / Rent
    'home-outline',
    'construct-outline',
    'hammer-outline',

    // Hygiene
    'water-outline',

    // Charity
    'heart-outline',

    // Food
    'fast-food-outline',
    'pizza-outline',
    'cafe-outline',

    // Grocery / shopping
    'cart-outline',
    'shirt-outline',
    'pricetag-outline',

    // Health
    'medical-outline',
    'fitness-outline',
    'barbell-outline',

    // Education / entertainment
    'school-outline',
    'book-outline',
    'game-controller-outline',
    'film-outline',

    // Bills
    'receipt-outline',
    'card-outline',
    'list-outline',

    // Family & gifts
    'people-outline',
    'gift-outline',

    // Transfers
    'swap-horizontal-outline',
    'repeat-outline',

    // Misc
    'sparkles-outline',
    'diamond-outline',
    'headset-outline',
    'wifi-outline',
    'flash-outline',
    'help-circle-outline',
    'notifications-outline',
    'shapes-outline',
    'coins-outline',
    'tag-outline',
  };

  /// Keys that have a real SVG asset extracted from the old `.tsx` icons.
  static const Map<String, String> _svgAssets = {
    'salary-color': 'salary',
    'charity-color': 'charity',
    'entertainment-color': 'entertainment',
    'family-color': 'family',
    'food-color': 'food',
    'coffee-color': 'coffee',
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

    // Line icons from the IconMCP library, tinted with the category colour.
    if (_mcpAssets.contains(key)) {
      return SvgPicture.asset(
        'assets/icons/gen/$key.svg',
        width: size,
        height: size,
        fit: BoxFit.contain,
        colorFilter: ColorFilter.mode(color, BlendMode.srcIn),
      );
    }

    // Unknown key: keep a glyph so nothing renders blank.
    return Icon(Icons.category_outlined, size: size, color: color);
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
  'coffee-color',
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
