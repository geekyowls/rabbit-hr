'use client';

import { useCallback, useRef, useState } from 'react';
import { DodoPayments } from 'dodopayments-checkout';
import type { PlanId } from '@boilerplate/shared';
import { toast } from '@/lib/toast';
import {
  useBillingSummary,
  useCheckoutMutation,
} from '@/hooks/queries/use-billing-query';
import type { CheckoutOption } from '@/types/billing.type';

export function useStartCheckout() {
  const { data: summary } = useBillingSummary();
  const checkout = useCheckoutMutation();
  const [pendingPlan, setPendingPlan] = useState<PlanId | null>(null);
  const initializedMode = useRef<string | null>(null);

  const openOverlay = useCallback((url: string, mode: 'live' | 'test') => {
    if (initializedMode.current !== mode) {
      DodoPayments.Initialize({
        mode,
        displayType: 'overlay',
        onEvent: (event) => {
          if (
            event.event_type === 'checkout.closed' ||
            event.event_type === 'checkout.error'
          ) {
            setPendingPlan(null);
          }
        },
      });
      initializedMode.current = mode;
    }
    DodoPayments.Checkout.open({ checkoutUrl: url });
  }, []);

  const start = useCallback(
    async (option: CheckoutOption) => {
      setPendingPlan(option.plan);
      try {
        const { url } = await checkout.mutateAsync(option);
        const mode = summary?.checkoutMode;
        if (!mode) {
          window.location.href = url;
          return;
        }
        try {
          openOverlay(url, mode);
        } catch {
          window.location.href = url;
        }
      } catch (err) {
        setPendingPlan(null);
        toast.error(
          'Could not start checkout',
          err instanceof Error ? err.message : undefined,
        );
      }
    },
    [checkout, openOverlay, summary?.checkoutMode],
  );

  return { start, pendingPlan };
}
