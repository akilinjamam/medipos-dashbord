import {
  LayoutDashboard,
  Pill,
  Boxes,
  ShoppingCart,
  BarChart3,
  Truck,
  ClipboardList,
  Users,
  Building2,
  UserRound,
  CreditCard,
  Bell,
  ArrowLeftRight,
  KeyRound,
  Palette,
  History,
  type LucideIcon,
} from 'lucide-react';
import type { Role } from '@/types/api';
import type { FeatureName } from '@/features/auth/planFeatures';

export interface NavItem {
  label: string;
  to: string;
  icon: LucideIcon;
  /** If set, only these roles see the item. */
  roles?: Role[];
  /** If set, only tenants whose plan enables this feature see the item. */
  feature?: FeatureName;
}

export interface NavSection {
  heading: string;
  items: NavItem[];
}

/**
 * Single source of truth for sidebar nav. Items are filtered at render time by
 * role and plan feature (mirrors server gating philosophy — no scattered
 * `if (plan===...)`/`if (role===...)`). Routes map to pages in `src/pages`.
 */
export const navSections: NavSection[] = [
  {
    heading: 'Overview',
    items: [{ label: 'Dashboard', to: '/', icon: LayoutDashboard }],
  },
  {
    heading: 'Inventory',
    items: [
      { label: 'Products', to: '/products', icon: Pill },
      { label: 'Batches & Stock', to: '/batches', icon: Boxes },
    ],
  },
  {
    heading: 'Sales',
    items: [
      { label: 'Sales History', to: '/sales', icon: ShoppingCart },
      { label: 'Reports', to: '/reports', icon: BarChart3, roles: ['owner', 'manager'] },
    ],
  },
  {
    heading: 'Purchasing',
    items: [
      { label: 'Suppliers', to: '/suppliers', icon: Truck, roles: ['owner', 'manager'] },
      { label: 'Purchase Orders', to: '/purchases', icon: ClipboardList, roles: ['owner', 'manager'] },
      { label: 'Purchase History', to: '/purchases/history', icon: History, roles: ['owner', 'manager'] },
    ],
  },
  {
    heading: 'People',
    items: [
      { label: 'Customers', to: '/customers', icon: UserRound },
      { label: 'Staff', to: '/users', icon: Users, roles: ['owner', 'manager'] },
      { label: 'Branches', to: '/branches', icon: Building2, roles: ['owner'] },
    ],
  },
  {
    heading: 'Platinum',
    items: [
      {
        label: 'Stock Transfers',
        to: '/transfers',
        icon: ArrowLeftRight,
        roles: ['owner', 'manager'],
      },
      { label: 'API Tokens', to: '/api-tokens', icon: KeyRound, roles: ['owner'], feature: 'apiAccess' },
      { label: 'Branding', to: '/branding', icon: Palette, roles: ['owner'], feature: 'whiteLabeling' },
    ],
  },
  {
    heading: 'Account',
    items: [
      { label: 'Subscription', to: '/subscription', icon: CreditCard, roles: ['owner', 'manager'] },
      { label: 'Notifications', to: '/notifications', icon: Bell, feature: 'smsAlerts' },
    ],
  },
];
