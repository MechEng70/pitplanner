// T-112: the pit-billing native module behind BillingService. The module is mocked: these tests pin the
// binding (what each call maps to, and that a native failure is an answer, never a rejection).
import { Linking } from 'react-native';
import { playBilling, REDEEM_URL } from './billing';

const mockNative = {
  getPrice: jest.fn(),
  buy: jest.fn(),
  owned: jest.fn(),
  remove: jest.fn(),
  listener: null as null | (() => void),
};
jest.mock('../../modules/pit-billing', () => ({
  getPrice: () => mockNative.getPrice(),
  buy: () => mockNative.buy(),
  owned: () => mockNative.owned(),
  addChangeListener: (fn: () => void) => {
    mockNative.listener = fn;
    return { remove: () => mockNative.remove() };
  },
}));

beforeEach(() => {
  jest.clearAllMocks();
  mockNative.listener = null;
});

test("the price, a purchase and what is owned are the module's own answers", async () => {
  mockNative.getPrice.mockResolvedValue('$4.99');
  mockNative.buy.mockResolvedValue('pending');
  mockNative.owned.mockResolvedValue('owned');
  expect(await playBilling.price()).toBe('$4.99');
  expect(await playBilling.buy()).toBe('pending');
  expect(await playBilling.owned()).toBe('owned');
});

test('a native failure is an answer, never a rejection: no price, an error, unknown', async () => {
  mockNative.getPrice.mockRejectedValue(new Error('no module'));
  mockNative.buy.mockRejectedValue(new Error('no module'));
  mockNative.owned.mockRejectedValue(new Error('no module'));
  expect(await playBilling.price()).toBeNull();
  expect(await playBilling.buy()).toBe('error');
  // Never 'none': that would read as a refund and turn a purchase off.
  expect(await playBilling.owned()).toBe('unknown');
});

test("Redeem a code opens Google Play's redeem page, and a failure to open it is swallowed", async () => {
  const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
  await playBilling.redeem();
  expect(open).toHaveBeenCalledWith(REDEEM_URL);
  expect(REDEEM_URL).toBe('https://play.google.com/redeem');
  open.mockRejectedValueOnce(new Error('no browser'));
  await expect(playBilling.redeem()).resolves.toBeUndefined();
});

test('a purchase that changes outside a call reaches the listener until it is removed', () => {
  const fn = jest.fn();
  const off = playBilling.onChange(fn);
  mockNative.listener?.();
  expect(fn).toHaveBeenCalledTimes(1);
  off();
  expect(mockNative.remove).toHaveBeenCalledTimes(1);
});
