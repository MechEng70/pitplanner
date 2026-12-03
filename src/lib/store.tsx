// App state (D-5): loaded once from SQLite through the repositories, written back on every change. A port
// of legacy/src/lib/store.tsx; the write is synchronous, so a change is on disk before the screen redraws.
// Alarms (T-015): after every change to the running cook the phone's alarm set is replaced as a whole
// (`syncAlarms`: cancel all, schedule the new set, never a patch), one sync at a time and in order.
// The event log (T-065): cook changes, alarm syncs, alert taps and errors are noted in a capped kv row
// (src/lib/eventLog.ts) for "Send to developer". Noting one never throws and never changes `state`.
// Pit Planner Pro (T-110): `pro` is the saved state (kv `pro`, src/lib/pro.ts), Play's price and the note the
// upgrade sheet shows. Every change of the state is saved at once, so Pro survives a restart with no network.

import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { CookLog, Cookers, PlanInput } from '../../engine/types.ts';
import type { Repos } from '../db/repos/index.ts';
import type { Flags } from '../db/repos/settings.ts';
import { restoreData as restore, type RestoreResult } from '../db/restore.ts';
import type { BillingService, PhoneAlarms, QueuedAction } from '../platform/types.ts';
import { noteApplied, unapplied } from './alertTaps.ts';
import { applyActions, syncAlarms, type ActiveCook } from './cook.ts';
import type { RestoreData } from './dataFile.ts';
import type { ReportData } from './debugReport.ts';
import type { Draft } from './draft.ts';
import { EVENT_LOG_KEY, appendEvent, describeCookChange, errorText, parseEventLog, type LogKind } from './eventLog.ts';
import type { Units } from './format.ts';
import { logsOf, type CookRecord } from './history.ts';
import { entitled, reducePro, type OwnedAnswer, type ProEvent, type ProNote, type ProState } from './pro.ts';
import type { UiState } from './uiState.ts';

export type { Draft } from './draft.ts';

export interface AppState {
  gear: Cookers;
  units: Units;
  draft: Draft;
  rates: Record<string, number>; // foodId -> hr/lb at 225F set by the user
  totalHours: Record<string, number>; // foodId -> saved default total hours on heat
  rateLocks: Record<string, boolean>; // foodId -> saved rate never blends with logged cooks
  history: CookLog[]; // learned-from logs, derived from records
  records: CookRecord[];
  cook: ActiveCook | null; // running cook, written on every change (reboot restore reads it)
  flags: Flags;
  firstRun: boolean; // no gear saved yet: show Setup
  /** A plan draft was saved but could not be loaded; Plan says so until the plan is changed. */
  draftLost: boolean;
  /**
   * How the last alarm sync went: `inexact` when exact alarms are denied (alerts may ring late), `failed`
   * when the phone refused the set. Null until a cook has been synced. The Cook screen warns on both.
   */
  alarmSync: 'ok' | 'inexact' | 'failed' | null;
}

/** Next Saturday at 5:00 PM local, at least an hour out. Only used for a fresh draft. */
export function defaultServe(now: number): number {
  const d = new Date(now);
  d.setHours(17, 0, 0, 0);
  while (d.getDay() !== 6 || d.getTime() < now + 3_600_000) d.setDate(d.getDate() + 1);
  return d.getTime();
}

export const defaultDraft = (now: number): Draft => ({
  mode: 'readyBy',
  at: defaultServe(now),
  pitTempF: 225,
  items: [],
});

export function planInput(s: AppState): PlanInput {
  return {
    mode: s.draft.mode,
    at: s.draft.at,
    pitTempF: s.draft.pitTempF,
    cookers: s.gear,
    items: s.draft.items,
    rateOverrides: s.rates,
    rateLocks: s.rateLocks,
    history: s.history,
  };
}

/** Everything the app shows, read from storage. Unreadable values come back as defaults (repositories). */
export function loadState(repos: Repos, now: number): AppState {
  const draft = repos.settings.readDraft();
  const records = repos.history.list();
  return {
    gear: repos.cookers.load(),
    firstRun: repos.cookers.count() === 0,
    units: repos.settings.units(),
    draft: draft.value ?? defaultDraft(now),
    draftLost: draft.corrupt,
    ...repos.rates.load(),
    history: logsOf(records),
    records,
    cook: repos.activeCook.load(),
    flags: repos.settings.flags(),
    alarmSync: null,
  };
}

