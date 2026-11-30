'use client';

import { ApiError } from '@/utils/error-class';
import { toast } from '@/lib/toast';
import { UPGRADE_ERROR_CODES } from '@/lib/upgrade-events';

export function isUpgradeError(err: unknown): err is ApiError {
  const code = (err as ApiError | undefined)?.data?.code as string | undefined;
  return (
    err instanceof ApiError && !!code && UPGRADE_ERROR_CODES.includes(code)
  );
}

export function toastApiError(
  title: string,
  err: unknown,
  fallback = 'Something went wrong',
): void {
  if (isUpgradeError(err)) return;
  toast.error(title, err instanceof Error ? err.message : fallback);
}
