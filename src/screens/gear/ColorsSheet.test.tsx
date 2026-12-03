import { act, fireEvent, render, screen, within } from '@testing-library/react-native';
import { useState } from 'react';
import { PALETTES, resolveScheme, type ModeId, type PaletteId, type Scheme } from '@/theme/palettes';
import { ColorsSheet, RESTART_DELAY_MS, RESTARTING, type PaletteService } from './ColorsSheet';

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

/**
 * The palette service, with every call in order. `restart` decides what restartApp does; `phone` is the
 * phone's own light or dark.
 */
function fakePalette(
  saved: PaletteId,
  restart: () => Promise<void> = () => new Promise<void>(() => {}),
  mode: ModeId = 'system',
  phone: Scheme = 'dark',
) {
  const calls: string[] = [];
  let current = saved;
  let currentMode = mode;
  const palette: PaletteService = {
    savedPalette: () => current,
    savePalette: id => {
      calls.push(`save ${id}`);
      current = id;
    },
    savedMode: () => currentMode,
    saveMode: m => {
      calls.push(`mode ${m}`);
      currentMode = m;
    },
    phoneScheme: () => phone,
    restartApp: () => {
      calls.push('restart');
      return restart();
    },
  };
  return { palette, calls };
}

/** The sheet as Gear holds it: the current palette and Mode follow what was saved. */
async function show({
  saved = 'a',
  isPro = false,
  restart,
  mode = 'system',
  phone = 'dark',
}: {
  saved?: PaletteId;
  isPro?: boolean;
  restart?: () => Promise<void>;
  mode?: ModeId;
  phone?: Scheme;
} = {}) {
  const { palette, calls } = fakePalette(saved, restart, mode, phone);
  const onLocked = jest.fn();
  const onClose = jest.fn();
  // The reopen flag (Gear opens the picker again after the restart), with the palette's calls in one order.
  const all: string[] = [];
  const service: PaletteService = {
    ...palette,
    savePalette: id => (all.push(`save ${id}`), palette.savePalette(id)),
    saveMode: m => (all.push(`mode ${m}`), palette.saveMode(m)),
    restartApp: () => (all.push('restart'), palette.restartApp()),
  };
  function Host() {
    const [current, setCurrent] = useState<PaletteId>(saved);
    const [currentMode, setMode] = useState<ModeId>(mode);
    return (
      <ColorsSheet
        current={current}
        mode={currentMode}
        scheme={resolveScheme(mode, phone)}
        isPro={isPro}
        palette={service}
        onSaved={setCurrent}
        onModeSaved={setMode}
        onLocked={onLocked}
        onClose={onClose}
        onRestart={() => all.push('reopen on')}
        onRestartFailed={() => all.push('reopen off')}
      />
    );
  }
  await render(<Host />);
  return { calls, all, onLocked, onClose };
}

const NAMES = ['Charcoal and Amber', 'Night and Blue Flame', 'Smoke and Sage'];
const MODES = ['System', 'Light', 'Dark'];
/** The two radio groups, found by label and role (neither is an accessibility element of its own). */
const group = (label: string) => screen.getAllByLabelText(label).find(e => e.props.role === 'radiogroup')!;
const radios = () => within(group('Colors')).getAllByRole('radio');
const modes = () => within(group('Mode')).getAllByRole('radio');
const tile = (name: RegExp) => screen.getByRole('radio', { name });
const modeOf = (name: string) => within(group('Mode')).getByRole('radio', { name });

