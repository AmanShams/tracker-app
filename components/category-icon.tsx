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
import YoutubeBrand from '@thesvg/react-native/icons/youtube';
import type { ComponentType } from 'react';
import type { UiIcon, UiIconProps } from '@thesvg/ui-react-native';
import { CharityIcon } from './icons/charity-icon';
import { EntertainmentIcon } from './icons/entertainment-icon';
import { FamilyIcon } from './icons/family-icon';
import { FoodIcon } from './icons/food-icon';
import { FreelanceIcon } from './icons/freelance-icon';
import { GadgetsIcon } from './icons/gadgets-icon';
import { GroceryIcon } from './icons/grocery-icon';
import { HealthIcon } from './icons/health-icon';
import { HamburgerIcon } from './icons/hamburger-icon';
import { HouseIcon } from './icons/house-icon';
import { RentIcon } from './icons/rent-icon';
import { ShoppingIcon } from './icons/shopping-icon';
import { SparklesIcon } from './icons/sparkles-icon';
import { TransportIcon } from './icons/transport-icon';
import { MonitorGlassIcon } from './monitor-glass-icon';
import { SalaryIcon } from './salary-icon';
import {
  ActivityGlassIcon,
  ArrowLeftRightGlassIcon,
  BellGlassIcon,
  BriefcaseGlassIcon,
  BusGlassIcon,
  CarGlassIcon,
  CircleQuestionMarkGlassIcon,
  ClapperboardGlassIcon,
  CloudGlassIcon,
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
  'salary-color': SalaryIcon as unknown as UiIcon,
  'wallet-outline': WalletBalanceGlassIcon,
  'wallet-balance': WalletBalanceGlassIcon,
  'laptop-outline': ComputerGlassIcon,
  'desktop-outline': ComputerGlassIcon,
  'monitor-glass': MonitorGlassIcon as unknown as UiIcon,
  'freelance-color': FreelanceIcon as unknown as UiIcon,
  'cloud-outline': CloudGlassIcon,
  'briefcase-outline': BriefcaseGlassIcon,

  // Transport
  'transport-color': TransportIcon as unknown as UiIcon,
  'bus-outline': BusGlassIcon,
  'car-outline': CarGlassIcon,
  'train-outline': BusGlassIcon,
  'airplane-outline': PlaneTakeoffGlassIcon,

  // Home / Rent
  'home-outline': HouseGlassIcon,
  'rent-color': RentIcon as unknown as UiIcon,
  'house-color': HouseIcon as unknown as UiIcon,
  'sparkles-color': SparklesIcon as unknown as UiIcon,
  'construct-outline': WrenchGlassIcon,
  'hammer-outline': HammerGlassIcon,

  // Hygiene
  'water-outline': DropletsGlassIcon,

  // Charity
  'charity-color': CharityIcon as unknown as UiIcon,
  'heart-outline': HeartGlassIcon,

  // Food & Dining
  'food-color': FoodIcon as unknown as UiIcon,
  'fast-food-outline': CookieGlassIcon,
  'pizza-outline': CookieGlassIcon,
  'cafe-outline': CoffeeGlassIcon,

  // Grocery
  'grocery-color': GroceryIcon as unknown as UiIcon,

  // Shopping
  'shopping-color': ShoppingIcon as unknown as UiIcon,
  'cart-outline': ShoppingCartGlassIcon,
  'shirt-outline': TagGlassIcon,
  'pricetag-outline': TagGlassIcon,
  'pricetag': TagGlassIcon,

  // Health / Fitness
  'health-color': HealthIcon as unknown as UiIcon,
  'medical-outline': StethoscopeGlassIcon,
  'fitness-outline': HeartbeatGlassIcon,
  'barbell-outline': ActivityGlassIcon,
  'activity-outline': ActivityGlassIcon,

  // Education
  'school-outline': GraduationCapGlassIcon,
  'book-outline': UniversityGlassIcon,

  // Entertainment
  'entertainment-color': EntertainmentIcon as unknown as UiIcon,
  'game-controller-outline': JoystickGlassIcon,
  'film-outline': FilmGlassIcon,
  'color-palette-outline': PaletteGlassIcon,
  'clapperboard-outline': ClapperboardGlassIcon,

  // Bills
  'receipt-outline': ReceiptGlassIcon,
  'card-outline': CreditCardGlassIcon,
  'list-outline': InvoiceGlassIcon,

  // Family & Gifts
  'family-color': FamilyIcon as unknown as UiIcon,
  'people-outline': UsersGlassIcon,
  'gift-outline': GiftGlassIcon,

  // Transfers & Repayments
  'swap-horizontal-outline': ArrowLeftRightGlassIcon,
  'repeat-outline': ArrowLeftRightGlassIcon,

  // Personal
  'sparkles-outline': SparklesGlassIcon,
  'diamond-outline': DiamondGlassIcon,

  // Electronics & Gadgets
  'gadgets-color': GadgetsIcon as unknown as UiIcon,
  'headset-outline': HeadsetGlassIcon,
  'wifi-outline': WifiHighGlassIcon,
  'flash-outline': ZapGlassIcon,

  // Miscellaneous & Notifications
  'help-circle-outline': CircleQuestionMarkGlassIcon,
  'notifications-outline': BellGlassIcon,
  'shapes-outline': ShapesGlassIcon,
  'coins-outline': CoinsGlassIcon,
  'ferris-wheel-outline': FerrisWheelGlassIcon,
  'hamburger-color': HamburgerIcon as unknown as UiIcon,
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
  'brand:figma': brandEntry(FigmaBrand, 'default'),
  'brand:spotify': brandEntry(SpotifyBrand, 'default'),
  'brand:youtube': brandEntry(YoutubeBrand, 'mono'),
  'brand:apple': brandEntry(AppleBrand, 'mono'),
  'brand:google': brandEntry(GoogleBrand, 'default'),
  'brand:notion': brandEntry(NotionBrand, 'mono'),
  'brand:adobe': brandEntry(AdobeBrand, 'default'),
};

const seenIcons = new Set<unknown>();
const uniqueIconKeys: string[] = [];
for (const [key, Icon] of Object.entries(ICON_MAP)) {
  if (!seenIcons.has(Icon)) {
    seenIcons.add(Icon);
    uniqueIconKeys.push(key);
  }
}

export const PICKER_ICON_KEYS: readonly string[] = [...uniqueIconKeys, ...Object.keys(BRAND_MAP)];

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
