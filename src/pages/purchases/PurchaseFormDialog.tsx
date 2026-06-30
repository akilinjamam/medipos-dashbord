import { useEffect } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Loader2, Plus, Trash2 } from 'lucide-react';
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
import { Select } from '@/components/ui/select';
import {
  useCreatePurchaseMutation,
  useUpdatePurchaseMutation,
  type CreatePurchaseInput,
} from '@/services/purchaseApi';
import { getErrorMessage, getFieldErrors } from '@/lib/apiError';
import { formatBDT } from '@/lib/utils';
import type { Branch, Product, Purchase, Supplier } from '@/types/api';

const itemSchema = z.object({
  productId: z.string().min(1, 'Select a product'),
  batchNo: z.string().trim().min(1, 'Batch # required'),
  qty: z.coerce.number().int().positive('Qty > 0'),
  costPrice: z.coerce.number().min(0),
  sellPrice: z.coerce.number().min(0),
  expiryDate: z.string().min(1, 'Expiry required'),
});

const schema = z.object({
  branchId: z.string().min(1, 'Select a branch'),
  supplierId: z.string().min(1, 'Select a supplier'),
  amountPaid: z.coerce.number().min(0),
  items: z.array(itemSchema).min(1, 'Add at least one item'),
});

type FormValues = z.input<typeof schema>;

const emptyItem = { productId: '', batchNo: '', qty: 1, costPrice: 0, sellPrice: 0, expiryDate: '' };

export function PurchaseFormDialog({
  open,
  onOpenChange,
  products,
  branches,
  suppliers,
  purchase,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  products: Product[];
  branches: Branch[];
  suppliers: Supplier[];
  /** When set, the dialog edits this pending PO instead of creating a new one. */
  purchase?: Purchase | null;
}) {
  const [createPurchase, { isLoading: creating }] = useCreatePurchaseMutation();
  const [updatePurchase, { isLoading: updating }] = useUpdatePurchaseMutation();
  const isEdit = Boolean(purchase);
  const saving = creating || updating;

  const {
    register,
    handleSubmit,
    reset,
    control,
    watch,
    setError,
    formState: { errors },
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  const { fields, append, remove } = useFieldArray({ control, name: 'items' });

  useEffect(() => {
    if (!open) return;
    if (purchase) {
      reset({
        branchId: purchase.branchId,
        supplierId: purchase.supplierId,
        amountPaid: purchase.amountPaid,
        items: purchase.items.map((it) => ({
          productId: it.productId,
          batchNo: it.batchNo,
          qty: it.qty,
          costPrice: it.costPrice,
          sellPrice: it.sellPrice,
          expiryDate: it.expiryDate.slice(0, 10),
        })),
      });
      return;
    }
    reset({
      branchId: branches[0]?.id ?? '',
      supplierId: suppliers[0]?.id ?? '',
      amountPaid: 0,
      items: [{ ...emptyItem }],
    });
  }, [open, purchase, branches, suppliers, reset]);

  const items = watch('items');
  const total = (items ?? []).reduce(
    (sum, it) => sum + (Number(it?.qty) || 0) * (Number(it?.costPrice) || 0),
    0,
  );

  const onSubmit = async (values: FormValues) => {
    const body: CreatePurchaseInput = {
      branchId: values.branchId,
      supplierId: values.supplierId,
      amountPaid: Number(values.amountPaid) || 0,
      items: values.items.map((it) => ({
        productId: it.productId,
        batchNo: it.batchNo.trim(),
        qty: Number(it.qty),
        costPrice: Number(it.costPrice),
        sellPrice: Number(it.sellPrice),
        expiryDate: it.expiryDate,
      })),
    };
    try {
      if (purchase) {
        await updatePurchase({ id: purchase.id, ...body }).unwrap();
        toast.success('Purchase order updated');
      } else {
        await createPurchase(body).unwrap();
        toast.success('Purchase order created');
      }
      onOpenChange(false);
    } catch (err) {
      const fieldErrors = getFieldErrors(err);
      Object.entries(fieldErrors).forEach(([field, message]) =>
        setError(field as keyof FormValues, { message }),
      );
      if (Object.keys(fieldErrors).length === 0) toast.error(getErrorMessage(err));
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <div className="max-h-[80vh] overflow-y-auto pr-1">
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Edit purchase order' : 'New purchase order'}</DialogTitle>
          <DialogDescription>
            Record stock you’re buying. Receiving it later creates the batches and raises the
            supplier due.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label className="mb-1.5 block">Branch</Label>
              <Select {...register('branchId')}>
                <option value="">Select branch…</option>
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </Select>
              {errors.branchId && (
                <p className="mt-1 text-xs text-destructive">{errors.branchId.message}</p>
              )}
            </div>
            <div>
              <Label className="mb-1.5 block">Supplier</Label>
              <Select {...register('supplierId')}>
                <option value="">Select supplier…</option>
                {suppliers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </Select>
              {errors.supplierId && (
                <p className="mt-1 text-xs text-destructive">{errors.supplierId.message}</p>
              )}
            </div>
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between">
              <Label>Items</Label>
              <Button type="button" variant="outline" size="sm" onClick={() => append({ ...emptyItem })}>
                <Plus className="h-4 w-4" />
                Add item
              </Button>
            </div>
            {typeof errors.items?.message === 'string' && (
              <p className="mb-2 text-xs text-destructive">{errors.items.message}</p>
            )}

            <div className="space-y-3">
              {fields.map((field, i) => (
                <div key={field.id} className="rounded-md border p-3">
                  <div className="grid gap-2 sm:grid-cols-2">
                    <div className="sm:col-span-2">
                      <Select {...register(`items.${i}.productId`)}>
                        <option value="">Select product…</option>
                        {products.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name}
                            {p.strength ? ` · ${p.strength}` : ''}
                          </option>
                        ))}
                      </Select>
                      {errors.items?.[i]?.productId && (
                        <p className="mt-1 text-xs text-destructive">
                          {errors.items[i]?.productId?.message}
                        </p>
                      )}
                    </div>
                    <Input placeholder="Batch #" {...register(`items.${i}.batchNo`)} />
                    <Input type="date" {...register(`items.${i}.expiryDate`)} />
                    <Input type="number" placeholder="Qty" {...register(`items.${i}.qty`)} />
                    <div className="grid grid-cols-2 gap-2">
                      <Input type="number" step="0.01" placeholder="Cost" {...register(`items.${i}.costPrice`)} />
                      <Input type="number" step="0.01" placeholder="Sell" {...register(`items.${i}.sellPrice`)} />
                    </div>
                  </div>
                  {fields.length > 1 && (
                    <div className="mt-2 flex justify-end">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => remove(i)}
                        className="text-destructive hover:text-destructive"
                      >
                        <Trash2 className="h-4 w-4" />
                        Remove
                      </Button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label className="mb-1.5 block">Amount paid now (৳)</Label>
              <Input type="number" step="0.01" {...register('amountPaid')} />
            </div>
            <div className="flex items-end justify-end">
              <p className="text-sm text-muted-foreground">
                Order total: <span className="font-semibold text-foreground">{formatBDT(total)}</span>
              </p>
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {isEdit ? 'Save changes' : 'Create order'}
            </Button>
          </DialogFooter>
        </form>
      </div>
    </Dialog>
  );
}