describe('the picker (mockup 29)', () => {
  test('titled Colors: three tiles stacked in the order A, B, C, as one radio group', async () => {
    await show();
    expect(screen.getByRole('heading', { name: 'Colors' })).toBeOnTheScreen();
    // The group is not an accessibility element of its own (that would merge the tiles into one on Android),
    // so it is found by its label and role.
    expect(group('Colors')).toBeDefined();
    expect(radios()).toHaveLength(3);
    for (const [i, name] of NAMES.entries()) expect(within(radios()[i]!).getByText(name)).toBeOnTheScreen();
  });

  test.each<[PaletteId, number]>([
    ['a', 0],
    ['b', 1],
    ['c', 2],
  ])('saved %s: the check and the checked state are on that tile only', async (saved, at) => {
    await show({ saved, isPro: true });
    radios().forEach((r, i) => {
      if (i === at) expect(r).toBeChecked();
      else expect(r).not.toBeChecked();
      const checks = within(r).queryAllByTestId('palette-check', { includeHiddenElements: true });
      expect(checks).toHaveLength(i === at ? 1 : 0);
    });
  });

  test('free: "Pro" on B and C, not on A; the labels say the name, current or Pro', async () => {
    await show();
    expect(within(tile(/^Charcoal and Amber/)).queryByTestId('pro-tag')).toBeNull();
    expect(within(tile(/^Night and Blue Flame/)).getByTestId('pro-tag')).toBeOnTheScreen();
    expect(within(tile(/^Smoke and Sage/)).getByTestId('pro-tag')).toBeOnTheScreen();
    expect(radios().map(r => r.props.accessibilityLabel)).toEqual([
      'Charcoal and Amber, current',
      'Night and Blue Flame, Pro',
      'Smoke and Sage, Pro',
    ]);
  });

  test('Pro: no "Pro" tag on any tile', async () => {
    await show({ isPro: true, saved: 'c' });
    expect(screen.queryByTestId('pro-tag')).toBeNull();
    expect(screen.queryByText('Pro')).toBeNull();
    expect(radios().map(r => r.props.accessibilityLabel)).toEqual([
      'Charcoal and Amber',
      'Night and Blue Flame',
      'Smoke and Sage, current',
    ]);
  });

  const previewBgs = () => {
    const previews = screen.getAllByTestId('palette-preview', { includeHiddenElements: true });
    return previews.map(e => Object.assign({}, ...[e.props.style].flat(Infinity).filter(Boolean)).backgroundColor);
  };
  const DARK_BGS = ['#0e1012', '#0a0e14', '#0f1311'];
  const LIGHT_BGS = ['#f4f5f7', '#f3f6fa', '#f4f6f3'];

  test('each tile draws its own palette: the mini preview reads its colors from that palette', async () => {
    await show();
    expect(previewBgs()).toEqual(DARK_BGS);
    expect(DARK_BGS).toEqual(['a', 'b', 'c'].map(id => PALETTES[id as PaletteId].colors.bg));
  });

  test.each<[ModeId, Scheme, string[]]>([
    ['system', 'light', LIGHT_BGS],
    ['light', 'dark', LIGHT_BGS],
    ['system', 'dark', DARK_BGS],
    ['dark', 'light', DARK_BGS],
  ])('Mode %s, phone %s: the previews are drawn in the scheme showing', async (mode, phone, bgs) => {
    await show({ mode, phone });
    expect(previewBgs()).toEqual(bgs);
  });

  test('a preview in light uses the light set throughout (its card, bars and pill)', async () => {
    await show({ mode: 'light' });
    const preview = screen.getAllByTestId('palette-preview', { includeHiddenElements: true })[1]!;
    const fills = new Set<string>();
    const walk = (e: typeof preview) => {
      const bg = Object.assign({}, ...[e.props.style].flat(Infinity).filter(Boolean)).backgroundColor;
      if (bg) fills.add(bg);
      for (const c of e.children) if (typeof c !== 'string') walk(c);
    };
    walk(preview);
    const l = PALETTES.b.light;
    for (const c of [l.colors.bg, l.colors.surface, l.colors.text, l.colors.accent, l.colors.ok, l.colors.warn])
      expect(fills).toContain(c);
    expect(fills).not.toContain(PALETTES.b.colors.surface);
  });

  test('the names wrap rather than cut, at any font size', async () => {
    await show();
    for (const name of NAMES) expect(screen.getByText(name).props.numberOfLines).toBeUndefined();
  });
});

