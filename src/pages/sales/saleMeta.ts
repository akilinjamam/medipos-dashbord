import type { BadgeProps } from '@/components/ui/badge';
import type { PaymentMethod, ReturnStatus } from '@/types/api';

type Variant = NonNullable<BadgeProps['variant']>;

export const paymentLabel: Record<PaymentMethod, string> = {
  cash: 'Cash',
  bkash: 'bKash',
  nagad: 'Nagad',
  card: 'Card',
  due: 'Due',
};

export const paymentVariant: Record<PaymentMethod, Variant> = {
  cash: 'secondary',
  bkash: 'default',
  nagad: 'default',
  card: 'default',
  due: 'warning',
};

export const returnStatusLabel: Record<ReturnStatus, string> = {
  none: 'No returns',
  partial: 'Partly returned',
  full: 'Fully returned',
};

export const returnStatusVariant: Record<ReturnStatus, Variant> = {
  none: 'secondary',
  partial: 'warning',
  full: 'destructive',
};

/** Net of a sale line: (unitPrice × qty) − discount. */
export function lineNet(unitPrice: number, qty: number, discount: number): number {
  return unitPrice * qty - discount;
}
