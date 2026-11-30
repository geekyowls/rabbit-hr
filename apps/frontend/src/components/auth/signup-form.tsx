'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Controller, useForm } from 'react-hook-form';
import { CheckCircle, Mail } from 'lucide-react';
import {
  CheckCircleIcon,
  EyeIcon,
  EyeSlashIcon,
} from '@heroicons/react/24/outline';
import {
  AGENCY_SIZE_LABELS,
  AGENCY_SIZES,
  BillingInterval,
  PLANS,
  PlanId,
  SELF_SERVE_PLAN_IDS,
  TRIAL_PERIOD_DAYS,
} from '@boilerplate/shared';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { IntervalToggle } from '@/components/billing/plan-picker';
import {
  clearPlanIntent,
  parsePlanIntent,
  readPlanIntent,
  savePlanIntent,
} from '@/components/billing/billing-links';
import { useStartCheckout } from '@/components/billing/use-start-checkout';
import { useBillingSummary } from '@/hooks/queries/use-billing-query';
import { useAnalytics } from '@/hooks/use-analytics';
import { useSession } from '@/contexts/session-context';
import { zodResolver } from '@/lib/zod-resolver';
import { toast } from '@/lib/toast';
import { cn } from '@/lib/utils';
import {
  detectRegion,
  guessAgencyFromEmail,
  guessNameFromEmail,
  splitFullName,
  workDomain,
} from '@/lib/signup-detect';
import {
  sendOtpSchema,
  type SendOtpFormData,
  signupDetailsSchema,
  type SignupDetailsFormData,
  signupWorkspaceSchema,
  type SignupWorkspaceFormData,
} from '@/schemas/auth.schema';
import { API_ROUTES, buildApiUrl } from '@/config/api-routes';
import { fetchApi } from '@/utils/api-client';
import { getUserFromToken } from '@/utils/auth';
import { setRefreshToken, setToken } from '@/utils/cookies';
import type { LoginResponse } from '@/types/user.type';
import { GoogleLoginButton } from './google-login-button';
import { SignupStepper, type SignupStep } from './signup-stepper';

const OTP_LENGTH = 6;

const STEP_HEADERS: Record<SignupStep, { title: string; subtitle: string }> = {
  email: {
    title: 'Create your agency workspace',
    subtitle: 'Free forever for one recruiter, no card needed',
  },
  otp: { title: 'Check your email', subtitle: '' },
  details: {
    title: 'Set up your workspace',
    subtitle: 'We filled in what we could, change anything that is off',
  },
  workspace: {
    title: 'Name your workspace',
    subtitle: 'This is how your agency appears to candidates',
  },
  plan: {
    title: 'Pick a plan',
    subtitle: 'Start on Free and upgrade whenever you need more',
  },
  'waitlist-thanks': {
    title: 'Thanks for your interest',
    subtitle: 'We will be in touch soon',
  },
};

function initialStep(searchParams: URLSearchParams): SignupStep {
  if (searchParams.get('context') === 'true') return 'workspace';
  if (searchParams.get('welcome') === 'true') return 'plan';
  return 'email';
}

async function saveWorkspaceContext(input: {
  email: string;
  agencySize?: string;
  organizationName?: string;
}) {
  const { country, timezone } = detectRegion();
  const website = workDomain(input.email);
  await fetchApi(API_ROUTES.AUTH.ONBOARDING_CONTEXT, {
    method: 'POST',
    body: JSON.stringify({
      ...(input.agencySize ? { agencySize: input.agencySize } : {}),
      ...(input.organizationName
        ? { organizationName: input.organizationName }
        : {}),
      ...(country ? { country } : {}),
      ...(timezone ? { timezone } : {}),
      ...(website ? { website } : {}),
    }),
  });
}

