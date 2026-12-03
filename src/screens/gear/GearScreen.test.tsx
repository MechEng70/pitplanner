import { act, fireEvent, render, screen, within } from '@testing-library/react-native';
import { Linking, ScrollView, View } from 'react-native';
import type { Cookers } from '../../../engine/types';
import { SHEET_OUT_MS } from '@/components/kit/sheet';
import { takeDebugPass } from '@/lib/debugPass';
import { NO_PRO, type ProState } from '@/lib/pro';
import { fakeAlarms, fakeBilling, fakeResume } from '@/platform/fakes';
import { cookGear } from '@/test/cook';
import { NOW, storeWrapper, testRepos } from '@/test/store';
import type { ModeId, PaletteId, Scheme } from '@/theme/palettes';
import { RESTART_DELAY_MS, type PaletteService } from './ColorsSheet';
import { GearScreen } from './GearScreen';

beforeEach(() => jest.useFakeTimers());
afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
  takeDebugPass(false); // a pass a test left behind
});
const settle = () => act(() => jest.advanceTimersByTime(SHEET_OUT_MS));

/**
 * The Gear tab over a real database. `handlers` false: as the route shows it today, without T-027 and T-028.
 */
async function show({
  gear = cookGear,
  handlers = true,
  seed,
  version = '0.3.0',
  pro,
  price = '$4.99',
  saved = 'a',
  mode = 'system',
  phone = 'dark',
  restart = () => new Promise<void>(() => {}),
  use,
}: {
  gear?: Cookers;
  handlers?: boolean;
  seed?: (r: ReturnType<typeof testRepos>['repos']) => void;
  /** The installed version, for the version line. */
  version?: string;
  /** The saved Pro state (T-110); left out, Pro is off. */
  pro?: Partial<ProState>;
  /** The price Play gives; null when Play has none. */
  price?: string | null;
  /** The saved color palette (T-087). */
  saved?: PaletteId;
  /** The saved Mode and the phone's own light or dark (alpha.5). */
  mode?: ModeId;
  phone?: Scheme;
  /** What restartApp does; left out, it never ends (the app would be gone). */
  restart?: () => Promise<void>;
  /** The database of an earlier start, to start again over it. */
  use?: ReturnType<typeof testRepos>['repos'];
} = {}) {
  const repos = use ?? testRepos().repos;
  repos.cookers.save(gear, NOW);
  repos.rates.setRate('brisket', 0.75, NOW);
  // Always marked as asked (T-113): a store with saved cookers that was never asked would count as one that
  // had the app before Pro.
  repos.pro.save({ ...NO_PRO, checked: true, ...pro }, NOW);
  seed?.(repos);
  const billing = fakeBilling({ price });
  const alarms = fakeAlarms();
  const resume = fakeResume();
  const onDebug = jest.fn();
  const onCooker = jest.fn();
  const onHistory = jest.fn();
  const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
  const paletteCalls: string[] = [];
  let current = saved;
  let currentMode = mode;
  const palette: PaletteService = {
    savedPalette: () => current,
    savePalette: id => {
      paletteCalls.push(`save ${id}`);
      current = id;
    },
    savedMode: () => currentMode,
    saveMode: m => {
      paletteCalls.push(`mode ${m}`);
      currentMode = m;
    },
    phoneScheme: () => phone,
    restartApp: () => {
      paletteCalls.push('restart');
      return restart();
    },
  };
  await render(
    <GearScreen
      version={version}
      permissions={alarms}
      alarms={alarms}
      onResume={resume.onResume}
      onDebug={onDebug}
      {...(handlers ? { onCooker, onHistory } : {})}
      palette={palette}
    />,
    { wrapper: storeWrapper(repos, () => NOW, alarms, billing) },
  );
  // Play's price lands.
  await act(async () => {});
  return { repos, alarms, resume, onDebug, onCooker, onHistory, open, billing, paletteCalls };
}

/** Exact text, with the no-break spaces a Num puts inside a value. */
const text = (s: string) => new RegExp(`^${s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/ /g, '\\s')}$`);
// The letters in a row's avatar ("hr", "pro") are hidden from TalkBack, but the test renderer still counts
// them in the row's name, so those rows are matched without `^`.
const row = (name: RegExp) => screen.getByRole('button', { name });

