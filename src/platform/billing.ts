// Google Play Billing behind BillingService (T-111, T-112): the pit-billing native module, which talks to
// Google Play for the one product, Pit Planner Pro. Nothing else in the app touches the module. The module
// never rejects, but a build without it, or a bridge error, must not either: every failure here is an
// answer ("no price", "error", "unknown"), and "unknown" is never "none", which would read as a refund.
import { Linking } from 'react-native';
import { addChangeListener, buy, getPrice, owned } from '../../modules/pit-billing';
import type { BillingService } from './types';

/** Google Play's page for redeeming a promo code. The purchase then reaches the app through `onChange`. */
export const REDEEM_URL = 'https://play.google.com/redeem';

export const playBilling: BillingService = {
  price: () => getPrice().catch(() => null),
  buy: () => buy().catch(() => 'error' as const),
  owned: () => owned().catch(() => 'unknown' as const),
  redeem: () =>
    Linking.openURL(REDEEM_URL).then(
      () => undefined,
      () => undefined,
    ),
  onChange(fn) {
    const sub = addChangeListener(fn);
    return () => sub.remove();
  },
};
