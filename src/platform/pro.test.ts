import { NO_PRO, entitled } from '../lib/pro';
import { fakeBilling } from './fakes';
import { currentBilling, devBilling, devProSetup, noBilling, setDevBilling } from './pro';

const NOW = 1794500000000;
const dev = globalThis as unknown as { __DEV__: boolean };

afterEach(() => {
  dev.__DEV__ = true;
  setDevBilling(null);
});

test('noBilling: no price, nothing to buy, no answer on what is owned, redeem and onChange do nothing', async () => {
  expect(await noBilling.price()).toBeNull();
  expect(await noBilling.buy()).toBe('unavailable');
  expect(await noBilling.owned()).toBe('unknown');
  await expect(noBilling.redeem()).resolves.toBeUndefined();
  const fn = jest.fn();
  const off = noBilling.onChange(fn);
  off();
  expect(fn).not.toHaveBeenCalled();
});

test('the current billing is noBilling until a dev one is set, and again after it is cleared', () => {
  expect(currentBilling()).toBe(noBilling);
  expect(devBilling()).toBeNull();
  const fake = fakeBilling();
  setDevBilling(fake);
  expect(devBilling()).toBe(fake);
  expect(currentBilling()).toBe(fake);
  setDevBilling(null);
  expect(currentBilling()).toBe(noBilling);
});

test('a production build cannot set a dev billing', () => {
  dev.__DEV__ = false;
  setDevBilling(fakeBilling());
  expect(devBilling()).toBeNull();
  expect(currentBilling()).toBe(noBilling);
});

describe('devProSetup: the states of pitplanner://dev/pro', () => {
  test('free: checked, not Pro, $4.99, buying goes through', async () => {
    const s = devProSetup('free', NOW)!;
    expect(s.state).toEqual({ ...NO_PRO, checked: true });
    expect(await s.billing!.price()).toBe('$4.99');
    expect(await s.billing!.buy()).toBe('purchased');
  });

  test('pro: purchased', async () => {
    const s = devProSetup('pro', NOW)!;
    expect(s.state).toMatchObject({ purchased: true, grandfathered: false, checked: true, verifiedAt: NOW });
    expect(await s.billing!.owned()).toBe('owned');
  });

  test('grandfathered: Pro without a purchase', () => {
    const s = devProSetup('grandfathered', NOW)!;
    expect(s.state).toMatchObject({ grandfathered: true, purchased: false, checked: true });
    expect(entitled(s.state!)).toBe(true);
  });

  test('pending: free, and Get Pro answers pending', async () => {
    const s = devProSetup('pending', NOW)!;
    expect(s.state).toEqual({ ...NO_PRO, checked: true });
    expect(await s.billing!.buy()).toBe('pending');
  });

  test('offline: free, no price, nothing to buy, no answer', async () => {
    const s = devProSetup('offline', NOW)!;
    expect(s.state).toEqual({ ...NO_PRO, checked: true });
    expect(await s.billing!.price()).toBeNull();
    expect(await s.billing!.buy()).toBe('unavailable');
    expect(await s.billing!.owned()).toBe('unknown');
  });

  test('restore-none: free, $4.99, Restore finds nothing', async () => {
    const s = devProSetup('restore-none', NOW)!;
    expect(s.state).toEqual({ ...NO_PRO, checked: true });
    expect(await s.billing!.price()).toBe('$4.99');
    expect(await s.billing!.owned()).toBe('none');
  });

  test('reset: the real billing and the saved state', () => {
    expect(devProSetup('reset', NOW)).toEqual({ state: null, billing: null });
  });

  test('anything else is not a state', () => {
    expect(devProSetup('paid', NOW)).toBeNull();
    expect(devProSetup('', NOW)).toBeNull();
  });
});
