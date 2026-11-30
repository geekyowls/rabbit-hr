'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  BILLING_ERROR_CODES,
  BillingInterval,
  PLANS,
  PlanId,
  SELF_SERVE_PLAN_IDS,
  TRIAL_PERIOD_DAYS,
} from '@boilerplate/shared';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { PERMISSIONS_ENUM } from '@/constants/permissions.constants';
import { useBillingSummary } from '@/hooks/queries/use-billing-query';
import { usePermissions } from '@/hooks/use-permissions';
import {
  UPGRADE_REQUIRED_EVENT,
  type UpgradeRequiredDetail,
} from '@/lib/upgrade-events';
import type { BillingSummary } from '@/types/billing.type';
import { CHOOSE_PLAN_PATH } from './billing-links';
import { planPrice, planSummary } from './plan-copy';
import { useStartCheckout } from './use-start-checkout';

const PLAN_ORDER: PlanId[] = [PlanId.FREE, ...SELF_SERVE_PLAN_IDS];

function recommendPlan(
  detail: UpgradeRequiredDetail,
  summary: BillingSummary,
): PlanId | null {
  if (detail.plan && SELF_SERVE_PLAN_IDS.includes(detail.plan)) {
    return detail.plan;
  }
  const current = PLAN_ORDER.indexOf(summary.effectivePlan ?? PlanId.FREE);
  const above = SELF_SERVE_PLAN_IDS.filter(
    (plan) => PLAN_ORDER.indexOf(plan) > current,
  );
  if (detail.code === BILLING_ERROR_CODES.MEMBER_LIMIT_REACHED) {
    return (
      above.find(
        (plan) =>
          (PLANS[plan].memberLimit ?? Number.POSITIVE_INFINITY) >
          (detail.limit ?? 0),
      ) ??
      above[0] ??
      null
    );
  }
  return above[0] ?? null;
}

export function UpgradeDialog() {
  const { data: summary } = useBillingSummary();
  const { hasPermission } = usePermissions();
  const { start, pendingPlan } = useStartCheckout();
  const [detail, setDetail] = useState<UpgradeRequiredDetail | null>(null);
  const [interval] = useState(BillingInterval.MONTH);

  useEffect(() => {
    const onUpgrade = (event: Event) =>
      setDetail((event as CustomEvent<UpgradeRequiredDetail>).detail ?? {});
    window.addEventListener(UPGRADE_REQUIRED_EVENT, onUpgrade);
    return () => window.removeEventListener(UPGRADE_REQUIRED_EVENT, onUpgrade);
  }, []);

  if (!summary?.configured || summary.isSystemOrg) return null;

  const plan = detail ? recommendPlan(detail, summary) : null;
  const canManage = hasPermission(PERMISSIONS_ENUM.BILLING_MANAGE);
  const canCheckout =
    !!plan &&
    summary.checkoutOptions.some(
      (option) => option.plan === plan && option.interval === interval,
    );
  const close = () => setDetail(null);

  return (
    <Dialog open={!!detail} onOpenChange={(open) => !open && close()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {plan ? `Upgrade to ${PLANS[plan].name}` : 'Upgrade your plan'}
          </DialogTitle>
          <DialogDescription>
            {detail?.message ?? 'Unlock more of RabbitHR for your team'}
          </DialogDescription>
        </DialogHeader>

        {plan && (
          <div className="rounded-lg border p-3">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-sm font-semibold">{PLANS[plan].name}</span>
              <span className="text-sm font-medium">
                {planPrice(plan, interval)}
              </span>
            </div>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {planSummary(plan)}
            </p>
          </div>
        )}

        {!canManage && (
          <p className="text-sm text-muted-foreground">
            Ask an admin of your workspace to upgrade
          </p>
        )}

        <DialogFooter className="gap-2 sm:gap-2">
          <Button variant="ghost" onClick={close}>
            Not now
          </Button>
          {canManage && (
            <Button variant="outline" asChild>
              <Link href={CHOOSE_PLAN_PATH} onClick={close}>
                Compare plans
              </Link>
            </Button>
          )}
          {canManage && plan && canCheckout && (
            <Button
              disabled={!!pendingPlan}
              onClick={async () => {
                await start({ plan, interval });
                close();
              }}
            >
              {pendingPlan
                ? 'Opening checkout...'
                : summary.hasCustomer
                  ? `Subscribe to ${PLANS[plan].name}`
                  : `Start ${TRIAL_PERIOD_DAYS}-day trial`}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
