import { Fragment, useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, History, Wallet } from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Select } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { SettleDueDialog } from '@/components/common/SettleDueDialog';
import {
  useListPurchasesQuery,
  useListPurchasePaymentsQuery,
  useListAllPurchaseReturnsQuery,
  useRecordPurchasePaymentMutation,
} from '@/services/purchaseApi';
import { useListSuppliersQuery } from '@/services/supplierApi';
import { useSelectedBranch } from '@/features/ui/useSelectedBranch';
import { getErrorMessage } from '@/lib/apiError';
import { formatBDT, formatDate } from '@/lib/utils';
import type { Purchase } from '@/types/api';
import { paymentStatusLabel, paymentStatusVariant } from './purchaseMeta';

/**
 * Per-PO supplier payment ledger: each received order with its total (net of
 * returns), the payment installments recorded against it, and the remaining
 * due. Payments are recorded here per order; supplier-level settle-due on the
 * Suppliers page stays for general account settlement.
 */
export function PurchaseHistoryPage() {
  const { data: suppliers = [] } = useListSuppliersQuery();
  const { branchParam } = useSelectedBranch();

  const [supplierId, setSupplierId] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [payingPurchase, setPayingPurchase] = useState<Purchase | null>(null);

  const listQuery = useMemo(
    () => ({
      branchId: branchParam,
      supplierId: supplierId || undefined,
      status: 'received' as const,
    }),
    [branchParam, supplierId],
  );

  const { data: purchases = [], isLoading, error } = useListPurchasesQuery(listQuery);
  const { data: payments = [] } = useListPurchasePaymentsQuery({
    supplierId: supplierId || undefined,
  });
  const { data: returns = [] } = useListAllPurchaseReturnsQuery({
    supplierId: supplierId || undefined,
  });
  const [recordPayment, { isLoading: paying }] = useRecordPurchasePaymentMutation();

  const supplierName = (id: string) => suppliers.find((s) => s.id === id)?.name ?? id;

  const paymentsByPurchase = useMemo(() => {
    const map = new Map<string, typeof payments>();
    for (const p of payments) {
      const list = map.get(p.purchaseId) ?? [];
      list.push(p);
      map.set(p.purchaseId, list);
    }
    return map;
  }, [payments]);

  const returnedByPurchase = useMemo(() => {
    const map = new Map<string, number>();
    for (const r of returns) map.set(r.purchaseId, (map.get(r.purchaseId) ?? 0) + r.totalAmount);
    return map;
  }, [returns]);

  // Payable per PO = total net of returns; due = payable − paid (credit clamps to 0).
  const dueFor = (p: Purchase) =>
    Math.max(0, p.totalAmount - (returnedByPurchase.get(p.id) ?? 0) - p.amountPaid);

  const totals = useMemo(() => {
    let purchased = 0;
    let paid = 0;
    let due = 0;
    for (const p of purchases) {
      const net = p.totalAmount - (returnedByPurchase.get(p.id) ?? 0);
      purchased += net;
      paid += p.amountPaid;
      due += Math.max(0, net - p.amountPaid);
    }
    return { purchased, paid, due };
  }, [purchases, returnedByPurchase]);

  const doRecordPayment = async (amount: number) => {
    if (!payingPurchase) return;
    try {
      await recordPayment({ purchaseId: payingPurchase.id, amount }).unwrap();
      toast.success('Payment recorded — supplier due updated');
      setPayingPurchase(null);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not record the payment'));
    }
  };

  return (
    <div>
      <PageHeader
        title="Purchase history"
        description="Every received order with its payment installments and remaining due."
      />

      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        <Card className="p-4">
          <p className="text-sm text-muted-foreground">Total purchased</p>
          <p className="mt-1 text-2xl font-semibold tabular-nums">{formatBDT(totals.purchased)}</p>
        </Card>
        <Card className="p-4">
          <p className="text-sm text-muted-foreground">Total paid</p>
          <p className="mt-1 text-2xl font-semibold tabular-nums text-emerald-600">
            {formatBDT(totals.paid)}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-sm text-muted-foreground">Total due</p>
          <p className="mt-1 text-2xl font-semibold tabular-nums text-rose-600">
            {formatBDT(totals.due)}
          </p>
        </Card>
      </div>

      <Card className="p-4">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
          <Select value={supplierId} onChange={(e) => setSupplierId(e.target.value)} className="sm:w-48">
            <option value="">All suppliers</option>
            {suppliers.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </Select>
        </div>

        {error ? (
          <div className="py-12 text-center text-sm text-destructive">
            {getErrorMessage(error, 'Could not load purchase history')}
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-8" />
                <TableHead>PO</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Supplier</TableHead>
                <TableHead className="text-right">Total</TableHead>
                <TableHead className="text-right">Returned</TableHead>
                <TableHead className="text-right">Paid</TableHead>
                <TableHead className="text-right">Due</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array.from({ length: 6 }).map((_, i) => (
                  <TableRow key={i}>
                    {Array.from({ length: 9 }).map((__, j) => (
                      <TableCell key={j}>
                        <Skeleton className="h-5 w-full" />
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              ) : purchases.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={9}>
                    <div className="flex flex-col items-center gap-2 py-12 text-muted-foreground">
                      <History className="h-8 w-8 opacity-40" />
                      <p className="text-sm">No received purchases match these filters.</p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                purchases.map((p) => {
                  const poPayments = paymentsByPurchase.get(p.id) ?? [];
                  const returned = returnedByPurchase.get(p.id) ?? 0;
                  const due = dueFor(p);
                  const initialPaid = p.amountPaid - poPayments.reduce((s, x) => s + x.amount, 0);
                  const expanded = expandedId === p.id;
                  return (
                    <Fragment key={p.id}>
                      <TableRow
                        onClick={() => setExpandedId(expanded ? null : p.id)}
                        className="cursor-pointer"
                      >
                        <TableCell className="text-muted-foreground">
                          {expanded ? (
                            <ChevronDown className="h-4 w-4" />
                          ) : (
                            <ChevronRight className="h-4 w-4" />
                          )}
                        </TableCell>
                        <TableCell className="font-medium">#{p.id.slice(-6).toUpperCase()}</TableCell>
                        <TableCell className="text-muted-foreground">{formatDate(p.createdAt)}</TableCell>
                        <TableCell className="text-muted-foreground">{supplierName(p.supplierId)}</TableCell>
                        <TableCell className="text-right tabular-nums">{formatBDT(p.totalAmount)}</TableCell>
                        <TableCell className="text-right tabular-nums text-muted-foreground">
                          {returned > 0 ? `−${formatBDT(returned)}` : '—'}
                        </TableCell>
                        <TableCell className="text-right tabular-nums">{formatBDT(p.amountPaid)}</TableCell>
                        <TableCell
                          className={`text-right tabular-nums ${due > 0 ? 'text-rose-600' : 'text-muted-foreground'}`}
                        >
                          {formatBDT(due)}
                        </TableCell>
                        <TableCell>
                          <Badge variant={paymentStatusVariant[p.paymentStatus]}>
                            {paymentStatusLabel[p.paymentStatus]}
                          </Badge>
                        </TableCell>
                      </TableRow>

                      {expanded && (
                        <TableRow className="hover:bg-transparent">
                          <TableCell colSpan={9} className="bg-muted/30">
                            <div className="space-y-2 py-2">
                              <p className="text-sm font-medium">Payment history</p>
                              {initialPaid <= 0 && poPayments.length === 0 ? (
                                <p className="text-sm text-muted-foreground">
                                  No payments recorded yet.
                                </p>
                              ) : (
                                <div className="space-y-1 text-sm">
                                  {initialPaid > 0 && (
                                    <div className="flex justify-between">
                                      <span className="text-muted-foreground">
                                        {formatDate(p.createdAt)} · Paid with order
                                      </span>
                                      <span className="tabular-nums">{formatBDT(initialPaid)}</span>
                                    </div>
                                  )}
                                  {[...poPayments].reverse().map((pay) => (
                                    <div key={pay.id} className="flex justify-between">
                                      <span className="text-muted-foreground">
                                        {formatDate(pay.createdAt)} · Payment
                                        {pay.note ? ` — ${pay.note}` : ''}
                                      </span>
                                      <span className="tabular-nums">{formatBDT(pay.amount)}</span>
                                    </div>
                                  ))}
                                </div>
                              )}
                              <div className="flex items-center justify-between border-t pt-2">
                                <p className="text-sm font-medium">
                                  Remaining due:{' '}
                                  <span className={`tabular-nums ${due > 0 ? 'text-rose-600' : ''}`}>
                                    {formatBDT(due)}
                                  </span>
                                </p>
                                {due > 0 && (
                                  <Button
                                    size="sm"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setPayingPurchase(p);
                                    }}
                                  >
                                    <Wallet className="h-4 w-4" />
                                    Record payment
                                  </Button>
                                )}
                              </div>
                            </div>
                          </TableCell>
                        </TableRow>
                      )}
                    </Fragment>
                  );
                })
              )}
            </TableBody>
          </Table>
        )}
      </Card>

      <SettleDueDialog
        open={Boolean(payingPurchase)}
        onOpenChange={(o) => !o && setPayingPurchase(null)}
        title="Record supplier payment"
        partyName={
          payingPurchase
            ? `${supplierName(payingPurchase.supplierId)} — PO #${payingPurchase.id.slice(-6).toUpperCase()}`
            : ''
        }
        currentDue={payingPurchase ? dueFor(payingPurchase) : 0}
        loading={paying}
        onSubmit={doRecordPayment}
      />
    </div>
  );
}