describe('rows (mockup 16)', () => {
  test('cookers, Your numbers and App, each with its line; the version last', async () => {
    await show();
    expect(screen.getByRole('heading', { name: 'Gear' })).toBeOnTheScreen();
    for (const h of ['Cookers', 'Your numbers', 'App'])
      expect(screen.getByRole('heading', { name: h })).toBeOnTheScreen();

    expect(within(row(/^Pit Boss Sportsman 850/)).getByText(text('Pellet smoker, 21 lb hopper'))).toBeOnTheScreen();
    expect(within(row(/^Griddle/)).getByText(text('36 in, 4 burners'))).toBeOnTheScreen();
    expect(within(row(/^Oven/)).getByText(text('Holding at 170F'))).toBeOnTheScreen();
    expect(within(row(/Cook rates/)).getByText(text('Brisket 0.75 hr/lb, your setting'))).toBeOnTheScreen();
    expect(await within(row(/^Alerts/)).findByText('All set: exact alarms on, battery saver off')).toBeOnTheScreen();
    expect(within(row(/^Units/)).getByText('Fahrenheit, pounds')).toBeOnTheScreen();
    expect(within(row(/Pit Planner Pro/)).getByText(text('All foods and every smoker, $4.99'))).toBeOnTheScreen();
    expect(row(/^Pit Planner 0\.3\.0$/)).toBeOnTheScreen();
    // All three cookers are there, so there is nothing to add.
    expect(screen.queryByText('Add a cooker')).toBeNull();
    expect(screen.queryByText('Update available')).toBeNull();
  });

  test('a cooker row opens its sheet and Cook rates opens history (handlers of T-027 and T-028)', async () => {
    const { onCooker, onHistory } = await show();
    await fireEvent.press(row(/^Pit Boss Sportsman 850/));
    await fireEvent.press(row(/^Griddle/));
    await fireEvent.press(row(/^Oven/));
    expect(onCooker.mock.calls).toEqual([['smoker'], ['griddle'], ['oven']]);
    await fireEvent.press(row(/Cook rates/));
    expect(onHistory).toHaveBeenCalledTimes(1);
  });

  test('as the route shows it today, those rows do nothing and nothing is saved', async () => {
    const { repos } = await show({ handlers: false });
    for (const name of [/^Pit Boss Sportsman 850/, /^Griddle/, /^Oven/, /Cook rates/]) await fireEvent.press(row(name));
    expect(repos.cookers.load()).toEqual(cookGear);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  test('a renamed griddle shows its name; an oven that holds in a cooler says so', async () => {
    await show({
      gear: {
        ...cookGear,
        griddle: { ...cookGear.griddle!, name: 'Blackstone' },
        oven: { ...cookGear.oven!, holdIn: 'cooler' },
      },
    });
    expect(within(row(/^Griddle/)).getByText('Blackstone')).toBeOnTheScreen();
    expect(within(row(/^Oven/)).getByText('Holding in a cooler')).toBeOnTheScreen();
  });

  test('Home Assistant says Coming later and is not a button', async () => {
    await show();
    expect(screen.getByText('Home Assistant')).toBeOnTheScreen();
    expect(screen.getByText('Coming later')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: /Home Assistant/ })).toBeNull();
    expect(screen.queryByRole('link', { name: /Home Assistant/ })).toBeNull();
  });
});

