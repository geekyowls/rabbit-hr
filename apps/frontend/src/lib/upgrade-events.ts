import { BILLING_ERROR_CODES, type PlanId } from '@boilerplate/shared';

export const UPGRADE_REQUIRED_EVENT = 'upgrade-required';

export const UPGRADE_ERROR_CODES: string[] = [
  BILLING_ERROR_CODES.PLAN_UPGRADE_REQUIRED,
  BILLING_ERROR_CODES.MEMBER_LIMIT_REACHED,
  BILLING_ERROR_CODES.ACTIVE_JOB_LIMIT_REACHED,
];

export interface UpgradeRequiredDetail {
  message?: string;
  code?: string;
  plan?: PlanId;
  limit?: number;
}

export function requestUpgrade(detail: UpgradeRequiredDetail = {}): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(UPGRADE_REQUIRED_EVENT, { detail }));
}
