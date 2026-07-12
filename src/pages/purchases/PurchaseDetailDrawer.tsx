import { useState } from 'react';
import { PackageCheck, Ban, Pencil, Undo2 } from 'lucide-react';
import { Sheet } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import {
  useReceivePurchaseMutation,
  useCancelPurchaseMutation,
  useListPurchaseReturnsQuery,
} from '@/services/purchaseApi';
import { getErrorMessage } from '@/lib/apiError';
import { formatBDT, formatDate, formatNumber } from '@/lib/utils';
import { toast } from 'sonner';
import type { Purchase } from '@/types/api';
import {
  paymentStatusLabel,
  paymentStatusVariant,
  statusLabel,
  statusVariant,
} from './purchaseMeta';

export function PurchaseDetailDrawer({
  purchase,
  onOpenChange,
  onEdit,
  onReturn,
  productName,
  supplierName,
  branchName,
}: {
  purchase: Purchase | null;
  onOpenChange: (open: boolean) => void;
  onEdit: (purchase: Purchase) => void;
  onReturn: (purchase: Purchase) => void;
  productName: (id: string) => string;
  supplierName: (id: string) => string;
  branchName: (id: string) => string;
}) {
  const [receive, { isLoading: receiving }] = useReceivePurchaseMutation();
  const [cancel, { isLoading: cancelling }] = useCancelPurchaseMutation();
  const [confirm, setConfirm] = useState<'receive' | 'cancel' | null>(null);

  const due = purchase ? purchase.totalAmount - purchase.amountPaid : 0;
  const isPending = purchase?.status === 'pending';
  const isReceived = purchase?.status === 'received';

  const { data: returns = [] } = useListPurchaseReturnsQuery(purchase?.id ?? '', {
    skip: !isReceived,
  });

  const doReceive = async () => {
    if (!purchase) return;
    try {
      await receive(purchase.id).unwrap();
      toast.success('Goods received — stock updated');
      setConfirm(null);
      onOpenChange(false);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not receive purchase'));
    }
  };

  const doCancel = async () => {
    if (!purchase) return;
    try {
      await cancel(purchase.id).unwrap();
      toast.success('Purchase order cancelled');
      setConfirm(null);
      onOpenChange(false);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not cancel purchase'));
    }
  };

  return (
    <Sheet
      open={Boolean(purchase)}
      onOpenChange={onOpenChange}
      title={purchase ? `PO #${purchase.id.slice(-6).toUpperCase()}` : 'Purchase'}
      description={purchase ? formatDate(purchase.createdAt) : undefined}
      footer={
        isPending ? (
          <div className="space-y-2">
            <Button variant="outline" className="w-full" onClick={() => purchase && onEdit(purchase)}>
              <Pencil className="h-4 w-4" />
              Edit order
            </Button>
            <div className="flex gap-2">
              <Button
                variant="outline"
                className="flex-1 text-destructive hover:text-destructive"
                onClick={() => setConfirm('cancel')}
              >
                <Ban className="h-4 w-4" />
                Cancel
              </Button>
              <Button className="flex-1" onClick={() => setConfirm('receive')}>
                <PackageCheck className="h-4 w-4" />
                Receive
              </Button>
            </div>
          </div>
        ) : isReceived ? (
          <Button
            variant="outline"
            className="w-full"
            onClick={() => purchase && onReturn(purchase)}
          >
            <Undo2 className="h-4 w-4" />
            Return items
          </Button>
        ) : null
      }
    >
      {purchase && (
        <div className="space-y-5">
          <div className="flex flex-wrap gap-2">
            <Badge variant={statusVariant[purchase.status]}>{statusLabel[purchase.status]}</Badge>
            <Badge variant={paymentStatusVariant[purchase.paymentStatus]}>
              {paymentStatusLabel[purchase.paymentStatus]}
            </Badge>
          </div>

          <dl className="grid grid-cols-2 gap-y-1 text-sm">
            <dt className="text-muted-foreground">Supplier</dt>
            <dd className="text-right">{supplierName(purchase.supplierId)}</dd>
            <dt className="text-muted-foreground">Branch</dt>
            <dd className="text-right">{branchName(purchase.branchId)}</dd>
            {purchase.receivedAt && (
              <>
                <dt className="text-muted-foreground">Received</dt>
                <dd className="text-right">{formatDate(purchase.receivedAt)}</dd>
              </>
            )}
          </dl>

          <div className="space-y-3">
            {purchase.items.map((item, i) => (
              <div key={`${item.batchNo}-${i}`} className="rounded-md border p-3 text-sm">
                <div className="flex items-start justify-between gap-2">
                  <span className="font-medium">{productName(item.productId)}</span>
                  <span className="tabular-nums">{formatBDT(item.qty * item.costPrice)}</span>
                </div>
                <div className="mt-1 flex flex-wrap gap-x-3 text-xs text-muted-foreground">
                  <span>Batch {item.batchNo}</span>
                  <span>
                    {formatNumber(item.qty)} × {formatBDT(item.costPrice)}
                  </span>
                  <span>exp {formatDate(item.expiryDate)}</span>
                </div>
              </div>
            ))}
          </div>

          <dl className="space-y-1 border-t pt-3 text-sm">
            <div className="flex justify-between text-base font-semibold">
              <dt>Total</dt>
              <dd className="tabular-nums">{formatBDT(purchase.totalAmount)}</dd>
            </div>
            <div className="flex justify-between text-muted-foreground">
              <dt>Paid</dt>
              <dd className="tabular-nums">{formatBDT(purchase.amountPaid)}</dd>
            </div>
            {due > 0 && (
              <div className="flex justify-between text-rose-600">
                <dt>Payable</dt>
                <dd className="tabular-nums">{formatBDT(due)}</dd>
              </div>
            )}
          </dl>

          {returns.length > 0 && (
            <div className="space-y-2 border-t pt-3">
              <p className="text-sm font-medium">Returns</p>
              {returns.map((r) => (
                <div key={r.id} className="rounded-md border p-3 text-sm">
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-muted-foreground">{formatDate(r.createdAt)}</span>
                    <span className="tabular-nums text-rose-600">−{formatBDT(r.totalAmount)}</span>
                  </div>
                  <div className="mt-1 flex flex-wrap gap-x-3 text-xs text-muted-foreground">
                    {r.items.map((it, i) => (
                      <span key={`${it.batchNo}-${i}`}>
                        {productName(it.productId)} · {formatNumber(it.qty)} × batch {it.batchNo}
                      </span>
                    ))}
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">{r.reason}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <ConfirmDialog
        open={confirm === 'receive'}
        onOpenChange={(o) => !o && setConfirm(null)}
        title="Receive this order?"
        description="This creates the batches into stock and raises the supplier due for the unpaid balance. It can’t be undone."
        confirmLabel="Receive goods"
        destructive={false}
        loading={receiving}
        onConfirm={doReceive}
      />
      <ConfirmDialog
        open={confirm === 'cancel'}
        onOpenChange={(o) => !o && setConfirm(null)}
        title="Cancel this order?"
        description="The pending purchase order will be voided. No stock or dues are affected."
        confirmLabel="Cancel order"
        loading={cancelling}
        onConfirm={doCancel}
      />
    </Sheet>
  );
}