// T-118 (mockups 06 and 07; Jason, 2026-11-30): the Pro row takes the place of "Buy me a bag of pellets".
describe('Pit Planner Pro row', () => {
  const FREE = text('All foods and every smoker, $4.99');
  /** The App card's rows, top to bottom, by title. */
  const appTitles = () =>
    screen.getAllByText(/^(Alerts|Units|Colors|Home Assistant|Pit Planner Pro)$/).map(e => e.props.children as string);
  /** The row a plain (not pressable) row's line sits in: line, title block, row. */
  const plainRow = (line: string) => screen.getByText(line).parent!.parent!;

  test('free: its line has the price Play gives, and it is the last row of the App card', async () => {
    await show();
    const proRow = row(/Pit Planner Pro/);
    expect(within(proRow).getByText('Pit Planner Pro')).toBeOnTheScreen();
    expect(within(proRow).getByText(FREE)).toBeOnTheScreen();
    expect(within(proRow).getByTestId('row-chevron', { includeHiddenElements: true })).toBeOnTheScreen();
    expect(appTitles()).toEqual(['Alerts', 'Units', 'Colors', 'Home Assistant', 'Pit Planner Pro']);
  });

  test('the price is never cut or split: one unbreakable value, on a line that may wrap before it', async () => {
    await show({ price: '4,99 €' });
    const proRow = row(/Pit Planner Pro/);
    const value = within(proRow).getByText('4,99\u00a0€');
    expect(value).toBeOnTheScreen();
    const line = within(proRow).getByText(text('All foods and every smoker, 4,99 €'));
    expect(line.props.numberOfLines).toBeUndefined();
  });

  test('no price from Play: the line has no price', async () => {
    await show({ price: null });
    expect(within(row(/Pit Planner Pro/)).getByText('All foods and every smoker')).toBeOnTheScreen();
    expect(screen.queryByText(/\$/)).toBeNull();
  });

  test('a tap opens the upgrade sheet titled Pit Planner Pro, with no first line', async () => {
    await show();
    await fireEvent.press(row(/Pit Planner Pro/));
    await act(async () => {});
    expect(screen.getByRole('heading', { name: 'Pit Planner Pro' })).toBeOnTheScreen();
    expect(screen.queryByText(/is a Pro (food|smoker)\./)).toBeNull();
    expect(screen.queryByText(/need(s)? Pit Planner Pro\./)).toBeNull();
    expect(screen.getByRole('button', { name: 'Get Pro, $4.99' })).toBeOnTheScreen();
  });

  test('closed again, the sheet is gone and Gear is as it was', async () => {
    await show();
    await fireEvent.press(row(/Pit Planner Pro/));
    await act(async () => {});
    await fireEvent.press(screen.getByRole('button', { name: 'Close' }));
    await settle();
    expect(screen.queryByRole('heading', { name: 'Pit Planner Pro' })).toBeNull();
    expect(within(row(/Pit Planner Pro/)).getByText(FREE)).toBeOnTheScreen();
  });

  test('Pro bought: "On. Thank you.", no chevron, not a button or a link', async () => {
    await show({ pro: { purchased: true } });
    expect(screen.getByText('Pit Planner Pro')).toBeOnTheScreen();
    expect(screen.getByText('On. Thank you.')).toBeOnTheScreen();
    expect(within(plainRow('On. Thank you.')).getByText('Pit Planner Pro')).toBeOnTheScreen();
    expect(within(plainRow('On. Thank you.')).queryByTestId('row-chevron', { includeHiddenElements: true })).toBeNull();
    expect(screen.queryByText(FREE)).toBeNull();
    expect(screen.queryByRole('button', { name: /Pit Planner Pro/ })).toBeNull();
    expect(screen.queryByRole('link', { name: /Pit Planner Pro/ })).toBeNull();
  });

  test.each([
    ['had the app before Pro', { grandfathered: true }],
    ['had the app before Pro and bought it too', { grandfathered: true, purchased: true }],
  ])('%s: the line says so, no chevron, not a button or a link', async (_, pro) => {
    await show({ pro });
    expect(screen.getByText('On. You had Pit Planner before Pro. Thank you.')).toBeOnTheScreen();
    expect(screen.queryByText('On. Thank you.')).toBeNull();
    const line = 'On. You had Pit Planner before Pro. Thank you.';
    expect(within(plainRow(line)).getByText('Pit Planner Pro')).toBeOnTheScreen();
    expect(within(plainRow(line)).queryByTestId('row-chevron', { includeHiddenElements: true })).toBeNull();
    expect(screen.queryByRole('button', { name: /Pit Planner Pro/ })).toBeNull();
    expect(screen.queryByRole('link', { name: /Pit Planner Pro/ })).toBeNull();
  });

  // T-132: "pro" is drawn in the Pro chip's own role, not in the warning color.
  test('the avatar is the "pro" disc in its own role, drawn at 14; "hr" stays green at 17', async () => {
    await show();
    const pro = screen.getByText('pro', { includeHiddenElements: true });
    const hr = screen.getByText('hr', { includeHiddenElements: true });
    const flat = (e: typeof pro) => Object.assign({}, ...[e.props.style].flat(Infinity).filter(Boolean));
    expect(flat(pro)).toMatchObject({ fontSize: 14, fontWeight: '700' });
    expect(String(pro.props.className)).toContain('text-pro-on-container');
    expect(String(pro.props.className)).not.toContain('text-warn');
    expect(flat(hr)).toMatchObject({ fontSize: 17, fontWeight: '700' });
    expect(String(hr.props.className)).toContain('text-ok');
  });

  test.each([
    ['free', undefined],
    ['bought', { purchased: true }],
    ['had the app before Pro', { grandfathered: true }],
  ])('%s: no "Buy me a bag of pellets" anywhere on Gear', async (_, pro) => {
    await show({ pro });
    expect(screen.queryByText(/Buy me a bag of pellets/)).toBeNull();
    expect(screen.queryByText('If the app saved your brisket')).toBeNull();
    expect(screen.queryByRole('link', { name: /pellets/ })).toBeNull();
  });
});

describe('Add a cooker (mockup 17)', () => {
  test('offers only the cookers that are missing and hands the choice over', async () => {
    const { onCooker, repos } = await show({ gear: { smoker: cookGear.smoker } });
    expect(screen.queryByRole('button', { name: /^Griddle/ })).toBeNull();
    await fireEvent.press(row(/^Add a cooker$/));
    const sheet = screen.getByLabelText('Add a cooker');
    expect(within(sheet).queryByRole('button', { name: 'Smoker' })).toBeNull();
    expect(within(sheet).getByRole('button', { name: 'Oven' })).toBeOnTheScreen();
    await fireEvent.press(within(sheet).getByRole('button', { name: 'Griddle' }));
    await settle();
    expect(onCooker.mock.calls).toEqual([['griddle']]);
    expect(screen.queryByLabelText('Add a cooker')).toBeNull();
    // Nothing is added here: the cooker's sheet saves it (T-027).
    expect(repos.cookers.load()).toEqual({ smoker: cookGear.smoker });
  });
});

