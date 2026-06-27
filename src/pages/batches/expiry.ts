/** Days from today until `date` (negative = already past). */
export function daysUntil(date: string | Date): number {
  const d = typeof date === 'string' ? new Date(date) : date;
  const ms = d.getTime() - Date.now();
  return Math.ceil(ms / (1000 * 60 * 60 * 24));
}

export type ExpiryStatus = 'expired' | 'critical' | 'warning' | 'ok';

/** Bucket an expiry date for badge colouring: ≤0 expired, ≤30 critical, ≤90 warning. */
export function expiryStatus(date: string | Date): ExpiryStatus {
  const d = daysUntil(date);
  if (d <= 0) return 'expired';
  if (d <= 30) return 'critical';
  if (d <= 90) return 'warning';
  return 'ok';
}

export const expiryBadgeVariant: Record<ExpiryStatus, 'destructive' | 'warning' | 'success'> = {
  expired: 'destructive',
  critical: 'destructive',
  warning: 'warning',
  ok: 'success',
};

export function expiryLabel(date: string | Date): string {
  const d = daysUntil(date);
  if (d < 0) return `Expired ${Math.abs(d)}d ago`;
  if (d === 0) return 'Expires today';
  return `${d}d left`;
}
