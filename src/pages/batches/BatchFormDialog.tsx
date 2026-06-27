import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Loader2 } from 'lucide-react';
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
  useCreateBatchMutation,
  useUpdateBatchMutation,
  type CreateBatchInput,
  type UpdateBatchInput,
} from '@/services/batchApi';
import { getErrorMessage, getFieldErrors } from '@/lib/apiError';
import type { Batch, Branch, Product } from '@/types/api';

// Mirrors server createBatchSchema (batch.validation.ts).
const schema = z.object({
  productId: z.string().min(1, 'Select a product'),
  branchId: z.string().min(1, 'Select a branch'),
  batchNo: z.string().trim().min(1, 'Batch number is required'),
  expiryDate: z.string().min(1, 'Expiry date is required'),
  costPrice: z.coerce.number().min(0, 'Must be ≥ 0'),
  sellPrice: z.coerce.number().min(0, 'Must be ≥ 0'),
  quantityInStock: z.coerce.number().int().min(0, 'Must be ≥ 0'),
  purchaseDate: z.string().optional(),
});

type FormValues = z.input<typeof schema>;

const todayIso = () => new Date().toISOString().slice(0, 10);

export function BatchFormDialog({
  open,
  onOpenChange,
  batch,
  products,
  branches,
  defaultBranchId,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  batch?: Batch | null;
  products: Product[];
  branches: Branch[];
  defaultBranchId?: string;
}) {
  const isEdit = Boolean(batch);
  const [createBatch, { isLoading: creating }] = useCreateBatchMutation();
  const [updateBatch, { isLoading: updating }] = useUpdateBatchMutation();
  const saving = creating || updating;

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  useEffect(() => {
    if (!open) return;
    reset(
      batch
        ? {
            productId: batch.productId,
            branchId: batch.branchId,
            batchNo: batch.batchNo,
            expiryDate: batch.expiryDate.slice(0, 10),
            costPrice: batch.costPrice,
            sellPrice: batch.sellPrice,
            quantityInStock: batch.quantityInStock,
            purchaseDate: batch.purchaseDate?.slice(0, 10) ?? '',
          }
        : {
            productId: products[0]?.id ?? '',
            branchId: defaultBranchId ?? branches[0]?.id ?? '',
            batchNo: '',
            expiryDate: '',
            costPrice: 0,
            sellPrice: 0,
            quantityInStock: 0,
            purchaseDate: todayIso(),
          },
    );
  }, [open, batch, products, branches, defaultBranchId, reset]);

  const onSubmit = async (values: FormValues) => {
    try {
      if (isEdit && batch) {
        // Stock-in only touches qty/prices/expiry — batchNo/product/branch are immutable.
        const body: UpdateBatchInput = {
          expiryDate: values.expiryDate,
          costPrice: Number(values.costPrice),
          sellPrice: Number(values.sellPrice),
          quantityInStock: Number(values.quantityInStock),
        };
        await updateBatch({ id: batch.id, body }).unwrap();
        toast.success('Batch updated');
      } else {
        const body: CreateBatchInput = {
          productId: values.productId,
          branchId: values.branchId,
          batchNo: values.batchNo.trim(),
          expiryDate: values.expiryDate,
          costPrice: Number(values.costPrice),
          sellPrice: Number(values.sellPrice),
          quantityInStock: Number(values.quantityInStock),
          ...(values.purchaseDate ? { purchaseDate: values.purchaseDate } : {}),
        };
        await createBatch(body).unwrap();
        toast.success('Batch added to stock');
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
      <DialogHeader>
        <DialogTitle>{isEdit ? 'Edit batch' : 'Stock in — new batch'}</DialogTitle>
        <DialogDescription>
          {isEdit
            ? 'Adjust quantity, prices or expiry. Product, branch and batch number are fixed.'
            : 'Register a consignment. Batch number is unique per product per branch.'}
        </DialogDescription>
      </DialogHeader>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Product" error={errors.productId?.message}>
            <Select {...register('productId')} disabled={isEdit}>
              <option value="">Select product…</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                  {p.strength ? ` · ${p.strength}` : ''}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Branch" error={errors.branchId?.message}>
            <Select {...register('branchId')} disabled={isEdit}>
              <option value="">Select branch…</option>
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Batch number" error={errors.batchNo?.message}>
            <Input {...register('batchNo')} placeholder="B-2026-001" disabled={isEdit} />
          </Field>
          <Field label="Expiry date" error={errors.expiryDate?.message}>
            <Input type="date" {...register('expiryDate')} />
          </Field>
          <Field label="Cost price (৳)" error={errors.costPrice?.message}>
            <Input type="number" step="0.01" {...register('costPrice')} />
          </Field>
          <Field label="Sell price (৳)" error={errors.sellPrice?.message}>
            <Input type="number" step="0.01" {...register('sellPrice')} />
          </Field>
          <Field label="Quantity in stock" error={errors.quantityInStock?.message}>
            <Input type="number" {...register('quantityInStock')} />
          </Field>
          {!isEdit && (
            <Field label="Purchase date" error={errors.purchaseDate?.message}>
              <Input type="date" {...register('purchaseDate')} />
            </Field>
          )}
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" disabled={saving}>
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            {isEdit ? 'Save changes' : 'Add stock'}
          </Button>
        </DialogFooter>
      </form>
    </Dialog>
  );
}

function Field({
  label,
  error,
  className,
  children,
}: {
  label: string;
  error?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={className}>
      <Label className="mb-1.5 block">{label}</Label>
      {children}
      {error && <p className="mt-1 text-xs text-destructive">{error}</p>}
    </div>
  );
}