describe('Units sheet', () => {
  test('switching units changes what is shown and not what is stored', async () => {
    const { repos } = await show();
    const stored = { gear: repos.cookers.load(), rates: repos.rates.load() };

    await fireEvent.press(row(/^Units/));
    const sheet = screen.getByLabelText('Units');
    expect(within(sheet).getByRole('radio', { name: 'Fahrenheit' })).toBeChecked();
    expect(within(sheet).getByRole('radio', { name: 'Pounds' })).toBeChecked();

    await fireEvent.press(within(sheet).getByRole('radio', { name: 'Celsius' }));
    expect(within(screen.getByLabelText('Units')).getByRole('radio', { name: 'Celsius' })).toBeChecked();
    expect(screen.getByText(text('Holding at 76C'))).toBeOnTheScreen();
    expect(screen.getByText(text('Pellet smoker, 21 lb hopper'))).toBeOnTheScreen();
    expect(screen.getByText('Celsius, pounds')).toBeOnTheScreen();

    await fireEvent.press(within(screen.getByLabelText('Units')).getByRole('radio', { name: 'Kilograms' }));
    expect(screen.getByText(text('Pellet smoker, 9.5 kg hopper'))).toBeOnTheScreen();
    expect(screen.getByText(text('Brisket 1.65 hr/kg, your setting'))).toBeOnTheScreen();
    expect(screen.getByText('Celsius, kilograms')).toBeOnTheScreen();
    expect(screen.queryByText(text('Holding at 170F'))).toBeNull();

    expect(repos.settings.units()).toEqual({ temp: 'C', weight: 'kg' });
    expect(repos.cookers.load()).toEqual(stored.gear);
    expect(repos.cookers.load().oven!.lowestTempF).toBe(170);
    expect(repos.cookers.load().smoker!.hopperLb).toBe(21);
    expect(repos.rates.load()).toEqual(stored.rates);

    await fireEvent.press(within(screen.getByLabelText('Units')).getByRole('button', { name: 'Close' }));
    await settle();
    expect(screen.queryByLabelText('Units')).toBeNull();

    // And back: the same stored numbers read as they did.
    await fireEvent.press(row(/^Units/));
    await fireEvent.press(within(screen.getByLabelText('Units')).getByRole('radio', { name: 'Fahrenheit' }));
    await fireEvent.press(within(screen.getByLabelText('Units')).getByRole('radio', { name: 'Pounds' }));
    expect(screen.getByText(text('Holding at 170F'))).toBeOnTheScreen();
    expect(screen.getByText(text('Pellet smoker, 21 lb hopper'))).toBeOnTheScreen();
    expect(screen.getByText(text('Brisket 0.75 hr/lb, your setting'))).toBeOnTheScreen();
    expect(repos.settings.units()).toEqual({ temp: 'F', weight: 'lb' });
  });
});

