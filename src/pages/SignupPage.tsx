import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useNavigate, Navigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Stethoscope, Loader2, Check } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useAppDispatch } from '@/app/hooks';
import { useAuth } from '@/features/auth/hooks';
import { useSignupMutation } from '@/services/authApi';
import { credentialsReceived, tenantLoaded } from '@/features/auth/authSlice';
import { getErrorMessage } from '@/lib/apiError';
import { cn, formatBDT } from '@/lib/utils';
import { copyrightLine } from '@/lib/company';
import {
  PLAN_NAME,
  PLAN_TAGLINE,
  PLAN_PRICES,
  PLAN_FEATURE_LIST,
  PLAN_ORDER,
} from '@/pages/subscription/planMeta';

// Mirrors server signupSchema (auth.validation.ts): one call creates the
// tenant, its Main Branch and the owner account, then auto-logs in. Every
// plan starts as a 7-day free trial (server TRIAL_DAYS) — payment happens
// later on /subscription.
const signupSchema = z
  .object({
    pharmacyName: z.string().trim().min(1, 'Pharmacy name is required'),
    plan: z.enum(['silver', 'gold', 'platinum']),
    name: z.string().trim().min(1, 'Your name is required'),
    phone: z.string().trim().min(3, 'Phone is required'),
    email: z.union([z.string().trim().email('Invalid email'), z.literal('')]),
    password: z.string().min(6, 'At least 6 characters'),
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match',
  });

type SignupForm = z.infer<typeof signupSchema>;

export function SignupPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const [signup, { isLoading }] = useSignupMutation();

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<SignupForm>({
    resolver: zodResolver(signupSchema),
    defaultValues: { plan: 'silver', email: '' },
  });
  const selectedPlan = watch('plan');

  if (isAuthenticated) return <Navigate to="/" replace />;

  const onSubmit = async (values: SignupForm) => {
    try {
      const result = await signup({
        pharmacyName: values.pharmacyName,
        plan: values.plan,
        name: values.name,
        phone: values.phone,
        email: values.email || undefined,
        password: values.password,
      }).unwrap();
      dispatch(credentialsReceived({ accessToken: result.accessToken, user: result.user }));
      dispatch(tenantLoaded(result.tenant));
      // The generated code is the login identifier for every future sign-in —
      // surface it immediately and keep it on screen long enough to note down.
      toast.success(
        `Welcome to MediPOS! Your pharmacy code is ${result.tenant.code} — you and your staff use it to sign in. Your 7-day free trial has started.`,
        { duration: 15000 },
      );
      navigate('/', { replace: true });
    } catch (err) {
      toast.error(getErrorMessage(err, 'Signup failed'));
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/40 p-4">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="w-full max-w-3xl"
      >
        <div className="mb-6 flex flex-col items-center gap-2">
          <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <Stethoscope className="h-6 w-6" />
          </span>
          <h1 className="text-xl font-bold tracking-tight">MediPOS Dashboard</h1>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Create your pharmacy account</CardTitle>
            <CardDescription>
              Start with a 7-day free trial on any plan — no payment needed today.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
              <div className="space-y-1.5">
                <Label htmlFor="pharmacyName">Pharmacy name</Label>
                <Input
                  id="pharmacyName"
                  placeholder="e.g. Lazz Pharma"
                  autoComplete="organization"
                  {...register('pharmacyName')}
                />
                {errors.pharmacyName && (
                  <p className="text-xs text-destructive">{errors.pharmacyName.message}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label>Plan</Label>
                <div className="grid gap-3 sm:grid-cols-3">
                  {PLAN_ORDER.map((plan) => {
                    const isSelected = selectedPlan === plan;
                    return (
                      <button
                        key={plan}
                        type="button"
                        onClick={() => setValue('plan', plan, { shouldValidate: true })}
                        aria-pressed={isSelected}
                        className="text-left"
                      >
                        <Card
                          className={cn(
                            'h-full transition-colors hover:border-primary/60',
                            isSelected && 'border-primary ring-1 ring-primary',
                          )}
                        >
                          <CardContent className="p-4">
                            <h3 className="font-bold">{PLAN_NAME[plan]}</h3>
                            <p className="mb-2 text-xs text-muted-foreground">
                              {PLAN_TAGLINE[plan]}
                            </p>
                            <p className="mb-3 text-sm">
                              <span className="font-bold">{formatBDT(PLAN_PRICES[plan])}</span>
                              <span className="text-muted-foreground"> / month after trial</span>
                            </p>
                            <ul className="space-y-1 text-xs">
                              {PLAN_FEATURE_LIST[plan].map((f) => (
                                <li key={f} className="flex items-start gap-1.5">
                                  <Check className="mt-0.5 h-3 w-3 shrink-0 text-emerald-500" />
                                  <span>{f}</span>
                                </li>
                              ))}
                            </ul>
                          </CardContent>
                        </Card>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="name">Your name</Label>
                  <Input id="name" autoComplete="name" {...register('name')} />
                  {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="phone">Phone</Label>
                  <Input
                    id="phone"
                    placeholder="01XXXXXXXXX"
                    autoComplete="username"
                    {...register('phone')}
                  />
                  {errors.phone && (
                    <p className="text-xs text-destructive">{errors.phone.message}</p>
                  )}
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="email">
                  Email <span className="text-muted-foreground">(optional)</span>
                </Label>
                <Input id="email" type="email" autoComplete="email" {...register('email')} />
                {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="password">Password</Label>
                  <Input
                    id="password"
                    type="password"
                    autoComplete="new-password"
                    {...register('password')}
                  />
                  {errors.password && (
                    <p className="text-xs text-destructive">{errors.password.message}</p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="confirmPassword">Confirm password</Label>
                  <Input
                    id="confirmPassword"
                    type="password"
                    autoComplete="new-password"
                    {...register('confirmPassword')}
                  />
                  {errors.confirmPassword && (
                    <p className="text-xs text-destructive">{errors.confirmPassword.message}</p>
                  )}
                </div>
              </div>

              <Button type="submit" className="w-full" disabled={isLoading}>
                {isLoading && <Loader2 className="h-4 w-4 animate-spin" />}
                Start 7-day free trial
              </Button>
            </form>
          </CardContent>
        </Card>

        <p className="mt-4 text-center text-xs text-muted-foreground">
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-primary underline-offset-2 hover:underline">
            Sign in
          </Link>
        </p>

        <p className="mt-6 text-center text-xs text-muted-foreground/70">{copyrightLine()}</p>
      </motion.div>
    </div>
  );
}
