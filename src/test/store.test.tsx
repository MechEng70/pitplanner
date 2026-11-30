import { act, renderHook } from '@testing-library/react-native';
// The store (src/lib/store.tsx) over a real migrated database. Lives here, not beside the store: src/lib may
// not import React Native test tools (layer rule).
import { buildPlan } from '../../engine/plan';
import type { Cookers } from '../../engine/types';
import type { Db } from '@/db/db';
import { repos as makeRepos } from '@/db/repos';
import { NO_PRO, type ProState } from '@/lib/pro';
import { fakeBilling, type FakeBilling } from '@/platform/fakes';
import { NOW, storeWrapper, testRepos } from '@/test/store';
import { newCook } from '@/lib/cook';
import { HISTORY_RECORD } from '@/lib/fixtures/finishedCook';
import { saturday } from '@/lib/fixtures/saturday';
import { defaultGriddle } from '@/lib/gear';
import type { CookRecord } from '@/lib/history';
import { rules } from '@/lib/rules';
import { defaultServe, loadState, planInput, useStore } from '@/lib/store';

const gear: Cookers = { smoker: saturday.cookers.smoker!, griddle: defaultGriddle() };
const record = (id: string): CookRecord => ({
  id,
  date: NOW,
  notes: '',
  pitTempF: 225,
  lateMin: 0,
  items: [
    {
      name: 'Brisket',
      plannedMin: 540,
      actualMin: 550,
      log: { foodId: 'brisket', methodId: 'smoke', smokerId: 'pb820', quantity: 12, pitTempF: 225, minutesOnHeat: 550 },
    },
  ],
});

async function mount(r = testRepos()) {
  const hook = await renderHook(() => useStore(), { wrapper: storeWrapper(r.repos) });
  return { ...r, hook, store: () => hook.result.current };
}
/** What a fresh start of the app would load from the same database. */
const reopened = (db: Parameters<typeof makeRepos>[0]) => loadState(makeRepos(db), NOW + 1000);

test('a new install: first run, default units, an empty Saturday 5 PM draft, nothing else', async () => {
  const { store } = await mount();
  const s = store().state;
  expect(s).toMatchObject({
    firstRun: true,
    gear: {},
    units: { temp: 'F', weight: 'lb' },
    rates: {},
    totalHours: {},
    rateLocks: {},
    history: [],
    records: [],
    cook: null,
    flags: {},
    draftLost: false,
  });
  expect(s.draft).toEqual({ mode: 'readyBy', at: defaultServe(NOW), pitTempF: 225, items: [] });
  expect(new Date(s.draft.at).getDay()).toBe(6);
});

test('every change is in the database at once: a fresh start loads the same state', async () => {
  const { db, store } = await mount();
  const cook = newCook(saturday, buildPlan(rules, saturday), NOW);
  await act(() => {
    store().finishSetup(gear, { temp: 'C', weight: 'kg' });
    store().setDraft(d => ({ ...d, pitTempF: 250, items: saturday.items }));
    store().setRate('brisket', 0.75);
    store().setTotalHours('ribs', 5.5);
    store().setRateLock('brisket', true);
    store().setFlags({ rateHintShown: true });
    store().setCook(cook);
    store().addRecord(record('a'));
    store().addRecord(record('b'));
  });
  const s = store().state;
  expect(s).toMatchObject({
    firstRun: false,
    gear,
    units: { temp: 'C', weight: 'kg' },
    rates: { brisket: 0.75 },
    totalHours: { ribs: 5.5 },
    rateLocks: { brisket: true },
    flags: { rateHintShown: true },
    cook,
  });
  expect(s.draft).toMatchObject({ pitTempF: 250, items: saturday.items });
  expect(s.records.map(r => r.id)).toEqual(['a', 'b']);
  expect(s.history).toHaveLength(2);
  expect(reopened(db)).toEqual(s);
});

// T-119 (Jason, 2026-11-30): Google Play updates the app; the store has no update check. An install from before
// still holds the check's saved row (no migration): it loads with that row ignored, readable or not.
test.each([
  [
    'a found release',
    { checkedAt: NOW, latest: 'v0.4.0', url: 'https://github.com/MechEng70/pitplanner/releases/tag/v0.4.0' },
  ],
  ['an unreadable value', 'soon'],
])('a database that still holds an old saved update check (%s) loads cleanly', async (_name, old) => {
  const r = testRepos();
  r.repos.cookers.save(gear, NOW);
  r.repos.kv.set('update', old, NOW);
  const { store } = await mount(r);
  expect(store().state).toMatchObject({ firstRun: false, gear, units: { temp: 'F', weight: 'lb' } });
  expect(store().state).not.toHaveProperty('update');
  expect(store()).not.toHaveProperty('setUpdate');
  expect(r.repos.quarantined()).toEqual([]);
});