// T-087 (Jason, 2026-12-03; mockups 25 and 29): the Colors row and its picker, with Mode since alpha.5. The
// picker itself is tested in ColorsSheet.test.tsx; these are the row and what Gear wires to it.
describe('Colors', () => {
  const appTitles = () =>
    screen.getAllByText(/^(Alerts|Units|Colors|Home Assistant|Pit Planner Pro)$/).map(e => e.props.children as string);
  // The sheet and the radio group in it are both labelled Colors.
  const sheet = () => within(screen.getAllByLabelText('Colors').find(e => e.props.role === 'dialog')!);
  const openSheet = async () => {
    await fireEvent.press(row(/^Colors/));
    await act(async () => {});
  };
  const modeGroup = () =>
    within(
      sheet()
        .getAllByLabelText('Mode')
        .find(e => e.props.role === 'radiogroup')!,
    );
  const rowLine = (line: string) => expect(within(row(/^Colors/)).getByText(line)).toBeOnTheScreen();

  test.each<[PaletteId, ModeId, string]>([
    ['a', 'system', 'Charcoal and Amber, System'],
    ['a', 'dark', 'Charcoal and Amber, Dark'],
    ['b', 'light', 'Night and Blue Flame, Light'],
    ['c', 'light', 'Smoke and Sage, Light'],
    ['c', 'system', 'Smoke and Sage, System'],
  ])('saved %s, %s: the row is under Units, above Home Assistant, and says "%s"', async (saved, mode, line) => {
    await show({ saved, mode, pro: { purchased: true } });
    expect(appTitles()).toEqual(['Alerts', 'Units', 'Colors', 'Home Assistant', 'Pit Planner Pro']);
    rowLine(line);
    expect(within(row(/^Colors/)).queryByTestId('pro-tag')).toBeNull();
  });

  test('a tap opens the picker: three tiles, A, B, C, the check on the saved one', async () => {
    await show({ saved: 'c', pro: { purchased: true } });
    await openSheet();
    expect(sheet().getByRole('heading', { name: 'Colors' })).toBeOnTheScreen();
    expect(
      sheet()
        .getAllByRole('radio')
        .map(r => r.props.accessibilityLabel),
    ).toEqual(['Charcoal and Amber', 'Night and Blue Flame', 'Smoke and Sage, current', 'System', 'Light', 'Dark']);
    expect(sheet().getByRole('radio', { name: /^Smoke and Sage/ })).toBeChecked();
  });

  test('the picker has the Mode row: System, Light, Dark, the saved one selected, and its line', async () => {
    await show({ mode: 'light' });
    await openSheet();
    expect(sheet().getByText('Mode')).toBeOnTheScreen();
    const modes = modeGroup().getAllByRole('radio');
    expect(modes.map(r => r.props.accessibilityLabel)).toEqual(['System', 'Light', 'Dark']);
    expect(modes.map(r => r.props.accessibilityState?.checked ?? r.props['aria-checked'])).toEqual([
      false,
      true,
      false,
    ]);
    expect(sheet().getByText('System follows your phone.')).toBeOnTheScreen();
  });

  test('a Mode that changes the scheme: the line, save, the restart; the row has the new Mode', async () => {
    const { paletteCalls } = await show({ mode: 'system', phone: 'dark' });
    await openSheet();
    await fireEvent.press(modeGroup().getByRole('radio', { name: 'Light' }));
    expect(sheet().getByText('Restarting to apply colors')).toBeOnTheScreen();
    expect(paletteCalls).toEqual(['mode light']);
    rowLine('Charcoal and Amber, Light');
    await act(() => jest.advanceTimersByTime(RESTART_DELAY_MS));
    expect(paletteCalls).toEqual(['mode light', 'restart']);
    // Free, on A: no upgrade for Mode.
    expect(screen.queryByRole('heading', { name: 'Pit Planner Pro' })).toBeNull();
  });

  test('a Mode that keeps the scheme showing (phone dark, System to Dark): saved, no restart', async () => {
    const { paletteCalls } = await show({ mode: 'system', phone: 'dark' });
    await openSheet();
    await fireEvent.press(modeGroup().getByRole('radio', { name: 'Dark' }));
    await act(() => jest.advanceTimersByTime(RESTART_DELAY_MS * 2));
    expect(paletteCalls).toEqual(['mode dark']);
    expect(screen.queryByText('Restarting to apply colors')).toBeNull();
    expect(modeGroup().getByRole('radio', { name: 'Dark' })).toBeChecked();
    rowLine('Charcoal and Amber, Dark');

    // Closed and opened again, the picker shows what was saved.
    await fireEvent.press(sheet().getByRole('button', { name: 'Close' }));
    await settle();
    await openSheet();
    expect(modeGroup().getByRole('radio', { name: 'Dark' })).toBeChecked();
  });

  test('phone light: the previews are in the light set', async () => {
    await show({ mode: 'system', phone: 'light' });
    await openSheet();
    const previews = screen.getAllByTestId('palette-preview', { includeHiddenElements: true });
    const bg = (e: (typeof previews)[number]) =>
      Object.assign({}, ...[e.props.style].flat(Infinity).filter(Boolean)).backgroundColor;
    expect(previews.map(bg)).toEqual(['#f4f5f7', '#f3f6fa', '#f4f6f3']);
  });

  test('free, a tap on B opens the upgrade sheet as the Pro row does; nothing is saved', async () => {
    const { paletteCalls } = await show();
    await openSheet();
    expect(sheet().getByRole('radio', { name: 'Night and Blue Flame, Pro' })).toBeOnTheScreen();
    await fireEvent.press(sheet().getByRole('radio', { name: /^Night and Blue Flame/ }));
    await act(async () => {});
    expect(screen.getByRole('heading', { name: 'Pit Planner Pro' })).toBeOnTheScreen();
    expect(screen.queryByText(/is a Pro (food|smoker)\./)).toBeNull();
    expect(screen.getByRole('button', { name: 'Get Pro, $4.99' })).toBeOnTheScreen();
    await act(() => jest.advanceTimersByTime(RESTART_DELAY_MS * 2));
    expect(paletteCalls).toEqual([]);
    expect(screen.queryByText('Restarting to apply colors')).toBeNull();

    // Closed, the picker is still there to tap again.
    await fireEvent.press(within(screen.getByLabelText('Pit Planner Pro')).getByRole('button', { name: 'Close' }));
    await settle();
    expect(screen.queryByRole('heading', { name: 'Pit Planner Pro' })).toBeNull();
    expect(sheet().getAllByRole('radio', { name: /Amber|Flame|Sage/ })).toHaveLength(3);
    rowLine('Charcoal and Amber, System');
  });

  test('Pro, a tap on B: the line, save, then the restart after the delay; the row has the new name', async () => {
    const { paletteCalls } = await show({ pro: { purchased: true } });
    await openSheet();
    await fireEvent.press(sheet().getByRole('radio', { name: /^Night and Blue Flame/ }));
    expect(sheet().getByText('Restarting to apply colors')).toBeOnTheScreen();
    expect(paletteCalls).toEqual(['save b']);
    await fireEvent.press(sheet().getByRole('radio', { name: /^Smoke and Sage/ }));
    await act(() => jest.advanceTimersByTime(RESTART_DELAY_MS));
    expect(paletteCalls).toEqual(['save b', 'restart']);
    rowLine('Night and Blue Flame, System');
    expect(screen.queryByRole('heading', { name: 'Pit Planner Pro' })).toBeNull();
  });

  test('a tap on the current palette does nothing', async () => {
    const { paletteCalls } = await show({ saved: 'b', pro: { purchased: true } });
    await openSheet();
    await fireEvent.press(sheet().getByRole('radio', { name: /^Night and Blue Flame/ }));
    await act(() => jest.advanceTimersByTime(RESTART_DELAY_MS * 2));
    expect(paletteCalls).toEqual([]);
    expect(sheet().getAllByRole('radio', { name: /Amber|Flame|Sage/ })).toHaveLength(3);
  });

  test('the restart fails: the line goes, the tiles work again, the row shows the saved name', async () => {
    const { paletteCalls } = await show({
      pro: { purchased: true },
      restart: () => Promise.reject(new Error('no restart')),
    });
    await openSheet();
    await fireEvent.press(sheet().getByRole('radio', { name: /^Smoke and Sage/ }));
    await act(async () => jest.advanceTimersByTime(RESTART_DELAY_MS));
    expect(paletteCalls).toEqual(['save c', 'restart']);
    expect(screen.queryByText('Restarting to apply colors')).toBeNull();
    rowLine('Smoke and Sage, System');
    for (const r of sheet().getAllByRole('radio')) expect(r).toBeEnabled();
  });
});