// alpha.5 (Jason, 2026-12-03): the Mode row of mockup 29 under the tiles.
describe('Mode', () => {
  test('under the tiles: the label Mode, then System, Light, Dark as one radio group, then the line', async () => {
    await show();
    expect(screen.getByText('Mode')).toBeOnTheScreen();
    expect(modes().map(r => r.props.accessibilityLabel)).toEqual(MODES);
    for (const [i, word] of MODES.entries()) expect(within(modes()[i]!).getByText(word)).toBeOnTheScreen();
    expect(screen.getByText('System follows your phone.')).toBeOnTheScreen();
    // The order on screen: tiles, label, control, line.
    const texts = screen.getAllByText(/.+/).map(e => e.props.children);
    const at = (t: string) => texts.indexOf(t);
    expect(at('Smoke and Sage')).toBeLessThan(at('Mode'));
    expect(at('Mode')).toBeLessThan(at('System'));
    expect(at('Dark')).toBeLessThan(at('System follows your phone.'));
  });

  test.each<[ModeId, string]>([
    ['system', 'System'],
    ['light', 'Light'],
    ['dark', 'Dark'],
  ])('saved %s: "%s" is the one selected', async (mode, word) => {
    await show({ mode });
    for (const r of modes()) {
      if (r.props.accessibilityLabel === word) expect(r).toBeChecked();
      else expect(r).not.toBeChecked();
    }
  });

  test.each<ModeId>(['system', 'light', 'dark'])('the line is always shown (saved %s)', async mode => {
    await show({ mode });
    expect(screen.getByText('System follows your phone.')).toBeOnTheScreen();
  });

  test("the Mode is inside the sheet's scroll area, so it can be reached when the sheet is taller than the screen", async () => {
    await show();
    let n: ReturnType<typeof group> | null = group('Mode');
    while (n && n.type !== 'RCTScrollView') n = n.parent;
    expect(n).not.toBeNull();
    expect(within(n!).getByText('System follows your phone.')).toBeOnTheScreen();
    expect(within(n!).getAllByRole('radio')).toHaveLength(6);
  });

  test('the words wrap rather than cut, at any font size', async () => {
    await show();
    for (const t of ['Mode', 'System follows your phone.', ...MODES])
      for (const e of screen.getAllByText(t)) expect(e.props.numberOfLines).toBeUndefined();
  });

  test('another Mode that changes the scheme: the line, save, then the restart after the delay', async () => {
    const { calls, onLocked } = await show({ mode: 'system', phone: 'dark' });
    await fireEvent.press(modeOf('Light'));
    expect(screen.getByText(RESTARTING)).toBeOnTheScreen();
    expect(calls).toEqual(['mode light']);
    expect(modeOf('Light')).toBeChecked();

    // In between, neither the tiles nor the Mode take taps.
    await act(() => jest.advanceTimersByTime(RESTART_DELAY_MS - 1));
    for (const r of [...radios(), ...modes()]) expect(r).toBeDisabled();
    await fireEvent.press(modeOf('Dark'));
    await fireEvent.press(modeOf('System'));
    await fireEvent.press(tile(/^Night and Blue Flame/));
    expect(calls).toEqual(['mode light']);

    await act(() => jest.advanceTimersByTime(1));
    expect(calls).toEqual(['mode light', 'restart']);
    await act(() => jest.advanceTimersByTime(RESTART_DELAY_MS * 2));
    expect(calls).toEqual(['mode light', 'restart']);
    expect(onLocked).not.toHaveBeenCalled();
  });

  test.each<[ModeId, Scheme, string, ModeId]>([
    ['system', 'light', 'Dark', 'dark'],
    ['light', 'dark', 'System', 'system'],
    ['dark', 'dark', 'Light', 'light'],
  ])('saved %s, phone %s, %s: restarts', async (mode, phone, word, to) => {
    const { calls } = await show({ mode, phone });
    await fireEvent.press(modeOf(word));
    expect(screen.getByText(RESTARTING)).toBeOnTheScreen();
    await act(() => jest.advanceTimersByTime(RESTART_DELAY_MS));
    expect(calls).toEqual([`mode ${to}`, 'restart']);
  });

  test.each<[ModeId, string]>([
    ['system', 'System'],
    ['light', 'Light'],
    ['dark', 'Dark'],
  ])('a tap on the saved Mode (%s): nothing', async (mode, word) => {
    const { calls } = await show({ mode });
    await fireEvent.press(modeOf(word));
    await act(() => jest.advanceTimersByTime(RESTART_DELAY_MS * 2));
    expect(calls).toEqual([]);
    expect(screen.queryByText(RESTARTING)).toBeNull();
    expect(modeOf(word)).toBeChecked();
  });

  test.each<[ModeId, Scheme, string, ModeId]>([
    ['system', 'dark', 'Dark', 'dark'],
    ['dark', 'dark', 'System', 'system'],
    ['system', 'light', 'Light', 'light'],
    ['light', 'light', 'System', 'system'],
  ])(
    'saved %s, phone %s, %s: the same scheme shows, so it is saved without a restart',
    async (mode, phone, word, to) => {
      const { calls } = await show({ mode, phone });
      await fireEvent.press(modeOf(word));
      expect(screen.queryByText(RESTARTING)).toBeNull();
      await act(() => jest.advanceTimersByTime(RESTART_DELAY_MS * 2));
      expect(calls).toEqual([`mode ${to}`]);
      expect(screen.queryByText(RESTARTING)).toBeNull();
      expect(modeOf(word)).toBeChecked();
      for (const r of [...radios(), ...modes()]) expect(r).toBeEnabled();
    },
  );

  test('after a save without a restart, a Mode that changes the scheme still restarts', async () => {
    const { calls } = await show({ mode: 'system', phone: 'dark' });
    await fireEvent.press(modeOf('Dark'));
    await fireEvent.press(modeOf('Light'));
    expect(screen.getByText(RESTARTING)).toBeOnTheScreen();
    await act(() => jest.advanceTimersByTime(RESTART_DELAY_MS));
    expect(calls).toEqual(['mode dark', 'mode light', 'restart']);
  });

  test('the restart fails: the line goes, everything works again, the saved Mode is shown', async () => {
    const { calls } = await show({ restart: () => Promise.reject(new Error('no restart')) });
    await fireEvent.press(modeOf('Light'));
    await act(async () => jest.advanceTimersByTime(RESTART_DELAY_MS));
    expect(calls).toEqual(['mode light', 'restart']);
    expect(screen.queryByText(RESTARTING)).toBeNull();
    expect(modeOf('Light')).toBeChecked();
    for (const r of [...radios(), ...modes()]) expect(r).toBeEnabled();

    // Still dark on screen (nothing was applied): Dark is only saved, and Light restarts again.
    await fireEvent.press(modeOf('Dark'));
    expect(screen.queryByText(RESTARTING)).toBeNull();
    await fireEvent.press(modeOf('Light'));
    expect(screen.getByText(RESTARTING)).toBeOnTheScreen();
    await act(async () => jest.advanceTimersByTime(RESTART_DELAY_MS));
    expect(calls).toEqual(['mode light', 'restart', 'mode dark', 'mode light', 'restart']);
  });

  test('the save fails: no line, no restart, the saved Mode stays selected', async () => {
    const { palette, calls } = fakePalette('a');
    const save = jest.spyOn(palette, 'saveMode').mockImplementationOnce(() => {
      throw new Error('disk full');
    });
    const onModeSaved = jest.fn();
    await render(
      <ColorsSheet
        current="a"
        mode="system"
        scheme="dark"
        isPro={false}
        palette={palette}
        onSaved={jest.fn()}
        onModeSaved={onModeSaved}
        onLocked={jest.fn()}
        onClose={jest.fn()}
      />,
    );
    await fireEvent.press(modeOf('Light'));
    await act(() => jest.advanceTimersByTime(RESTART_DELAY_MS * 2));
    expect(save).toHaveBeenCalledTimes(1);
    expect(calls).toEqual([]);
    expect(onModeSaved).not.toHaveBeenCalled();
    expect(screen.queryByText(RESTARTING)).toBeNull();
    expect(modeOf('System')).toBeChecked();
  });

  test('free for everyone: a free user on A changes Mode, with no Pro tag and no upgrade', async () => {
    const { calls, onLocked } = await show({ saved: 'a', isPro: false });
    for (const r of modes()) expect(within(r).queryByTestId('pro-tag')).toBeNull();
    expect(within(group('Mode')).queryByText('Pro')).toBeNull();
    await fireEvent.press(modeOf('Light'));
    await act(() => jest.advanceTimersByTime(RESTART_DELAY_MS));
    expect(calls).toEqual(['mode light', 'restart']);
    expect(onLocked).not.toHaveBeenCalled();
  });

  test('a palette pick while a Mode restart is pending does nothing, and the other way round', async () => {
    const { calls } = await show({ isPro: true });
    await fireEvent.press(tile(/^Smoke and Sage/));
    await fireEvent.press(modeOf('Light'));
    await act(() => jest.advanceTimersByTime(RESTART_DELAY_MS));
    expect(calls).toEqual(['save c', 'restart']);
  });
});

