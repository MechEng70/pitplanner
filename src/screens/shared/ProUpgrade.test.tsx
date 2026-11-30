// T-114: the upgrade sheet wired to the store. The sheet's own words are tested in UpgradeSheet.test.tsx; here:
// the price and the notes come from the store, each button runs its store action once, and closing clears
// the note and says whether Pro is on.
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { SHEET_OUT_MS } from '@/components/kit/sheet';
import { fakeBilling, type FakeBilling } from '@/platform/fakes';
import { NOW, storeWrapper, testRepos } from '@/test/store';
import { ProUpgrade } from './ProUpgrade';
import type { UpgradeReason } from './UpgradeSheet';

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

const settle = () => act(() => jest.advanceTimersByTime(SHEET_OUT_MS));
/** Lets the store's promises (the price, a purchase, a restore) land. */
const flush = () =>
  act(async () => {
    for (let i = 0; i < 5; i++) await Promise.resolve();
  });
const TRI_TIP: UpgradeReason = { kind: 'food', name: 'Tri-tip' };

async function show(reason: UpgradeReason | null, answers: Partial<FakeBilling['answers']> = {}) {
  const billing = fakeBilling();
  Object.assign(billing.answers, { price: '$4.99', buyResult: 'purchased', ownedAnswer: 'none' }, answers);
  const onClose = jest.fn();
  const { repos } = testRepos();
  const ui = (r: UpgradeReason | null) => <ProUpgrade reason={r} onClose={onClose} />;
  const view = await render(ui(reason), { wrapper: storeWrapper(repos, () => NOW, undefined, billing) });
  await flush();
  return { billing, onClose, repos, reopen: (r: UpgradeReason | null) => view.rerender(ui(r)) };
}
const button = (name: string) => screen.getByRole('button', { name });

test('no reason: nothing is shown', async () => {
  await show(null);
  expect(screen.queryByRole('heading', { name: 'Pit Planner Pro' })).toBeNull();
});

test("the price is Play's; Get Pro buys once, Pro is saved, and Done closes saying Pro is on", async () => {
  const { billing, onClose, repos } = await show(TRI_TIP);
  expect(screen.getByText('Tri-tip is a Pro food.')).toBeOnTheScreen();
  await fireEvent.press(button('Get Pro, $4.99'));
  await flush();
  expect(billing.calls.buy).toBe(1);
  expect(screen.getByText('Pro is on. Thank you.')).toBeOnTheScreen();
  expect(repos.pro.load().purchased).toBe(true);
  await fireEvent.press(button('Done'));
  await settle();
  expect(onClose).toHaveBeenCalledTimes(1);
  expect(onClose).toHaveBeenCalledWith(true);
});

test('Restore purchase with nothing bought says so, and closing says Pro is off', async () => {
  const { billing, onClose } = await show(TRI_TIP, { ownedAnswer: 'none' });
  await fireEvent.press(button('Restore purchase'));
  await flush();
  expect(billing.calls.owned).toBe(1);
  expect(screen.getByText('No purchase found on this Google account.')).toBeOnTheScreen();
  await fireEvent.press(button('Close'));
  await settle();
  expect(onClose).toHaveBeenCalledWith(false);
});

test('Google Play cannot be reached: no price on the button, and Get Pro says so', async () => {
  await show(TRI_TIP, { price: null, buyResult: 'unavailable' });
  await fireEvent.press(button('Get Pro'));
  await flush();
  expect(screen.getByText("Can't reach Google Play. Try again when you're online.")).toBeOnTheScreen();
});

test('Redeem a code opens Play once', async () => {
  const { billing } = await show(TRI_TIP);
  await fireEvent.press(button('Redeem a code'));
  await flush();
  expect(billing.calls.redeem).toBe(1);
});

test('a note belongs to one opening of the sheet: closed and opened again, it is gone', async () => {
  const { reopen } = await show(TRI_TIP, { ownedAnswer: 'none' });
  await fireEvent.press(button('Restore purchase'));
  await flush();
  await fireEvent.press(button('Close'));
  await settle();
  await reopen(null);
  await reopen({ kind: 'gear' });
  await flush();
  expect(screen.getByRole('heading', { name: 'Pit Planner Pro' })).toBeOnTheScreen();
  expect(screen.queryByText('No purchase found on this Google account.')).toBeNull();
});