/** Pit Planner Pro as the screens read it (T-110). */
export interface ProView {
  /** Grandfathered or purchased (src/lib/pro.ts `entitled`). */
  isPro: boolean;
  state: ProState;
  /** Play's price ("$4.99"), or null when Play has none (offline, no product, no billing). */
  price: string | null;
  /** What the upgrade sheet says after the last Get Pro or Restore purchase; null for nothing. */
  note: ProNote | null;
}

export interface Store {
  state: AppState;
  pro: ProView;
  /** Get Pro: Play's purchase sheet. A second call while one runs does nothing (a double tap). */
  buyPro: () => Promise<void>;
  /** Restore purchase: asks Play what this account owns. Only a clear "not owned" turns a purchase off. */
  restorePro: () => Promise<void>;
  /** Redeem a code: opens Play's redeem page. The purchase arrives through the billing's `onChange`. */
  redeemPro: () => Promise<void>;
  /**
   * At launch and when the app comes back to the front (T-112, src/lib/proWiring.ts): a purchase, or a payment
   * still pending, is checked with Play again. A clear answer is taken (a refund turns the purchase off, a
   * finished payment turns Pro on); no answer changes nothing. A free install, and one that had the app before
   * Pro, never asks.
   */
  recheckPro: () => Promise<void>;
  clearProNote: () => void;
  /**
   * Dev builds only (app/dev/pro.tsx): write `state` and use `billing` in place of the one the app was given.
   * The state from before the first such call is kept in memory; `devPro(null, null)` writes it back and puts
   * the app's billing back. Does nothing in a production build.
   */
  devPro: (state: ProState | null, billing: BillingService | null) => void;
  setDraft: (fn: (d: Draft) => Draft) => void;
  setGear: (g: Cookers) => void;
  finishSetup: (g: Cookers, u: Units) => void;
  setUnits: (u: Units) => void;
  setCook: (c: ActiveCook | null) => void;
  addRecord: (r: CookRecord) => void;
  /** An edit from Cook history: replaces the saved cook with the same id; rates follow. Never adds one. */
  updateRecord: (r: CookRecord) => void;
  removeRecord: (id: string) => void;
  setFlags: (f: Flags) => void;
  setRate: (foodId: string, hrPerLb: number | null) => void;
  setTotalHours: (foodId: string, hours: number | null) => void;
  setRateLock: (foodId: string, locked: boolean) => void;
  /**
   * Apply the Done and +15 min taps made on notifications to the running cook, each once (T-079): read them
   * from the phone without removing them, save the cook with them applied and their ids noted, then tell the
   * phone to drop exactly those. With `resync` (app start), also put the cook's alarms back when there was
   * nothing to apply, or clear step alarms left on the phone when no cook is running. Resolves true when the
   * cook changed.
   */
  drainAlerts: (resync?: boolean) => Promise<boolean>;
  /**
   * Where the user is (T-058): saved on every change, read when a screen mounts. Not part of `state`: saving
   * it re-renders nothing, so it can be written on every stepper tap.
   */
  ui: {
    read: () => UiState;
    write: (patch: Partial<UiState>) => void;
    /** T-087: on just before the Colors picker restarts the app, off when that restart fails. */
    setReopenColors: (on: boolean) => void;
    /** T-087: whether this start opens the Colors picker again; cleared as it is read. */
    takeReopenColors: () => boolean;
  };
  /** Note one of the app's own events in its log (T-065). Never throws; empty text is not logged. */
  logEvent: (kind: LogKind, text: string) => void;
  /** Every stored row, for the file "Send to developer" builds (T-065). Read only. */
  debugData: () => ReportData;
  /**
   * T-036: replace the cookers, rates and history with a checked data file (src/lib/dataFile.ts). Call only
   * after the user has agreed to the replace. Refused while a cook runs (src/db/restore.ts says what stays).
   */
  restoreData: (data: RestoreData) => RestoreResult;
}

type ProAction = 'buyPro' | 'restorePro' | 'redeemPro' | 'clearProNote' | 'devPro' | 'recheckPro';

const Ctx = createContext<Store | null>(null);