test('each single change survives a restart on its own', async () => {
  const { db, store } = await mount();
  const steps: [string, () => void][] = [
    ['setGear', () => store().setGear(gear)],
    ['setUnits', () => store().setUnits({ temp: 'C', weight: 'lb' })],
    ['setDraft', () => store().setDraft(d => ({ ...d, mode: 'startAt' }))],
    ['setRate', () => store().setRate('brisket', 0.8)],
    ['setRate null', () => store().setRate('brisket', null)],
    ['setCook', () => store().setCook(newCook(saturday, buildPlan(rules, saturday), NOW))],
    ['setCook null', () => store().setCook(null)],
    ['addRecord', () => store().addRecord(record('a'))],
    ['removeRecord', () => store().removeRecord('a')],
  ];
  for (const [name, change] of steps) {
    const before = store().state;
    await act(change);
    expect([name, store().state]).not.toEqual([name, before]);
    expect([name, reopened(db)]).toEqual([name, store().state]);
  }
});

test('two changes in one event build on each other', async () => {
  const { store } = await mount();
  await act(() => {
    store().setDraft(d => ({ ...d, pitTempF: d.pitTempF + 25 }));
    store().setDraft(d => ({ ...d, pitTempF: d.pitTempF + 25 }));
  });
  expect(store().state.draft.pitTempF).toBe(275);
});

test('planInput has the engine shape, from the draft, gear, rates and history', async () => {
  const { store } = await mount();
  await act(() => {
    store().setGear(gear);
    store().setDraft(d => ({ ...d, at: saturday.at, items: saturday.items }));
    store().setRate('brisket', 0.75);
    store().setRateLock('brisket', true);
    store().addRecord(record('a'));
  });
  const input = planInput(store().state);
  expect(Object.keys(input).sort()).toEqual(
    ['at', 'cookers', 'history', 'items', 'mode', 'pitTempF', 'rateLocks', 'rateOverrides'].sort(),
  );
  expect(input).toMatchObject({
    mode: 'readyBy',
    at: saturday.at,
    pitTempF: 225,
    cookers: gear,
    rateOverrides: { brisket: 0.75 },
  });
  expect(input.history).toEqual([record('a').items[0]!.log]);
  expect(buildPlan(rules, input).fireAt).not.toBeNull();
});

test('a draft that cannot be loaded: flagged, default shown, kept until the plan changes, then quarantined', async () => {
  const r = testRepos();
  r.db.run('INSERT INTO kv (key, value, updated_at) VALUES (?, ?, ?)', ['draft', '{"mode":"readyBy","items":', NOW]);
  const { store, db, repos } = await mount(r);
  expect(store().state.draftLost).toBe(true);
  expect(store().state.draft.items).toEqual([]);
  // Nothing was written by loading: the raw value is still there for the next start.
  expect(db.get("SELECT value FROM kv WHERE key = 'draft'")).toEqual({ value: '{"mode":"readyBy","items":' });
  expect(repos.quarantined()).toEqual([]);
  await act(() => store().setDraft(d => ({ ...d, items: saturday.items })));
  expect(store().state.draftLost).toBe(false);
  expect(repos.quarantined()).toEqual([
    { key: `quarantine:kv:draft:${NOW}`, origin: 'kv:draft', at: NOW, raw: '{"mode":"readyBy","items":' },
  ]);
  expect(reopened(db).draftLost).toBe(false);
});

test('updateRecord replaces a saved cook, the learned logs follow, and it never adds one (T-028)', async () => {
  const { db, store } = await mount();
  await act(() => {
    store().addRecord(record('a'));
    store().addRecord(record('b'));
  });
  const edited = record('a');
  edited.items[0]!.actualMin = 600;
  edited.items[0]!.log.minutesOnHeat = 600;
  await act(() => store().updateRecord(edited));
  expect(store().state.records).toEqual([edited, record('b')]);
  expect(store().state.history.map(l => l.minutesOnHeat)).toEqual([600, 550]);
  expect(reopened(db)).toEqual(store().state);

  // Left out of rates: still in the list, no longer learned from.
  const out = record('a');
  out.items[0]!.log.discarded = true;
  await act(() => store().updateRecord(out));
  expect(store().state.records.map(r => r.id)).toEqual(['a', 'b']);
  expect(store().state.history).toEqual([record('b').items[0]!.log]);

  await act(() => store().updateRecord(record('gone')));
  expect(store().state.records.map(r => r.id)).toEqual(['a', 'b']);
  expect(reopened(db)).toEqual(store().state);
});