export default function SignupForm({
  onAuthenticated,
}: {
  onAuthenticated?: () => void;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { setUser, loadFullSession } = useSession();
  const [step, setStep] = useState<SignupStep>(() => initialStep(searchParams));
  const [email, setEmail] = useState('');

  useEffect(() => {
    savePlanIntent(
      parsePlanIntent(searchParams.get('plan'), searchParams.get('billing')),
    );
  }, [searchParams]);

  const header = STEP_HEADERS[step];

  return (
    <Card className="transition-all duration-300">
      <CardHeader className="space-y-1">
        <SignupStepper currentStep={step} />
        <CardTitle className="text-center text-2xl">{header.title}</CardTitle>
        <p className="text-center text-sm text-muted-foreground">
          {step === 'otp' ? (
            <>
              We sent a 6 digit code to{' '}
              <span className="font-medium text-foreground">{email}</span>
            </>
          ) : (
            header.subtitle
          )}
        </p>
      </CardHeader>
      <CardContent className="overflow-hidden">
        <div key={step} className="animate-slide-in-right">
          {step === 'email' && (
            <EmailStep
              onSuccess={(value) => {
                setEmail(value);
                setStep('otp');
              }}
              onGoogleNewUser={() => {
                onAuthenticated?.();
                setStep('workspace');
              }}
            />
          )}
          {step === 'otp' && (
            <OtpStep
              email={email}
              onBack={() => setStep('email')}
              onSuccess={() => setStep('details')}
            />
          )}
          {step === 'details' && (
            <DetailsStep
              email={email}
              onWaitlist={() => setStep('waitlist-thanks')}
              onSignedIn={async (session) => {
                setToken(session.accessToken);
                setRefreshToken(session.refreshToken);
                onAuthenticated?.();
                const jwtUser = getUserFromToken(session.accessToken);
                if (jwtUser) setUser(jwtUser);
                await loadFullSession(session.accessToken);
              }}
              onDone={() => setStep('plan')}
            />
          )}
          {step === 'workspace' && (
            <WorkspaceStep onSuccess={() => setStep('plan')} />
          )}
          {step === 'plan' && (
            <PlanStep onFree={() => router.push('/dashboard')} />
          )}
          {step === 'waitlist-thanks' && (
            <WaitlistThanksStep onDone={() => router.push('/')} />
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function EmailStep({
  onSuccess,
  onGoogleNewUser,
}: {
  onSuccess: (email: string) => void;
  onGoogleNewUser: () => void;
}) {
  const { trackAuthEvent } = useAnalytics();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SendOtpFormData>({
    resolver: zodResolver(sendOtpSchema),
    defaultValues: { email: '' },
  });

  const onSubmit = async (data: SendOtpFormData) => {
    const response = await fetch(buildApiUrl(API_ROUTES.AUTH.SEND_SIGNUP_OTP), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: data.email.trim() }),
    }).catch(() => null);
    const result = response ? await response.json().catch(() => ({})) : {};
    if (!response?.ok) {
      toast.error(
        'Could not send the code',
        result.message || 'Please try again',
      );
      return;
    }
    trackAuthEvent('SIGNUP_OTP_SENT');
    trackAuthEvent('SIGNUP_STARTED');
    onSuccess(data.email.trim());
  };

  return (
    <div className="grid gap-4">
      <GoogleLoginButton
        label="Continue with Google"
        onNewUser={onGoogleNewUser}
      />
      <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4">
        <div className="grid gap-2">
          <Label htmlFor="email">Work email</Label>
          <Input
            id="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            autoFocus
            placeholder="you@agency.co.uk"
            {...register('email')}
          />
          {errors.email && (
            <p className="text-sm text-destructive">{errors.email.message}</p>
          )}
        </div>
        <Button className="w-full" type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Sending code...' : 'Continue'}
        </Button>
        <p className="text-center text-sm text-muted-foreground">
          Already have an account?{' '}
          <Link
            href="/"
            className="underline underline-offset-4 hover:text-primary"
          >
            Sign in
          </Link>
        </p>
      </form>
    </div>
  );
}

function OtpStep({
  email,
  onBack,
  onSuccess,
}: {
  email: string;
  onBack: () => void;
  onSuccess: () => void;
}) {
  const { trackAuthEvent } = useAnalytics();
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [cooldown, setCooldown] = useState(30);
  const submitted = useRef('');

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((value) => value - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const verify = async (otp: string) => {
    if (submitted.current === otp) return;
    submitted.current = otp;
    setVerifying(true);
    setError('');
    const response = await fetch(
      buildApiUrl(API_ROUTES.AUTH.VERIFY_SIGNUP_OTP),
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, otp }),
      },
    ).catch(() => null);
    const result = response ? await response.json().catch(() => ({})) : {};
    setVerifying(false);
    if (!response?.ok) {
      setError(result.message || 'That code did not work, try again');
      submitted.current = '';
      return;
    }
    trackAuthEvent('SIGNUP_OTP_VERIFIED');
    onSuccess();
  };

  const onChange = (value: string) => {
    const digits = value.replace(/\D/g, '').slice(0, OTP_LENGTH);
    setCode(digits);
    if (digits.length === OTP_LENGTH) void verify(digits);
  };

  const resend = async () => {
    setCooldown(30);
    const response = await fetch(buildApiUrl(API_ROUTES.AUTH.SEND_SIGNUP_OTP), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    }).catch(() => null);
    if (!response?.ok) {
      toast.error('Could not resend the code', 'Please try again');
      setCooldown(0);
      return;
    }
    trackAuthEvent('SIGNUP_OTP_RESENT');
    toast.success('New code sent');
  };

  return (
    <div className="grid gap-4">
      <div className="grid gap-2">
        <Label htmlFor="otp">Verification code</Label>
        <Input
          id="otp"
          value={code}
          onChange={(event) => onChange(event.target.value)}
          inputMode="numeric"
          autoComplete="one-time-code"
          autoFocus
          maxLength={OTP_LENGTH}
          placeholder="000000"
          disabled={verifying}
          className="text-center text-2xl tracking-[0.5em]"
        />
        {error && <p className="text-sm text-destructive">{error}</p>}
        <p className="text-xs text-muted-foreground">
          The code is also in the email subject, so you can copy it from the
          notification
        </p>
      </div>
      <Button
        className="w-full"
        disabled={verifying || code.length !== OTP_LENGTH}
        onClick={() => {
          submitted.current = '';
          void verify(code);
        }}
      >
        {verifying ? 'Checking...' : 'Verify'}
      </Button>
      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1 underline-offset-4 hover:underline"
        >
          <Mail className="h-3.5 w-3.5" />
          Change email
        </button>
        <button
          type="button"
          onClick={resend}
          disabled={cooldown > 0}
          className="underline-offset-4 hover:underline disabled:no-underline disabled:opacity-50"
        >
          {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend code'}
        </button>
      </div>
    </div>
  );
}