// Jason, 2026-12-03: a palette or Mode change restarts the app, which comes back into the picker, once.
describe('Colors: back into the picker after its restart', () => {
  const sheet = () => within(screen.getAllByLabelText('Colors').find(e => e.props.role === 'dialog')!);
  const picker = () => screen.queryAllByLabelText('Colors').find(e => e.props.role === 'dialog');
  const flag = (r: ReturnType<typeof testRepos>['repos']) => r.kv.get('reopenColors', v => v);
  const reopen = (r: ReturnType<typeof testRepos>['repos']) => r.settings.setReopenColors(true, NOW);

  type Measure = (...cb: ((...n: number[]) => void)[]) => void;
  let scrollTo: jest.SpyInstance;
  beforeEach(() => {
    // No layout in Jest. The Colors row is reported below the visible part of the screen: 900 dp down the
    // content, 120 tall, in a scroll view 500 tall whose top is 100 dp down the window.
    const view = View.prototype as unknown as { measureInWindow: Measure; measureLayout: Measure };
    jest.spyOn(view, 'measureLayout').mockImplementation((_rel, cb) => cb!(0, 900, 328, 120));
    // The row and the scroll view are told apart by the row's testID.
    jest.spyOn(view, 'measureInWindow').mockImplementation(function (this: { props?: { testID?: string } }, cb) {
      if (this.props?.testID === 'colors-row') cb!(0, 1000, 328, 120);
      else cb!(0, 100, 328, 500);
    });
    const sv = ScrollView.prototype as unknown as { getInnerViewRef: () => unknown };
    jest.spyOn(sv, 'getInnerViewRef').mockReturnValue({});
    scrollTo = jest.spyOn(ScrollView.prototype, 'scrollTo').mockImplementation(() => {});
    scrollTo.mockClear();
  });
  const laidOut = async () => {
    await fireEvent(screen.getByTestId('colors-row'), 'layout', {
      nativeEvent: { layout: { x: 0, y: 300, width: 328, height: 120 } },
    });
    await act(() => jest.advanceTimersByTime(100));
  };

  test('a palette change: the flag is on disk before the restart', async () => {
    let at: unknown = 'not asked';
    const { repos } = await show({
      pro: { purchased: true },
      restart: () => {
        at = flag(repos);
        return new Promise<void>(() => {});
      },
    });
    expect(flag(repos)).toBeNull();
    await fireEvent.press(row(/^Colors/));
    await fireEvent.press(sheet().getByRole('radio', { name: /^Smoke and Sage/ }));
    await act(() => jest.advanceTimersByTime(RESTART_DELAY_MS));
    expect(at).toBe(true);
  });

  test('a Mode change: the flag is on disk before the restart', async () => {
    let at: unknown = 'not asked';
    const { repos } = await show({
      mode: 'system',
      phone: 'dark',
      restart: () => {
        at = flag(repos);
        return new Promise<void>(() => {});
      },
    });
    await fireEvent.press(row(/^Colors/));
    const modes = sheet()
      .getAllByLabelText('Mode')
      .find(e => e.props.role === 'radiogroup')!;
    await fireEvent.press(within(modes).getByRole('radio', { name: 'Light' }));
    await act(() => jest.advanceTimersByTime(RESTART_DELAY_MS));
    expect(at).toBe(true);
  });

  test('no restart (the current palette): no flag', async () => {
    const { repos, paletteCalls } = await show({ saved: 'b', pro: { purchased: true } });
    await fireEvent.press(row(/^Colors/));
    await fireEvent.press(sheet().getByRole('radio', { name: /^Night and Blue Flame/ }));
    await act(() => jest.advanceTimersByTime(RESTART_DELAY_MS * 2));
    expect(paletteCalls).toEqual([]);
    expect(flag(repos)).toBeNull();
  });

  test('the restart fails: the flag is cleared', async () => {
    const { repos, paletteCalls } = await show({
      pro: { purchased: true },
      restart: () => Promise.reject(new Error('no restart')),
    });
    await fireEvent.press(row(/^Colors/));
    await fireEvent.press(sheet().getByRole('radio', { name: /^Smoke and Sage/ }));
    await act(async () => jest.advanceTimersByTime(RESTART_DELAY_MS));
    expect(paletteCalls).toEqual(['save c', 'restart']);
    expect(flag(repos)).toBeNull();
  });

  test('started with the flag: the picker is open on the saved choice, the row scrolled into view', async () => {
    const { repos } = await show({ saved: 'c', mode: 'light', pro: { purchased: true }, seed: reopen });
    expect(sheet().getByRole('heading', { name: 'Colors' })).toBeOnTheScreen();
    expect(sheet().getByRole('radio', { name: /^Smoke and Sage, current$/ })).toBeChecked();
    const modes = sheet()
      .getAllByLabelText('Mode')
      .find(e => e.props.role === 'radiogroup')!;
    expect(within(modes).getByRole('radio', { name: 'Light' })).toBeChecked();
    // Taken as it was read.
    expect(flag(repos)).toBeNull();

    await laidOut();
    // Scrolled by its measured place: the row's bottom (900 + 120 down the content) 16 dp above the view's.
    expect(scrollTo).toHaveBeenCalledWith({ y: 1020 - (500 - 16), animated: true });
  });

  test('started without the flag: no picker, no scroll', async () => {
    await show({ pro: { purchased: true } });
    expect(picker()).toBeUndefined();
    await laidOut();
    expect(scrollTo).not.toHaveBeenCalled();
  });

  test('started twice after one change: only the first start opens the picker', async () => {
    const { repos } = await show({ pro: { purchased: true }, seed: reopen });
    expect(picker()).toBeDefined();
    // The next start, over the same database (the first one's tree is left for the cleanup).
    await show({ pro: { purchased: true }, use: repos });
    expect(picker()).toBeUndefined();
    await laidOut();
    expect(scrollTo).not.toHaveBeenCalled();
  });

  test('closed, the picker stays closed and a later layout does not scroll', async () => {
    await show({ pro: { purchased: true }, seed: reopen });
    await laidOut();
    expect(scrollTo).toHaveBeenCalledTimes(1);
    await fireEvent.press(sheet().getByRole('button', { name: 'Close' }));
    await settle();
    expect(picker()).toBeUndefined();
    await laidOut();
    expect(scrollTo).toHaveBeenCalledTimes(1);
  });
});

