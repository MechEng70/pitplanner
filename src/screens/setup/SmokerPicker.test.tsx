import { act, fireEvent, render, screen, within } from '@testing-library/react-native';
import cookers from '../../../data/cookers.json';
import { settableTemps } from '../../../engine/temps';
import type { SmokerProfile } from '../../../engine/types';
import { fToC } from '../../../engine/units';
import { SHEET_OUT_MS } from '@/components/kit/sheet';
import type { Repos } from '@/db/repos';
import type { Units } from '@/lib/format';
import { NO_PRO } from '@/lib/pro';
import { fakeBilling, type FakeBilling } from '@/platform/fakes';
import { NOW, storeWrapper, testRepos } from '@/test/store';
import { SmokerPicker } from './SmokerPicker';

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());
const settle = () => act(() => jest.advanceTimersByTime(SHEET_OUT_MS));

const US: Units = { temp: 'F', weight: 'lb' };
const METRIC: Units = { temp: 'C', weight: 'kg' };
const types = Object.entries(cookers.smokerTypes);
const nameOf = (s: { brand: string; model: string }) => `${s.brand} ${s.model}`.trim();
const used = types.filter(([t]) => cookers.smokers.some(s => s.type === t));
const unverified = cookers.smokers.find(s => !s.verified)!;
const verified = cookers.smokers.find(s => s.verified)!;

/** Who is using the app: free, a buyer, or someone who had the app before Pro (T-110). */
type Who = 'free' | 'bought' | 'grandfathered';
/** A store whose Pro state is `who`, already checked for old data (so the T-113 check changes nothing). */
function reposFor(who: Who): Repos {
  const { repos } = testRepos();
  repos.pro.save(
    { ...NO_PRO, checked: true, purchased: who === 'bought', grandfathered: who === 'grandfathered' },
    NOW,
  );
  return repos;
}
/** Lets the store's promises (the price, a purchase) land. */
const flush = () =>
  act(async () => {
    for (let i = 0; i < 5; i++) await Promise.resolve();
  });
const wrapper = (who: Who, billing: FakeBilling = fakeBilling({ price: '$4.99' })) =>
  storeWrapper(reposFor(who), () => NOW, undefined, billing);

async function show(units: Units = US, selectedId?: string, who: Who = 'free', billing?: FakeBilling) {
  const onPick = jest.fn<void, [SmokerProfile]>();
  const onClose = jest.fn();
  await render(<SmokerPicker units={units} selectedId={selectedId} onPick={onPick} onClose={onClose} />, {
    wrapper: wrapper(who, billing),
  });
  await flush();
  return { onPick, onClose };
}
const search = () => screen.getByLabelText('Search brand or model');
const shown = () => screen.getAllByRole('option').map(o => o.props.accessibilityLabel ?? o.props['aria-label']);
const headings = () => used.filter(([, i]) => screen.queryByRole('heading', { name: i.group }) != null).map(([t]) => t);
const field = (label: string) => screen.getByLabelText(label);
const type = (label: string, v: string) => fireEvent.changeText(field(label), v);
const save = () => screen.getByRole('button', { name: 'Save smoker' });