function AgencySizeChips({
  value,
  onChange,
}: {
  value?: string;
  onChange: (value: (typeof AGENCY_SIZES)[number]) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {AGENCY_SIZES.map((size) => (
        <button
          key={size}
          type="button"
          onClick={() => onChange(size)}
          className={cn(
            'rounded-full border px-3 py-1 text-xs font-medium transition-colors',
            value === size
              ? 'border-primary bg-primary text-primary-foreground'
              : 'border-border text-muted-foreground hover:border-primary/50 hover:text-foreground',
          )}
        >
          {AGENCY_SIZE_LABELS[size]}
        </button>
      ))}
    </div>
  );
}

function DetailsStep({
  email,
  onWaitlist,
  onSignedIn,
  onDone,
}: {
  email: string;
  onWaitlist: () => void;
  onSignedIn: (session: LoginResponse) => Promise<void>;
  onDone: () => void;
}) {
  const { trackAuthEvent } = useAnalytics();
  const [showPassword, setShowPassword] = useState(false);
  const defaults = useMemo(
    () => ({
      fullName: guessNameFromEmail(email),
      organizationName: guessAgencyFromEmail(email),
      password: '',
    }),
    [email],
  );

  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting },
  } = useForm<SignupDetailsFormData>({
    resolver: zodResolver(signupDetailsSchema),
    defaultValues: defaults,
  });

  const onSubmit = async (data: SignupDetailsFormData) => {
    const { firstName, lastName } = splitFullName(data.fullName);
    const response = await fetch(buildApiUrl(API_ROUTES.AUTH.REGISTER), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email,
        firstName,
        lastName,
        password: data.password,
        organizationName: data.organizationName,
      }),
    }).catch(() => null);
    const result = response ? await response.json().catch(() => ({})) : {};
    if (!response?.ok) {
      toast.error(
        'Could not create your workspace',
        result.message || 'Please try again',
      );
      return;
    }
    if (result?.data?.waitlistMode) {
      trackAuthEvent('SIGNUP_COMPLETED', { email, waitlistMode: true });
      onWaitlist();
      return;
    }

    const loginResponse = await fetch(buildApiUrl(API_ROUTES.AUTH.LOGIN), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password: data.password }),
    }).catch(() => null);
    const login = loginResponse
      ? await loginResponse.json().catch(() => ({}))
      : {};
    if (!loginResponse?.ok) {
      toast.info('Workspace created', 'Sign in with your email and password');
      return;
    }

    await onSignedIn(login.data as LoginResponse);
    await saveWorkspaceContext({ email, agencySize: data.agencySize }).catch(
      () => undefined,
    );
    trackAuthEvent('SIGNUP_COMPLETED', { email });
    onDone();
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4">
      <div className="flex items-center gap-2 rounded-md border bg-muted px-3 py-2 text-sm">
        <span className="truncate">{email}</span>
        <CheckCircleIcon className="ml-auto h-4 w-4 shrink-0 text-green-600 dark:text-green-400" />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="fullName">Your name</Label>
        <Input
          id="fullName"
          autoComplete="name"
          autoFocus={!defaults.fullName}
          placeholder="Jane Smith"
          {...register('fullName')}
        />
        {errors.fullName && (
          <p className="text-sm text-destructive">{errors.fullName.message}</p>
        )}
      </div>
      <div className="grid gap-2">
        <Label htmlFor="organizationName">Agency name</Label>
        <Input
          id="organizationName"
          autoComplete="organization"
          placeholder="Northwind Recruitment"
          {...register('organizationName')}
        />
        {errors.organizationName && (
          <p className="text-sm text-destructive">
            {errors.organizationName.message}
          </p>
        )}
      </div>
      <div className="grid gap-2">
        <Label htmlFor="password">Password</Label>
        <div className="relative">
          <Input
            id="password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="new-password"
            autoFocus={!!defaults.fullName}
            className="pr-10"
            {...register('password')}
          />
          <button
            type="button"
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            onClick={() => setShowPassword((value) => !value)}
            className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
          >
            {showPassword ? (
              <EyeSlashIcon className="h-5 w-5" />
            ) : (
              <EyeIcon className="h-5 w-5" />
            )}
          </button>
        </div>
        {errors.password ? (
          <p className="text-sm text-destructive">{errors.password.message}</p>
        ) : (
          <p className="text-xs text-muted-foreground">
            8 or more characters with upper and lower case, a number and a
            symbol
          </p>
        )}
      </div>
      <div className="grid gap-2">
        <Label>Team size (optional)</Label>
        <Controller
          name="agencySize"
          control={control}
          render={({ field }) => (
            <AgencySizeChips value={field.value} onChange={field.onChange} />
          )}
        />
      </div>
      <Button className="w-full" type="submit" disabled={isSubmitting}>
        {isSubmitting ? 'Creating workspace...' : 'Create workspace'}
      </Button>
    </form>
  );
}

