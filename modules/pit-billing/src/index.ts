// pit-billing: Google Play Billing for the one product, `pitplanner_pro` (Pit Planner Pro, bought once), in
// our own Expo module on the Play Billing Library (T-111; TECH-DESIGN section 4). The native side connects
// to Google Play at the first call, acknowledges a bought purchase at once (Play refunds one that is not
// acknowledged within three days) and keeps the purchase token to itself: nothing here carries a token or
// an order id. No function rejects.
// App code reaches this through src/platform/, never directly.
import { NativeModule, requireNativeModule } from 'expo';

/**
 * How a buy() ended. `purchased`: bought, now or before (acknowledged by the native side). `pending`: Play
 * took the order but the payment is not finished; Pro is not on. `canceled`: the user closed Play's sheet.
 * `unavailable`: Play or the product cannot be reached now (no Play Store, offline, service down, product
 * not found); trying later can work. `error`: anything else.
 */
export type PitBuyResult = 'purchased' | 'pending' | 'canceled' | 'unavailable' | 'error';

/**
 * What the Google account owns of the product now. `pending` is not owned. `unknown`: Play gave no answer
 * (no Play Store, disconnected, an error); never treat it as `none`.
 */
export type PitOwned = 'owned' | 'pending' | 'none' | 'unknown';

type Events = {
  purchasesChanged(): void;
};

declare class PitBillingNative extends NativeModule<Events> {
  getPrice(): Promise<string | null>;
  buy(): Promise<PitBuyResult>;
  owned(): Promise<PitOwned>;
}

const native = requireNativeModule<PitBillingNative>('PitBilling');

/** Play's formatted price of the product ("$4.99"), or null when Play cannot be reached or does not know it. */
export function getPrice(): Promise<string | null> {
  return native.getPrice();
}

/**
 * Open Play's purchase sheet from the current activity and resolve when it closes. What the account owns
 * already resolves `purchased` without the sheet; a payment still pending resolves `pending`.
 */
export function buy(): Promise<PitBuyResult> {
  return native.buy();
}

/** Ask Play what the account owns now. A bought purchase that was not acknowledged is acknowledged here. */
export function owned(): Promise<PitOwned> {
  return native.owned();
}

/**
 * A purchase changed outside a buy(): a promo code redeemed, a pending payment finished. Ask owned() again.
 * Play reports these only while the app is connected to it, so also ask at start and on resume.
 */
export function addChangeListener(fn: () => void): { remove(): void } {
  const sub = native.addListener('purchasesChanged', fn);
  return { remove: () => sub.remove() };
}