describe('Alerts', () => {
  // Jason, 2026-11-20 (T-102): full-screen alerts off is not a fault. Alerts still ring without it.
  test('full-screen alerts off alone reads Ready, not Needs a fix; the sheet has its row and Allow', async () => {
    const { alarms, resume } = await show();
    alarms.granted = { ...alarms.granted, fullScreen: false };
    await act(async () => resume.resume());
    expect(within(row(/^Alerts/)).getByText('Ready (full-screen alerts off)')).toBeOnTheScreen();
    expect(screen.queryByText(/Needs a fix/)).toBeNull();

    await fireEvent.press(row(/^Alerts/));
    const sheet = within(screen.getByLabelText('Alerts'));
    expect(sheet.getAllByText('On')).toHaveLength(3);
    expect(sheet.getByText('Full-screen alerts')).toBeOnTheScreen();
    await fireEvent.press(sheet.getByRole('button', { name: 'Allow full-screen alerts' }));
    expect(alarms.calls).toEqual(['openSettings fullScreen']);
  });

  test('with something else off too, the row names what needs a fix and leaves full-screen out', async () => {
    const { alarms, resume } = await show();
    alarms.granted = { ...alarms.granted, batteryUnrestricted: false, fullScreen: false };
    await act(async () => resume.resume());
    expect(within(row(/^Alerts/)).getByText('Needs a fix: battery limits')).toBeOnTheScreen();
  });

  test('a permission that is off shows on the row and in the sheet, and clears when the user comes back', async () => {
    const r = testRepos();
    r.repos.cookers.save(cookGear, NOW);
    const alarms = fakeAlarms();
    alarms.granted = { ...alarms.granted, exactAlarms: false, batteryUnrestricted: false };
    const resume = fakeResume();
    await render(
      <GearScreen
        version="0.3.0"
        permissions={alarms}
        alarms={alarms}
        onResume={resume.onResume}
        onDebug={jest.fn()}
      />,
      {
        wrapper: storeWrapper(r.repos, () => NOW, alarms),
      },
    );
    expect(await screen.findByText('Needs a fix: exact alarms, battery limits')).toBeOnTheScreen();

    await fireEvent.press(row(/^Alerts/));
    const sheet = screen.getByLabelText('Alerts');
    expect(within(sheet).getByText('Notifications')).toBeOnTheScreen();
    expect(within(sheet).getByText('On')).toBeOnTheScreen();
    expect(within(sheet).getByRole('button', { name: 'Allow no battery limits' })).toBeOnTheScreen();
    await fireEvent.press(within(sheet).getByRole('button', { name: 'Allow alarms and reminders' }));
    expect(alarms.calls).toEqual(['openSettings exactAlarm']);

    // Allowed in Settings; the app comes back to the front.
    alarms.granted = { ...alarms.granted, exactAlarms: true, batteryUnrestricted: true };
    await act(async () => resume.resume());
    expect(within(screen.getByLabelText('Alerts')).getAllByText('On')).toHaveLength(3);
    expect(screen.getByText('All set: exact alarms on, battery saver off')).toBeOnTheScreen();

    await fireEvent.press(within(screen.getByLabelText('Alerts')).getByRole('button', { name: 'Close' }));
    await settle();
    expect(screen.queryByLabelText('Alerts')).toBeNull();
  });
});

