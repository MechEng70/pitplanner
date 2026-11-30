import { act, fireEvent, render, screen, within } from '@testing-library/react-native';
import { buildPlan } from '../../../engine/plan';
import type { Cookers, ItemInput } from '../../../engine/types';
import { newCook, steps } from '@/lib/cook';
import type { Draft } from '@/lib/draft';
import { saturday } from '@/lib/fixtures/saturday';
import { defaultGriddle, defaultOven } from '@/lib/gear';
import type { CookRecord } from '@/lib/history';
import { NO_PRO } from '@/lib/pro';
import { newItem, rules } from '@/lib/rules';
import { NOW, storeWrapper, testRepos } from '@/test/store';
import { DRAFT_LOST } from './PlanEmpty';
import { PlanScreen, UNKNOWN_ITEM, type PlanScreenProps } from './PlanScreen';

const gear: Cookers = { smoker: saturday.cookers.smoker!, griddle: defaultGriddle(), oven: defaultOven() };
const brisket = saturday.items[0]!;
const wings: ItemInput = {
  id: 'w',
  foodId: 'wings',
  methodId: 'smokeCrisp',
  quantity: 2,
  options: {},
  restMin: 5,
};
const breasts: ItemInput = {
  id: 'c',
  foodId: 'breasts',
  methodId: 'griddle',
  quantity: 4,
  options: { thickness: 'pounded' },
  restMin: 8,
};
const record: CookRecord = {
  id: 'cook-1',
  date: NOW,
  notes: '',
  pitTempF: 225,
  lateMin: 0,
  items: [
    {
      name: 'Brisket',
      plannedMin: 540,
      actualMin: 550,
      log: {
        foodId: 'brisket',
        methodId: 'smoked',
        smokerId: 'pb820',
        quantity: 12,
        pitTempF: 225,
        minutesOnHeat: 550,
      },
    },
  ],
};

const propsFor = () =>
  ({
    pickDateTime: jest.fn(async (): Promise<number | null> => null),
    onAddFood: jest.fn(),
    onEditItem: jest.fn(),
    onOpenTemp: jest.fn(),
    onOpenIssues: jest.fn(),
    onStartCook: jest.fn(),
    onShare: jest.fn(),
    onCookAgain: jest.fn(),
  }) satisfies PlanScreenProps;

/** Plan over a real database holding the Saturday setup (brisket at 0.75 hr/lb) with `items` on the menu. */
async function show(
  items: ItemInput[],
  opts: { cookers?: Cookers; history?: boolean; cooking?: boolean; at?: number; pro?: boolean } = {},
) {
  const r = testRepos();
  // Marked as asked either way (T-113): saved cookers would make an unasked install Pro.
  r.repos.pro.save({ ...NO_PRO, checked: true, purchased: !!opts.pro }, NOW);
  r.repos.cookers.save(opts.cookers ?? gear, NOW);
  r.repos.rates.setRate('brisket', 0.75, NOW);
  const draft: Draft = { mode: 'readyBy', at: opts.at ?? saturday.at, pitTempF: 225, items };
  r.repos.settings.setDraft(draft, NOW);
  if (opts.history) r.repos.history.save(record, NOW);
  if (opts.cooking) r.repos.activeCook.save(newCook(saturday, buildPlan(rules, saturday), NOW), NOW);
  const props = propsFor();
  await render(<PlanScreen {...props} />, { wrapper: storeWrapper(r.repos) });
  return { ...r, props };
}
const button = (name: string | RegExp) => screen.getByRole('button', { name });
/** Icons are hidden from screen readers (the card's label names the food), so tests ask for them by id. */
const hidden = { includeHiddenElements: true };

