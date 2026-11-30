// Start cook from Plan (T-021): the alert check, one cook and one alarm set per tap, and a running cook that
// is never replaced (T-064). T-117: with a Pro food on the plan and no Pro, Start cook asks for Pro first.
import { act, fireEvent, render, screen, within } from '@testing-library/react-native';
import { Pressable, Text } from 'react-native';
import type { ItemInput } from '../../../engine/types';
import { SHEET_OUT_MS } from '@/components/kit/sheet';
import { SNACKBAR_MS, SnackbarProvider, SnackbarSlot } from '@/components/kit/snackbar';
import { fakeAlarms, fakeBilling, fakeResume } from '@/platform/fakes';
import { AT_1023, cookAt, cookGear, cookMenu } from '@/test/cook';
import { EVENT_LOG_KEY, parseEventLog } from '@/lib/eventLog';
import { NO_PRO } from '@/lib/pro';
import { newItem } from '@/lib/rules';
import { useStore } from '@/lib/store';
import { storeWrapper, testRepos } from '@/test/store';
import { PlanTab } from './PlanTab';

/** Thu Nov 12, 2026 8:00 PM Eastern: two days before the Saturday serve. */
const NOW = Date.UTC(2026, 10, 13, 1, 0);

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());
const settle = () => act(() => jest.advanceTimersByTime(SHEET_OUT_MS));

/**
 * Plan with `items` (the cook of mockup 12 unless given) over a real database. `pro` (default on): the store
 * has Pro. Mockup 12's menu holds chicken breasts, a Pro food, so the tests of the start flow itself run as a
 * Pro user; the T-117 tests at the end say when the phone is free.
 */
async function show(opts: { cooking?: boolean; volume?: number; pro?: boolean; items?: ItemInput[] } = {}) {
  const r = testRepos();
  r.repos.cookers.save(cookGear, NOW);
  r.repos.rates.setRate('brisket', 0.75, NOW);
  r.repos.settings.setDraft(
    { mode: 'readyBy', at: Date.UTC(2026, 10, 14, 22, 0), pitTempF: 225, items: opts.items ?? cookMenu },
    NOW,
  );
  // Free stores are marked as asked (T-113): with saved cookers, an unasked install would count as one that
  // had the app before Pro.
  r.repos.pro.save({ ...NO_PRO, checked: true, purchased: opts.pro ?? true }, NOW);
  if (opts.cooking) r.repos.activeCook.save(cookAt(AT_1023), NOW);
  const alarms = fakeAlarms();
  if (opts.volume != null) alarms.volume = { volume: opts.volume, max: 16 };
  const resume = fakeResume();
  const onCookStarted = jest.fn();
  const billing = fakeBilling({ price: '$4.99', buyResult: 'purchased', ownedAnswer: 'none' });
  await render(
    <SnackbarProvider>
      <PlanTab
        pickDateTime={jest.fn(async () => null)}
        permissions={alarms}
        onResume={resume.onResume}
        onCookStarted={onCookStarted}
        now={() => NOW}
      />
      <DropCook />
      <SnackbarSlot />
    </SnackbarProvider>,
    { wrapper: storeWrapper(r.repos, () => NOW, alarms, billing) },
  );
  // Play's price lands.
  await act(async () => {});
  return { repos: r.repos, alarms, resume, onCookStarted, billing };
}
/**
 * The cook ending from another screen while Plan stays mounted, as the tabs keep it: End cook then Save to
 * history or Discard this cook, and Start over, all end in the store's setCook(null).
 */
function DropCook() {
  const { setCook } = useStore();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel="drop the cook (test)" onPress={() => setCook(null)}>
      <Text>drop</Text>
    </Pressable>
  );
}
const button = (name: string | RegExp) => screen.getByRole('button', { name });
const replaced = (calls: string[]) => calls.filter(c => c.startsWith('replaceAll')).length;
const flush = () => act(async () => {});

