import { useEffect, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Loader2, Undo2 } from 'lucide-react';
import { toast } from 'sonner';
import {
  Dialog,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  useCreatePurchaseReturnMutation,
  useListPurchaseReturnsQuery,
} from '@/services/purchaseApi';
import { getErrorMessage } from '@/lib/apiError';
import { formatBDT, formatNumber } from '@/lib/utils';
import type { Purchase } from '@/types/api';

const schema = z.object({
  reason: z.string().trim().min(1, 'Reason is required'),
  quantities: z.array(z.coerce.number().int('Whole number').min(0, 'Qty ≥ 0')),
});

type FormValues = z.input<typeof schema>;

const lineKey = (l: { productId: string; batchNo: string }) => `${l.productId}:${l.batchNo}`;

/**
 * Debit note against a received PO. Received purchases are immutable (their
 * receipt already moved stock and the supplier ledger), so corrections are
 * recorded as a return: stock goes back out, the supplier due is credited.
 */
export function PurchaseReturnDialog({
  purchase,
  onOpenChange,
  productName,
}: {
  purchase: Purchase | null;
  onOpenChange: (open: boolean) => void;
  productName: (id: string) => string;
}) {
  const open = Boolean(purchase);
  const { data: priorReturns = [] } = useListPurchaseReturnsQuery(purchase?.id ?? '', {
    skip: !purchase,
  });
  const [createReturn, { isLoading: saving }] = useCreatePurchaseReturnMutation();

  // Qty still returnable per PO line = purchased minus all prior returns.
  const remaining = useMemo(() => {
    const map = new Map<string, number>();
    if (!purchase) return map;
    for (const it of purchase.items) map.set(lineKey(it), it.qty);
    for (const r of priorReturns) {
      for (const it of r.items) {
        map.set(lineKey(it), (map.get(lineKey(it)) ?? 0) - it.qty);
      }
    }
    return map;
  }, [purchase, priorReturns]);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setError,
    formState: { errors },
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  useEffect(() => {
    if (!open || !purchase) return;
    reset({ reason: '', quantities: purchase.items.map(() => 0) });
  }, [open, purchase, reset]);

  const quantities = watch('quantities');
  const creditTotal = (purchase?.items ?? []).reduce(
    (sum, it, i) => sum + (Number(quantities?.[i]) || 0) * it.costPrice,
    0,
  );

  const onSubmit = async (values: FormValues) => {
    if (!purchase) return;

    let valid = true;
    const items = purchase.items
      .map((it, i) => ({
        productId: it.productId,
        batchNo: it.batchNo,
        qty: Number(values.quantities[i]) || 0,
        index: i,
      }))
      .filter((it) => {
        const left = remaining.get(lineKey(it)) ?? 0;
        if (it.qty > left) {
          setError(`quantities.${it.index}`, { message: `Max ${left}` });
          valid = false;
        }
        return it.qty > 0;
      })
      .map(({ productId, batchNo, qty }) => ({ productId, batchNo, qty }));

    if (!valid) return;
    if (items.length === 0) {
      toast.error('Enter a quantity for at least one item');
      return;
    }

    try {
      await createReturn({ purchaseId: purchase.id, items, reason: values.reason.trim() }).unwrap();
      toast.success('Return recorded — stock removed and supplier due credited');
      onOpenChange(false);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not record the return'));
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <div className="max-h-[80vh] overflow-y-auto pr-1">
        <DialogHeader>
          <DialogTitle>Return items to supplier</DialogTitle>
          <DialogDescription>
            Records a debit note against this received order: the quantities go back out of stock
            and the supplier due is credited. Items already sold can’t be returned.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-3">
            {purchase?.items.map((item, i) => {
              const left = remaining.get(lineKey(item)) ?? 0;
              return (
                <div key={`${item.batchNo}-${i}`} className="rounded-md border p-3 text-sm">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-medium">{productName(item.productId)}</p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        Batch {item.batchNo} · bought {formatNumber(item.qty)} ×{' '}
                        {formatBDT(item.costPrice)}
                        {left < item.qty && ` · ${formatNumber(item.qty - left)} already returned`}
                      </p>
                    </div>
                    <div className="w-24 shrink-0">
                      <Input
                        type="number"
                        min={0}
                        max={left}
                        placeholder="0"
                        disabled={left === 0}
                        {...register(`quantities.${i}`)}
                      />
                      <p className="mt-1 text-right text-xs text-muted-foreground">
                        {left === 0 ? 'fully returned' : `max ${formatNumber(left)}`}
                      </p>
                    </div>
                  </div>
                  {errors.quantities?.[i] && (
                    <p className="mt-1 text-xs text-destructive">
                      {errors.quantities[i]?.message}
                    </p>
                  )}
                </div>
              );
            })}
          </div>

          <div>
            <Label className="mb-1.5 block">Reason</Label>
            <Input placeholder="e.g. damaged stock, wrong quantity delivered" {...register('reason')} />
            {errors.reason && (
              <p className="mt-1 text-xs text-destructive">{errors.reason.message}</p>
            )}
          </div>

          <div className="flex justify-end">
            <p className="text-sm text-muted-foreground">
              Supplier credit:{' '}
              <span className="font-semibold text-foreground">{formatBDT(creditTotal)}</span>
            </p>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Undo2 className="h-4 w-4" />}
              Record return
            </Button>
          </DialogFooter>
        </form>
      </div>
    </Dialog>
  );
}