describe('Smoker picker (mockup 02)', () => {
  test('lists every catalog smoker under its type group, in the order of data/cookers.json, with the group note', async () => {
    await show();
    expect(screen.getByLabelText('Pick your smoker')).toBeOnTheScreen();
    expect(headings()).toEqual(used.map(([t]) => t));
    expect(shown()).toEqual(used.flatMap(([t]) => cookers.smokers.filter(s => s.type === t).map(nameOf)));
    for (const [, info] of used) expect(screen.getAllByText(info.note).length).toBeGreaterThan(0);
  });

  test('type chips: All and one per type that has a smoker; a chip keeps only its group', async () => {
    await show();
    const chips = screen.getAllByRole('radio').map(c => c.props.accessibilityLabel ?? c.props['aria-label']);
    expect(chips).toEqual(['All', ...used.map(([, i]) => i.chip)]);
    await fireEvent.press(screen.getByRole('radio', { name: 'Kamado' }));
    expect(headings()).toEqual(['kamado']);
    expect(shown()).toEqual(cookers.smokers.filter(s => s.type === 'kamado').map(nameOf));
    await fireEvent.press(screen.getByRole('radio', { name: 'All' }));
    expect(shown()).toHaveLength(cookers.smokers.length);
  });

  test('search filters by brand or model, ignoring case and spaces around it, within the chosen type', async () => {
    await show();
    await type('Search brand or model', '  TRAEGER ');
    expect(shown()).toEqual(cookers.smokers.filter(s => s.brand === 'Traeger').map(nameOf));
    await fireEvent.changeText(search(), 'masterbuilt');
    expect(shown()).toHaveLength(2);
    await fireEvent.press(screen.getByRole('radio', { name: 'Electric' }));
    expect(shown()).toEqual(['Masterbuilt Electric smoker']);
  });

  test('says so when nothing matches', async () => {
    await show();
    await fireEvent.changeText(search(), 'zzz');
    expect(screen.queryAllByRole('option')).toHaveLength(0);
    expect(screen.getByText('No smokers match "zzz". Enter it yourself below.')).toBeOnTheScreen();
  });

  test('marks the smoker already chosen', async () => {
    await show(US, verified.id);
    expect(screen.getByRole('option', { name: nameOf(verified) })).toBeSelected();
    expect(screen.getByRole('option', { name: nameOf(unverified) })).not.toBeSelected();
  });

  test('a verified model closes the sheet and comes back with its specs from the catalog', async () => {
    const { onPick, onClose } = await show();
    await fireEvent.press(screen.getByRole('option', { name: nameOf(verified) }));
    expect(onPick).not.toHaveBeenCalled();
    await settle();
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onPick).toHaveBeenCalledTimes(1);
    expect(onPick.mock.calls[0]![0]).toMatchObject({
      id: verified.id,
      name: nameOf(verified),
      type: verified.type,
      minTempF: verified.minTempF,
      maxTempF: verified.maxTempF,
      hopperLb: verified.hopperLb,
      mainGrateSqIn: verified.mainGrateSqIn,
    });
  });

  test('an unverified model opens the form with every spec blank and cannot be saved until they are typed', async () => {
    const { onPick, onClose } = await show();
    await fireEvent.press(screen.getByRole('option', { name: nameOf(unverified) }));
    expect(onPick).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
    expect(screen.getByLabelText(nameOf(unverified))).toBeOnTheScreen(); // the form sheet, titled with the model
    expect(
      screen.getByText('No checked specs for this model yet. Copy them from the manual or the label on the grill.'),
    ).toBeOnTheScreen();
    expect(screen.queryByLabelText('Name')).toBeNull();
    for (const label of [
      'Lowest temp (F)',
      'Highest temp (F)',
      'Temp step (F)',
      'Dial settings (F)',
      'Hopper (lb)',
      'Main grate (sq in)',
    ])
      expect(field(label).props.value).toBe('');
    expect(screen.getByRole('radio', { name: 'Pellet' })).toBeChecked();
    expect(save()).toBeDisabled();
    await fireEvent.press(save());
    await settle();
    expect(onPick).not.toHaveBeenCalled();
  });

  // T-115: with Pro on, so the Pro models open their form too.
  test('no unverified catalog entry carries specs into the form', async () => {
    for (const s of cookers.smokers.filter(e => !e.verified)) {
      const { unmount } = await render(<SmokerPicker units={US} onPick={jest.fn()} onClose={jest.fn()} />, {
        wrapper: wrapper('bought'),
      });
      await fireEvent.press(screen.getByRole('option', { name: nameOf(s) }));
      const inputs = [
        'Lowest temp (F)',
        'Highest temp (F)',
        'Temp step (F)',
        'Dial settings (F)',
        'Main grate (sq in)',
      ];
      for (const label of inputs) expect(field(label).props.value).toBe('');
      expect(screen.queryByLabelText('Hopper (lb)')?.props.value ?? '').toBe('');
      await unmount();
    }
  });

  test('an unverified model saves what the user typed, under the catalog id and name', async () => {
    const { onPick, onClose } = await show();
    await fireEvent.press(screen.getByRole('option', { name: nameOf(unverified) }));
    await type('Lowest temp (F)', '180');
    await type('Highest temp (F)', '500');
    expect(save()).toBeDisabled(); // no step and no dial settings yet
    await type('Temp step (F)', '5');
    expect(screen.queryByLabelText('Dial settings (F)')).toBeNull();
    await type('Hopper (lb)', '19');
    expect(save()).toBeEnabled();
    await fireEvent.press(save());
    await settle();
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onPick.mock.calls[0]![0]).toMatchObject({
      id: unverified.id,
      name: nameOf(unverified),
      type: 'pellet',
      minTempF: 180,
      maxTempF: 500,
      tempStepF: 5,
      hopperLb: 19,
      mainGrateSqIn: null,
    });
  });

  test('Not listed? opens the form with a name field; dial settings stand in for a step', async () => {
    const { onPick } = await show();
    await fireEvent.press(screen.getByRole('button', { name: 'Not listed? Enter it yourself' }));
    expect(screen.getByLabelText('Your smoker')).toBeOnTheScreen();
    expect(field('Name').props.value).toBe('');
    await type('Name', ' Backyard drum ');
    await fireEvent.press(screen.getByRole('radio', { name: 'Drum' }));
    expect(screen.queryByLabelText('Hopper (lb)')).toBeNull(); // a drum has no hopper
    await type('Lowest temp (F)', '200');
    await type('Highest temp (F)', '350');
    await type('Dial settings (F)', '300');
    expect(save()).toBeDisabled(); // one setting is not a dial
    await type('Dial settings (F)', '300, 225 250');
    await type('Main grate (sq in)', '380');
    await fireEvent.press(save());
    await settle();
    expect(onPick.mock.calls[0]![0]).toMatchObject({
      id: 'custom',
      name: 'Backyard drum',
      type: 'drum',
      minTempF: 200,
      maxTempF: 350,
      tempStepF: null,
      tempPresetsF: [225, 250, 300],
      hopperLb: null,
      mainGrateSqIn: 380,
    });
  });

  test('the range has to run from low to high', async () => {
    await show();
    await fireEvent.press(screen.getByRole('button', { name: 'Not listed? Enter it yourself' }));
    await type('Name', 'Mine');
    await type('Temp step (F)', '5');
    await type('Lowest temp (F)', '400');
    await type('Highest temp (F)', '300');
    expect(save()).toBeDisabled();
    await type('Highest temp (F)', '450');
    expect(save()).toBeEnabled();
  });

  test('metric: temps are typed in C and the hopper in kg, stored in F and lb', async () => {
    const { onPick } = await show(METRIC);
    await fireEvent.press(screen.getByRole('button', { name: 'Not listed? Enter it yourself' }));
    await type('Name', 'Mine');
    await type('Lowest temp (C)', '80');
    await type('Highest temp (C)', '260');
    await type('Temp step (C)', '5');
    await type('Hopper (kg)', '9');
    await fireEvent.press(save());
    await settle();
    const s = onPick.mock.calls[0]![0];
    expect(s).toMatchObject({ minTempF: 176, maxTempF: 500, tempStepF: 9 });
    expect(s.hopperLb).toBeCloseTo(19.84, 2);
  });

  // Known bug (found 2026-11-17, not fixed before 0.3.0-beta.1; T-082 decides how): the form stores a
  // Celsius step as a whole number of F (1C as 2F, 2C as 4F), so the temps the menu offers drift off the
  // smoker's Celsius grid. Only steps that are multiples of 5C (9F each) are stored exactly. These two tests
  // say what must hold and are marked failing until the engine can hold a Celsius step.
  test.failing.each([
    [1, [80, 81, 82, 83, 84, 85, 86, 87, 88, 89, 90]],
    [2, [80, 82, 84, 86, 88, 90, 92, 94, 96, 98, 100]],
  ])('metric: a %iC step offers every step on the Celsius grid', async (stepC, wantC) => {
    const { onPick } = await show(METRIC);
    await fireEvent.press(screen.getByRole('button', { name: 'Not listed? Enter it yourself' }));
    await type('Name', 'Mine');
    await type('Lowest temp (C)', '80');
    await type('Highest temp (C)', '260');
    await type('Temp step (C)', String(stepC));
    await fireEvent.press(save());
    await settle();
    const s = onPick.mock.calls[0]![0];
    const offeredC = settableTemps(s)
      .slice(0, wantC.length)
      .map(f => Math.round(fToC(f)));
    expect(offeredC).toEqual(wantC);
  });

  test('Close on the form ends the flow without a smoker', async () => {
    const { onPick, onClose } = await show();
    await fireEvent.press(screen.getByRole('button', { name: 'Not listed? Enter it yourself' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Close' }));
    await settle();
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onPick).not.toHaveBeenCalled();
  });
});

