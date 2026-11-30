import { act, fireEvent, render, screen, within } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import { SHEET_OUT_MS } from '@/components/kit/sheet';
import { NO_PRO, isProFood, type ProState } from '@/lib/pro';
import { foodBlurb, foods, groups } from '@/lib/rules';
import { fakeBilling } from '@/platform/fakes';
import { NOW, storeWrapper, testRepos } from '@/test/store';
import { FoodPick } from './FoodPick';

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());
const settle = () => act(() => jest.advanceTimersByTime(SHEET_OUT_MS));
/** Lets the store's promises (the price, a purchase) land. */
const flush = () =>
  act(async () => {
    for (let i = 0; i < 5; i++) await Promise.resolve();
  });

const PRO: Record<'purchased' | 'grandfathered', ProState> = {
  purchased: { ...NO_PRO, checked: true, purchased: true },
  grandfathered: { ...NO_PRO, checked: true, grandfathered: true },
};

/** Add food on a store: free unless `pro` says how Pro came on. */
async function show(pro?: keyof typeof PRO) {
  const onPick = jest.fn();
  const onClose = jest.fn();
  const { repos } = testRepos();
  if (pro) repos.pro.save(PRO[pro], NOW);
  const billing = fakeBilling({ price: '$4.99', buyResult: 'purchased', ownedAnswer: 'none' });
  await render(<FoodPick onPick={onPick} onClose={onClose} />, {
    wrapper: storeWrapper(repos, () => NOW, undefined, billing),
  });
  await flush();
  return { onPick, onClose, billing, repos };
}
const search = () => screen.getByLabelText('Search foods');
const shownFoods = () =>
  screen.getAllByRole('button').flatMap(b => foods.filter(f => within(b).queryByText(f.name)).map(f => f.name));
const headings = () => groups().filter(g => screen.queryByRole('heading', { name: g }) != null);
const row = (name: string) => screen.getByRole('button', { name: new RegExp(`^${name}`) });
const tagged = (name: string) => within(row(name)).queryByTestId('pro-tag') != null;
const dimmed = (name: string) => {
  const lead = within(row(name)).queryByTestId('row-leading');
  return lead != null && StyleSheet.flatten(lead.props.style).opacity === 0.45;
};
const PRO_FOODS = ['Tri-tip', 'St. Louis ribs', 'Baby back ribs', 'Pork butt', 'Chicken breasts', 'Whole turkey'];
const FREE_FOODS = ['Brisket', 'Chicken wings'];
const sheet = (title: string) => within(screen.getAllByLabelText(title).find(e => e.props.role === 'dialog')!);
const upgradeOpen = () => screen.queryByRole('heading', { name: 'Pit Planner Pro' }) != null;

describe('Add food (mockup 07)', () => {
  test('lists every food under its group, in the order of the rules file, with its blurb', async () => {
    await show();
    expect(screen.getByRole('heading', { name: 'Add food' })).toBeOnTheScreen();
    expect(headings()).toEqual(['Beef', 'Pork', 'Chicken', 'Turkey']);
    expect(shownFoods()).toEqual(foods.map(f => f.name));
    for (const f of foods) {
      expect(within(row(f.name)).getByText(foodBlurb(f))).toBeOnTheScreen();
    }
    expect(within(row('Brisket')).getByText('Smoker, by weight')).toBeOnTheScreen();
  });

  // Pro on: picking a Pro food has to reach Food details (T-114 locks it for a free user).
  test('whole turkey is listed under Turkey with the smoker avatar, and picking it reports its id (T-059)', async () => {
    const { onPick } = await show('purchased');
    await fireEvent.changeText(search(), 'turkey');
    expect(shownFoods()).toEqual(['Whole turkey']);
    expect(headings()).toEqual(['Turkey']);
    expect(within(row('Whole turkey')).getByText('Smoker, by weight')).toBeOnTheScreen();
    expect(
      within(row('Whole turkey')).getByTestId('cooker-icon-smoker', { includeHiddenElements: true }),
    ).toBeOnTheScreen();
    await fireEvent.press(row('Whole turkey'));
    await settle();
    expect(onPick).toHaveBeenCalledWith('turkey');
  });

  test('search filters by food name, ignoring case and spaces around it', async () => {
    await show();
    await fireEvent.changeText(search(), '  RIB ');
    expect(shownFoods()).toEqual(['St. Louis ribs', 'Baby back ribs']);
    expect(headings()).toEqual(['Pork']);
  });

  test('search also matches a group name', async () => {
    await show();
    await fireEvent.changeText(search(), 'chick');
    expect(shownFoods()).toEqual(['Chicken breasts', 'Chicken wings']);
    await fireEvent.changeText(search(), 'beef');
    expect(shownFoods()).toEqual(['Brisket', 'Tri-tip']);
  });

  test('says so when nothing matches, and clearing the search brings the list back', async () => {
    await show();
    await fireEvent.changeText(search(), 'salmon');
    expect(shownFoods()).toEqual([]);
    expect(screen.getByText('No foods match "salmon".')).toBeOnTheScreen();
    await fireEvent.changeText(search(), '');
    expect(screen.queryByText(/No foods match/)).toBeNull();
    expect(shownFoods()).toHaveLength(foods.length);
  });

  // Pro on: Tri-tip is a Pro food (T-114).
  test('choosing a food closes the sheet, then reports its id', async () => {
    const { onPick, onClose } = await show('purchased');
    await fireEvent.press(row('Tri-tip'));
    expect(onPick).not.toHaveBeenCalled();
    await settle();
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onPick).toHaveBeenCalledWith('tritip');
  });

  test('Close closes without choosing', async () => {
    const { onPick, onClose } = await show();
    await fireEvent.press(screen.getByRole('button', { name: 'Close' }));
    await settle();
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onPick).not.toHaveBeenCalled();
  });
});

