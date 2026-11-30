// Billing for Pit Planner Pro (T-110). Until the pit-billing module exists (T-111 replaces `noBilling`), the
// app has no Play: no price, nothing to buy, no answer. A dev build can swap in a scripted billing for the
// device pictures (app/dev/pro.tsx); a production build cannot (`__DEV__` is false there, as in app/dev/*).

import { NO_PRO, reducePro, type ProState } from '../lib/pro.ts';
import { fakeBilling } from './fakes.ts';
import type { BillingService } from './types.ts';

export const noBilling: BillingService = {
  price: async () => null,
  buy: async () => 'unavailable',
  owned: async () => 'unknown',
  redeem: async () => {},
  onChange: () => () => {},
};

let dev: BillingService | null = null;

/** The billing the dev route put in, or null. Always null in a production build. */
export const devBilling = (): BillingService | null => (__DEV__ ? dev : null);

/** Dev builds only: use `b` instead of the real billing (null puts the real one back). Ignored in production. */
export function setDevBilling(b: BillingService | null): void {
  if (!__DEV__) return;
  dev = b;
}

/** The billing to use now: the dev one when set, else the real one. */
export const currentBilling = (): BillingService => devBilling() ?? noBilling;

const FREE: ProState = { ...NO_PRO, checked: true };
const PRICE = '$4.99';

/**
 * The states of pitplanner://dev/pro?state=<name> (dev builds only): the Pro state to write and the billing
 * to put in. `reset`: both null, meaning the real billing and the state from before the dev route. Null for
 * a name that is not a state.
 */
export function devProSetup(
  name: string,
  now: number,
): { state: ProState | null; billing: BillingService | null } | null {
  switch (name) {
    case 'free':
      return { state: FREE, billing: fakeBilling({ price: PRICE }) };
    case 'pro':
      return {
        state: reducePro(FREE, { type: 'bought' }, now),
        billing: fakeBilling({ price: PRICE, ownedAnswer: 'owned' }),
      };
    case 'grandfathered':
      return { state: { ...FREE, grandfathered: true }, billing: fakeBilling({ price: PRICE }) };
    case 'pending':
      return { state: FREE, billing: fakeBilling({ price: PRICE, buyResult: 'pending', ownedAnswer: 'pending' }) };
    case 'offline':
      return { state: FREE, billing: fakeBilling({ price: null, buyResult: 'unavailable', ownedAnswer: 'unknown' }) };
    case 'restore-none':
      return { state: FREE, billing: fakeBilling({ price: PRICE, ownedAnswer: 'none' }) };
    case 'reset':
      return { state: null, billing: null };
    default:
      return null;
  }
}
