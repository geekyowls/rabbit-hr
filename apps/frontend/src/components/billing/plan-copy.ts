import { BillingInterval, PLANS, PlanId } from '@boilerplate/shared';

export function planSummary(plan: PlanId): string {
  const definition = PLANS[plan];
  const people =
    definition.memberLimit === 1
      ? '1 recruiter'
      : definition.memberLimit
        ? `Up to ${definition.memberLimit} people`
        : 'Unlimited people';
  return `${people} · ${definition.description}`;
}

export function planPrice(plan: PlanId, interval: BillingInterval): string {
  const price =
    interval === BillingInterval.YEAR
      ? PLANS[plan].yearlyPrice
      : PLANS[plan].monthlyPrice;
  if (price === 0) return 'Free';
  if (price === null) return 'Custom';
  return `$${price.toLocaleString('en-US')}/${interval === BillingInterval.YEAR ? 'yr' : 'mo'}`;
}
