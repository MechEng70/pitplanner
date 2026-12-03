// T-114 (kit): the upgrade sheet, mockups 02, 05, 08 and 09 of docs/proposals/2026-11-30-pro-plan/. A pure
// component: everything comes in as props, so these tests drive it directly.
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import { SHEET_OUT_MS } from '@/components/kit/sheet';
import { colors } from '@/theme/tokens';
import { inColorSet } from '../colorSet.testutil';
import { planLine, UpgradeSheet, type UpgradeNote, type UpgradeReason } from './UpgradeSheet';

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

const settle = () => act(() => jest.advanceTimersByTime(SHEET_OUT_MS));

const LINES = [
  'Every food: tri-tip, both ribs, pork butt, chicken breasts and whole turkey',
  'Every smoker in the picker',
  'Brisket, chicken wings, cook history and your cook rates stay free',
];
const FINE = 'One payment through Google Play. No subscription.';

function show(
  over: Partial<{ reason: UpgradeReason; price: string | null; note: UpgradeNote; busy: boolean; open: boolean }> = {},
) {
  const h = { onBuy: jest.fn(), onRestore: jest.fn(), onRedeem: jest.fn(), onClose: jest.fn() };
  const props = {
    open: true,
    reason: { kind: 'food', name: 'Tri-tip' } as UpgradeReason,
    price: '$4.99' as string | null,
    note: null as UpgradeNote,
    ...over,
    ...h,
  };
  return { h, props, view: render(<UpgradeSheet {...props} />) };
}

const buy = (name = 'Get Pro, $4.99') => screen.getByRole('button', { name });

describe('the words for each reason', () => {
  test('a food: the title, its first line, the three lines, the buttons and the small print', async () => {
    await show().view;
    expect(screen.getByRole('heading', { name: 'Pit Planner Pro' })).toBeOnTheScreen();
    expect(screen.getByText('Tri-tip is a Pro food.')).toBeOnTheScreen();
    for (const line of LINES) expect(screen.getByText(line)).toBeOnTheScreen();
    expect(buy()).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Restore purchase' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Redeem a code' })).toBeOnTheScreen();
    expect(screen.getByText(FINE)).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Not now' })).toBeNull();
  });

  test('a smoker: its own first line', async () => {
    await show({ reason: { kind: 'smoker', name: 'Traeger Pro 780' } }).view;
    expect(screen.getByRole('heading', { name: 'Pit Planner Pro' })).toBeOnTheScreen();
    expect(screen.getByText('Traeger Pro 780 is a Pro smoker.')).toBeOnTheScreen();
    for (const line of LINES) expect(screen.getByText(line)).toBeOnTheScreen();
  });

  test('from Gear: no first line', async () => {
    await show({ reason: { kind: 'gear' } }).view;
    expect(screen.getByRole('heading', { name: 'Pit Planner Pro' })).toBeOnTheScreen();
    expect(screen.queryByText(/is a Pro/)).toBeNull();
    for (const line of LINES) expect(screen.getByText(line)).toBeOnTheScreen();
    expect(screen.getByText(FINE)).toBeOnTheScreen();
  });

  test('a plan: its title, the foods, Get Pro, Restore purchase and Not now; no code, no small print, no lines', async () => {
    await show({ reason: { kind: 'plan', foods: ['Tri-tip', 'Pork butt'] } }).view;
    expect(screen.getByRole('heading', { name: 'This plan has Pro foods' })).toBeOnTheScreen();
    expect(screen.getByText('Tri-tip and pork butt need Pit Planner Pro.')).toBeOnTheScreen();
    expect(buy()).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Restore purchase' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Not now' })).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Redeem a code' })).toBeNull();
    expect(screen.queryByText(FINE)).toBeNull();
    for (const line of LINES) expect(screen.queryByText(line)).toBeNull();
  });
});