describe('a tap', () => {
  test('on the current palette: nothing is saved, no restart, the sheet stays', async () => {
    const { calls, onClose } = await show({ saved: 'a' });
    await fireEvent.press(tile(/^Charcoal and Amber/));
    await act(() => jest.advanceTimersByTime(RESTART_DELAY_MS * 2));
    expect(calls).toEqual([]);
    expect(onClose).not.toHaveBeenCalled();
    expect(screen.queryByText(RESTARTING)).toBeNull();
  });

  test('free, on B or C: the upgrade is asked for and nothing is saved', async () => {
    const { calls, onLocked } = await show();
    await fireEvent.press(tile(/^Night and Blue Flame/));
    await fireEvent.press(tile(/^Smoke and Sage/));
    await act(() => jest.advanceTimersByTime(RESTART_DELAY_MS * 2));
    expect(onLocked).toHaveBeenCalledTimes(2);
    expect(calls).toEqual([]);
    expect(screen.queryByText(RESTARTING)).toBeNull();
  });

  test('Pro, on B: the line, then save, then the restart after the delay; a second tap does nothing', async () => {
    const { calls, onLocked } = await show({ isPro: true });
    await fireEvent.press(tile(/^Night and Blue Flame/));
    expect(screen.getByText('Restarting to apply colors')).toBeOnTheScreen();
    expect(calls).toEqual(['save b']);
    // The check follows the saved choice.
    expect(tile(/^Night and Blue Flame/)).toBeChecked();

    await act(() => jest.advanceTimersByTime(RESTART_DELAY_MS - 1));
    expect(calls).toEqual(['save b']);
    await fireEvent.press(tile(/^Smoke and Sage/));
    await fireEvent.press(tile(/^Charcoal and Amber/));
    expect(calls).toEqual(['save b']);

    await act(() => jest.advanceTimersByTime(1));
    expect(calls).toEqual(['save b', 'restart']);
    await act(() => jest.advanceTimersByTime(RESTART_DELAY_MS * 2));
    expect(calls).toEqual(['save b', 'restart']);
    expect(onLocked).not.toHaveBeenCalled();
  });

  test('while restarting, the tiles are marked as not taking taps', async () => {
    await show({ isPro: true });
    await fireEvent.press(tile(/^Smoke and Sage/));
    for (const r of radios()) expect(r).toBeDisabled();
  });

  test('a free user may still pick A from B (A is free)', async () => {
    const { calls, onLocked } = await show({ saved: 'b' });
    expect(radios().map(r => r.props.accessibilityLabel)).toEqual([
      'Charcoal and Amber',
      'Night and Blue Flame, current',
      'Smoke and Sage, Pro',
    ]);
    await fireEvent.press(tile(/^Charcoal and Amber/));
    await act(() => jest.advanceTimersByTime(RESTART_DELAY_MS));
    expect(calls).toEqual(['save a', 'restart']);
    expect(onLocked).not.toHaveBeenCalled();
  });

  test('the restart fails: the line goes, the choice stays saved and the tiles work again', async () => {
    const { calls } = await show({ isPro: true, restart: () => Promise.reject(new Error('no restart')) });
    await fireEvent.press(tile(/^Night and Blue Flame/));
    await act(async () => jest.advanceTimersByTime(RESTART_DELAY_MS));
    expect(calls).toEqual(['save b', 'restart']);
    expect(screen.queryByText(RESTARTING)).toBeNull();
    expect(tile(/^Night and Blue Flame, current$/)).toBeChecked();
    for (const r of radios()) expect(r).toBeEnabled();

    await fireEvent.press(tile(/^Smoke and Sage/));
    expect(screen.getByText(RESTARTING)).toBeOnTheScreen();
    await act(async () => jest.advanceTimersByTime(RESTART_DELAY_MS));
    expect(calls).toEqual(['save b', 'restart', 'save c', 'restart']);
  });

  test('the save fails: no line, no restart, the check stays, the tiles still work', async () => {
    const { palette, calls } = fakePalette('a');
    const save = jest.spyOn(palette, 'savePalette').mockImplementationOnce(() => {
      throw new Error('disk full');
    });
    const onSaved = jest.fn();
    await render(
      <ColorsSheet
        current="a"
        mode="system"
        scheme="dark"
        isPro
        palette={palette}
        onSaved={onSaved}
        onModeSaved={jest.fn()}
        onLocked={jest.fn()}
        onClose={jest.fn()}
      />,
    );
    await fireEvent.press(tile(/^Night and Blue Flame/));
    await act(() => jest.advanceTimersByTime(RESTART_DELAY_MS * 2));
    expect(save).toHaveBeenCalledTimes(1);
    expect(calls).toEqual([]);
    expect(onSaved).not.toHaveBeenCalled();
    expect(screen.queryByText(RESTARTING)).toBeNull();
    expect(tile(/^Charcoal and Amber, current$/)).toBeChecked();
    for (const r of radios()) expect(r).toBeEnabled();
  });

  test('the restart line is read out when it shows', async () => {
    await show({ isPro: true });
    await fireEvent.press(tile(/^Smoke and Sage/));
    const line = screen.getByText(RESTARTING);
    expect(RESTARTING).toBe('Restarting to apply colors');
    expect(line.props['aria-live'] ?? line.parent?.props['aria-live']).toBe('polite');
  });
});