// T-115 (proposal docs/proposals/2026-11-30-pro-plan.md, mockup 03, words approved by Jason 2026-11-30): without
// Pro, the catalog's other makes are locked: dimmed, tagged, and a tap opens the upgrade sheet over the picker.
describe('Smoker picker: the Pro locks (T-115, mockup 03)', () => {
  const pro = cookers.smokers.filter(s => (s as { pro?: boolean }).pro === true);
  const free = cookers.smokers.filter(s => !(s as { pro?: boolean }).pro);
  const row = (name: string) => screen.getByRole('option', { name });
  const tagged = (name: string) => within(row(name)).queryByTestId('pro-tag') != null;
  const dimmed = (name: string) =>
    String(within(row(name)).getByText(name).props.className ?? '').includes('text-ink-3');
  const taggedShown = () => shown().filter(tagged);
  const dialog = (title: string) => screen.queryAllByLabelText(title).find(e => e.props.role === 'dialog');
  const upgrade = () => within(dialog('Pit Planner Pro')!);
  const noForm = () => expect(screen.queryByLabelText('Lowest temp (F)')).toBeNull();

  test('the data: fifteen Pro smokers, and the three free ones are the Pit Boss models', () => {
    expect(pro).toHaveLength(15);
    expect(free.map(nameOf)).toEqual(['Pit Boss 820', 'Pit Boss Sportsman 850', 'Pit Boss 850']);
  });

  test('free: the fifteen other makes are dimmed with the Pro tag; the Pit Boss rows are as before', async () => {
    await show();
    expect(taggedShown()).toEqual(used.flatMap(([t]) => pro.filter(s => s.type === t).map(nameOf)));
    for (const s of pro) expect(dimmed(nameOf(s))).toBe(true);
    for (const s of free) {
      expect(tagged(nameOf(s))).toBe(false);
      expect(dimmed(nameOf(s))).toBe(false);
    }
  });

  test('free: a tap on a locked row opens the upgrade sheet with its name and picks nothing; the picker stays', async () => {
    const { onPick, onClose } = await show();
    for (const s of pro) {
      const name = nameOf(s);
      await fireEvent.press(row(name));
      expect(dialog('Pit Planner Pro')).toBeDefined();
      expect(upgrade().getByText(`${name} is a Pro smoker.`)).toBeOnTheScreen();
      noForm();
      await fireEvent.press(upgrade().getByRole('button', { name: 'Close' }));
      await settle();
      expect(dialog('Pit Planner Pro')).toBeUndefined();
      expect(dialog('Pick your smoker')).toBeDefined();
    }
    expect(onPick).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
  });

  test('free: the three Pit Boss rows pick as before, with no upgrade sheet', async () => {
    for (const s of free) {
      const { onPick, onClose } = await show();
      await fireEvent.press(row(nameOf(s)));
      expect(dialog('Pit Planner Pro')).toBeUndefined();
      if (s.verified) {
        await settle();
        expect(onClose).toHaveBeenCalledTimes(1);
        expect(onPick.mock.calls[0]![0]).toMatchObject({ id: s.id, name: nameOf(s) });
      } else {
        expect(screen.getByLabelText(nameOf(s))).toBeOnTheScreen(); // the form, titled with the model
        expect(field('Lowest temp (F)')).toBeOnTheScreen();
      }
      await screen.unmount();
    }
  });

  test('free: after closing the sheet, a Pit Boss can still be picked', async () => {
    const { onPick } = await show();
    await fireEvent.press(row('Traeger Pro 780'));
    await fireEvent.press(upgrade().getByRole('button', { name: 'Close' }));
    await settle();
    await fireEvent.press(row('Pit Boss Sportsman 850'));
    await settle();
    expect(onPick).toHaveBeenCalledTimes(1);
    expect(onPick.mock.calls[0]![0].id).toBe('pitboss-sportsman-850');
  });

  test('free: search and the type chips filter both kinds of row; locked rows stay tagged', async () => {
    await show();
    await fireEvent.changeText(search(), 'traeger');
    expect(shown()).toEqual(['Traeger Pro 780', 'Traeger Ironwood', 'Traeger Woodridge Pro']);
    expect(taggedShown()).toEqual(shown());
    await fireEvent.changeText(search(), 'pit');
    expect(shown()).toEqual(['Pit Boss 820', 'Pit Boss Sportsman 850', 'Pit Boss 850', 'Pit Barrel Cooker']);
    expect(taggedShown()).toEqual(['Pit Barrel Cooker']);
    await fireEvent.changeText(search(), '');
    await fireEvent.press(screen.getByRole('radio', { name: 'Pellet' }));
    expect(shown()).toEqual(cookers.smokers.filter(s => s.type === 'pellet').map(nameOf));
    expect(taggedShown()).toEqual(pro.filter(s => s.type === 'pellet').map(nameOf));
    await fireEvent.press(screen.getByRole('radio', { name: 'Kamado' }));
    expect(taggedShown()).toEqual(['Big Green Egg', 'Kamado Joe Classic III']);
    await fireEvent.press(row('Big Green Egg'));
    expect(upgrade().getByText('Big Green Egg is a Pro smoker.')).toBeOnTheScreen();
  });

  test('free: a saved Pro smoker shows as the chosen row, tagged; a tap opens the sheet, not the form', async () => {
    const { onPick, onClose } = await show(US, 'traeger-pro-780');
    expect(row('Traeger Pro 780')).toBeSelected();
    expect(tagged('Traeger Pro 780')).toBe(true);
    await fireEvent.press(row('Traeger Pro 780'));
    expect(upgrade().getByText('Traeger Pro 780 is a Pro smoker.')).toBeOnTheScreen();
    noForm();
    expect(onPick).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
  });

  test.each<Who>(['bought', 'grandfathered'])('Pro on (%s): no tag, nothing dimmed, any row picks', async who => {
    const { onPick } = await show(US, undefined, who);
    expect(screen.queryAllByTestId('pro-tag')).toHaveLength(0);
    for (const s of cookers.smokers) expect(dimmed(nameOf(s))).toBe(false);
    await fireEvent.press(row('Traeger Pro 780'));
    expect(dialog('Pit Planner Pro')).toBeUndefined();
    expect(screen.getByLabelText('Traeger Pro 780')).toBeOnTheScreen(); // its form: no checked specs yet
    expect(field('Lowest temp (F)')).toBeOnTheScreen();
    expect(onPick).not.toHaveBeenCalled();
  });

  test('buying from the sheet, then Done: the picker is still open, unlocked, and nothing was picked', async () => {
    const billing = fakeBilling({ price: '$4.99', buyResult: 'purchased' });
    const { onPick, onClose } = await show(US, undefined, 'free', billing);
    await fireEvent.press(row('Traeger Pro 780'));
    await fireEvent.press(upgrade().getByRole('button', { name: 'Get Pro, $4.99' }));
    await flush();
    expect(billing.calls.buy).toBe(1);
    expect(upgrade().getByText('Pro is on. Thank you.')).toBeOnTheScreen();
    await fireEvent.press(upgrade().getByRole('button', { name: 'Done' }));
    await settle();
    expect(dialog('Pit Planner Pro')).toBeUndefined();
    expect(dialog('Pick your smoker')).toBeDefined();
    expect(screen.queryAllByTestId('pro-tag')).toHaveLength(0);
    expect(onPick).not.toHaveBeenCalled(); // no auto-pick: the user taps the smoker again
    expect(onClose).not.toHaveBeenCalled();
    await fireEvent.press(row('Traeger Pro 780'));
    expect(dialog('Pit Planner Pro')).toBeUndefined();
    expect(field('Lowest temp (F)')).toBeOnTheScreen();
  });
});