test('with every alert permission on, Start cook saves the cook, sets its alarms once and opens the Cook tab', async () => {
  const { repos, alarms, onCookStarted } = await show();
  await fireEvent.press(button('Start cook'));
  await flush();
  const cook = repos.activeCook.load()!;
  expect(cook.startedAt).toBe(NOW);
  expect(cook.plan.serveAt).toBe(Date.UTC(2026, 10, 14, 22, 0));
  expect(cook.input.items.map(i => i.id)).toEqual(['b', 'w', 'c']);
  expect(replaced(alarms.calls)).toBe(1);
  expect(alarms.sets[0]!.length).toBeGreaterThan(5);
  expect(onCookStarted).toHaveBeenCalledTimes(1);
  expect(screen.queryByLabelText('Alerts may not ring')).toBeNull();
  // The cook is running: Start cook is greyed out (T-064).
  expect(button('Start cook')).toBeDisabled();
});

// Regression (found by Jason on his phone, 0.3.0-beta.1, 2026-11-17): the guard against a double tap was
// never cleared after a cook started, so once that cook had ended Start cook looked normal and did nothing
// until the app was restarted.
test('after a cook has ended, Start cook starts the next one without the app being restarted', async () => {
  const { repos, alarms, onCookStarted } = await show();
  await fireEvent.press(button('Start cook'));
  await flush();
  expect(repos.activeCook.load()).not.toBeNull();
  expect(onCookStarted).toHaveBeenCalledTimes(1);

  await fireEvent.press(button('drop the cook (test)'));
  await flush();
  expect(repos.activeCook.load()).toBeNull();
  expect(button('Start cook')).toBeEnabled();
  const before = replaced(alarms.calls);

  await fireEvent.press(button('Start cook'));
  await flush();
  expect(repos.activeCook.load()).not.toBeNull();
  expect(onCookStarted).toHaveBeenCalledTimes(2);
  expect(replaced(alarms.calls)).toBe(before + 1);

  // And a third time, with two quick taps: still one cook, one alarm set.
  await fireEvent.press(button('drop the cook (test)'));
  await flush();
  const again = replaced(alarms.calls);
  const start = button('Start cook');
  await act(async () => {
    fireEvent.press(start);
    fireEvent.press(start);
  });
  await flush();
  expect(onCookStarted).toHaveBeenCalledTimes(3);
  expect(replaced(alarms.calls)).toBe(again + 1);
});

test('two quick taps start one cook and set the alarms once', async () => {
  const { alarms, onCookStarted } = await show();
  const start = button('Start cook');
  await act(async () => {
    fireEvent.press(start);
    fireEvent.press(start);
  });
  await flush();
  expect(replaced(alarms.calls)).toBe(1);
  expect(onCookStarted).toHaveBeenCalledTimes(1);
});

// Regression (after-readout checklist, "A start that fails shows nothing"): when saving the new cook threw,
// no cook existed but the double-tap guard stayed set, so Start cook did nothing until the app was restarted;
// and the event log said "cook started" for a cook that was never saved.
describe('a start whose save fails', () => {
  const started = (repos: Awaited<ReturnType<typeof show>>['repos']) =>
    (repos.kv.get(EVENT_LOG_KEY, parseEventLog) ?? []).filter(e => e.text.startsWith('cook started'));
  async function failedStart() {
    const r = await show();
    const save = jest.spyOn(r.repos.activeCook, 'save').mockImplementationOnce(() => {
      throw new Error('disk full');
    });
    await fireEvent.press(button('Start cook'));
    await flush();
    expect(save).toHaveBeenCalledTimes(1);
    return r;
  }
  afterEach(() => jest.restoreAllMocks());

  test('no cook, no alarms, no Cook tab, and the next tap on Start cook starts it without a restart', async () => {
    const { repos, alarms, onCookStarted } = await failedStart();
    expect(repos.activeCook.load()).toBeNull();
    expect(replaced(alarms.calls)).toBe(0);
    expect(onCookStarted).not.toHaveBeenCalled();
    expect(button('Start cook')).toBeEnabled();

    await fireEvent.press(button('Start cook'));
    await flush();
    expect(repos.activeCook.load()!.startedAt).toBe(NOW);
    expect(replaced(alarms.calls)).toBe(1);
    expect(onCookStarted).toHaveBeenCalledTimes(1);
  });

  test('the event log has no "cook started" line for it, and the error is written there instead', async () => {
    const { repos } = await failedStart();
    expect(started(repos)).toEqual([]);
    const errors = (repos.kv.get(EVENT_LOG_KEY, parseEventLog) ?? []).filter(e => e.kind === 'error');
    expect(errors.map(e => e.text)).toEqual(['cook not started: Error: disk full']);
  });

  test('a start that is saved is logged as started once', async () => {
    const { repos } = await failedStart();
    await fireEvent.press(button('Start cook'));
    await flush();
    expect(started(repos)).toHaveLength(1);
  });
});