describe('the plan sentence', () => {
  test('one, two and three or more foods, in lower case after the first, "and" before the last', () => {
    expect(planLine(['Tri-tip'])).toBe('Tri-tip needs Pit Planner Pro.');
    expect(planLine(['Tri-tip', 'Pork butt'])).toBe('Tri-tip and pork butt need Pit Planner Pro.');
    expect(planLine(['Tri-tip', 'Pork butt', 'Whole turkey'])).toBe(
      'Tri-tip, pork butt and whole turkey need Pit Planner Pro.',
    );
    expect(planLine(['Tri-tip', 'Baby back ribs', 'Pork butt', 'Whole turkey'])).toBe(
      'Tri-tip, baby back ribs, pork butt and whole turkey need Pit Planner Pro.',
    );
  });

  test('"St. Louis ribs" keeps its capitals anywhere; one food with a plural name takes "need"', () => {
    expect(planLine(['St. Louis ribs', 'Tri-tip'])).toBe('St. Louis ribs and tri-tip need Pit Planner Pro.');
    expect(planLine(['Tri-tip', 'St. Louis ribs'])).toBe('Tri-tip and St. Louis ribs need Pit Planner Pro.');
    // The food's own flag in data/foods.json, never a guess from the spelling (engine/labels.ts agree).
    expect(planLine(['St. Louis ribs'], true)).toBe('St. Louis ribs need Pit Planner Pro.');
    expect(planLine(['Chicken breasts'], true)).toBe('Chicken breasts need Pit Planner Pro.');
  });

  test('the sheet shows the sentence for one and for three foods', async () => {
    const one = await show({ reason: { kind: 'plan', foods: ['Tri-tip'] } }).view;
    expect(screen.getByText('Tri-tip needs Pit Planner Pro.')).toBeOnTheScreen();
    await one.unmount();
    await show({ reason: { kind: 'plan', foods: ['Tri-tip', 'Pork butt', 'Whole turkey'] } }).view;
    expect(screen.getByText('Tri-tip, pork butt and whole turkey need Pit Planner Pro.')).toBeOnTheScreen();
  });

  test('one plural food on the sheet reads with "need"', async () => {
    await show({ reason: { kind: 'plan', foods: ['Chicken breasts'], plural: true } }).view;
    expect(screen.getByText('Chicken breasts need Pit Planner Pro.')).toBeOnTheScreen();
  });
});

describe('notes', () => {
  test.each([
    ['pending', 'Payment pending. Pro turns on when Google Play finishes it.'],
    ['restoreNone', 'No purchase found on this Google account.'],
    ['offline', "Can't reach Google Play. Try again when you're online."],
  ] as const)('%s: the note above the buttons, and every button stays', async (note, words) => {
    await show({ note }).view;
    expect(screen.getByText(words)).toBeOnTheScreen();
    expect(buy()).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Restore purchase' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Redeem a code' })).toBeOnTheScreen();
  });

  test.each([
    ['bought', 'Pro is on. Thank you.'],
    ['restored', 'Pro is back on.'],
  ] as const)('%s: the title, the note and Done only; Done closes', async (note, words) => {
    const { h, view } = show({ note });
    await view;
    expect(screen.getByRole('heading', { name: 'Pit Planner Pro' })).toBeOnTheScreen();
    expect(screen.getByText(words)).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: /Get Pro/ })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Restore purchase' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Redeem a code' })).toBeNull();
    expect(screen.queryByText('Tri-tip is a Pro food.')).toBeNull();
    for (const line of LINES) expect(screen.queryByText(line)).toBeNull();
    expect(screen.queryByText(FINE)).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Done' }));
    await settle();
    expect(h.onClose).toHaveBeenCalledTimes(1);
  });

  test('no note: none of the notes', async () => {
    await show().view;
    expect(screen.queryByText(/^Payment pending/)).toBeNull();
    expect(screen.queryByText(/^No purchase found/)).toBeNull();
    expect(screen.queryByText(/^Can't reach/)).toBeNull();
    expect(screen.queryByText(/^Pro is/)).toBeNull();
  });
});

