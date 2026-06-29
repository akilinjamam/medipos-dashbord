import type { BadgeProps } from '@/components/ui/badge';
import type { PurchasePaymentStatus, PurchaseStatus } from '@/types/api';

type Variant = NonNullable<BadgeProps['variant']>;

export const statusLabel: Record<PurchaseStatus, string> = {
  pending: 'Pending',
  received: 'Received',
  cancelled: 'Cancelled',
};

export const statusVariant: Record<PurchaseStatus, Variant> = {
  pending: 'warning',
  received: 'success',
  cancelled: 'destructive',
};

export const paymentStatusLabel: Record<PurchasePaymentStatus, string> = {
  unpaid: 'Unpaid',
  partial: 'Partial',
  paid: 'Paid',
};

export const paymentStatusVariant: Record<PurchasePaymentStatus, Variant> = {
  unpaid: 'destructive',
  partial: 'warning',
  paid: 'success',
};
