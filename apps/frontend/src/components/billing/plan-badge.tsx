'use client';

import Link from 'next/link';
import { PLANS, PlanId } from '@boilerplate/shared';
import { useBillingSummary } from '@/hooks/queries/use-billing-query';
import { requestUpgrade } from '@/lib/upgrade-events';
import { BILLING_SETTINGS_PATH } from './billing-links';

export function PlanBadge() {
  const { data: summary } = useBillingSummary();
  if (!summary?.configured || summary.isSystemOrg || !summary.effectivePlan) {
    return null;
  }

  const plan = summary.effectivePlan;
  const isFree = plan === PlanId.FREE;
  const jobs = summary.activeJobs;

  return (
    <div className="mb-3 rounded-md bg-white/10 px-3 py-2.5">
      <Link
        href={BILLING_SETTINGS_PATH}
        className="block text-xs font-medium text-white hover:underline"
      >
        {PLANS[plan].name} plan
      </Link>
      {isFree && jobs.limit !== null && (
        <p className="mt-0.5 text-[11px] text-white/70">
          {jobs.count} of {jobs.limit} active jobs
        </p>
      )}
      {isFree && (
        <button
          type="button"
          onClick={() => requestUpgrade()}
          className="mt-2 w-full rounded bg-white px-2 py-1 text-xs font-semibold text-[#16201A] hover:bg-white/90"
        >
          Upgrade
        </button>
      )}
    </div>
  );
}
