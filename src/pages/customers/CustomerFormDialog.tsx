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
  useCreateCustomerMutation,
  useUpdateCustomerMutation,
  type CustomerInput,
} from '@/services/customerApi';
import { getErrorMessage, getFieldErrors } from '@/lib/apiError';
import type { Customer } from '@/types/api';

const schema = z.object({
  name: z.string().trim().min(1, 'Name is required'),
  phone: z.string().trim().optional(),
  dueBalance: z.coerce.number().optional(),
});

type FormValues = z.input<typeof schema>;

export function CustomerFormDialog({
  open,
  onOpenChange,
  customer,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  customer?: Customer | null;
}) {
  const isEdit = Boolean(customer);
  const [createCustomer, { isLoading: creating }] = useCreateCustomerMutation();
  const [updateCustomer, { isLoading: updating }] = useUpdateCustomerMutation();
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
      name: customer?.name ?? '',
      phone: customer?.phone ?? '',
      dueBalance: customer?.dueBalance ?? 0,
    });
  }, [open, customer, reset]);

  const onSubmit = async (values: FormValues) => {
    const payload: CustomerInput = {
      name: values.name.trim(),
      ...(values.phone ? { phone: values.phone.trim() } : {}),
      ...(!isEdit && values.dueBalance ? { dueBalance: Number(values.dueBalance) } : {}),
    };
    try {
      if (isEdit && customer) {
        await updateCustomer({ id: customer.id, body: payload }).unwrap();
        toast.success('Customer updated');
      } else {
        await createCustomer(payload).unwrap();
        toast.success('Customer added');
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
        <DialogTitle>{isEdit ? 'Edit customer' : 'New customer'}</DialogTitle>
        <DialogDescription>
          Track regulars and their dues. Dues accrue from credit sales.
        </DialogDescription>
      </DialogHeader>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <Label className="mb-1.5 block">Name</Label>
          <Input {...register('name')} placeholder="Karim Mia" />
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

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" disabled={saving}>
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            {isEdit ? 'Save changes' : 'Add customer'}
          </Button>
        </DialogFooter>
      </form>
    </Dialog>
  );
}
