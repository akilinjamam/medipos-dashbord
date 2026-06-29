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
import {
  useCreateSupplierMutation,
  useUpdateSupplierMutation,
  type SupplierInput,
} from '@/services/supplierApi';
import { getErrorMessage, getFieldErrors } from '@/lib/apiError';
import type { Supplier } from '@/types/api';

const schema = z.object({
  name: z.string().trim().min(1, 'Name is required'),
  phone: z.string().trim().optional(),
  address: z.string().trim().optional(),
  dueBalance: z.coerce.number().optional(),
});

type FormValues = z.input<typeof schema>;

export function SupplierFormDialog({
  open,
  onOpenChange,
  supplier,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  supplier?: Supplier | null;
}) {
  const isEdit = Boolean(supplier);
  const [createSupplier, { isLoading: creating }] = useCreateSupplierMutation();
  const [updateSupplier, { isLoading: updating }] = useUpdateSupplierMutation();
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
    reset({
      name: supplier?.name ?? '',
      phone: supplier?.phone ?? '',
      address: supplier?.address ?? '',
      dueBalance: supplier?.dueBalance ?? 0,
    });
  }, [open, supplier, reset]);

  const onSubmit = async (values: FormValues) => {
    const payload: SupplierInput = {
      name: values.name.trim(),
      ...(values.phone ? { phone: values.phone.trim() } : {}),
      ...(values.address ? { address: values.address.trim() } : {}),
      // Opening balance is only meaningful at creation; due is moved via settle/purchases after.
      ...(!isEdit && values.dueBalance ? { dueBalance: Number(values.dueBalance) } : {}),
    };
    try {
      if (isEdit && supplier) {
        await updateSupplier({ id: supplier.id, body: payload }).unwrap();
        toast.success('Supplier updated');
      } else {
        await createSupplier(payload).unwrap();
        toast.success('Supplier added');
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
        <DialogTitle>{isEdit ? 'Edit supplier' : 'New supplier'}</DialogTitle>
        <DialogDescription>Who you buy stock from. Dues accrue via purchases.</DialogDescription>
      </DialogHeader>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <Label className="mb-1.5 block">Name</Label>
          <Input {...register('name')} placeholder="Beximco Pharma" />
          {errors.name && <p className="mt-1 text-xs text-destructive">{errors.name.message}</p>}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label className="mb-1.5 block">Phone</Label>
            <Input {...register('phone')} placeholder="01700000000" />
          </div>
          {!isEdit && (
            <div>
              <Label className="mb-1.5 block">Opening due (৳)</Label>
              <Input type="number" step="0.01" {...register('dueBalance')} />
            </div>
          )}
        </div>
        <div>
          <Label className="mb-1.5 block">Address</Label>
          <Input {...register('address')} placeholder="Dhaka" />
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" disabled={saving}>
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            {isEdit ? 'Save changes' : 'Add supplier'}
          </Button>
        </DialogFooter>
      </form>
    </Dialog>
  );
}