function WorkspaceStep({ onSuccess }: { onSuccess: () => void }) {
  const { trackAuthEvent } = useAnalytics();
  const { organization, user } = useSession();
  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting },
  } = useForm<SignupWorkspaceFormData>({
    resolver: zodResolver(signupWorkspaceSchema),
    defaultValues: {
      organizationName:
        organization?.name || guessAgencyFromEmail(user?.email ?? ''),
    },
  });

  const onSubmit = async (data: SignupWorkspaceFormData) => {
    try {
      await saveWorkspaceContext({
        email: user?.email ?? '',
        agencySize: data.agencySize,
        organizationName: data.organizationName,
      });
      trackAuthEvent('SIGNUP_CONTEXT_COMPLETED', {
        agencySize: data.agencySize,
      });
      onSuccess();
    } catch (err) {
      toast.error(
        'Could not save your workspace',
        err instanceof Error ? err.message : 'Please try again',
      );
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4">
      <div className="grid gap-2">
        <Label htmlFor="organizationName">Agency name</Label>
        <Input
          id="organizationName"
          autoFocus
          {...register('organizationName')}
        />
        {errors.organizationName && (
          <p className="text-sm text-destructive">
            {errors.organizationName.message}
          </p>
        )}
      </div>
      <div className="grid gap-2">
        <Label>Team size (optional)</Label>
        <Controller
          name="agencySize"
          control={control}
          render={({ field }) => (
            <AgencySizeChips value={field.value} onChange={field.onChange} />
          )}
        />
      </div>
      <Button className="w-full" type="submit" disabled={isSubmitting}>
        {isSubmitting ? 'Saving...' : 'Continue'}
      </Button>
    </form>
  );
}

function planSummary(plan: PlanId): string {
  const definition = PLANS[plan];
  const people =
    definition.memberLimit === 1
      ? '1 recruiter'
      : definition.memberLimit
        ? `Up to ${definition.memberLimit} people`
        : 'Unlimited people';
  return `${people} · ${definition.description}`;
}