describe('Add food, the Pro locks (T-114, mockups 01 and 02)', () => {
  test('the six Pro foods are the ones the rules file marks Pro', () => {
    expect(foods.filter(f => isProFood(f.id)).map(f => f.name)).toEqual(PRO_FOODS);
  });

  test('free: the six Pro foods are dimmed with the tag, in the same place and order; Brisket and wings as today', async () => {
    await show();
    expect(shownFoods()).toEqual(foods.map(f => f.name));
    for (const name of PRO_FOODS) {
      expect(tagged(name)).toBe(true);
      expect(dimmed(name)).toBe(true);
      expect(within(row(name)).queryByTestId('row-chevron', { includeHiddenElements: true })).toBeNull();
    }
    for (const name of FREE_FOODS) {
      expect(tagged(name)).toBe(false);
      expect(dimmed(name)).toBe(false);
      expect(within(row(name)).getByTestId('row-chevron', { includeHiddenElements: true })).toBeOnTheScreen();
    }
  });

  test.each(PRO_FOODS)('free: a tap on %s opens the upgrade sheet with its name and adds nothing', async name => {
    const { onPick, onClose } = await show();
    expect(upgradeOpen()).toBe(false);
    await fireEvent.press(row(name));
    await settle();
    expect(upgradeOpen()).toBe(true);
    expect(screen.getByText(`${name} is a Pro food.`)).toBeOnTheScreen();
    expect(onPick).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
    expect(screen.getByRole('heading', { name: 'Add food' })).toBeOnTheScreen();
  });

  test('free: closing the upgrade sheet leaves Add food open and the food still locked', async () => {
    const { onPick, onClose } = await show();
    await fireEvent.press(row('Tri-tip'));
    await fireEvent.press(sheet('Pit Planner Pro').getByRole('button', { name: 'Close' }));
    await settle();
    expect(upgradeOpen()).toBe(false);
    expect(screen.getByRole('heading', { name: 'Add food' })).toBeOnTheScreen();
    expect(tagged('Tri-tip')).toBe(true);
    expect(onPick).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
  });

  test.each(FREE_FOODS.map(n => [n, foods.find(f => f.name === n)!.id]))(
    'free: %s opens Food details as today',
    async (name, id) => {
      const { onPick, onClose } = await show();
      await fireEvent.press(row(name));
      await settle();
      expect(upgradeOpen()).toBe(false);
      expect(onClose).toHaveBeenCalledTimes(1);
      expect(onPick).toHaveBeenCalledWith(id);
    },
  );

  test.each(['purchased', 'grandfathered'] as const)('Pro on (%s): no tag and no dimming anywhere', async how => {
    await show(how);
    expect(screen.queryByTestId('pro-tag')).toBeNull();
    expect(screen.queryByTestId('row-leading')).toBeNull();
    for (const f of foods) {
      expect(within(row(f.name)).getByTestId('row-chevron', { includeHiddenElements: true })).toBeOnTheScreen();
    }
  });

  test.each((['purchased', 'grandfathered'] as const).flatMap(how => foods.map(f => [how, f.name, f.id])))(
    'Pro on (%s): %s opens Food details',
    async (how, name, id) => {
      const { onPick, onClose } = await show(how as keyof typeof PRO);
      await fireEvent.press(row(name));
      await settle();
      expect(upgradeOpen()).toBe(false);
      expect(onClose).toHaveBeenCalledTimes(1);
      expect(onPick).toHaveBeenCalledWith(id);
    },
  );

  test('buying from the sheet and pressing Done leaves the list unlocked; the food is tapped again', async () => {
    const { onPick, billing, repos } = await show();
    await fireEvent.press(row('Pork butt'));
    await fireEvent.press(screen.getByRole('button', { name: 'Get Pro, $4.99' }));
    await flush();
    expect(billing.calls.buy).toBe(1);
    expect(repos.pro.load().purchased).toBe(true);
    await fireEvent.press(screen.getByRole('button', { name: 'Done' }));
    await settle();
    expect(upgradeOpen()).toBe(false);
    // Food details is not opened for the user: they tap the food again.
    expect(onPick).not.toHaveBeenCalled();
    expect(screen.getByRole('heading', { name: 'Add food' })).toBeOnTheScreen();
    expect(screen.queryByTestId('pro-tag')).toBeNull();
    expect(screen.queryByTestId('row-leading')).toBeNull();
    await fireEvent.press(row('Pork butt'));
    await settle();
    expect(onPick).toHaveBeenCalledWith('butt');
  });

  test('free: search finds a Pro food and it is still tagged and locked', async () => {
    const { onPick } = await show();
    await fireEvent.changeText(search(), 'tri');
    expect(shownFoods()).toEqual(['Tri-tip']);
    expect(tagged('Tri-tip')).toBe(true);
    expect(dimmed('Tri-tip')).toBe(true);
    await fireEvent.press(row('Tri-tip'));
    expect(screen.getByText('Tri-tip is a Pro food.')).toBeOnTheScreen();
    expect(onPick).not.toHaveBeenCalled();
  });

  test('free: search shows both kinds of row together', async () => {
    await show();
    await fireEvent.changeText(search(), 'chick');
    expect(shownFoods()).toEqual(['Chicken breasts', 'Chicken wings']);
    expect(tagged('Chicken breasts')).toBe(true);
    expect(tagged('Chicken wings')).toBe(false);
  });
});