describe('an alert permission is missing (failure mode 9)', () => {
  // Jason, 2026-11-20 (T-102): full-screen alerts off does not stop Start cook.
  test('full-screen alerts off alone: the cook starts with no check sheet', async () => {
    const { repos, alarms, onCookStarted } = await show();
    alarms.granted = { ...alarms.granted, fullScreen: false };
    await fireEvent.press(button('Start cook'));
    await flush();
    expect(screen.queryByLabelText('Alerts may not ring')).toBeNull();
    expect(repos.activeCook.load()).not.toBeNull();
    expect(onCookStarted).toHaveBeenCalledTimes(1);
  });

  async function blocked() {
    const r = await show();
    r.alarms.granted = { ...r.alarms.granted, batteryUnrestricted: false };
    await fireEvent.press(button('Start cook'));
    await flush();
    return { ...r, sheet: within(screen.getByLabelText('Alerts may not ring')) };
  }

  test('the cook does not start: the sheet lists what is off, and its Start cook is greyed out', async () => {
    const { repos, alarms, onCookStarted, sheet } = await blocked();
    expect(repos.activeCook.load()).toBeNull();
    expect(replaced(alarms.calls)).toBe(0);
    expect(onCookStarted).not.toHaveBeenCalled();
    expect(sheet.getByText('No battery limits')).toBeOnTheScreen();
    expect(sheet.getByRole('button', { name: 'Allow no battery limits' })).toBeOnTheScreen();
    expect(sheet.getByRole('button', { name: 'Start cook' })).toBeDisabled();
    expect(sheet.getByRole('button', { name: 'Start anyway' })).toBeEnabled();
  });

  test('once it is fixed in Settings, Start cook in the sheet starts the cook', async () => {
    const { repos, alarms, resume, onCookStarted, sheet } = await blocked();
    await fireEvent.press(sheet.getByRole('button', { name: 'Allow no battery limits' }));
    expect(alarms.calls).toContain('openSettings battery');
    alarms.granted = { ...alarms.granted, batteryUnrestricted: true };
    await act(() => resume.resume());
    expect(sheet.queryByRole('button', { name: 'Start anyway' })).toBeNull();
    await fireEvent.press(sheet.getByRole('button', { name: 'Start cook' }));
    await settle();
    await flush();
    expect(repos.activeCook.load()!.startedAt).toBe(NOW);
    expect(replaced(alarms.calls)).toBe(1);
    expect(onCookStarted).toHaveBeenCalledTimes(1);
    expect(screen.queryByLabelText('Alerts may not ring')).toBeNull();
  });

  test('Start anyway starts it without the permission', async () => {
    const { repos, alarms, onCookStarted, sheet } = await blocked();
    await fireEvent.press(sheet.getByRole('button', { name: 'Start anyway' }));
    await settle();
    await flush();
    expect(repos.activeCook.load()).not.toBeNull();
    expect(replaced(alarms.calls)).toBe(1);
    expect(onCookStarted).toHaveBeenCalledTimes(1);
  });

  test('closing the sheet starts nothing, and Start cook can be tapped again', async () => {
    const { repos, sheet } = await blocked();
    await fireEvent.press(sheet.getByRole('button', { name: 'Close' }));
    await settle();
    expect(repos.activeCook.load()).toBeNull();
    await fireEvent.press(button('Start cook'));
    await flush();
    expect(screen.getByLabelText('Alerts may not ring')).toBeOnTheScreen();
  });

  // Regression (T-036 follow-up): the same shape as Replace your data?, whose Replace button sat off screen at
  // 115%. The kit's footer is a row; `block` is `w-full` (width 100%) and React Native's flexShrink defaults to
  // 0, so two block buttons in it are each as wide as the row. RNTL has no layout, so this checks the classes
  // Yoga lays the row out from, not pixels: each button shares the row, Start anyway first.
  const footerOf = (sheet: ReturnType<typeof within>) => within(sheet.getByTestId('footer'));
  const classesIn = (footer: ReturnType<typeof within>, name: string) =>
    String(footer.getByRole('button', { name }).props.className).split(' ');

  test('Start anyway and Start cook share the footer row instead of each taking all of it', async () => {
    const footer = footerOf((await blocked()).sheet);
    for (const name of ['Start anyway', 'Start cook']) {
      expect(classesIn(footer, name)).not.toContain('w-full');
      expect(classesIn(footer, name)).toEqual(expect.arrayContaining(['min-w-0', 'flex-1']));
    }
    expect(footer.getAllByRole('button')).toEqual([
      footer.getByRole('button', { name: 'Start anyway' }),
      footer.getByRole('button', { name: 'Start cook' }),
    ]);
  });

  test('once fixed, Start cook is alone in the footer and still fills the row', async () => {
    const { alarms, resume, sheet } = await blocked();
    alarms.granted = { ...alarms.granted, batteryUnrestricted: true };
    await act(() => resume.resume());
    const footer = footerOf(sheet);
    expect(footer.getAllByRole('button')).toEqual([footer.getByRole('button', { name: 'Start cook' })]);
    // Fills the row: grows into it (flex-1) or is as wide as it (w-full).
    expect(classesIn(footer, 'Start cook').some(c => c === 'flex-1' || c === 'w-full')).toBe(true);
  });

  test('a status that cannot be read counts as missing', async () => {
    const { repos, alarms } = await show();
    alarms.status = async () => {
      throw new Error('no module');
    };
    await fireEvent.press(button('Start cook'));
    await flush();
    expect(repos.activeCook.load()).toBeNull();
    expect(screen.getByLabelText('Alerts may not ring')).toBeOnTheScreen();
  });
});