describe('the price', () => {
  test('no price from Play: the button reads "Get Pro"', async () => {
    await show({ price: null, note: 'offline' }).view;
    expect(buy('Get Pro')).toBeOnTheScreen();
    expect(screen.queryByText(/\$/)).toBeNull();
  });

  test('the price is shown as Play words it, in one piece that is never cut or split', async () => {
    await show({ price: 'CA$ 6.49' }).view;
    expect(buy('Get Pro, CA$ 6.49')).toBeOnTheScreen();
    const price = screen.getByText('CA$ 6.49');
    expect(price.props.numberOfLines).toBeUndefined();
    expect(StyleSheet.flatten(price.props.style)).toMatchObject({ fontVariant: ['tabular-nums'] });
    expect(screen.getByText(/^Get Pro, /).props.numberOfLines).toBeUndefined();
  });
});

describe('buttons', () => {
  test('each button calls its handler once', async () => {
    const { h, view } = show();
    await view;
    await fireEvent.press(buy());
    await fireEvent.press(screen.getByRole('button', { name: 'Restore purchase' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Redeem a code' }));
    expect(h.onBuy).toHaveBeenCalledTimes(1);
    expect(h.onRestore).toHaveBeenCalledTimes(1);
    expect(h.onRedeem).toHaveBeenCalledTimes(1);
    expect(h.onClose).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByRole('button', { name: 'Close' }));
    await settle();
    expect(h.onClose).toHaveBeenCalledTimes(1);
  });

  test('Not now on the plan sheet closes it', async () => {
    const { h, view } = show({ reason: { kind: 'plan', foods: ['Tri-tip'] } });
    await view;
    await fireEvent.press(screen.getByRole('button', { name: 'Not now' }));
    await settle();
    expect(h.onClose).toHaveBeenCalledTimes(1);
    expect(h.onBuy).not.toHaveBeenCalled();
  });

  test('a double tap on Get Pro buys once', async () => {
    const { h, view } = show();
    await view;
    await fireEvent.press(buy());
    await fireEvent.press(buy());
    expect(h.onBuy).toHaveBeenCalledTimes(1);
  });

  test('once the purchase has run (busy on, then off), Get Pro buys again', async () => {
    const { h, props, view } = show();
    const v = await view;
    await fireEvent.press(buy());
    await v.rerender(<UpgradeSheet {...props} busy />);
    await v.rerender(<UpgradeSheet {...props} busy={false} note="offline" />);
    await fireEvent.press(buy());
    expect(h.onBuy).toHaveBeenCalledTimes(2);
  });

  test('busy turns the buttons off and a press does nothing', async () => {
    const { h, view } = show({ busy: true });
    await view;
    expect(buy()).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Restore purchase' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Redeem a code' })).toBeDisabled();
    await fireEvent.press(buy());
    await fireEvent.press(screen.getByRole('button', { name: 'Restore purchase' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Redeem a code' }));
    expect(h.onBuy).not.toHaveBeenCalled();
    expect(h.onRestore).not.toHaveBeenCalled();
    expect(h.onRedeem).not.toHaveBeenCalled();
  });
});

test('closed: nothing is shown', async () => {
  await show({ open: false }).view;
  expect(screen.queryByText('Pit Planner Pro')).toBeNull();
  expect(screen.queryByRole('button')).toBeNull();
});

// T-087, light mode: the checks before the three lines are the accent as an icon on the sheet, so accentText
// (A light's #e9a21b fill color is 2.1:1 on white; its accentText is #8a5a00).
describe('in A light', () => {
  inColorSet('a', 'light');

  test('the three checks are drawn in accentText', async () => {
    await show().view;
    expect(colors.accentText).not.toBe(colors.accent);
    const checks = screen.getAllByTestId('point-check', { includeHiddenElements: true });
    expect(checks).toHaveLength(LINES.length);
    for (const c of checks) expect(c.props.stroke).toBe(colors.accentText);
  });
});