// T-119 (Jason, 2026-11-30): Google Play updates the app. Gear has no "Update available" row, whatever an older
// build's update check saved (the row stays in the database; nothing reads it).
describe('no update row', () => {
  test.each([
    ['nothing saved', undefined],
    [
      'a newer release',
      { checkedAt: NOW, latest: 'v0.4.0', url: 'https://github.com/MechEng70/pitplanner/releases/tag/v0.4.0' },
    ],
    ['a newer prerelease', { checkedAt: NOW, latest: 'v0.4.0-beta.1', url: null }],
    ['the same release', { checkedAt: NOW, latest: 'v0.3.0', url: null }],
    ['an unreadable value', 'soon'],
  ])('%s: no Update available row; the App card and the version line as usual', async (_, old) => {
    await show({ seed: old === undefined ? undefined : r => r.kv.set('update', old, NOW) });
    expect(screen.queryByText(/Update available/)).toBeNull();
    expect(screen.queryByText(/Download it in your browser/)).toBeNull();
    expect(screen.queryByRole('link')).toBeNull();
    expect(
      screen.getAllByText(/^(Alerts|Units|Colors|Home Assistant|Pit Planner Pro)$/).map(e => e.props.children),
    ).toEqual(['Alerts', 'Units', 'Colors', 'Home Assistant', 'Pit Planner Pro']);
    expect(row(/^Pit Planner 0\.3\.0$/)).toBeOnTheScreen();
  });
});

describe('version', () => {
  test('the fifth tap grants the debug pass and opens the test screen; four do nothing', async () => {
    const { onDebug } = await show();
    const version = row(/^Pit Planner 0\.3\.0$/);
    for (let i = 0; i < 4; i++) await fireEvent.press(version);
    expect(onDebug).not.toHaveBeenCalled();
    expect(takeDebugPass(false)).toBe(false);

    await fireEvent.press(version);
    expect(onDebug).toHaveBeenCalledTimes(1);
    // A release build lets the screen open only with this pass, once.
    expect(takeDebugPass(false)).toBe(true);
    expect(takeDebugPass(false)).toBe(false);

    // The count starts over.
    for (let i = 0; i < 4; i++) await fireEvent.press(version);
    expect(onDebug).toHaveBeenCalledTimes(1);
    await fireEvent.press(version);
    expect(onDebug).toHaveBeenCalledTimes(2);
  });
});

// Jason, 2026-11-15: the Alerts sheet can send a test alert, and says where to look when alerts are late.
test('the Alerts sheet sends a test alert through the alarm service and says when it rings', async () => {
  const r = testRepos();
  r.repos.cookers.save(cookGear, NOW);
  const alarms = fakeAlarms();
  await render(
    <GearScreen
      version="0.3.0"
      permissions={alarms}
      alarms={alarms}
      onResume={fakeResume().onResume}
      onDebug={jest.fn()}
    />,
    { wrapper: storeWrapper(r.repos, () => NOW, alarms) },
  );
  await fireEvent.press(screen.getByRole('button', { name: /^Alerts/ }));
  const sheet = within(screen.getByLabelText('Alerts'));
  expect(
    sheet.getByText("Alerts late or missing? Check the battery settings for Pit Planner in your phone's settings."),
  ).toBeOnTheScreen();
  expect(sheet.queryByText(/Test alert set for/)).toBeNull();
  await fireEvent.press(sheet.getByRole('button', { name: 'Send a test alert in 10 sec' }));
  await act(async () => {});
  expect(alarms.calls).toContain('testAlarm 10');
  expect(sheet.getByText(/Test alert set for .*\. Lock the phone to check it rings\./)).toBeOnTheScreen();
});