// T-064 regression: in 0.2.0 Start cook with a cook running replaced it, with no save and no question.
test('with a cook running, Start cook does not replace it or touch its alarms', async () => {
  const { repos, alarms, onCookStarted } = await show({ cooking: true });
  const before = repos.activeCook.load()!;
  expect(button('Start cook')).toBeDisabled();
  await fireEvent.press(button('Start cook'));
  await flush();
  expect(repos.activeCook.load()).toEqual(before);
  expect(alarms.calls).toEqual([]);
  expect(onCookStarted).not.toHaveBeenCalled();
});

// T-105 (Jason, 2026-11-23): alerts ring at the alarm volume. Start cook with it under half says so once,
// with Raise to the sound settings (SPEC section 6, "Low alarm volume"). Start cook is never held up by it.
describe('low alarm volume at Start cook', () => {
  test('under half: the cook starts and "Alarm volume is low" shows once; Raise opens the sound settings', async () => {
    const { repos, alarms, onCookStarted } = await show({ volume: 4 });
    await fireEvent.press(button('Start cook'));
    await flush();
    expect(repos.activeCook.load()).not.toBeNull();
    expect(onCookStarted).toHaveBeenCalledTimes(1);
    expect(screen.getByText('Alarm volume is low')).toBeOnTheScreen();
    await fireEvent.press(button('Raise'));
    expect(alarms.calls).toContain('openSettings sound');
    expect(screen.queryByText('Alarm volume is low')).toBeNull();
  });

  test('at half or more: nothing shows', async () => {
    await show({ volume: 8 });
    await fireEvent.press(button('Start cook'));
    await flush();
    expect(screen.queryByText('Alarm volume is low')).toBeNull();
  });

  test('it goes by itself after about 6 seconds, and coming back to the app does not show it again', async () => {
    const { resume } = await show({ volume: 0 });
    await fireEvent.press(button('Start cook'));
    await flush();
    expect(screen.getByText('Alarm volume is low')).toBeOnTheScreen();
    await act(async () => {
      jest.advanceTimersByTime(SNACKBAR_MS + 500);
    });
    expect(screen.queryByText('Alarm volume is low')).toBeNull();
    await act(async () => resume.resume());
    await flush();
    expect(screen.queryByText('Alarm volume is low')).toBeNull();
  });

  test('a volume the phone cannot read starts the cook and shows nothing', async () => {
    const { repos, alarms } = await show();
    alarms.alarmVolume = () => Promise.reject(new Error('no audio service'));
    await fireEvent.press(button('Start cook'));
    await flush();
    expect(repos.activeCook.load()).not.toBeNull();
    expect(screen.queryByText('Alarm volume is low')).toBeNull();
  });
});