test('gear that exists but cannot be read is not a first run', async () => {
  const r = testRepos();
  r.repos.cookers.save(gear, NOW);
  r.db.run("UPDATE cookers SET profile = '{bad'");
  const { store } = await mount(r);
  expect(store().state).toMatchObject({ firstRun: false, gear: {} });
});

describe('Pit Planner Pro in the store (T-110)', () => {
  const bought: ProState = { ...NO_PRO, checked: true, purchased: true, verifiedAt: NOW };

  async function mountPro(billing: FakeBilling | undefined, r = testRepos()) {
    const hook = await renderHook(() => useStore(), { wrapper: storeWrapper(r.repos, () => NOW, undefined, billing) });
    await act(async () => {}); // the price is asked for on mount
    return { ...r, hook, store: () => hook.result.current };
  }
  const proRow = (db: Db) => db.all<{ value: string }>("SELECT value FROM kv WHERE key = 'pro'");

  test('a new install is not Pro; the price comes from Play', async () => {
    const billing = fakeBilling({ price: '$4.99' });
    const { store } = await mountPro(billing);
    expect(store().pro).toEqual({ isPro: false, state: { ...NO_PRO, checked: true }, price: '$4.99', note: null });
    expect(billing.calls.price).toBe(1);
  });

  test('no price when Play has none, or when no billing is given', async () => {
    expect((await mountPro(fakeBilling())).store().pro.price).toBeNull();
    expect((await mountPro(undefined)).store().pro.price).toBeNull();
  });

  test('a saved state is loaded: grandfathered is Pro', async () => {
    const r = testRepos();
    r.repos.pro.save({ ...NO_PRO, checked: true, grandfathered: true }, NOW);
    const { store } = await mountPro(fakeBilling(), r);
    expect(store().pro.isPro).toBe(true);
    expect(store().pro.state.grandfathered).toBe(true);
  });

  test('buy, purchased: Pro on, "bought", saved at once and loaded by a fresh start', async () => {
    const billing = fakeBilling({ buyResult: 'purchased' });
    const { db, store } = await mountPro(billing);
    await act(() => store().buyPro());
    expect(store().pro).toMatchObject({
      isPro: true,
      note: 'bought',
      state: { purchased: true, pending: false, verifiedAt: NOW },
    });
    expect(JSON.parse(proRow(db)[0]!.value)).toEqual(store().pro.state);
    // A restart with no network: the saved state alone.
    const again = await mountPro(fakeBilling(), { db, repos: makeRepos(db) });
    expect(again.store().pro).toMatchObject({ isPro: true, state: store().pro.state, note: null });
  });

  test('buy, pending: not Pro yet, "pending", saved', async () => {
    const { db, store } = await mountPro(fakeBilling({ buyResult: 'pending' }));
    await act(() => store().buyPro());
    expect(store().pro).toMatchObject({ isPro: false, note: 'pending', state: { pending: true, purchased: false } });
    expect(JSON.parse(proRow(db)[0]!.value)).toMatchObject({ pending: true });
  });

  test('buy, canceled: nothing changes and no note', async () => {
    const billing = fakeBilling({ buyResult: 'unavailable' });
    const { db, store } = await mountPro(billing);
    const saved = proRow(db); // the first-open answer (T-113), written at mount
    await act(() => store().buyPro());
    expect(store().pro.note).toBe('offline');
    billing.answers.buyResult = 'canceled';
    await act(() => store().buyPro());
    expect(store().pro).toMatchObject({ isPro: false, note: null, state: { ...NO_PRO, checked: true } });
    expect(proRow(db)).toEqual(saved);
  });

  test.each(['unavailable', 'error'] as const)('buy, %s: "offline", nothing changes', async result => {
    const { db, store } = await mountPro(fakeBilling({ buyResult: result }));
    const saved = proRow(db); // the first-open answer (T-113), written at mount
    await act(() => store().buyPro());
    expect(store().pro).toMatchObject({ isPro: false, note: 'offline', state: { ...NO_PRO, checked: true } });
    expect(proRow(db)).toEqual(saved);
  });

  test('a double tap on Get Pro buys once', async () => {
    const billing = fakeBilling({ buyResult: 'purchased' });
    const { store } = await mountPro(billing);
    await act(async () => {
      await Promise.all([store().buyPro(), store().buyPro()]);
    });
    expect(billing.calls.buy).toBe(1);
    expect(store().pro.isPro).toBe(true);
    // Once it is done, another tap asks Play again.
    await act(() => store().buyPro());
    expect(billing.calls.buy).toBe(2);
  });

  test('restore, owned: Pro on, "restored", saved', async () => {
    const { db, store } = await mountPro(fakeBilling({ ownedAnswer: 'owned' }));
    await act(() => store().restorePro());
    expect(store().pro).toMatchObject({ isPro: true, note: 'restored', state: { purchased: true, verifiedAt: NOW } });
    expect(JSON.parse(proRow(db)[0]!.value)).toMatchObject({ purchased: true });
  });

  test('restore, pending: "pending"', async () => {
    const { store } = await mountPro(fakeBilling({ ownedAnswer: 'pending' }));
    await act(() => store().restorePro());
    expect(store().pro).toMatchObject({ isPro: false, note: 'pending', state: { pending: true } });
  });

  test('restore, none: a refund turns the purchase off, "restoreNone", saved', async () => {
    const r = testRepos();
    r.repos.pro.save({ ...bought, verifiedAt: NOW - 1000 }, NOW - 1000);
    const { db, store } = await mountPro(fakeBilling({ ownedAnswer: 'none' }), r);
    expect(store().pro.isPro).toBe(true);
    await act(() => store().restorePro());
    expect(store().pro).toMatchObject({ isPro: false, note: 'restoreNone', state: { purchased: false } });
    expect(JSON.parse(proRow(db)[0]!.value)).toMatchObject({ purchased: false, verifiedAt: NOW });
  });

  test('restore, unknown: "offline", and Pro stays on', async () => {
    const r = testRepos();
    r.repos.pro.save({ ...bought, verifiedAt: NOW - 1000 }, NOW - 1000);
    const { store } = await mountPro(fakeBilling({ ownedAnswer: 'unknown' }), r);
    await act(() => store().restorePro());
    expect(store().pro).toMatchObject({ isPro: true, note: 'offline', state: { ...bought, verifiedAt: NOW - 1000 } });
  });

  test('a redeemed code: Play says a purchase changed, the store asks again and Pro turns on, with no note', async () => {
    const billing = fakeBilling();
    const { db, store } = await mountPro(billing);
    await act(() => store().redeemPro());
    expect(billing.calls.redeem).toBe(1);
    billing.answers.ownedAnswer = 'owned';
    await act(async () => billing.fire());
    expect(billing.calls.owned).toBe(1);
    expect(store().pro).toMatchObject({ isPro: true, note: null });
    expect(JSON.parse(proRow(db)[0]!.value)).toMatchObject({ purchased: true });
  });

  test('clearProNote clears the note; unmounting stops listening to Play', async () => {
    const billing = fakeBilling({ buyResult: 'error' });
    const { hook, store } = await mountPro(billing);
    expect(billing.listeners()).toBe(1);
    await act(() => store().buyPro());
    await act(() => store().clearProNote());
    expect(store().pro.note).toBeNull();
    await act(() => hook.unmount());
    expect(billing.listeners()).toBe(0);
  });

  test('the dev route: puts in a state and a billing, and reset puts the earlier state and billing back', async () => {
    const r = testRepos();
    r.repos.pro.save({ ...NO_PRO, checked: true, grandfathered: true }, NOW - 1000);
    const real = fakeBilling({ price: null });
    const { store } = await mountPro(real, r);
    const dev = fakeBilling({ price: '$4.99', buyResult: 'pending' });
    await act(async () => store().devPro({ ...NO_PRO, checked: true }, dev));
    expect(store().pro).toMatchObject({ isPro: false, price: '$4.99' });
    expect(r.repos.pro.load()).toEqual({ ...NO_PRO, checked: true });
    await act(() => store().buyPro());
    expect(dev.calls.buy).toBe(1);
    expect(real.calls.buy).toBe(0);
    // A second state keeps the first saved state as the one to go back to.
    await act(async () => store().devPro(bought, dev));
    await act(async () => store().devPro(null, null));
    expect(store().pro).toMatchObject({ isPro: true, price: null, note: null, state: { grandfathered: true } });
    expect(r.repos.pro.load()).toMatchObject({ grandfathered: true });
    await act(() => store().buyPro());
    expect(real.calls.buy).toBe(1);
  });
});