describe('empty (mockup 04)', () => {
  test('the serve time, the empty state and its two actions; no Start cook, no share, no smoker temp', async () => {
    const { props } = await show([]);
    expect(screen.getByRole('heading', { name: 'Plan' })).toBeOnTheScreen();
    expect(screen.getByText('Sat, Nov 14 at 5:00 PM')).toBeOnTheScreen();
    expect(screen.getByRole('heading', { name: 'What are we cooking?' })).toBeOnTheScreen();
    expect(
      screen.getByText('Add each food and Pit Planner works back from serve time to tell you when to fire the smoker.'),
    ).toBeOnTheScreen();
    await fireEvent.press(button('Add food'));
    expect(props.onAddFood).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('button', { name: 'Start cook' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Share plan' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Smoker temp' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Pick date and time' })).toBeNull();
  });

  // Jason's T-017 review (2026-11-13): with no past cook the button is not there at all (it was dimmed).
  test('Cook a past plan again is not shown until there is a past cook', async () => {
    await show([]);
    expect(screen.queryByText('Cook a past plan again', hidden)).toBeNull();
    expect(button('Add food')).toBeOnTheScreen();
  });

  // Found with T-028: the button counted the logs rates learn from, so a saved cook that ended before any
  // food came off (nothing logged) did not count as a past cook.
  test('a saved cook with nothing logged still counts as a past cook', async () => {
    const r = testRepos();
    r.repos.cookers.save(gear, NOW);
    r.repos.settings.setDraft({ mode: 'readyBy', at: saturday.at, pitTempF: 225, items: [] }, NOW);
    r.repos.history.save({ ...record, id: 'cook-empty', items: [] }, NOW);
    await render(<PlanScreen pickDateTime={jest.fn(async () => null)} />, { wrapper: storeWrapper(r.repos) });
    expect(button('Cook a past plan again')).toBeOnTheScreen();
  });

  test('with a past cook it opens the history', async () => {
    const { props } = await show([], { history: true });
    expect(button('Cook a past plan again')).toBeEnabled();
    // Bright, in the accent color as in mockup 04 (never dimmed).
    expect(screen.getByText('Cook a past plan again').props.className).toContain('text-ember');
    await fireEvent.press(button('Cook a past plan again'));
    expect(props.onCookAgain).toHaveBeenCalledTimes(1);
  });
});

describe('a saved plan that could not be loaded', () => {
  async function lost() {
    const { db, repos } = testRepos();
    db.run('INSERT INTO kv (key, value, updated_at) VALUES (?, ?, ?)', ['draft', '{"mode":"readyBy","items":', NOW]);
    await render(<PlanScreen pickDateTime={async () => null} />, { wrapper: storeWrapper(repos) });
  }

  test('is announced, not silently replaced by an empty plan', async () => {
    await lost();
    expect(screen.getByRole('alert')).toHaveTextContent(DRAFT_LOST);
    expect(screen.getByRole('heading', { name: 'What are we cooking?' })).toBeOnTheScreen();
  });

  test('the notice goes away when the plan is changed, and its space stays so nothing moves', async () => {
    await lost();
    await fireEvent.press(screen.getByRole('radio', { name: 'Start at' }));
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.queryByText(DRAFT_LOST)).toBeNull();
    // Still laid out, unseen: the empty state below it keeps its place (T-017 PR-3).
    expect(screen.getByText(DRAFT_LOST, { includeHiddenElements: true })).toBeOnTheScreen();
  });

  test('no notice when no plan was ever saved', async () => {
    await render(<PlanScreen pickDateTime={async () => null} />, { wrapper: storeWrapper() });
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.queryByText(DRAFT_LOST, { includeHiddenElements: true })).toBeNull();
  });
});

