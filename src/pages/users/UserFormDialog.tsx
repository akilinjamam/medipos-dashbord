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
  useCreateUserMutation,
  useUpdateUserMutation,
  type CreateUserInput,
  type UpdateUserInput,
} from '@/services/userApi';
import { getErrorMessage, getFieldErrors } from '@/lib/apiError';
import type { Branch, Staff } from '@/types/api';

// Mirrors server create/updateUserSchema. Password is required on create, optional on edit.
const schema = z.object({
  name: z.string().trim().min(1, 'Name is required'),
  phone: z.string().trim().min(3, 'Phone is required'),
  email: z.union([z.string().email('Invalid email'), z.literal('')]).optional(),
  password: z.string().optional(),
  role: z.enum(['owner', 'manager', 'cashier']),
  branchId: z.string().optional(),
  isActive: z.boolean().optional(),
});

type FormValues = z.input<typeof schema>;

export function UserFormDialog({
  open,
  onOpenChange,
  user,
  branches,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  user?: Staff | null;
  branches: Branch[];
}) {
  const isEdit = Boolean(user);
  const [createUser, { isLoading: creating }] = useCreateUserMutation();
  const [updateUser, { isLoading: updating }] = useUpdateUserMutation();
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
      name: user?.name ?? '',
      phone: user?.phone ?? '',
      email: user?.email ?? '',
      password: '',
      role: user?.role ?? 'cashier',
      branchId: user?.branchId ?? '',
      isActive: user?.isActive ?? true,
    });
  }, [open, user, reset]);

  const onSubmit = async (values: FormValues) => {
    const pwd = values.password?.trim();
    if (!isEdit && (!pwd || pwd.length < 6)) {
      setError('password', { message: 'Password must be at least 6 characters' });
      return;
    }
    if (isEdit && pwd && pwd.length < 6) {
      setError('password', { message: 'Password must be at least 6 characters' });
      return;
    }

    try {
      if (isEdit && user) {
        const body: UpdateUserInput = {
          name: values.name.trim(),
          role: values.role,
          ...(values.email ? { email: values.email.trim() } : {}),
          ...(values.branchId ? { branchId: values.branchId } : {}),
          ...(pwd ? { password: pwd } : {}),
          isActive: Boolean(values.isActive),
        };
        await updateUser({ id: user.id, body }).unwrap();
        toast.success('Staff member updated');
      } else {
        const body: CreateUserInput = {
          name: values.name.trim(),
          phone: values.phone.trim(),
          password: pwd as string,
          role: values.role,
          ...(values.email ? { email: values.email.trim() } : {}),
          ...(values.branchId ? { branchId: values.branchId } : {}),
        };
        await createUser(body).unwrap();
        toast.success('Staff member added');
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
        <DialogTitle>{isEdit ? 'Edit staff member' : 'Add staff member'}</DialogTitle>
        <DialogDescription>
          {isEdit
            ? 'Update role, branch or reset the password. Phone (login id) is fixed.'
            : 'They sign in with the tenant id, phone and password you set.'}
        </DialogDescription>
      </DialogHeader>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Name" error={errors.name?.message}>
            <Input {...register('name')} placeholder="Rahim Uddin" />
          </Field>
          <Field label="Phone" error={errors.phone?.message}>
            <Input {...register('phone')} placeholder="01700000000" disabled={isEdit} />
          </Field>
          <Field label="Email (optional)" error={errors.email?.message}>
            <Input type="email" {...register('email')} placeholder="rahim@pharmacy.com" />
          </Field>
          <Field
            label={isEdit ? 'New password (optional)' : 'Password'}
            error={errors.password?.message}
          >
            <Input type="password" {...register('password')} placeholder="••••••" autoComplete="new-password" />
          </Field>
          <Field label="Role" error={errors.role?.message}>
            <Select {...register('role')}>
              <option value="cashier">Cashier</option>
              <option value="manager">Manager</option>
              <option value="owner">Owner</option>
            </Select>
          </Field>
          <Field label="Branch (optional)" error={errors.branchId?.message}>
            <Select {...register('branchId')}>
              <option value="">No branch</option>
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </Select>
          </Field>
        </div>

        {isEdit && (
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" {...register('isActive')} className="h-4 w-4 rounded border-input" />
            Active (can sign in)
          </label>
        )}

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" disabled={saving}>
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            {isEdit ? 'Save changes' : 'Add staff'}
          </Button>
        </DialogFooter>
      </form>
    </Dialog>
  );
}

function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <Label className="mb-1.5 block">{label}</Label>
      {children}
      {error && <p className="mt-1 text-xs text-destructive">{error}</p>}
    </div>
  );
}
