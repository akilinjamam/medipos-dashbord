import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Loader2, Save, KeyRound, Building2, Store, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Avatar } from '@/components/ui/avatar';
import { useAuth, useHasRole } from '@/features/auth/hooks';
import {
  useUpdateProfileMutation,
  useChangePasswordMutation,
} from '@/services/authApi';
import { useListBranchesQuery } from '@/services/branchApi';
import { getErrorMessage, getFieldErrors } from '@/lib/apiError';

const roleVariant: Record<string, 'secondary' | 'default' | 'success'> = {
  cashier: 'secondary',
  manager: 'default',
  owner: 'success',
};

// Mirrors the server updateProfileSchema — name/email only.
const profileSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  email: z.union([z.string().email('Enter a valid email'), z.literal('')]),
});
type ProfileValues = z.infer<typeof profileSchema>;

// Client-side confirmation on top of the server changePasswordSchema.
const passwordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Enter your current password'),
    newPassword: z.string().min(6, 'At least 6 characters'),
    confirmPassword: z.string().min(1, 'Confirm your new password'),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match',
  });
type PasswordValues = z.infer<typeof passwordSchema>;

export function ProfilePage() {
  const { user, tenant } = useAuth();

  return (
    <div>
      <PageHeader title="My Profile" description="Manage your account details and password." />

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-4">
          <IdentityCard />
          <ProfileForm />
        </div>
        <div className="space-y-4">
          <AccountCard />
          <PasswordForm />
        </div>
      </div>

      {/* Keep the raw ids reachable for support without cluttering the cards.
          The pharmacy code is what staff type at sign-in — shown first. */}
      <p className="mt-6 text-xs text-muted-foreground">
        Pharmacy Code {tenant?.code ?? '—'} · User ID {user?.id ?? '—'} · Tenant ID{' '}
        {tenant?.id ?? user?.tenantId ?? '—'}
      </p>
    </div>
  );
}

/** Avatar + name/role header — a compact summary of who you're signed in as. */
function IdentityCard() {
  const { user } = useAuth();
  return (
    <Card>
      <CardContent className="flex items-center gap-4 py-6">
        <Avatar name={user?.name} className="h-14 w-14 text-lg" />
        <div className="min-w-0">
          <p className="truncate text-lg font-semibold">{user?.name ?? '—'}</p>
          <div className="mt-1 flex items-center gap-2">
            <Badge variant={roleVariant[user?.role ?? 'cashier'] ?? 'secondary'} className="capitalize">
              {user?.role ?? 'staff'}
            </Badge>
            {user?.email && (
              <span className="truncate text-sm text-muted-foreground">{user.email}</span>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

/** Editable name/email. Phone is the login identifier and is shown read-only. */
function ProfileForm() {
  const { user } = useAuth();
  const [updateProfile, { isLoading }] = useUpdateProfileMutation();

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isDirty },
  } = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    values: { name: user?.name ?? '', email: user?.email ?? '' },
  });

  const onSubmit = async (form: ProfileValues) => {
    try {
      await updateProfile({ name: form.name, email: form.email }).unwrap();
      toast.success('Profile updated');
      reset(form);
    } catch (err) {
      const fieldErrors = getFieldErrors(err);
      Object.entries(fieldErrors).forEach(([field, message]) =>
        setError(field as keyof ProfileValues, { message }),
      );
      if (Object.keys(fieldErrors).length === 0) toast.error(getErrorMessage(err));
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Personal details</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <Field label="Full name" error={errors.name?.message}>
            <Input {...register('name')} placeholder="Your name" />
          </Field>
          <Field label="Email" error={errors.email?.message}>
            <Input {...register('email')} type="email" placeholder="you@pharmacy.com" />
          </Field>
          <Field label="Phone">
            <Input value={user?.phone ?? ''} readOnly disabled />
            <p className="mt-1 text-xs text-muted-foreground">
              Phone is your login ID — ask an owner or manager to change it.
            </p>
          </Field>

          <Button type="submit" disabled={isLoading || !isDirty}>
            {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            Save changes
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

/** Read-only account context: role, assigned branch, tenant and plan. */
function AccountCard() {
  const { user, tenant } = useAuth();
  const canListBranches = useHasRole(['owner', 'manager']);
  // Only owners/managers may list branches — skip the call for cashiers.
  const { data: branches } = useListBranchesQuery(undefined, { skip: !canListBranches });
  const branchName = branches?.find((b) => b.id === user?.branchId)?.name;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Account</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <InfoRow icon={<ShieldCheck className="h-4 w-4" />} label="Role">
          <span className="capitalize">{user?.role ?? '—'}</span>
        </InfoRow>
        <InfoRow icon={<Store className="h-4 w-4" />} label="Branch">
          {user?.branchId ? (branchName ?? 'Assigned branch') : 'All branches'}
        </InfoRow>
        <InfoRow icon={<Building2 className="h-4 w-4" />} label="Pharmacy">
          <span className="flex items-center gap-2">
            {tenant?.name ?? '—'}
            {tenant?.plan && (
              <Badge variant="secondary" className="capitalize">
                {tenant.plan}
              </Badge>
            )}
          </span>
        </InfoRow>
      </CardContent>
    </Card>
  );
}

/** Change-password form. Verified against the current password server-side. */
function PasswordForm() {
  const [changePassword, { isLoading }] = useChangePasswordMutation();

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<PasswordValues>({ resolver: zodResolver(passwordSchema) });

  const onSubmit = async (form: PasswordValues) => {
    try {
      await changePassword({
        currentPassword: form.currentPassword,
        newPassword: form.newPassword,
      }).unwrap();
      toast.success('Password changed');
      reset({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      const fieldErrors = getFieldErrors(err);
      Object.entries(fieldErrors).forEach(([field, message]) =>
        setError(field as keyof PasswordValues, { message }),
      );
      if (Object.keys(fieldErrors).length === 0) toast.error(getErrorMessage(err));
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Change password</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <Field label="Current password" error={errors.currentPassword?.message}>
            <Input {...register('currentPassword')} type="password" autoComplete="current-password" />
          </Field>
          <Field label="New password" error={errors.newPassword?.message}>
            <Input {...register('newPassword')} type="password" autoComplete="new-password" />
          </Field>
          <Field label="Confirm new password" error={errors.confirmPassword?.message}>
            <Input {...register('confirmPassword')} type="password" autoComplete="new-password" />
          </Field>

          <Button type="submit" disabled={isLoading}>
            {isLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <KeyRound className="h-4 w-4" />
            )}
            Update password
          </Button>
        </form>
      </CardContent>
    </Card>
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

function InfoRow({
  icon,
  label,
  children,
}: {
  icon: React.ReactNode;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-4 text-sm">
      <span className="flex items-center gap-2 text-muted-foreground">
        {icon}
        {label}
      </span>
      <span className="text-right font-medium">{children}</span>
    </div>
  );
}