interface Props {
  repos: Repos;
  /** The clock for write times and the default draft; tests pass a fixed one. */
  clock?: () => number;
  /** The phone's alarms. Left out (some screen tests), cook changes are saved and nothing is scheduled. */
  alarms?: PhoneAlarms;
  /**
   * Google Play Billing (T-110). Left out, there is no Play: no price, nothing to buy, no answer. app/_layout.tsx
   * is to pass the billing from src/platform/pro.ts once it is real (T-111/T-112); src/lib may not import it
   * (layer rule). The dev route swaps billings through `devPro`.
   */
  billing?: BillingService;
  children: ReactNode;
}

/** No Play: the same answers as `noBilling` in src/platform/pro.ts. */
const NO_BILLING: BillingService = {
  price: async () => null,
  buy: async () => 'unavailable',
  owned: async () => 'unknown',
  redeem: async () => {},
  onChange: () => () => {},
};

/**
 * The saved Pro state, and at the first open of a Pro build the one question of T-113 (Jason, 2026-11-30):
 * did this install have the app before Pro? It did when the database already holds a cooker or a past cook
 * (a 0.2.0 import has run by now: app/_layout.tsx imports before the store loads). Asked once: the answer is
 * saved with `checked`, so a cooker saved later, in Setup or by a restore from a file, never turns Pro on.
 * If the data cannot be read the question is left for the next start.
 */
function loadPro(repos: Repos, now: number): ProState {
  const saved = repos.pro.load();
  if (saved.checked) return saved;
  let hasData: boolean;
  try {
    hasData = repos.cookers.count() > 0 || repos.history.list().length > 0;
  } catch {
    return saved;
  }
  const next = reducePro(saved, { type: 'grandfather', hasData }, now);
  try {
    repos.pro.save(next, now);
  } catch {
    // Asked again at the next start.
  }
  return next;
}

