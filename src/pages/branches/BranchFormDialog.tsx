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
  useCreateBranchMutation,
  useUpdateBranchMutation,
  type BranchInput,
} from '@/services/branchApi';
import { getErrorMessage, getFieldErrors } from '@/lib/apiError';
import type { Branch } from '@/types/api';

const schema = z.object({
  name: z.string().trim().min(1, 'Name is required'),
  address: z.string().trim().optional(),
  phone: z.string().trim().optional(),
  isMainBranch: z.boolean().optional(),
});

type FormValues = z.input<typeof schema>;

export function BranchFormDialog({
  open,
  onOpenChange,
  branch,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  branch?: Branch | null;
}) {
  const isEdit = Boolean(branch);
  const [createBranch, { isLoading: creating }] = useCreateBranchMutation();
  const [updateBranch, { isLoading: updating }] = useUpdateBranchMutation();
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
      name: branch?.name ?? '',
      address: branch?.address ?? '',
      phone: branch?.phone ?? '',
      isMainBranch: branch?.isMainBranch ?? false,
    });
  }, [open, branch, reset]);

  const onSubmit = async (values: FormValues) => {
    const payload: BranchInput = {
      name: values.name.trim(),
      ...(values.address ? { address: values.address.trim() } : {}),
      ...(values.phone ? { phone: values.phone.trim() } : {}),
      isMainBranch: Boolean(values.isMainBranch),
    };
    try {
      if (isEdit && branch) {
        await updateBranch({ id: branch.id, body: payload }).unwrap();
        toast.success('Branch updated');
      } else {
        await createBranch(payload).unwrap();
        toast.success('Branch created');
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
        <DialogTitle>{isEdit ? 'Edit branch' : 'New branch'}</DialogTitle>
        <DialogDescription>A physical pharmacy location with its own stock.</DialogDescription>
      </DialogHeader>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <Label className="mb-1.5 block">Name</Label>
          <Input {...register('name')} placeholder="Dhanmondi Outlet" />
          {errors.name && <p className="mt-1 text-xs text-destructive">{errors.name.message}</p>}
        </div>
        <div>
          <Label className="mb-1.5 block">Address</Label>
          <Input {...register('address')} placeholder="House 12, Road 5, Dhaka" />
        </div>
        <div>
          <Label className="mb-1.5 block">Phone</Label>
          <Input {...register('phone')} placeholder="01700000000" />
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" {...register('isMainBranch')} className="h-4 w-4 rounded border-input" />
          Set as main branch
        </label>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" disabled={saving}>
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            {isEdit ? 'Save changes' : 'Create branch'}
          </Button>
        </DialogFooter>
      </form>
    </Dialog>
  );
}
