'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { EyeIcon, EyeSlashIcon } from '@heroicons/react/24/outline';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { zodResolver } from '@/lib/zod-resolver';
import { toast } from '@/lib/toast';
import { API_ROUTES, buildApiUrl } from '@/config/api-routes';
import { setRefreshToken, setToken } from '@/utils/cookies';
import { getUserFromToken } from '@/utils/auth';
import { useSession } from '@/contexts/session-context';
import {
  acceptInviteSchema,
  type AcceptInviteFormData,
} from '@/schemas/user.schema';
import type { InviteInfo, LoginResponse } from '@/types/user.type';

type LoadState =
  | { status: 'loading' }
  | { status: 'invalid'; message: string }
  | { status: 'ready'; invite: InviteInfo };

export default function AcceptInviteForm() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { setUser, loadFullSession } = useSession();
  const token = searchParams.get('token') ?? '';
  const [state, setState] = useState<LoadState>({ status: 'loading' });
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<AcceptInviteFormData>({
    resolver: zodResolver(acceptInviteSchema),
    defaultValues: { firstName: '', lastName: '', password: '' },
  });

  useEffect(() => {
    if (!token) {
      setState({
        status: 'invalid',
        message: 'This invite link is incomplete',
      });
      return;
    }
    fetch(buildApiUrl(API_ROUTES.USERS.INVITE_INFO(token)))
      .then(async (response) => {
        const body = await response.json();
        if (!response.ok) {
          setState({
            status: 'invalid',
            message: body.message || 'This invitation is no longer valid',
          });
          return;
        }
        const invite: InviteInfo = body.data;
        if (invite.expired) {
          setState({
            status: 'invalid',
            message: 'This invitation has expired, ask your admin to resend it',
          });
          return;
        }
        reset({
          firstName: invite.firstName,
          lastName: invite.lastName,
          password: '',
        });
        setState({ status: 'ready', invite });
      })
      .catch(() =>
        setState({
          status: 'invalid',
          message: 'Could not load this invitation',
        }),
      );
  }, [token, reset]);

  const onSubmit = async (data: AcceptInviteFormData) => {
    const response = await fetch(buildApiUrl(API_ROUTES.USERS.ACCEPT_INVITE), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ inviteToken: token, ...data }),
    });
    const body = await response.json();
    if (!response.ok) {
      toast.error('Could not join', body.message || 'Please try again');
      return;
    }
    const session: LoginResponse = body.data;
    setToken(session.accessToken);
    setRefreshToken(session.refreshToken);
    const jwtUser = getUserFromToken(session.accessToken);
    if (jwtUser) setUser(jwtUser);
    await loadFullSession(session.accessToken);
    router.push(session.isSystemOrg ? '/system' : '/dashboard');
  };

  if (state.status === 'loading') {
    return (
      <div className="flex justify-center py-10">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-foreground border-t-transparent" />
      </div>
    );
  }

  if (state.status === 'invalid') {
    return (
      <Card>
        <CardHeader className="space-y-1">
          <CardTitle className="text-center text-xl">
            Invite not valid
          </CardTitle>
          <p className="text-center text-sm text-muted-foreground">
            {state.message}
          </p>
        </CardHeader>
        <CardContent>
          <Button asChild variant="outline" className="w-full">
            <Link href="/">Go to sign in</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  const { invite } = state;

  return (
    <Card>
      <CardHeader className="space-y-1">
        <CardTitle className="text-center text-xl">
          Join {invite.organizationName}
        </CardTitle>
        <p className="text-center text-sm text-muted-foreground">
          Set a password to finish signing up as {invite.email}
        </p>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-1.5">
              <Label htmlFor="firstName">First name</Label>
              <Input
                id="firstName"
                autoComplete="given-name"
                {...register('firstName')}
              />
              {errors.firstName && (
                <p className="text-xs text-destructive">
                  {errors.firstName.message}
                </p>
              )}
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="lastName">Last name</Label>
              <Input
                id="lastName"
                autoComplete="family-name"
                {...register('lastName')}
              />
            </div>
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="password">Password</Label>
            <div className="relative">
              <Input
                id="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                autoFocus
                className="pr-10"
                {...register('password')}
              />
              <button
                type="button"
                onClick={() => setShowPassword((value) => !value)}
                className="absolute inset-y-0 right-0 flex items-center px-3 text-muted-foreground"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? (
                  <EyeSlashIcon className="h-4 w-4" />
                ) : (
                  <EyeIcon className="h-4 w-4" />
                )}
              </button>
            </div>
            {errors.password && (
              <p className="text-xs text-destructive">
                {errors.password.message}
              </p>
            )}
          </div>
          <Button type="submit" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? 'Joining...' : `Join ${invite.organizationName}`}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
