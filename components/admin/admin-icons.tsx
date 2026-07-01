'use client';

import {
  LayoutDashboard,
  FileText,
  Store,
  Heart,
  Star,
  Image as ImageIcon,
  ShoppingCart,
  Users,
  Search,
  Languages,
  Megaphone,
  BarChart3,
  Settings as SettingsIcon,
  ServerCog,
  File,
  Rocket,
  Home,
  Newspaper,
  Box,
  FolderTree,
  Layers,
  SlidersHorizontal,
  CornerUpRight,
  Send,
  Ticket,
  Palette,
  Mail,
  Truck,
  CreditCard,
  Share2,
  Shield,
  KeyRound,
  Activity,
  HeartPulse,
  Circle,
  type LucideIcon,
} from 'lucide-react';

/**
 * Maps the string icon keys in the admin-nav registry (server-safe) to lucide
 * components (client). Keeps the registry importable on the server while the
 * sidebar renders real icons. Unknown keys fall back to a neutral dot.
 */
const ICONS: Record<string, LucideIcon> = {
  dashboard: LayoutDashboard,
  pages: FileText,
  catalog: Store,
  wishlist: Heart,
  reviews: Star,
  media: ImageIcon,
  orders: ShoppingCart,
  customers: Users,
  seo: Search,
  translations: Languages,
  marketing: Megaphone,
  analytics: BarChart3,
  settings: SettingsIcon,
  system: ServerCog,
  file: File,
  landing: Rocket,
  home: Home,
  blog: Newspaper,
  product: Box,
  category: FolderTree,
  collection: Layers,
  configurator: SlidersHorizontal,
  redirect: CornerUpRight,
  campaign: Send,
  discount: Ticket,
  branding: Palette,
  contact: Mail,
  shipping: Truck,
  checkout: CreditCard,
  social: Share2,
  users: Users,
  roles: Shield,
  permissions: KeyRound,
  activity: Activity,
  health: HeartPulse,
};

export function NavIcon({ icon, size = 18, className }: { icon?: string; size?: number; className?: string }) {
  const Icon = (icon && ICONS[icon]) || Circle;
  return <Icon size={size} className={className} aria-hidden="true" />;
}
