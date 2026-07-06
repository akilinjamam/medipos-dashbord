import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useNavigate, useLocation, Navigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Stethoscope, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useAppDispatch } from '@/app/hooks';
import { useAuth } from '@/features/auth/hooks';
import { useLoginMutation } from '@/services/authApi';
import { credentialsReceived } from '@/features/auth/authSlice';
import { getErrorMessage } from '@/lib/apiError';
import { copyrightLine } from '@/lib/company';

// Mirrors server loginSchema: phone is unique *per tenant*, so login is
// tenant-scoped (design doc §3). tenantId is the pharmacy's login code
// (e.g. "MP-4K7TQ2"); the server also accepts a legacy 24-char ObjectId.
const loginSchema = z.object({
  tenantId: z.string().trim().min(3, 'Enter your pharmacy code'),
  phone: z.string().trim().min(3, 'Phone is required'),
  password: z.string().min(1, 'Password is required'),
});

type LoginForm = z.infer<typeof loginSchema>;

export function LoginPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated } = useAuth();
  const [login, { isLoading }] = useLoginMutation();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginForm>({ resolver: zodResolver(loginSchema) });

  // Already signed in — bounce to where they were headed (or home). Keep the
  // search string: the SSLCommerz payment-return lands on
  // `/subscription?payment=…`, which the SubscriptionBanner reads.
  const fromLocation = (location.state as { from?: Location })?.from;
  const from = fromLocation ? `${fromLocation.pathname}${fromLocation.search ?? ''}` : '/';
  if (isAuthenticated) return <Navigate to={from} replace />;

  const onSubmit = async (values: LoginForm) => {
    try {
      const result = await login(values).unwrap();

      // Cashiers belong on the POS terminal, not this dashboard (TASKS.md).
      if (result.user.role === 'cashier') {
        toast.error('Cashier accounts use the POS terminal, not the dashboard.');
        return;
      }

      dispatch(credentialsReceived({ accessToken: result.accessToken, user: result.user }));
      toast.success(`Welcome back, ${result.user.name.split(' ')[0]}`);
      navigate(from, { replace: true });
    } catch (err) {
      toast.error(getErrorMessage(err, 'Login failed'));
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/40 p-4">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="w-full max-w-md"
      >
        <div className="mb-6 flex flex-col items-center gap-2">
          <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <Stethoscope className="h-6 w-6" />
          </span>
          <h1 className="text-xl font-bold tracking-tight">MediPOS Dashboard</h1>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Sign in</CardTitle>
            <CardDescription>
              Owner and manager access. Cashiers should use the POS terminal.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
              <div className="space-y-1.5">
                <Label htmlFor="tenantId">Pharmacy Code</Label>
                <Input
                  id="tenantId"
                  placeholder="e.g. MP-4K7TQ2"
                  autoComplete="organization"
                  {...register('tenantId')}
                />
                {errors.tenantId && (
                  <p className="text-xs text-destructive">{errors.tenantId.message}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="phone">Phone</Label>
                <Input
                  id="phone"
                  placeholder="01XXXXXXXXX"
                  autoComplete="username"
                  {...register('phone')}
                />
                {errors.phone && <p className="text-xs text-destructive">{errors.phone.message}</p>}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  autoComplete="current-password"
                  {...register('password')}
                />
                {errors.password && (
                  <p className="text-xs text-destructive">{errors.password.message}</p>
                )}
              </div>

              <Button type="submit" className="w-full" disabled={isLoading}>
                {isLoading && <Loader2 className="h-4 w-4 animate-spin" />}
                Sign in
              </Button>
            </form>
          </CardContent>
        </Card>

        <p className="mt-4 text-center text-xs text-muted-foreground">
          New pharmacy?{' '}
          <Link
            to="/signup"
            className="font-medium text-primary underline-offset-2 hover:underline"
          >
            Create your account
          </Link>
        </p>

        <p className="mt-6 text-center text-xs text-muted-foreground/70">{copyrightLine()}</p>
      </motion.div>
    </div>
  );
}
