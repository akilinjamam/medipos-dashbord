import { useState } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router-dom';
import { AlertTriangle, ArrowLeft, CheckCircle2, Clock, Loader2, Send, Smartphone } from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { useHasRole } from '@/features/auth/hooks';
import {
  useMyUpgradeRequestQuery,
  usePaymentInfoQuery,
  useRequestUpgradeMutation,
} from '@/services/subscriptionApi';
import { getErrorMessage } from '@/lib/apiError';
import { formatBDT, formatDate } from '@/lib/utils';
import type { Plan } from '@/types/api';
import { PLAN_NAME, PLAN_ORDER } from './planMeta';

const isPlan = (v: string | null): v is Plan => v === 'silver' || v === 'gold' || v === 'platinum';

/**
 * Manual upgrade (payment gateway disabled): the tenant owner sends the plan
 * price to the platform owner's personal bKash/Nagad number, submits the
 * TrxID here, and the platform owner verifies + activates from the owner
 * console. The page shows the request status while one is pending.
 */
export function ManualUpgradePage() {
  const [params] = useSearchParams();
  const isOwner = useHasRole(['owner']);
  const { data: info, isLoading: infoLoading } = usePaymentInfoQuery();
  const { data: request, isLoading: requestLoading } = useMyUpgradeRequestQuery();
  const [submitRequest, { isLoading: submitting }] = useRequestUpgradeMutation();

  const [plan, setPlan] = useState<Plan>(() => {
    const p = params.get('plan');
    return isPlan(p) ? p : 'gold';
  });
  const [method, setMethod] = useState<'bkash' | 'nagad'>('bkash');
  const [trxId, setTrxId] = useState('');

  if (infoLoading || requestLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-64 w-full max-w-xl" />
      </div>
    );
  }

  // Gateway is live — this page has no business existing; use real checkout.
  if (info && !info.manual) return <Navigate to="/subscription" replace />;

  const amount = info?.prices[plan] ?? 0;
  const methods = [
    { value: 'bkash' as const, label: 'bKash', number: info?.bkashNumber },
    { value: 'nagad' as const, label: 'Nagad', number: info?.nagadNumber },
  ].filter((m) => m.number);
  const activeMethod = methods.find((m) => m.value === method) ?? methods[0];

  const onSubmit = async () => {
    if (!activeMethod) return;
    try {
      await submitRequest({ plan, method: activeMethod.value, trxId: trxId.trim() }).unwrap();
      toast.success('Request submitted — we will verify your payment and activate the plan.');
      setTrxId('');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not submit the request'));
    }
  };

  return (
    <div>
      <PageHeader
        title="Manual plan upgrade"
        description="Send the amount to our payment number, then submit the transaction ID for verification."
      />

      <Button variant="ghost" size="sm" asChild className="mb-4">
        <Link to="/subscription">
          <ArrowLeft className="mr-1 h-4 w-4" /> Back to plans
        </Link>
      </Button>

      {request?.status === 'pending' ? (
        <Card className="max-w-xl border-sky-500/40 bg-sky-500/5">
          <CardContent className="flex items-start gap-3 p-5">
            <Clock className="mt-0.5 h-5 w-5 shrink-0 text-sky-600 dark:text-sky-400" />
            <div className="space-y-1 text-sm">
              <p className="font-semibold">Your upgrade request is being verified.</p>
              <p>
                {PLAN_NAME[request.plan]} — {formatBDT(request.amount)} via{' '}
                {request.method === 'bkash' ? 'bKash' : 'Nagad'}, TrxID{' '}
                <span className="font-mono">{request.trxId}</span>, submitted{' '}
                {formatDate(request.createdAt)}.
              </p>
              <p className="text-muted-foreground">
                Your plan activates automatically as soon as we confirm the payment. No further
                action is needed.
              </p>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="max-w-xl space-y-4">
          {request?.status === 'rejected' && (
            <Card className="border-destructive/50 bg-destructive/5">
              <CardContent className="flex items-start gap-3 p-5 text-sm">
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-destructive" />
                <p>
                  Your previous request ({PLAN_NAME[request.plan]}, TrxID{' '}
                  <span className="font-mono">{request.trxId}</span>) was rejected
                  {request.note ? <>: “{request.note}”</> : ''}. Please check the details and
                  submit again.
                </p>
              </CardContent>
            </Card>
          )}
          {request?.status === 'approved' && (
            <Card className="border-emerald-500/40 bg-emerald-500/5">
              <CardContent className="flex items-start gap-3 p-5 text-sm">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                <p>
                  Your last request ({PLAN_NAME[request.plan]}) was approved and activated. Submit
                  a new one below to upgrade or renew again.
                </p>
              </CardContent>
            </Card>
          )}

          {methods.length === 0 ? (
            <Card>
              <CardContent className="p-5 text-sm text-muted-foreground">
                Manual payments are not set up yet.{' '}
                {info?.supportContact
                  ? `Please contact ${info.supportContact} to upgrade.`
                  : 'Please contact support to upgrade.'}
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Pay &amp; submit for verification</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="rounded-md border bg-muted/40 p-4 text-sm">
                  <p className="mb-2 font-medium">
                    1. Send {formatBDT(amount)} (Send Money) to:
                  </p>
                  <ul className="space-y-1">
                    {methods.map((m) => (
                      <li key={m.value} className="flex items-center gap-2">
                        <Smartphone className="h-4 w-4 text-muted-foreground" />
                        <span className="font-medium">{m.label}:</span>
                        <span className="font-mono">{m.number}</span>
                      </li>
                    ))}
                  </ul>
                  <p className="mt-2 text-muted-foreground">
                    2. Enter the transaction ID (TrxID) from the confirmation SMS below.
                  </p>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="mu-plan">Plan</Label>
                    <Select
                      id="mu-plan"
                      value={plan}
                      onChange={(e) => setPlan(e.target.value as Plan)}
                    >
                      {PLAN_ORDER.map((p) => (
                        <option key={p} value={p}>
                          {PLAN_NAME[p]} — {formatBDT(info?.prices[p] ?? 0)}/month
                        </option>
                      ))}
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="mu-amount">Amount to send</Label>
                    <Input id="mu-amount" value={formatBDT(amount)} readOnly disabled />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="mu-method">Paid via</Label>
                    <Select
                      id="mu-method"
                      value={activeMethod?.value}
                      onChange={(e) => setMethod(e.target.value as 'bkash' | 'nagad')}
                    >
                      {methods.map((m) => (
                        <option key={m.value} value={m.value}>
                          {m.label}
                        </option>
                      ))}
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="mu-trxid">Transaction ID (TrxID)</Label>
                    <Input
                      id="mu-trxid"
                      placeholder="e.g. 9HK7A2B3CD"
                      value={trxId}
                      onChange={(e) => setTrxId(e.target.value)}
                    />
                  </div>
                </div>

                {!isOwner && (
                  <p className="text-sm text-muted-foreground">
                    Only the account owner can submit an upgrade request.
                  </p>
                )}

                <Button
                  className="w-full sm:w-auto"
                  disabled={!isOwner || submitting || trxId.trim().length < 4}
                  onClick={onSubmit}
                >
                  {submitting ? (
                    <Loader2 className="mr-1 h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="mr-1 h-4 w-4" />
                  )}
                  Submit for verification
                </Button>
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
