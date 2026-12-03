import { act, fireEvent, render, screen, within } from '@testing-library/react-native';
import { useState } from 'react';
import type { PaletteId } from '@/theme/palettes';
import { ColorsSheet, RESTART_DELAY_MS, RESTARTING, type PaletteService } from './ColorsSheet';

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

/** The palette service, with every call in order. `restart` decides what restartApp does. */
function fakePalette(saved: PaletteId, restart: () => Promise<void> = () => new Promise<void>(() => {})) {
  const calls: string[] = [];
  let current = saved;
  const palette: PaletteService = {
    savedPalette: () => current,
    savePalette: id => {
      calls.push(`save ${id}`);
      current = id;
    },
    restartApp: () => {
      calls.push('restart');
      return restart();
    },
  };
  return { palette, calls };
}

/** The sheet as Gear holds it: the current palette follows what was saved. */
async function show({
  saved = 'a',
  isPro = false,
  restart,
}: { saved?: PaletteId; isPro?: boolean; restart?: () => Promise<void> } = {}) {
  const { palette, calls } = fakePalette(saved, restart);
  const onLocked = jest.fn();
  const onClose = jest.fn();
  function Host() {
    const [current, setCurrent] = useState<PaletteId>(saved);
    return (
      <ColorsSheet
        current={current}
        isPro={isPro}
        palette={palette}
        onSaved={setCurrent}
        onLocked={onLocked}
        onClose={onClose}
      />
    );
  }
  await render(<Host />);
  return { calls, onLocked, onClose };
}

const NAMES = ['Charcoal and Amber', 'Night and Blue Flame', 'Smoke and Sage'];
const radios = () => screen.getAllByRole('radio');
const tile = (name: RegExp) => screen.getByRole('radio', { name });

describe('the picker (mockup 29, without Mode)', () => {
  test('titled Colors: three tiles stacked in the order A, B, C, as one radio group', async () => {
    await show();
    expect(screen.getByRole('heading', { name: 'Colors' })).toBeOnTheScreen();
    // The group is not an accessibility element of its own (that would merge the tiles into one on Android),
    // so it is found by its label and role.
    const group = screen.getAllByLabelText('Colors').find(e => e.props.role === 'radiogroup')!;
    expect(group).toBeDefined();
    expect(within(group).getAllByRole('radio')).toHaveLength(3);
    for (const [i, name] of NAMES.entries()) expect(within(radios()[i]!).getByText(name)).toBeOnTheScreen();
  });

  test('no Mode control and none of its words', async () => {
    await show();
    for (const word of [/Mode/, /System/, /Light/, /\bDark\b/]) expect(screen.queryByText(word)).toBeNull();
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

  test('each tile draws its own palette: the mini preview reads its colors from that palette', async () => {
    await show();
    const previews = screen.getAllByTestId('palette-preview', { includeHiddenElements: true });
    const bg = (e: (typeof previews)[number]) =>
      Object.assign({}, ...[e.props.style].flat(Infinity).filter(Boolean)).backgroundColor;
    expect(previews.map(bg)).toEqual(['#0e1012', '#0a0e14', '#0f1311']);
  });

  test('the names wrap rather than cut, at any font size', async () => {
    await show();
    for (const name of NAMES) expect(screen.getByText(name).props.numberOfLines).toBeUndefined();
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
      <ColorsSheet current="a" isPro palette={palette} onSaved={onSaved} onLocked={jest.fn()} onClose={jest.fn()} />,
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

  test('the restart line is the only new text, and it is read out when it shows', async () => {
    await show({ isPro: true });
    await fireEvent.press(tile(/^Smoke and Sage/));
    const line = screen.getByText(RESTARTING);
    expect(RESTARTING).toBe('Restarting to apply colors');
    expect(line.props['aria-live'] ?? line.parent?.props['aria-live']).toBe('polite');
  });
});