export function StoreProvider({ repos, clock = Date.now, alarms, billing = NO_BILLING, children }: Props) {
  const [state, setState] = useState(() => loadState(repos, clock()));
  // Writers read the latest state here, so two changes in one event both build on each other.
  const latest = useRef(state);
  // Alarm syncs run one after another, so the phone ends with the set of the last change.
  const syncing = useRef<Promise<void>>(Promise.resolve());
  const [proState, setProState] = useState(() => loadPro(repos, clock()));
  const proLatest = useRef(proState);
  const [price, setPrice] = useState<string | null>(null);
  const [note, setNote] = useState<ProNote | null>(null);
  const buying = useRef(false);
  // The dev route's billing and the saved state from before it (devPro).
  const [devBilling, setDevBilling] = useState<BillingService | null>(null);
  const beforeDev = useRef<ProState | null>(null);
  const play = devBilling ?? billing;

  const actions = useMemo((): Omit<Store, 'state' | 'pro' | ProAction> => {
    const commit = (patch: Partial<AppState>) => {
      latest.current = { ...latest.current, ...patch };
      setState(latest.current);
    };
    const logEvent = (kind: LogKind, text: string) => {
      if (!text) return;
      try {
        const now = clock();
        const log = repos.kv.get(EVENT_LOG_KEY, parseEventLog) ?? [];
        repos.kv.set(EVENT_LOG_KEY, appendEvent(log, { at: now, kind, text }), now, parseEventLog);
      } catch {
        // The log is a help, never a reason for a cook change to fail.
      }
    };
    /** Replace the phone's alarm set with what the cook needs now (or clear it when there is no cook). */
    const sync = () => {
      if (!alarms) return;
      syncing.current = syncing.current.then(async () => {
        const { cook, units } = latest.current;
        try {
          if (!cook) {
            await alarms.cancelAll();
            commit({ alarmSync: null });
            logEvent('alarms', 'all cancelled: no cook running');
          } else {
            const r = await syncAlarms(cook, clock(), alarms, units);
            commit({ alarmSync: r.exact ? 'ok' : 'inexact' });
            logEvent('alarms', `set ${r.scheduled}, ${r.exact ? 'exact' : 'inexact'}`);
          }
        } catch (e) {
          commit({ alarmSync: 'failed' });
          logEvent('error', `alarm sync failed: ${errorText(e)}`);
        }
      });
    };
    const saveCook = (cook: ActiveCook | null) => {
      const change = describeCookChange(latest.current.cook, cook);
      if (cook) repos.activeCook.save(cook, clock());
      else repos.activeCook.clear(clock());
      // Logged once saved: a save that throws changed nothing, so "cook started" is never logged for it.
      logEvent('cook', change);
      commit({ cook });
      sync();
    };
    const reloadHistory = () => {
      const records = repos.history.list();
      commit({ records, history: logsOf(records) });
    };
    return {
      setDraft(fn) {
        const draft = fn(latest.current.draft);
        // Replaces a draft that could not be loaded (the repository quarantines it first).
        repos.settings.setDraft(draft, clock());
        commit({ draft, draftLost: false });
      },
      setGear(gear) {
        repos.cookers.save(gear, clock());
        // Same answer a restart would give: saved gear ends the first run.
        commit({ gear, firstRun: repos.cookers.count() === 0 });
      },
      finishSetup(gear, units) {
        const now = clock();
        repos.cookers.save(gear, now);
        repos.settings.setUnits(units, now);
        commit({ gear, units, firstRun: false });
      },
      setUnits(units) {
        repos.settings.setUnits(units, clock());
        commit({ units });
        // Alert text follows the display units.
        if (latest.current.cook) sync();
      },
      setCook: saveCook,
      async drainAlerts(resync = false) {
        if (!alarms) return false;
        let read: QueuedAction[] = [];
        try {
          read = await alarms.peekActions();
        } catch (e) {
          // Nothing read, nothing lost: the phone keeps the taps for the next try.
          logEvent('error', `alert taps not read: ${errorText(e)}`);
        }
        // The cook as it is now, after the wait: another read may have applied some of these meanwhile.
        const cook = latest.current.cook;
        const fresh = unapplied(cook, read);
        for (const a of fresh) logEvent('tap', `${a.type} ${a.keys.join(',')} at ${new Date(a.at).toISOString()}`);
        const next = cook && fresh.length > 0 ? applyActions(cook, fresh) : cook;
        const changed = next !== cook;
        if (next && changed) {
          try {
            // The ids go into the same write as the change, so a tap read again is not applied again.
            const ids = fresh.map(a => a.id);
            saveCook(noteApplied(next, ids));
          } catch (e) {
            // Not saved, so not acknowledged: the phone keeps the taps and the next read applies them.
            logEvent('error', `alert taps not saved: ${errorText(e)}`);
            return false;
          }
        }
        // Only now may the phone forget what was read: applied and saved, or nothing to apply (Open, a step
        // already done, no cook running). A tap queued since the read is not in `read` and stays.
        if (read.length > 0) {
          try {
            await alarms.ackActions(read.map(a => a.id));
          } catch (e) {
            // Read again next time; the ids saved with the cook keep it from being applied twice.
            logEvent('error', `alert taps not cleared: ${errorText(e)}`);
          }
        }
        if (changed) return true;
        if (resync && cook) sync();
        else if (resync) {
          // No cook, yet the phone still holds step alarms or repeats (a cook the import could not bring
          // across, or data cleared under a running cook): they would ring for nothing. Test alarms stay.
          try {
            const held = await alarms.scheduled();
            if (held.nags.length > 0 || held.alarms.some(a => !a.test)) sync();
          } catch {
            // Not readable now; the next start looks again.
          }
        }
        return false;
      },
      addRecord(r) {
        repos.history.save(r, clock());
        reloadHistory();
      },
      updateRecord(r) {
        repos.history.update(r, clock());
        reloadHistory();
      },
      removeRecord(id) {
        repos.history.remove(id, clock());
        reloadHistory();
      },
      setFlags(flags) {
        repos.settings.setFlags(flags, clock());
        commit({ flags });
      },
      setRate(foodId, hrPerLb) {
        repos.rates.setRate(foodId, hrPerLb, clock());
        commit(repos.rates.load());
      },
      setTotalHours(foodId, hours) {
        repos.rates.setTotalHours(foodId, hours, clock());
        commit(repos.rates.load());
      },
      setRateLock(foodId, locked) {
        repos.rates.setLock(foodId, locked, clock());
        commit(repos.rates.load());
      },
      logEvent,
      debugData: () => repos.dump(clock()),
      restoreData(data) {
        if (latest.current.cook) return { ok: false, problem: 'cook running' };
        const result = restore(repos, data, clock(), 'replace');
        if (!result.ok) {
          if (result.problem === 'failed') logEvent('error', `restore failed: ${result.message}`);
          return result;
        }
        // No cook runs, so no alarms change. The plan draft stays as it was.
        const records = repos.history.list();
        commit({
          gear: repos.cookers.load(),
          firstRun: repos.cookers.count() === 0,
          units: repos.settings.units(),
          ...repos.rates.load(),
          records,
          history: logsOf(records),
          flags: repos.settings.flags(),
        });
        return result;
      },
      ui: {
        read: () => repos.settings.ui(),
        write(patch) {
          const old = repos.settings.ui();
          const next = { ...old, ...patch };
          if (JSON.stringify(next) !== JSON.stringify(old)) repos.settings.setUi(next, clock());
        },
        setReopenColors(on) {
          try {
            repos.settings.setReopenColors(on, clock());
          } catch (e) {
            // Only where the app lands after the restart is lost.
            logEvent('error', `reopen colors not saved: ${errorText(e)}`);
          }
        },
        takeReopenColors() {
          try {
            return repos.settings.takeReopenColors(clock());
          } catch (e) {
            // Not cleared, so not used: better no picker than one at every start.
            logEvent('error', `reopen colors not read: ${errorText(e)}`);
            return false;
          }
        },
      },
    };
  }, [repos, clock, alarms]);

  const proActions = useMemo((): Pick<Store, ProAction> & { recheck: () => Promise<void> } => {
    const write = (next: ProState, now: number) => {
      proLatest.current = next;
      setProState(next);
      try {
        repos.pro.save(next, now);
      } catch (e) {
        // Still on for this run; the next change or start tries the save again.
        actions.logEvent('error', `pro not saved: ${errorText(e)}`);
      }
    };
    const apply = (event: ProEvent) => {
      const now = clock();
      const next = reducePro(proLatest.current, event, now);
      if (next !== proLatest.current) write(next, now);
    };
    const owned = (): Promise<OwnedAnswer> => play.owned().catch(() => 'unknown' as const);
    const restoreNote: Record<OwnedAnswer, ProNote> = {
      owned: 'restored',
      pending: 'pending',
      none: 'restoreNone',
      unknown: 'offline',
    };
    return {
      async buyPro() {
        if (buying.current) return;
        buying.current = true;
        try {
          const result = await play.buy().catch(() => 'error' as const);
          if (result === 'purchased') {
            apply({ type: 'bought' });
            setNote('bought');
          } else if (result === 'pending') {
            apply({ type: 'pending' });
            setNote('pending');
          } else if (result === 'canceled') setNote(null);
          else setNote('offline');
        } finally {
          buying.current = false;
        }
      },
      async restorePro() {
        const answer = await owned();
        apply({ type: 'owned', answer });
        setNote(restoreNote[answer]);
      },
      async redeemPro() {
        try {
          await play.redeem();
        } catch (e) {
          actions.logEvent('error', `redeem page not opened: ${errorText(e)}`);
        }
      },
      clearProNote: () => setNote(null),
      devPro(next, b) {
        if (!__DEV__) return;
        if (next) {
          beforeDev.current ??= proLatest.current;
          write(next, clock());
        } else if (beforeDev.current) {
          write(beforeDev.current, clock());
          beforeDev.current = null;
        }
        setDevBilling(b);
        setNote(null);
      },
      /** A purchase changed outside a call (a redeemed code, a pending one finished): ask Play again. */
      async recheck() {
        apply({ type: 'owned', answer: await owned() });
      },
      async recheckPro() {
        const s = proLatest.current;
        if (!s.purchased && !s.pending) return;
        apply({ type: 'owned', answer: await owned() });
      },
    };
  }, [repos, clock, play, actions]);

  // Play's price, asked once per billing (on mount, and when the dev route swaps it).
  useEffect(() => {
    let live = true;
    play.price().then(
      p => live && setPrice(p),
      () => live && setPrice(null),
    );
    return () => {
      live = false;
    };
  }, [play]);
  useEffect(() => play.onChange(() => void proActions.recheck()), [play, proActions]);

  const pro = useMemo(
    (): ProView => ({ isPro: entitled(proState), state: proState, price, note }),
    [proState, price, note],
  );
  const store = useMemo((): Store => {
    const { recheck: _recheck, ...exposed } = proActions;
    return { state, pro, ...actions, ...exposed };
  }, [state, pro, actions, proActions]);
  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const s = useContext(Ctx);
  if (!s) throw new Error('useStore outside StoreProvider');
  return s;
}