// T-117 (Jason, 2026-11-30; mockup 05): a shared plan with Pro foods. A free user sees all of it; Start cook asks
// for Pro, with no cook saved, no alarm set and no alert check. Not now leaves the plan as it was; Pro bought or
// restored in the sheet starts the cook at once, through the usual alert check.
describe('a plan with Pro foods on a free phone (T-117)', () => {
  const brisket = cookMenu[0]!;
  const wings = cookMenu[1]!;
  const tritip = newItem('tritip', cookGear, 't');
  const butt = newItem('butt', cookGear, 'p');
  const breasts = newItem('breasts', cookGear, 'c');
  const shared = [brisket, tritip, butt];
  const asks = () => screen.queryByRole('heading', { name: 'This plan has Pro foods' });
  const sheet = () => within(screen.getByLabelText('This plan has Pro foods'));
  const nothingStarted = (r: Awaited<ReturnType<typeof show>>) => {
    expect(r.repos.activeCook.load()).toBeNull();
    expect(r.alarms.calls).toEqual([]);
    expect(r.onCookStarted).not.toHaveBeenCalled();
  };
  const tapStart = async () => {
    await fireEvent.press(button('Start cook'));
    await flush();
  };
  const closeWith = async (name: string) => {
    await fireEvent.press(sheet().getByRole('button', { name }));
    await settle();
    await flush();
  };

  test('Start cook opens "This plan has Pro foods" naming them; no cook, no alarm, no alert check', async () => {
    const r = await show({ pro: false, items: shared });
    await tapStart();
    expect(asks()).toBeOnTheScreen();
    expect(sheet().getByText('Tri-tip and pork butt need Pit Planner Pro.')).toBeOnTheScreen();
    expect(sheet().getByRole('button', { name: 'Get Pro, $4.99' })).toBeOnTheScreen();
    expect(sheet().getByRole('button', { name: 'Restore purchase' })).toBeOnTheScreen();
    expect(sheet().getByRole('button', { name: 'Not now' })).toBeOnTheScreen();
    // Jason, 2026-11-30 (question 8): one question per sheet, no "remove them and start".
    expect(sheet().queryByText(/remove/i)).toBeNull();
    nothingStarted(r);
    expect(screen.queryByLabelText('Alerts may not ring')).toBeNull();
  });

  test('the Pro sheet comes before the alert check: with a permission off, it shows alone', async () => {
    const r = await show({ pro: false, items: shared });
    r.alarms.granted = { ...r.alarms.granted, batteryUnrestricted: false };
    await tapStart();
    expect(asks()).toBeOnTheScreen();
    expect(screen.queryByLabelText('Alerts may not ring')).toBeNull();
    nothingStarted(r);
  });

  test('Not now closes the sheet and leaves the plan exactly as it was; Start cook asks again', async () => {
    const r = await show({ pro: false, items: shared });
    const before = r.repos.settings.draft();
    await tapStart();
    await closeWith('Not now');
    expect(asks()).toBeNull();
    expect(r.repos.settings.draft()).toEqual(before);
    expect(button('Start cook')).toBeEnabled();
    nothingStarted(r);
    await tapStart();
    expect(asks()).toBeOnTheScreen();
  });

  test('a single Pro food whose name is plural agrees: "Chicken breasts need Pit Planner Pro."', async () => {
    await show({ pro: false, items: [brisket, breasts] });
    await tapStart();
    expect(sheet().getByText('Chicken breasts need Pit Planner Pro.')).toBeOnTheScreen();
  });

  test('a single Pro food that is not plural: "Tri-tip needs Pit Planner Pro."', async () => {
    await show({ pro: false, items: [brisket, tritip] });
    await tapStart();
    expect(sheet().getByText('Tri-tip needs Pit Planner Pro.')).toBeOnTheScreen();
  });

  test('Get Pro, then Done: the cook starts once, its alarms set once, and the Cook tab opens', async () => {
    const r = await show({ pro: false, items: shared });
    await tapStart();
    await fireEvent.press(sheet().getByRole('button', { name: 'Get Pro, $4.99' }));
    await flush();
    expect(r.billing.calls.buy).toBe(1);
    expect(sheet().getByText('Pro is on. Thank you.')).toBeOnTheScreen();
    // Nothing starts until the sheet has closed.
    nothingStarted(r);
    await closeWith('Done');
    expect(asks()).toBeNull();
    const cook = r.repos.activeCook.load()!;
    expect(cook.startedAt).toBe(NOW);
    expect(cook.input.items.map(i => i.id)).toEqual(['b', 't', 'p']);
    expect(replaced(r.alarms.calls)).toBe(1);
    expect(r.onCookStarted).toHaveBeenCalledTimes(1);
  });

  test('Restore purchase finds Pro, then Done: the cook starts', async () => {
    const r = await show({ pro: false, items: shared });
    r.billing.answers.ownedAnswer = 'owned';
    await tapStart();
    await fireEvent.press(sheet().getByRole('button', { name: 'Restore purchase' }));
    await flush();
    expect(sheet().getByText('Pro is back on.')).toBeOnTheScreen();
    await closeWith('Done');
    expect(r.repos.activeCook.load()).not.toBeNull();
    expect(replaced(r.alarms.calls)).toBe(1);
    expect(r.onCookStarted).toHaveBeenCalledTimes(1);
  });

  test('bought with an alert permission off: the usual alert check shows next, and nothing starts yet', async () => {
    const r = await show({ pro: false, items: shared });
    r.alarms.granted = { ...r.alarms.granted, batteryUnrestricted: false };
    await tapStart();
    await fireEvent.press(sheet().getByRole('button', { name: 'Get Pro, $4.99' }));
    await flush();
    await closeWith('Done');
    expect(asks()).toBeNull();
    expect(screen.getByLabelText('Alerts may not ring')).toBeOnTheScreen();
    nothingStarted(r);
  });

  test('a restore that finds nothing, then closed: no cook', async () => {
    const r = await show({ pro: false, items: shared });
    await tapStart();
    await fireEvent.press(sheet().getByRole('button', { name: 'Restore purchase' }));
    await flush();
    expect(sheet().getByText('No purchase found on this Google account.')).toBeOnTheScreen();
    await closeWith('Close');
    expect(asks()).toBeNull();
    nothingStarted(r);
  });

  test('a double tap on Start cook opens one sheet; bought, it starts one cook', async () => {
    const r = await show({ pro: false, items: shared });
    const start = button('Start cook');
    await act(async () => {
      fireEvent.press(start);
      fireEvent.press(start);
    });
    await flush();
    expect(screen.getAllByRole('heading', { name: 'This plan has Pro foods' })).toHaveLength(1);
    await fireEvent.press(sheet().getByRole('button', { name: 'Get Pro, $4.99' }));
    await flush();
    await closeWith('Done');
    expect(asks()).toBeNull();
    expect(replaced(r.alarms.calls)).toBe(1);
    expect(r.onCookStarted).toHaveBeenCalledTimes(1);
  });

  test('with Pro on from the start, Start cook runs the usual flow with no sheet', async () => {
    const r = await show({ pro: true, items: shared });
    await tapStart();
    expect(asks()).toBeNull();
    expect(r.repos.activeCook.load()).not.toBeNull();
    expect(replaced(r.alarms.calls)).toBe(1);
    expect(r.onCookStarted).toHaveBeenCalledTimes(1);
    expect(r.billing.calls.buy).toBe(0);
  });

  test('brisket and wings only: a free phone starts as today', async () => {
    const r = await show({ pro: false, items: [brisket, wings] });
    await tapStart();
    expect(asks()).toBeNull();
    expect(r.repos.activeCook.load()).not.toBeNull();
    expect(replaced(r.alarms.calls)).toBe(1);
    expect(r.onCookStarted).toHaveBeenCalledTimes(1);
  });

  test('a running cook with Pro foods on a free phone is never touched', async () => {
    const r = await show({ pro: false, cooking: true });
    const before = r.repos.activeCook.load()!;
    expect(button('Start cook')).toBeDisabled();
    await tapStart();
    expect(asks()).toBeNull();
    expect(r.repos.activeCook.load()).toEqual(before);
    expect(r.alarms.calls).toEqual([]);
  });
});
