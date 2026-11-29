import { Car, Fuel, HeartPulse, Lightbulb, Repeat, ShoppingBag, ShoppingBasket, Smartphone, Stethoscope, UtensilsCrossed } from 'lucide-react-native';
import type { LucideIcon } from 'lucide-react-native';

export const CATEGORY_ICON: Record<string, LucideIcon> = {
  Groceries: ShoppingBasket,
  'Food & Drinks': UtensilsCrossed,
  'Bill Payments': Lightbulb,
  Recharge: Smartphone,
  Medical: Stethoscope,
  Fuel: Fuel,
  Shopping: ShoppingBag,
  Transfers: Repeat,
  Insurance: HeartPulse,
  Travel: Car,
};
