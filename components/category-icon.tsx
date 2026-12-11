import type { IconProps } from '@thesvg/react-native/createIcon';
import AdobeBrand from '@thesvg/react-native/icons/adobe';
import AwsBrand from '@thesvg/react-native/icons/amazon-web-services';
import ClaudeBrand from '@thesvg/react-native/icons/anthropic';
import AppleBrand from '@thesvg/react-native/icons/apple';
import DeepseekBrand from '@thesvg/react-native/icons/deepseek';
import FigmaBrand from '@thesvg/react-native/icons/figma';
import GithubBrand from '@thesvg/react-native/icons/github';
import GoogleBrand from '@thesvg/react-native/icons/google';
import NetflixBrand from '@thesvg/react-native/icons/netflix';
import NotionBrand from '@thesvg/react-native/icons/notion';
import OpenaiBrand from '@thesvg/react-native/icons/openai';
import SpotifyBrand from '@thesvg/react-native/icons/spotify';
import VercelBrand from '@thesvg/react-native/icons/vercel';
import YoutubeBrand from '@thesvg/react-native/icons/youtube';
import type { ComponentType } from 'react';
import type { UiIcon, UiIconProps } from '@thesvg/ui-react-native';
import {
  ActivityGlassIcon,
  ArrowLeftRightGlassIcon,
  BellGlassIcon,
  BriefcaseGlassIcon,
  BusGlassIcon,
  CarGlassIcon,
  CircleQuestionMarkGlassIcon,
  ClapperboardGlassIcon,
  CoffeeGlassIcon,
  CoinsGlassIcon,
  ComputerGlassIcon,
  CookieGlassIcon,
  CreditCardGlassIcon,
  DiamondGlassIcon,
  DropletsGlassIcon,
  FerrisWheelGlassIcon,
  FilmGlassIcon,
  GiftGlassIcon,
  GraduationCapGlassIcon,
  HammerGlassIcon,
  HeadsetGlassIcon,
  HeartGlassIcon,
  HeartbeatGlassIcon,
  HouseGlassIcon,
  InvoiceGlassIcon,
  JoystickGlassIcon,
  PaletteGlassIcon,
  PlaneTakeoffGlassIcon,
  ReceiptGlassIcon,
  ShapesGlassIcon,
  ShoppingCartGlassIcon,
  SparklesGlassIcon,
  StethoscopeGlassIcon,
  TagGlassIcon,
  UniversityGlassIcon,
  UsersGlassIcon,
  WalletBalanceGlassIcon,
  WifiHighGlassIcon,
  WrenchGlassIcon,
  ZapGlassIcon,
} from '@thesvg/ui-react-native';

/**
 * Maps the icon keys stored on categories (historically Ionicons names) to the
 * theSVG UI "glass" icons. Unknown keys fall back to a neutral glyph so custom
 * or imported categories never render blank.
 */