test('useStore outside the provider is a bug', async () => {
  jest.spyOn(console, 'error').mockImplementation(() => {});
  await expect(renderHook(() => useStore())).rejects.toThrow('useStore outside StoreProvider');
});

// T-113 (Jason, 2026-11-30): everyone with the app before Pro gets Pro, by the data the install already has.
// Asked once, at the first open of a Pro build, after any 0.2.0 import (which runs before the store loads).
describe('who had the app before Pro (T-113)', () => {
  const mount = async (r = testRepos(), billing = fakeBilling({ price: '$4.99' })) => {
    const hook = await renderHook(() => useStore(), { wrapper: storeWrapper(r.repos, () => NOW, undefined, billing) });
    await act(async () => {});
    return { ...r, billing, store: () => hook.result.current };
  };

  test('a new install: asked once, not Pro, and the answer is saved', async () => {
    const { store, repos } = await mount();
    expect(store().pro.isPro).toBe(false);
    expect(repos.pro.load()).toEqual({ ...NO_PRO, checked: true });
  });

  test('an install that already holds a cooker: Pro for good, saved, and Play is never asked', async () => {
    const r = testRepos();
    r.repos.cookers.save(gear, NOW);
    const { store, repos, billing } = await mount(r);
    expect(store().pro.isPro).toBe(true);
    expect(repos.pro.load()).toEqual({ ...NO_PRO, checked: true, grandfathered: true });
    expect(billing.calls.owned).toBe(0);
    expect(billing.calls.buy).toBe(0);
  });

  test('an install that holds only a past cook: Pro', async () => {
    const r = testRepos();
    r.repos.history.save(HISTORY_RECORD, NOW);
    const { store } = await mount(r);
    expect(store().pro.state.grandfathered).toBe(true);
  });

  test('asked only once: a free install that saves a cooker later (Setup, or a restore from a file) stays free', async () => {
    const r = testRepos();
    await mount(r); // the first open: no data
    r.repos.cookers.save(gear, NOW + 1);
    r.repos.history.save(HISTORY_RECORD, NOW + 1);
    const { store, repos } = await mount(r); // the next start
    expect(store().pro.isPro).toBe(false);
    expect(repos.pro.load()).toEqual({ ...NO_PRO, checked: true });
  });

  test('a buyer who was never asked (the state came from an older build) keeps the purchase', async () => {
    const r = testRepos();
    r.repos.pro.save({ ...NO_PRO, purchased: true, verifiedAt: NOW }, NOW);
    const { store } = await mount(r);
    expect(store().pro.state).toEqual({ ...NO_PRO, checked: true, purchased: true, verifiedAt: NOW });
  });
});