describe('plan (mockup 05)', () => {
  test('each card shows the cooker, the food, its summary, its start time and time on heat from the plan', async () => {
    await show([brisket, wings, breasts]);
    expect(screen.getByRole('heading', { name: 'On the menu' })).toBeOnTheScreen();
    expect(screen.getByText('3 items')).toBeOnTheScreen();
    const card = (name: string) => within(button(`${name}, edit`));
    expect(card('Brisket').getByText('12 lb, smoker, paper wrap')).toBeOnTheScreen();
    expect(card('Brisket').getByText('6:40 AM')).toBeOnTheScreen();
    expect(card('Brisket').getByText('9 hr on heat')).toBeOnTheScreen();
    expect(card('Chicken wings').getByText('2 lb, smoke then 400F crisp')).toBeOnTheScreen();
    expect(card('Chicken wings').getByText('3:15 PM')).toBeOnTheScreen();
    expect(card('Chicken wings').getByText('1 hr 40 min')).toBeOnTheScreen();
    expect(card('Chicken breasts').getByText('4, griddle, pounded')).toBeOnTheScreen();
    expect(card('Chicken breasts').getByText('4:40 PM')).toBeOnTheScreen();
    expect(card('Chicken breasts').getByText('12 min')).toBeOnTheScreen();
    // PR-2: the cooker icon is in every card (flame for the smoker, the griddle for the griddle).
    expect(card('Brisket').getByTestId('cooker-icon-smoker', hidden)).toBeOnTheScreen();
    expect(card('Chicken wings').getByTestId('cooker-icon-smoker', hidden)).toBeOnTheScreen();
    expect(card('Chicken breasts').getByTestId('cooker-icon-griddle', hidden)).toBeOnTheScreen();
  });

  // T-061 (Jason, 2026-11-14, from a cook with two briskets): two of the same food are told apart by a label.
  test('two of the same food: each card is titled with its label; a food that is alone keeps its name', async () => {
    await show([{ ...brisket, quantity: 11.5 }, { ...brisket, id: 'b2', quantity: 6 }, wings]);
    // The title says the weight, so the summary line does not say it again (Jason, 2026-11-14).
    expect(within(button('11.5 lb brisket, edit')).getByText('Smoker, paper wrap')).toBeOnTheScreen();
    expect(within(button('6 lb brisket, edit')).getByText('Smoker, paper wrap')).toBeOnTheScreen();
    expect(within(button('Chicken wings, edit')).getByText('2 lb, smoke then 400F crisp')).toBeOnTheScreen();
    expect(button('Chicken wings, edit')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Brisket, edit' })).toBeNull();
  });

  test('two of the same food at the same weight are numbered in menu order', async () => {
    await show([brisket, { ...brisket, id: 'b2' }]);
    expect(within(button('12 lb brisket 1, edit')).getByText('Smoker, paper wrap')).toBeOnTheScreen();
    expect(button('12 lb brisket 2, edit')).toBeOnTheScreen();
  });

  // Jason's T-017 review (2026-11-13): at 115% and 130% the summary was cut ("12 lb, smoker, paper ...").
  test('a card summary wraps to a second line instead of being cut; its time and duration are never cut', async () => {
    await show([brisket]);
    const card = within(button('Brisket, edit'));
    expect(card.getByText('12 lb, smoker, paper wrap').props.numberOfLines).toBe(2);
    expect(card.getByText('6:40 AM').props.numberOfLines).toBeUndefined();
    expect(card.getByText('9 hr on heat').props.numberOfLines).toBeUndefined();
  });

  // T-117 (Jason, 2026-11-30; mockup 04): a shared plan with Pro foods on a free phone. Every row and every time
  // shows; a Pro food's name carries the "Pro" tag. Only Start cook asks (PlanTab), so the row opens Food details.
  describe('Pro foods on a free phone (T-117)', () => {
    const tritip = newItem('tritip', gear, 't');
    const butt = newItem('butt', gear, 'p');
    const card = (name: string) => within(button(`${name}, edit`));
    const tag = (name: string) => card(name).queryByTestId('pro-tag', hidden);

    test('all three rows and their times show; Tri-tip and Pork butt carry the tag, Brisket does not', async () => {
      const { props } = await show([brisket, tritip, butt]);
      expect(screen.getByText('3 items')).toBeOnTheScreen();
      for (const name of ['Brisket', 'Tri-tip', 'Pork butt']) {
        expect(card(name).getByText(name)).toBeOnTheScreen();
        expect(card(name).getAllByText(/^\d{1,2}:\d\d\s[AP]M$/).length).toBeGreaterThan(0);
      }
      expect(card('Brisket').getByText('6:40 AM')).toBeOnTheScreen();
      expect(card('Brisket').getByText('9 hr on heat')).toBeOnTheScreen();
      expect(tag('Brisket')).toBeNull();
      expect(tag('Tri-tip')).toBeOnTheScreen();
      expect(tag('Pork butt')).toBeOnTheScreen();
      expect(within(tag('Tri-tip')!).getByText('Pro', hidden)).toBeOnTheScreen();
      // The card's name for a screen reader is unchanged, and the row opens Food details as for any food.
      await fireEvent.press(button('Tri-tip, edit'));
      expect(props.onEditItem).toHaveBeenCalledWith('t');
    });

    // At 130% "Chicken breasts" puts the tag on the next line: the name and the tag wrap as a pair, the name is
    // never cut, and the times keep their own column at the right.
    test('the name and the tag wrap as a pair; the name is never cut; the times stay in their column', async () => {
      await show([brisket, newItem('breasts', gear, 'c')]);
      const name = card('Chicken breasts').getByText('Chicken breasts');
      expect(name.props.numberOfLines).toBeUndefined();
      // The nearest box around the name that lays out in a row: the pair, which wraps.
      let pair = name.parent!;
      while (!String(pair.props.className ?? '').includes('flex-row')) pair = pair.parent!;
      expect(pair.props.className).toContain('flex-wrap');
      expect(within(pair).getByTestId('pro-tag', hidden)).toBeOnTheScreen();
      const time = card('Chicken breasts').getByText('4:40 PM');
      expect(time.props.numberOfLines).toBeUndefined();
      expect(within(pair).queryByText('4:40 PM')).toBeNull();
    });

    test('with Pro on, no row carries the tag', async () => {
      await show([brisket, tritip, butt], { pro: true });
      expect(screen.queryAllByTestId('pro-tag', hidden)).toEqual([]);
      expect(card('Tri-tip').getByText('Tri-tip')).toBeOnTheScreen();
    });
  });

  test('one item reads "1 item"', async () => {
    await show([brisket]);
    expect(screen.getByText('1 item')).toBeOnTheScreen();
  });

  test('the tiles: fire time, pellets and conflicts', async () => {
    await show([brisket, wings, breasts]);
    expect(screen.getByLabelText('Fire smoker 6:20 AM')).toBeOnTheScreen();
    expect(screen.getByLabelText(/^Pellets ~\d+ lb$/)).toBeOnTheScreen();
    expect(button('Conflicts None')).toBeOnTheScreen();
  });

  // T-109 (emulator, 2026-11-30, 115%): "11:10 P" and "M" on two lines in the Fire smoker tile. Jest does not
  // lay text out, so the device's measure is played back: the value reports the lines Android broke it into.
  // Brisket alone fires 10 hr 40 min before serve: serve 9:50 AM fires at 11:10 PM, 10:40 AM at 12:00 AM.
  const HOUR = 3_600_000;
  test.each([
    ['11:10 PM', saturday.at + 16 * HOUR + 50 * 60_000],
    ['12:00 AM', saturday.at + 17 * HOUR + 40 * 60_000],
  ])('the fire time "%s" is never split: the tiles wrap rather than break it', async (time, at) => {
    await show([brisket], { at });
    const fire = screen.getByLabelText(`Fire smoker ${time}`);
    // One value: the hour and AM/PM are held together by a no-break space.
    const value = within(fire).getByText(time.replace(' ', '\u00a0'), { normalizer: s => s });
    const tiles = [fire, screen.getByLabelText(/^Pellets ~\d+ lb$/), button('Conflicts None')];
    for (const t of tiles) expect(t.props.className).toContain('basis-0');
    await fireEvent(value, 'textLayout', {
      nativeEvent: { lines: [{ text: time.slice(0, -1) }, { text: time.slice(-1) }] },
    });
    // The three tiles become the kit's wrapping row: each as wide as its content, so the time is on one line.
    for (const t of tiles) {
      expect(t.props.className).toContain('basis-auto');
      expect(t.props.className).not.toContain('basis-0');
    }
    expect(fire.parent?.props.className).toContain('flex-wrap');
  });

  test('the smoker temp is one field with the fire time, and there are no preset temp buttons (PR-1)', async () => {
    const { props } = await show([brisket]);
    const field = button('Smoker temp');
    expect(within(field).getByText('225F')).toBeOnTheScreen();
    expect(within(field).getByText('Fire 6:20 AM')).toBeOnTheScreen();
    await fireEvent.press(field);
    expect(props.onOpenTemp).toHaveBeenCalledTimes(1);
    // The only radios on Plan are the mode toggle.
    expect(screen.getAllByRole('radio').map(r => r.props.accessibilityLabel)).toEqual(['Ready by', 'Start at']);
    expect(screen.queryByText(/^(200|225|250|275|300)F$/, { exact: true })).toBe(within(field).getByText('225F'));
  });

  // T-082: in Celsius a 5C step (stored 9F) shows the grid's exact C; a 5F smoker keeps the 2C rounding.
  test.each([
    [9, '85C'],
    [5, '86C'],
  ])('in Celsius the field reads 185F as the menu does: a %iF step shows %s', async (tempStepF, want) => {
    const r = testRepos();
    r.repos.cookers.save({ ...gear, smoker: { ...gear.smoker!, tempStepF } }, NOW);
    r.repos.settings.setUnits({ temp: 'C', weight: 'kg' }, NOW);
    r.repos.settings.setDraft({ mode: 'readyBy', at: saturday.at, pitTempF: 185, items: [brisket] }, NOW);
    await render(<PlanScreen pickDateTime={jest.fn(async () => null)} />, { wrapper: storeWrapper(r.repos) });
    expect(within(button('Smoker temp')).getByText(want)).toBeOnTheScreen();
  });

  // Jason, 2026-11-17: a dial smoker's marks read to the whole degree, as on the Setup card and in the menu.
  test('in Celsius a dial smoker at its 105C mark reads 105C, not 106C', async () => {
    const r = testRepos();
    r.repos.cookers.save({ ...gear, smoker: { ...gear.smoker!, tempStepF: null, tempPresetsF: [176, 221, 248] } }, NOW);
    r.repos.settings.setUnits({ temp: 'C', weight: 'kg' }, NOW);
    r.repos.settings.setDraft({ mode: 'readyBy', at: saturday.at, pitTempF: 221, items: [brisket] }, NOW);
    await render(<PlanScreen pickDateTime={jest.fn(async () => null)} />, { wrapper: storeWrapper(r.repos) });
    expect(within(button('Smoker temp')).getByText('105C')).toBeOnTheScreen();
  });

  test('every control hands over to its handler', async () => {
    const { props } = await show([brisket]);
    await fireEvent.press(button('Brisket, edit'));
    expect(props.onEditItem).toHaveBeenCalledWith('b');
    await fireEvent.press(button('Add food'));
    expect(props.onAddFood).toHaveBeenCalledTimes(1);
    await fireEvent.press(button('Conflicts None'));
    expect(props.onOpenIssues).toHaveBeenCalledTimes(1);
    await fireEvent.press(button('Start cook'));
    expect(props.onStartCook).toHaveBeenCalledTimes(1);
    expect(props.onStartCook.mock.calls[0]![0]).toMatchObject({ serveAt: saturday.at, pitTempF: 225 });
    await fireEvent.press(button('Share plan'));
    expect(props.onShare).toHaveBeenCalledTimes(1);
  });

  test('Start at keeps the schedule: the time shown becomes the fire time and the cards do not change', async () => {
    const { repos } = await show([brisket]);
    await fireEvent.press(screen.getByRole('radio', { name: 'Start at' }));
    expect(screen.getByText('Sat, Nov 14 at 6:20 AM')).toBeOnTheScreen();
    expect(within(button('Brisket, edit')).getByText('6:40 AM')).toBeOnTheScreen();
    expect(screen.getByLabelText('Fire smoker 6:20 AM')).toBeOnTheScreen();
    expect(repos.settings.draft()).toMatchObject({ mode: 'startAt' });
    await fireEvent.press(screen.getByRole('radio', { name: 'Ready by' }));
    expect(screen.getByText('Sat, Nov 14 at 5:00 PM')).toBeOnTheScreen();
    expect(repos.settings.draft()).toMatchObject({ mode: 'readyBy', at: saturday.at });
  });

  test('the date and time open the system pickers from the saved time; the choice is saved and re-plans', async () => {
    const { props, repos } = await show([brisket]);
    const sunday = saturday.at + 24 * 3_600_000 + 3_600_000; // Sun Nov 15, 6:00 PM
    props.pickDateTime.mockResolvedValueOnce(sunday);
    await fireEvent.press(button('Change date and time'));
    await act(async () => {});
    expect(props.pickDateTime).toHaveBeenCalledWith(saturday.at);
    expect(screen.getByText('Sun, Nov 15 at 6:00 PM')).toBeOnTheScreen();
    expect(within(button('Brisket, edit')).getByText('7:40 AM')).toBeOnTheScreen();
    expect(repos.settings.draft()).toMatchObject({ at: sunday });
    // The calendar button opens the same pickers; a dismissed dialog changes nothing.
    await fireEvent.press(button('Pick date and time'));
    await act(async () => {});
    expect(props.pickDateTime).toHaveBeenLastCalledWith(sunday);
    expect(screen.getByText('Sun, Nov 15 at 6:00 PM')).toBeOnTheScreen();
  });

  test('without a smoker there is no smoker temp field, and a griddle-only plan fires the griddle', async () => {
    await show([breasts], { cookers: { griddle: defaultGriddle() } });
    expect(screen.queryByRole('button', { name: 'Smoker temp' })).toBeNull();
    expect(screen.getByLabelText(/^Fire griddle \d+:\d\d (AM|PM)$/)).toBeOnTheScreen();
    expect(screen.getByLabelText('Serve 5:00 PM')).toBeOnTheScreen();
    expect(button('Start cook')).toBeEnabled();
  });

  test('a smoker food with no smoker: the conflicts say so, and Start at keeps the time (no first step to take)', async () => {
    const { repos } = await show([brisket], { cookers: { griddle: defaultGriddle() } });
    expect(button(/^Conflicts \d+$/)).toBeOnTheScreen();
    expect(screen.getByLabelText('Serve 5:00 PM')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('radio', { name: 'Start at' }));
    expect(screen.getByText('Sat, Nov 14 at 5:00 PM')).toBeOnTheScreen();
    expect(repos.settings.draft()).toMatchObject({ mode: 'startAt', at: saturday.at });
  });

  test('a saved item the rules do not know does not break Plan: its card opens, Start cook is off, the reason shows', async () => {
    const stale: ItemInput = { ...brisket, id: 'x', methodId: 'sousVide' };
    const gone: ItemInput = { id: 'y', foodId: 'goat', methodId: 'smoked', quantity: 3 };
    const { props } = await show([wings, stale, gone]);
    expect(screen.getByText('3 items')).toBeOnTheScreen();
    expect(within(button('Chicken wings, edit')).getByText('2 lb, smoke then 400F crisp')).toBeOnTheScreen();
    expect(within(button('brisket, edit')).getByText(UNKNOWN_ITEM)).toBeOnTheScreen();
    expect(within(button('goat, edit')).getByText(UNKNOWN_ITEM)).toBeOnTheScreen();
    expect(screen.getByText(/^Could not build the plan: /)).toBeOnTheScreen();
    // No plan: nothing to start or share, and no tiles or times that would be wrong.
    expect(button('Start cook')).toBeDisabled();
    await fireEvent.press(button('Start cook'));
    expect(props.onStartCook).not.toHaveBeenCalled();
    expect(screen.queryByRole('button', { name: 'Share plan' })).toBeNull();
    expect(screen.queryByLabelText(/^Fire smoker/)).toBeNull();
    expect(screen.queryByRole('button', { name: /^Conflicts/ })).toBeNull();
    // The item can still be opened (to remove it).
    await fireEvent.press(button('goat, edit'));
    expect(props.onEditItem).toHaveBeenCalledWith('y');
  });
});

// T-089 (Jason, 2026-11-23): the brine options are gone. A plan or cook saved with one still loads; the choice
// is ignored and the plan is the one without it.
describe('T-089: saved with a brine choice', () => {
  const oldWings: ItemInput = { ...wings, options: { drybrine: 'yes' } };
  const oldBreasts: ItemInput = { ...breasts, options: { thickness: 'pounded', brine: 'wet' } };

  test('a saved plan loads and shows the same cards and tiles as without the choice', async () => {
    const { repos } = await show([brisket, oldWings, oldBreasts]);
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.queryByText(DRAFT_LOST, hidden)).toBeNull();
    expect(repos.settings.draft()?.items).toEqual([brisket, oldWings, oldBreasts]);
    const card = (name: string) => within(button(`${name}, edit`));
    expect(card('Chicken wings').getByText('2 lb, smoke then 400F crisp')).toBeOnTheScreen();
    expect(card('Chicken wings').getByText('3:15 PM')).toBeOnTheScreen();
    expect(card('Chicken breasts').getByText('4, griddle, pounded')).toBeOnTheScreen();
    expect(card('Chicken breasts').getByText('4:40 PM')).toBeOnTheScreen();
    expect(screen.queryByText(/brine/i, hidden)).toBeNull();
    expect(button('Start cook')).toBeEnabled();
  });

  test('a running cook started before the change loads; its silent brine entry rings nothing', async () => {
    const input = { ...saturday, cookers: gear, items: [brisket, oldWings, oldBreasts] };
    const plan = buildPlan(rules, input);
    // As an older build saved it: the wings carried a dry brine prep entry 8 hours before they went on.
    const wingsOn = plan.events.find(e => e.kind === 'phase' && e.itemId === 'w')!.at;
    const brine = {
      id: 'e99',
      kind: 'prep' as const,
      label: 'Dry brine the wings.',
      at: wingsOn - 480 * 60_000,
      itemId: 'w',
      alarm: false,
      checkStep: false,
      critical: false,
    };
    const old = { ...plan, events: [brine, ...plan.events] };
    const r = testRepos();
    r.repos.cookers.save(gear, NOW);
    r.repos.activeCook.save(newCook(input, old, NOW), NOW);
    const loaded = r.repos.activeCook.load();
    expect(loaded?.input.items.map(i => i.options)).toEqual([
      brisket.options,
      { drybrine: 'yes' },
      { thickness: 'pounded', brine: 'wet' },
    ]);
    expect(steps(loaded!).some(k => /brine/i.test(k.event.label))).toBe(false);
    // Planned again from its own input, the choice is ignored.
    expect(buildPlan(rules, loaded!.input).events.some(e => /brine/i.test(e.label))).toBe(false);
    r.repos.settings.setDraft({ mode: 'readyBy', at: saturday.at, pitTempF: 225, items: [brisket] }, NOW);
    await render(<PlanScreen {...propsFor()} />, { wrapper: storeWrapper(r.repos) });
    expect(button('Start cook')).toBeDisabled();
  });
});

// T-064 (Jason, 2026-11-15): in 0.2.0 Start cook with a cook running replaced it, with no save and no
// question. "Once you do one cook, you can't start another until it's ended."
describe('while a cook is running (T-064)', () => {
  test('Start cook is greyed out and does nothing', async () => {
    const { props } = await show([brisket, wings], { cooking: true });
    expect(button('Start cook')).toBeDisabled();
    await fireEvent.press(button('Start cook'));
    expect(props.onStartCook).not.toHaveBeenCalled();
  });
});