const ICON_MAP: Record<string, UiIcon> = {
  // Income
  'cash-outline': WalletBalanceGlassIcon,
  'wallet-outline': WalletBalanceGlassIcon,
  'wallet-balance': WalletBalanceGlassIcon,
  'laptop-outline': ComputerGlassIcon,
  'desktop-outline': ComputerGlassIcon,
  'briefcase-outline': BriefcaseGlassIcon,

  // Transport
  'bus-outline': BusGlassIcon,
  'car-outline': CarGlassIcon,
  'train-outline': BusGlassIcon,
  'airplane-outline': PlaneTakeoffGlassIcon,

  // Home / Rent
  'home-outline': HouseGlassIcon,
  'construct-outline': WrenchGlassIcon,
  'hammer-outline': HammerGlassIcon,

  // Hygiene
  'water-outline': DropletsGlassIcon,

  // Charity
  'heart-outline': HeartGlassIcon,

  // Food & Dining
  'fast-food-outline': CookieGlassIcon,
  'pizza-outline': CookieGlassIcon,
  'cafe-outline': CoffeeGlassIcon,

  // Shopping
  'cart-outline': ShoppingCartGlassIcon,
  'shirt-outline': TagGlassIcon,
  'pricetag-outline': TagGlassIcon,
  'pricetag': TagGlassIcon,

  // Health / Fitness
  'medical-outline': StethoscopeGlassIcon,
  'fitness-outline': HeartbeatGlassIcon,
  'barbell-outline': ActivityGlassIcon,
  'activity-outline': ActivityGlassIcon,

  // Education
  'school-outline': GraduationCapGlassIcon,
  'book-outline': UniversityGlassIcon,

  // Entertainment
  'game-controller-outline': JoystickGlassIcon,
  'film-outline': FilmGlassIcon,
  'color-palette-outline': PaletteGlassIcon,
  'clapperboard-outline': ClapperboardGlassIcon,

  // Bills
  'receipt-outline': ReceiptGlassIcon,
  'card-outline': CreditCardGlassIcon,
  'list-outline': InvoiceGlassIcon,

  // Family & Gifts
  'people-outline': UsersGlassIcon,
  'gift-outline': GiftGlassIcon,

  // Transfers & Repayments
  'swap-horizontal-outline': ArrowLeftRightGlassIcon,
  'repeat-outline': ArrowLeftRightGlassIcon,

  // Personal
  'sparkles-outline': SparklesGlassIcon,
  'diamond-outline': DiamondGlassIcon,

  // Electronics & Gadgets
  'headset-outline': HeadsetGlassIcon,
  'wifi-outline': WifiHighGlassIcon,
  'flash-outline': ZapGlassIcon,

  // Miscellaneous & Notifications
  'help-circle-outline': CircleQuestionMarkGlassIcon,
  'notifications-outline': BellGlassIcon,
  'shapes-outline': ShapesGlassIcon,
  'coins-outline': CoinsGlassIcon,
  'ferris-wheel-outline': FerrisWheelGlassIcon,
};

const FALLBACK_ICON = ShapesGlassIcon;

/**
 * Real brand logos for subscription / tech categories. `mono` variants follow
 * `currentColor` so they pick up the category color.
 */
const brandEntry = (Icon: unknown, variant: string) => ({
  Icon: Icon as ComponentType<IconProps>,
  variant,
});

const BRAND_MAP: Record<string, ReturnType<typeof brandEntry>> = {
  'brand:claude': brandEntry(ClaudeBrand, 'mono'),
  'brand:aws': brandEntry(AwsBrand, 'light'),
  'brand:netflix': brandEntry(NetflixBrand, 'mono'),
  'brand:deepseek': brandEntry(DeepseekBrand, 'default'),
  'brand:openai': brandEntry(OpenaiBrand, 'mono'),
  'brand:github': brandEntry(GithubBrand, 'mono'),
  'brand:vercel': brandEntry(VercelBrand, 'mono'),
  'brand:figma': brandEntry(FigmaBrand, 'default'),
  'brand:spotify': brandEntry(SpotifyBrand, 'default'),
  'brand:youtube': brandEntry(YoutubeBrand, 'mono'),
  'brand:apple': brandEntry(AppleBrand, 'mono'),
  'brand:google': brandEntry(GoogleBrand, 'default'),
  'brand:notion': brandEntry(NotionBrand, 'mono'),
  'brand:adobe': brandEntry(AdobeBrand, 'default'),
};

export interface CategoryIconProps extends Omit<UiIconProps, 'name'> {
  name?: string | null;
}

export function CategoryIcon({ name, size = 20, color = '#111111', style }: CategoryIconProps) {
  const brand = name ? BRAND_MAP[name] : undefined;
  if (brand) {
    const Brand = brand.Icon;
    return <Brand size={size} color={color} variant={brand.variant} style={style} />;
  }

  const Icon = (name && ICON_MAP[name]) || FALLBACK_ICON;
  return <Icon size={size} color={color} style={style} />;
}
