import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertTriangle, Check, Clock, Crown, Loader2, ArrowUpRight } from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { useHasRole } from '@/features/auth/hooks';
import {
  useMySubscriptionQuery,
  useInitiatePaymentMutation,
  useChangePlanMutation,
  useMyUpgradeRequestQuery,
} from '@/services/subscriptionApi';
import { getErrorMessage, getApiErrorStatus } from '@/lib/apiError';
import { formatBDT, formatDate, formatNumber, cn } from '@/lib/utils';
import type { Plan } from '@/types/api';
import {
  PLAN_FEATURE_LIST,
  PLAN_NAME,
  PLAN_ORDER,
  PLAN_PRICES,
  PLAN_TAGLINE,
  STATUS_LABEL,
  STATUS_VARIANT,
  daysUntil,
  isLapsed,
  planRank,
} from './planMeta';

export function SubscriptionPage() {
  const navigate = useNavigate();
  const isOwner = useHasRole(['owner']);
  const { data: sub, isLoading } = useMySubscriptionQuery();
  const { data: upgradeRequest } = useMyUpgradeRequestQuery();
  const [initiate, { isLoading: initiating }] = useInitiatePaymentMutation();
  const [changePlan, { isLoading: changing }] = useChangePlanMutation();

  // Confirm dialog state for a direct (no-payment) switch.
  const [pendingPlan, setPendingPlan] = useState<Plan | null>(null);
  const busyPlan = initiating || changing;

  const current = sub?.plan;

  const startUpgrade = async (plan: Plan) => {
    try {
      const session = await initiate({ plan }).unwrap();
      // Hand off to the hosted SSLCommerz checkout.
      window.location.href = session.gatewayUrl;
    } catch (err) {
      if (getApiErrorStatus(err) === 503) {
        // Gateway not configured → manual billing: send money to the platform
        // owner's number and submit the TrxID for verification.
        navigate(`/subscription/upgrade?plan=${plan}`);
        return;
      }
      toast.error(getErrorMessage(err, 'Could not start checkout'));
    }
  };

  const confirmDirectChange = async () => {
    if (!pendingPlan) return;
    try {
      await changePlan({ plan: pendingPlan }).unwrap();
      toast.success(`Switched to ${PLAN_NAME[pendingPlan]}`);
      setPendingPlan(null);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not change plan'));
    }
  };

  const onSelectPlan = (plan: Plan) => {
    if (!current) return;
    if (planRank(plan) > planRank(current)) {
      // Upgrade → paid checkout.
      startUpgrade(plan);
    } else {
      // Downgrade → direct change (no payment).
      setPendingPlan(plan);
    }
  };

  const expiresIn = daysUntil(sub?.subscriptionExpiresAt);
  const lapsed = sub ? isLapsed(sub) : false;

  return (
    <div>
      <PageHeader
        title="Subscription & billing"
        description="Manage your MediPOS plan, limits and renewals."
      />

      {/* Lapsed: the API is blocking everything else — make renewal unmissable. */}
      {lapsed && sub && (
        <Card className="mb-6 border-destructive/50 bg-destructive/5">
          <CardContent className="flex items-start gap-3 p-5">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-destructive" />
            <div>
              <p className="font-semibold text-destructive">
                Your {sub.subscriptionStatus === 'trialing' ? 'free trial' : 'subscription'}{' '}
                {sub.subscriptionExpiresAt
                  ? `expired on ${formatDate(sub.subscriptionExpiresAt)}`
                  : 'has expired'}
                .
              </p>
              <p className="text-sm text-muted-foreground">
                Access to MediPOS is paused until you renew.{' '}
                {isOwner
                  ? 'Choose a plan below to renew.'
                  : 'Ask the account owner to renew the plan.'}
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Manual upgrade request in flight or bounced back. */}
      {upgradeRequest?.status === 'pending' && (
        <Card className="mb-6 border-sky-500/40 bg-sky-500/5">
          <CardContent className="flex items-start gap-3 p-5">
            <Clock className="mt-0.5 h-5 w-5 shrink-0 text-sky-600 dark:text-sky-400" />
            <p className="text-sm">
              Your {PLAN_NAME[upgradeRequest.plan]} upgrade request (TrxID{' '}
              <span className="font-mono">{upgradeRequest.trxId}</span>) is being verified — your
              plan will activate once it's approved.{' '}
              <Link to="/subscription/upgrade" className="font-semibold underline">
                View request
              </Link>
            </p>
          </CardContent>
        </Card>
      )}
      {upgradeRequest?.status === 'rejected' && (
        <Card className="mb-6 border-destructive/50 bg-destructive/5">
          <CardContent className="flex items-start gap-3 p-5">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-destructive" />
            <p className="text-sm">
              Your {PLAN_NAME[upgradeRequest.plan]} upgrade request was rejected
              {upgradeRequest.note ? <>: “{upgradeRequest.note}”</> : ''}.{' '}
              <Link to="/subscription/upgrade" className="font-semibold underline">
                Submit again
              </Link>
            </p>
          </CardContent>
        </Card>
      )}

      {/* Current plan summary */}
      <Card className="mb-6">
        <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
          {isLoading || !sub ? (
            <Skeleton className="h-16 w-full" />
          ) : (
            <>
              <div className="flex items-center gap-4">
                <span className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <Crown className="h-6 w-6" />
                </span>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-xl font-bold">{PLAN_NAME[sub.plan]}</h2>
                    <Badge variant={STATUS_VARIANT[sub.subscriptionStatus]}>
                      {STATUS_LABEL[sub.subscriptionStatus]}
                    </Badge>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {`${formatBDT(PLAN_PRICES[sub.plan])} / month`}
                    {sub.subscriptionExpiresAt && (
                      <>
                        {' · '}
                        {expiresIn !== undefined && expiresIn < 0 ? 'expired' : 'renews'}{' '}
                        {formatDate(sub.subscriptionExpiresAt)}
                      </>
                    )}
                  </p>
                </div>
              </div>
              <div className="flex gap-6 text-sm">
                <div>
                  <p className="text-muted-foreground">Branches</p>
                  <p className="font-semibold">
                    {sub.branchLimit >= 9999 ? 'Unlimited' : formatNumber(sub.branchLimit)}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground">Staff seats</p>
                  <p className="font-semibold">{formatNumber(sub.userLimit)}</p>
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Plan comparison */}
      <div className="grid gap-4 lg:grid-cols-3">
        {PLAN_ORDER.map((plan) => {
          const isCurrent = current === plan;
          const isUpgrade = current ? planRank(plan) > planRank(current) : false;
          return (
            <Card
              key={plan}
              className={cn(
                'flex flex-col',
                isCurrent && 'border-primary ring-1 ring-primary',
                plan === 'platinum' && !isCurrent && 'border-amber-400/50',
              )}
            >
              <CardContent className="flex flex-1 flex-col p-5">
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="text-lg font-bold">{PLAN_NAME[plan]}</h3>
                  {isCurrent && <Badge variant="default">Current</Badge>}
                </div>
                <p className="mb-3 text-sm text-muted-foreground">{PLAN_TAGLINE[plan]}</p>
                <p className="mb-4">
                  <span className="text-2xl font-bold">{formatBDT(PLAN_PRICES[plan])}</span>
                  <span className="text-sm text-muted-foreground"> / month</span>
                </p>

                <ul className="mb-5 space-y-2 text-sm">
                  {PLAN_FEATURE_LIST[plan].map((f) => (
                    <li key={f} className="flex items-start gap-2">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>

                <div className="mt-auto">
                  {!isOwner ? (
                    <p className="text-center text-xs text-muted-foreground">
                      Only the owner can change the plan.
                    </p>
                  ) : isCurrent ? (
                    lapsed ? (
                      <Button
                        className="w-full"
                        disabled={busyPlan}
                        onClick={() => startUpgrade(plan)}
                      >
                        {busyPlan && <Loader2 className="h-4 w-4 animate-spin" />}
                        Renew {PLAN_NAME[plan]}
                      </Button>
                    ) : (
                      <Button variant="outline" className="w-full" disabled>
                        Your plan
                      </Button>
                    )
                  ) : (
                    <Button
                      className="w-full"
                      variant={isUpgrade ? 'default' : 'outline'}
                      disabled={busyPlan}
                      onClick={() => onSelectPlan(plan)}
                    >
                      {busyPlan ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : isUpgrade ? (
                        <ArrowUpRight className="h-4 w-4" />
                      ) : null}
                      {isUpgrade ? `Upgrade to ${PLAN_NAME[plan]}` : `Switch to ${PLAN_NAME[plan]}`}
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <p className="mt-4 text-xs text-muted-foreground">
        Upgrades open secure checkout (SSLCommerz). Your plan activates once payment is confirmed.
      </p>

      <ConfirmDialog
        open={Boolean(pendingPlan)}
        onOpenChange={(o) => !o && setPendingPlan(null)}
        title={pendingPlan ? `Switch to ${PLAN_NAME[pendingPlan]}?` : ''}
        description={
          pendingPlan && current && planRank(pendingPlan) < planRank(current)
            ? 'Downgrading realigns your limits. Existing branches/staff over the new limit are kept, but you won’t be able to add more.'
            : 'This changes your plan immediately without going through payment.'
        }
        confirmLabel="Confirm switch"
        destructive={Boolean(pendingPlan && current && planRank(pendingPlan) < planRank(current))}
        loading={changing}
        onConfirm={confirmDirectChange}
      />
    </div>
  );
}
