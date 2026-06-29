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
  useCreateProductMutation,
  useUpdateProductMutation,
  type ProductInput,
} from '@/services/productApi';
import { getErrorMessage, getFieldErrors } from '@/lib/apiError';
import type { Product } from '@/types/api';

// An empty number input is `''`, which `z.coerce.number()` would turn into 0
// (so `.optional()` never applies). Map blanks to `undefined` first so leaving
// an optional numeric field empty is genuinely "not provided".
const emptyToUndefined = (v: unknown) => (v === '' || v === null ? undefined : v);

// Mirrors server createProductSchema (product.validation.ts).
const schema = z.object({
  name: z.string().trim().min(1, 'Name is required'),
  genericName: z.string().trim().optional(),
  brand: z.string().trim().optional(),
  manufacturer: z.string().trim().optional(),
  dosageForm: z.string().trim().optional(),
  strength: z.string().trim().optional(),
  category: z.enum(['OTC', 'Rx', 'Controlled']),
  unit: z.string().trim().optional(),
  unitsPerBox: z.preprocess(emptyToUndefined, z.coerce.number().int().positive().optional()),
  barcode: z.string().trim().optional(),
  reorderLevel: z.preprocess(emptyToUndefined, z.coerce.number().int().min(0).optional()),
});

type FormValues = z.input<typeof schema>;

const empty: FormValues = {
  name: '',
  genericName: '',
  brand: '',
  manufacturer: '',
  dosageForm: '',
  strength: '',
  category: 'OTC',
  unit: '',
  barcode: '',
};

export function ProductFormDialog({
  open,
  onOpenChange,
  product,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  product?: Product | null;
}) {
  const isEdit = Boolean(product);
  const [createProduct, { isLoading: creating }] = useCreateProductMutation();
  const [updateProduct, { isLoading: updating }] = useUpdateProductMutation();
  const saving = creating || updating;

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: empty });

  // Sync the form whenever the target product (or open state) changes.
  useEffect(() => {
    if (open) reset(product ? { ...empty, ...product } : empty);
  }, [open, product, reset]);

  const onSubmit = async (values: FormValues) => {
    // Drop empty-string optionals so we don't send blanks to the server.
    const payload = Object.fromEntries(
      Object.entries(values).filter(([, v]) => v !== '' && v !== undefined),
    ) as unknown as ProductInput;

    try {
      if (isEdit && product) {
        await updateProduct({ id: product.id, body: payload }).unwrap();
        toast.success('Product updated');
      } else {
        await createProduct(payload).unwrap();
        toast.success('Product created');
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
        <DialogTitle>{isEdit ? 'Edit product' : 'New product'}</DialogTitle>
        <DialogDescription>
          Medicine catalog entry. Stock is tracked separately per batch.
        </DialogDescription>
      </DialogHeader>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Name" error={errors.name?.message} className="sm:col-span-2">
            <Input {...register('name')} placeholder="Napa 500mg" />
          </Field>
          <Field label="Generic name" error={errors.genericName?.message}>
            <Input {...register('genericName')} placeholder="Paracetamol" />
          </Field>
          <Field label="Brand" error={errors.brand?.message}>
            <Input {...register('brand')} />
          </Field>
          <Field label="Manufacturer" error={errors.manufacturer?.message}>
            <Input {...register('manufacturer')} placeholder="Beximco" />
          </Field>
          <Field label="Category" error={errors.category?.message}>
            <Select {...register('category')}>
              <option value="OTC">OTC</option>
              <option value="Rx">Rx</option>
              <option value="Controlled">Controlled</option>
            </Select>
          </Field>
          <Field label="Dosage form" error={errors.dosageForm?.message}>
            <Input {...register('dosageForm')} placeholder="Tablet" />
          </Field>
          <Field label="Strength" error={errors.strength?.message}>
            <Input {...register('strength')} placeholder="500mg" />
          </Field>
          <Field label="Unit" error={errors.unit?.message}>
            <Input {...register('unit')} placeholder="Strip / Box" />
          </Field>
          <Field label="Units per box" error={errors.unitsPerBox?.message}>
            <Input type="number" {...register('unitsPerBox')} />
          </Field>
          <Field label="Barcode" error={errors.barcode?.message}>
            <Input {...register('barcode')} placeholder="Auto-generated if left blank" />
          </Field>
          <Field label="Reorder level" error={errors.reorderLevel?.message}>
            <Input type="number" {...register('reorderLevel')} />
          </Field>
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" disabled={saving}>
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            {isEdit ? 'Save changes' : 'Create product'}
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