function PlanStep({ onFree }: { onFree: () => void }) {
  const { data: summary, isLoading } = useBillingSummary();
  const { start, pendingPlan } = useStartCheckout();
  const [intent] = useState(readPlanIntent);
  const [selected, setSelected] = useState<PlanId>(intent.plan ?? PlanId.FREE);
  const [interval, setInterval] = useState<BillingInterval>(
    intent.interval ?? BillingInterval.MONTH,
  );

  useEffect(() => {
    if (summary && !summary.configured) onFree();
  }, [summary, onFree]);

  if (isLoading || !summary) {
    return (
      <div className="flex justify-center py-8">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-foreground border-t-transparent" />
      </div>
    );
  }

  const available = (plan: PlanId) =>
    summary.checkoutOptions.some(
      (option) => option.plan === plan && option.interval === interval,
    );
  const plans: PlanId[] = [PlanId.FREE, ...SELF_SERVE_PLAN_IDS];
  const definition = PLANS[selected];
  const paid = selected !== PlanId.FREE;
  const canCheckout = paid && available(selected);

  const continueOn = () => {
    if (!paid) {
      clearPlanIntent();
      onFree();
      return;
    }
    if (canCheckout) void start({ plan: selected, interval });
  };

  return (
    <div className="grid gap-4">
      <div className="flex justify-center">
        <IntervalToggle value={interval} onChange={setInterval} />
      </div>
      <div className="grid gap-2" role="radiogroup">
        {plans.map((plan) => {
          const price =
            interval === BillingInterval.YEAR
              ? PLANS[plan].yearlyPrice
              : PLANS[plan].monthlyPrice;
          const isSelected = selected === plan;
          return (
            <button
              key={plan}
              type="button"
              role="radio"
              aria-checked={isSelected}
              onClick={() => setSelected(plan)}
              className={cn(
                'flex items-start gap-3 rounded-lg border p-3 text-left transition-colors',
                isSelected
                  ? 'border-primary bg-primary/5'
                  : 'border-border hover:border-primary/40',
              )}
            >
              <span
                className={cn(
                  'mt-1 h-3.5 w-3.5 shrink-0 rounded-full border',
                  isSelected
                    ? 'border-4 border-primary'
                    : 'border-muted-foreground/40',
                )}
              />
              <span className="grid flex-1 gap-0.5">
                <span className="flex items-baseline justify-between gap-2">
                  <span className="text-sm font-semibold">
                    {PLANS[plan].name}
                  </span>
                  <span className="text-sm font-medium">
                    {price === 0
                      ? 'Free'
                      : `$${price?.toLocaleString('en-US')}/${interval === BillingInterval.YEAR ? 'yr' : 'mo'}`}
                  </span>
                </span>
                <span className="text-xs text-muted-foreground">
                  {planSummary(plan)}
                </span>
              </span>
            </button>
          );
        })}
      </div>
      <Button
        className="w-full"
        onClick={continueOn}
        disabled={!!pendingPlan || (paid && !canCheckout)}
      >
        {!paid
          ? 'Continue on Free'
          : pendingPlan
            ? 'Opening checkout...'
            : summary.hasCustomer
              ? `Subscribe to ${definition.name}`
              : `Start ${TRIAL_PERIOD_DAYS}-day ${definition.name} trial`}
      </Button>
      <p className="text-center text-xs text-muted-foreground">
        {!paid
          ? 'No card needed, upgrade any time from Billing'
          : !canCheckout
            ? 'This plan and billing period is sold through our team, contact hello@rabbithr.co'
            : summary.hasCustomer
              ? 'Prices in USD, taxes may apply'
              : `Card needed, nothing is charged for ${TRIAL_PERIOD_DAYS} days`}
      </p>
      {paid && (
        <button
          type="button"
          onClick={() => {
            clearPlanIntent();
            onFree();
          }}
          className="text-center text-sm text-muted-foreground underline-offset-4 hover:underline"
        >
          Start on Free instead
        </button>
      )}
    </div>
  );
}

function WaitlistThanksStep({ onDone }: { onDone: () => void }) {
  return (
    <div className="grid gap-6 text-center">
      <div className="flex justify-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-green-100 dark:bg-green-950">
          <CheckCircle className="h-7 w-7 text-green-600 dark:text-green-400" />
        </div>
      </div>
      <p className="text-sm text-muted-foreground">
        We have your details and someone from our team will reach out soon to
        get you set up.
      </p>
      <Button className="w-full" onClick={onDone}>
        Back to home
      </Button>
    </div>
  );
}
