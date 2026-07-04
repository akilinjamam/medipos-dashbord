import { useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useMySubscriptionQuery, subscriptionApi } from '@/services/subscriptionApi';
import { useAppDispatch, useAppSelector } from '@/app/hooks';
import { subscriptionRestored } from '@/features/auth/authSlice';
import { daysUntil, isLapsed } from '@/pages/subscription/planMeta';

type Tone = 'success' | 'warning' | 'error' | 'info';

const toneStyles: Record<Tone, string> = {
  success: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
  warning: 'border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300',
  error: 'border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300',
  info: 'border-sky-500/40 bg-sky-500/10 text-sky-700 dark:text-sky-300',
};

const toneIcon: Record<Tone, typeof Info> = {
  success: CheckCircle2,
  warning: AlertTriangle,
  error: AlertTriangle,
  info: Info,
};

/**
 * App-wide subscription notice: reflects a payment-return result (`?payment=…`)
 * and warns on past-due / canceled / soon-expiring subscriptions. Renders
 * nothing when everything is healthy.
 */
export function SubscriptionBanner() {
  const dispatch = useAppDispatch();
  const [params, setParams] = useSearchParams();
  const payment = params.get('payment');
  const subscriptionExpired = useAppSelector((s) => s.auth.subscriptionExpired);
  const { data: sub } = useMySubscriptionQuery();

  // After a successful return, the server webhook has (likely) activated the
  // plan — refetch so the UI reflects it.
  useEffect(() => {
    if (payment === 'success') dispatch(subscriptionApi.util.invalidateTags(['Subscription', 'Tenant']));
  }, [payment, dispatch]);

  // Subscription refetched healthy while the 402 block flag is set (i.e. the
  // renewal went through) — lift the block so the redirect guard releases.
  useEffect(() => {
    if (subscriptionExpired && sub && !isLapsed(sub)) dispatch(subscriptionRestored());
  }, [subscriptionExpired, sub, dispatch]);

  const clearPayment = () => {
    params.delete('payment');
    setParams(params, { replace: true });
  };

  let banner: { tone: Tone; message: React.ReactNode; dismissible?: boolean } | null = null;

  if (payment === 'success') {
    banner = {
      tone: 'success',
      message: 'Payment received — your subscription is being activated.',
      dismissible: true,
    };
  } else if (payment === 'fail') {
    banner = { tone: 'error', message: 'Payment failed. Your plan was not changed.', dismissible: true };
  } else if (payment === 'cancel') {
    banner = { tone: 'warning', message: 'Payment cancelled. Your plan was not changed.', dismissible: true };
  } else if ((sub && isLapsed(sub)) || subscriptionExpired) {
    banner = {
      tone: 'error',
      message: (
        <>
          Your subscription has expired — access is blocked until you renew.{' '}
          <Link to="/subscription" className="font-semibold underline">
            Renew now
          </Link>
        </>
      ),
    };
  } else if (sub) {
    const left = daysUntil(sub.subscriptionExpiresAt);
    if (sub.subscriptionStatus === 'past_due') {
      banner = {
        tone: 'warning',
        message: (
          <>
            Your last payment didn’t go through.{' '}
            <Link to="/subscription" className="font-semibold underline">
              Renew now
            </Link>{' '}
            to avoid losing features.
          </>
        ),
      };
    } else if (
      sub.plan !== 'silver' &&
      sub.subscriptionStatus === 'active' &&
      left !== undefined &&
      left <= 7
    ) {
      banner = {
        tone: 'warning',
        message: (
          <>
            Your {sub.plan} plan {left <= 0 ? 'expires today' : `expires in ${left} day${left === 1 ? '' : 's'}`}.{' '}
            <Link to="/subscription" className="font-semibold underline">
              Renew
            </Link>{' '}
            to avoid downgrade to Silver.
          </>
        ),
      };
    }
  }

  if (!banner) return null;

  const Icon = toneIcon[banner.tone];

  return (
    <div
      className={cn(
        'mx-auto mb-4 flex max-w-7xl items-center gap-3 rounded-md border px-4 py-3 text-sm',
        toneStyles[banner.tone],
      )}
    >
      <Icon className="h-4 w-4 shrink-0" />
      <span className="flex-1">{banner.message}</span>
      {banner.dismissible && (
        <button type="button" onClick={clearPayment} aria-label="Dismiss" className="opacity-70 hover:opacity-100">
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}