// Jason, 2026-12-03: after the restart the app comes back into the picker. The sheet asks for that just before
// it restarts (Gear keeps the flag), and only then.
describe('reopen after the restart', () => {
  test('a palette change: saved, then the flag, then the restart', async () => {
    const { all } = await show({ isPro: true });
    await fireEvent.press(tile(/^Night and Blue Flame/));
    await act(() => jest.advanceTimersByTime(RESTART_DELAY_MS - 1));
    expect(all).toEqual(['save b']);
    await act(() => jest.advanceTimersByTime(1));
    expect(all).toEqual(['save b', 'reopen on', 'restart']);
  });

  test('a Mode change that restarts: saved, then the flag, then the restart', async () => {
    const { all } = await show({ mode: 'system', phone: 'dark' });
    await fireEvent.press(modeOf('Light'));
    await act(() => jest.advanceTimersByTime(RESTART_DELAY_MS));
    expect(all).toEqual(['mode light', 'reopen on', 'restart']);
  });

  test('the same palette again: no flag', async () => {
    const { all } = await show({ saved: 'a' });
    await fireEvent.press(tile(/^Charcoal and Amber/));
    await act(() => jest.advanceTimersByTime(RESTART_DELAY_MS * 2));
    expect(all).toEqual([]);
  });

  test('a Mode that draws the scheme already showing: saved, no flag', async () => {
    const { all } = await show({ mode: 'system', phone: 'dark' });
    await fireEvent.press(modeOf('Dark'));
    await act(() => jest.advanceTimersByTime(RESTART_DELAY_MS * 2));
    expect(all).toEqual(['mode dark']);
  });

  test('free, a Pro palette: no flag', async () => {
    const { all, onLocked } = await show();
    await fireEvent.press(tile(/^Smoke and Sage/));
    await act(() => jest.advanceTimersByTime(RESTART_DELAY_MS * 2));
    expect(onLocked).toHaveBeenCalledTimes(1);
    expect(all).toEqual([]);
  });

  test('the restart fails: the flag is cleared again', async () => {
    const { all } = await show({ isPro: true, restart: () => Promise.reject(new Error('no restart')) });
    await fireEvent.press(tile(/^Smoke and Sage/));
    await act(async () => jest.advanceTimersByTime(RESTART_DELAY_MS));
    expect(all).toEqual(['save c', 'reopen on', 'restart', 'reopen off']);
  });

  test('the flag cannot be saved: the restart still happens', async () => {
    const { palette, calls } = fakePalette('a');
    await render(
      <ColorsSheet
        current="a"
        mode="system"
        scheme="dark"
        isPro
        palette={palette}
        onSaved={jest.fn()}
        onModeSaved={jest.fn()}
        onLocked={jest.fn()}
        onClose={jest.fn()}
        onRestart={() => {
          throw new Error('disk full');
        }}
      />,
    );
    await fireEvent.press(tile(/^Night and Blue Flame/));
    await act(() => jest.advanceTimersByTime(RESTART_DELAY_MS));
    expect(calls).toEqual(['save b', 'restart']);
  });
});
