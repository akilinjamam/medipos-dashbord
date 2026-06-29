import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Loader2, Save } from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { useGetBrandingQuery, useUpdateBrandingMutation } from '@/services/brandingApi';
import { useAuth } from '@/features/auth/hooks';
import { getErrorMessage, getFieldErrors } from '@/lib/apiError';
import { formatBDT } from '@/lib/utils';

// Mirrors server updateBrandingSchema (tenant.validation.ts).
const schema = z.object({
  businessName: z.string().max(120).optional(),
  logoUrl: z.union([z.string().url('Must be a valid URL'), z.literal('')]).optional(),
  primaryColor: z
    .union([z.string().regex(/^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/, 'Hex colour like #0d9488'), z.literal('')])
    .optional(),
  addressLine: z.string().max(240).optional(),
  phone: z.string().max(40).optional(),
  invoiceFooter: z.string().max(280).optional(),
});

type FormValues = z.input<typeof schema>;

export function BrandingPage() {
  const { tenant } = useAuth();
  const { data: branding, isLoading } = useGetBrandingQuery();
  const [updateBranding, { isLoading: saving }] = useUpdateBrandingMutation();

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setError,
    formState: { errors },
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  useEffect(() => {
    if (!branding) return;
    reset({
      businessName: branding.businessName ?? '',
      logoUrl: branding.logoUrl ?? '',
      primaryColor: branding.primaryColor ?? '',
      addressLine: branding.addressLine ?? '',
      phone: branding.phone ?? '',
      invoiceFooter: branding.invoiceFooter ?? '',
    });
  }, [branding, reset]);

  const values = watch();
  const accent = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(values.primaryColor ?? '')
    ? values.primaryColor!
    : '#0d9488';
  const bizName = values.businessName || tenant?.name || 'Your Pharmacy';

  const onSubmit = async (form: FormValues) => {
    // Drop empty strings so we don't send blanks the server would reject (e.g. url).
    const payload = Object.fromEntries(
      Object.entries(form).filter(([, v]) => v !== '' && v !== undefined),
    );
    try {
      await updateBranding(payload).unwrap();
      toast.success('Branding saved');
    } catch (err) {
      const fieldErrors = getFieldErrors(err);
      Object.entries(fieldErrors).forEach(([field, message]) =>
        setError(field as keyof FormValues, { message }),
      );
      if (Object.keys(fieldErrors).length === 0) toast.error(getErrorMessage(err));
    }
  };

  return (
    <div>
      <PageHeader
        title="Branding"
        description="White-label your invoices and reports. Applied to generated PDFs."
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Brand details</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <Skeleton className="h-72 w-full" />
            ) : (
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                <Field label="Business name" error={errors.businessName?.message}>
                  <Input {...register('businessName')} placeholder={tenant?.name} />
                </Field>
                <Field label="Logo URL" error={errors.logoUrl?.message}>
                  <Input {...register('logoUrl')} placeholder="https://…/logo.png" />
                </Field>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Primary colour" error={errors.primaryColor?.message}>
                    <div className="flex items-center gap-2">
                      <span
                        className="h-9 w-9 shrink-0 rounded-md border"
                        style={{ background: accent }}
                        aria-hidden
                      />
                      <Input {...register('primaryColor')} placeholder="#0d9488" />
                    </div>
                  </Field>
                  <Field label="Phone" error={errors.phone?.message}>
                    <Input {...register('phone')} placeholder="01700000000" />
                  </Field>
                </div>
                <Field label="Address line" error={errors.addressLine?.message}>
                  <Input {...register('addressLine')} placeholder="House 12, Road 5, Dhaka" />
                </Field>
                <Field label="Invoice footer" error={errors.invoiceFooter?.message}>
                  <Input {...register('invoiceFooter')} placeholder="Thank you for your purchase!" />
                </Field>

                <Button type="submit" disabled={saving}>
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                  Save branding
                </Button>
              </form>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Invoice preview</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="rounded-lg border bg-white p-6 text-sm text-slate-800 shadow-sm">
              <div className="flex items-center justify-between border-b pb-4" style={{ borderColor: accent }}>
                <div className="flex items-center gap-3">
                  {values.logoUrl ? (
                    <img
                      src={values.logoUrl}
                      alt=""
                      className="h-10 w-10 rounded object-contain"
                      onError={(e) => ((e.target as HTMLImageElement).style.display = 'none')}
                    />
                  ) : (
                    <span
                      className="flex h-10 w-10 items-center justify-center rounded font-bold text-white"
                      style={{ background: accent }}
                    >
                      {bizName.charAt(0)}
                    </span>
                  )}
                  <div>
                    <p className="text-base font-bold" style={{ color: accent }}>
                      {bizName}
                    </p>
                    {values.addressLine && <p className="text-xs text-slate-500">{values.addressLine}</p>}
                    {values.phone && <p className="text-xs text-slate-500">{values.phone}</p>}
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-semibold">INVOICE</p>
                  <p className="text-xs text-slate-500">#A1B2C3</p>
                </div>
              </div>

              <table className="mt-4 w-full text-xs">
                <thead>
                  <tr className="text-left text-slate-500">
                    <th className="pb-1">Item</th>
                    <th className="pb-1 text-right">Qty</th>
                    <th className="pb-1 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="py-0.5">Napa 500mg</td>
                    <td className="py-0.5 text-right">2</td>
                    <td className="py-0.5 text-right">{formatBDT(40)}</td>
                  </tr>
                  <tr>
                    <td className="py-0.5">Seclo 20mg</td>
                    <td className="py-0.5 text-right">1</td>
                    <td className="py-0.5 text-right">{formatBDT(70)}</td>
                  </tr>
                </tbody>
              </table>

              <div className="mt-3 flex justify-end border-t pt-2">
                <span className="font-semibold" style={{ color: accent }}>
                  Total: {formatBDT(110)}
                </span>
              </div>

              <p className="mt-6 text-center text-xs text-slate-500">
                {values.invoiceFooter || 'Thank you for shopping with us.'}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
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