// T-112: at launch and when the app comes back to the front, a purchase (or a pending one) is checked with
// Play again. Only a clear answer changes anything; a free or grandfathered install never asks.
describe('Pro is checked with Play again (T-112)', () => {
  const mount = async (state: ProState, ownedAnswer: 'owned' | 'pending' | 'none' | 'unknown') => {
    const r = testRepos();
    r.repos.pro.save(state, NOW);
    const billing = fakeBilling({ price: '$4.99', ownedAnswer });
    const hook = await renderHook(() => useStore(), { wrapper: storeWrapper(r.repos, () => NOW, undefined, billing) });
    await act(async () => {});
    return { ...r, billing, store: () => hook.result.current };
  };
  const bought: ProState = { ...NO_PRO, checked: true, purchased: true, verifiedAt: NOW - 1000 };
  const recheck = (store: () => ReturnType<typeof useStore>) => act(() => store().recheckPro());

  test('a refund seen for certain turns the purchase off, with no note', async () => {
    const { store, repos, billing } = await mount(bought, 'none');
    await recheck(store);
    expect(billing.calls.owned).toBe(1);
    expect(store().pro.isPro).toBe(false);
    expect(store().pro.note).toBeNull();
    expect(repos.pro.load().purchased).toBe(false);
  });

  test('no answer from Play (offline, an error) changes nothing', async () => {
    const { store, repos } = await mount(bought, 'unknown');
    await recheck(store);
    expect(store().pro.isPro).toBe(true);
    expect(repos.pro.load()).toEqual(bought);
  });

  test('a pending payment that Play has finished turns Pro on', async () => {
    const { store } = await mount({ ...NO_PRO, checked: true, pending: true }, 'owned');
    await recheck(store);
    expect(store().pro.isPro).toBe(true);
    expect(store().pro.state.pending).toBe(false);
  });

  test('a free install does not ask Play', async () => {
    const { store, billing } = await mount({ ...NO_PRO, checked: true }, 'owned');
    await recheck(store);
    expect(billing.calls.owned).toBe(0);
    expect(store().pro.isPro).toBe(false);
  });

  test('an install that had the app before Pro does not ask Play, and nothing can turn it off', async () => {
    const { store, billing } = await mount({ ...NO_PRO, checked: true, grandfathered: true }, 'none');
    await recheck(store);
    expect(billing.calls.owned).toBe(0);
    expect(store().pro.isPro).toBe(true);
  });
});
