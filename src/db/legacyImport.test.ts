import { buildPlan } from '../../engine/plan';
import { newCook, type ActiveCook } from '../lib/cook';
import { saturday } from '../lib/fixtures/saturday';
import type { Units } from '../lib/format';
import { defaultOven } from '../lib/gear';
import { rules } from '../lib/rules';
import type { LegacyStore } from '../platform/types';
import type { Db } from './db';
import {
  legacyCook,
  legacyDraft,
  legacyGear,
  legacyHistoryJson,
  legacyPrefs,
  legacyRecords,
} from './fixtures/legacy020';
import {
  importLegacy,
  importNotice,
  importReport,
  markNoticeSeen,
  NOTICE_BODY,
  type ImportReport,
} from './legacyImport';
import { openMigrated } from './migrate';
import { migrations } from './migrations';
import { repos, type Repos } from './repos';
import { testDb } from './testDb';

// The Saturday fixture serves Nov 14, 2026 22:00 UTC. "Now" is the morning of the cook: it is still running.
const NOW = Date.UTC(2026, 10, 14, 12, 0);
const STARTED = NOW - 3_600_000;
const F: Units = { temp: 'F', weight: 'lb' };
const C: Units = { temp: 'C', weight: 'kg' };

let db: Db;
let r: Repos;
beforeEach(() => {
  db = testDb();
  expect(openMigrated(db, migrations).ok).toBe(true);
  r = repos(db);
});

/** A fake of the phone's old files that records what was retired. */
function fakeLegacy(prefs: Record<string, string>, history: string | null) {
  const calls: string[] = [];
  const store: LegacyStore = {
    readCapacitorPrefs: () => prefs,
    readHistoryFile: () => history,
    retireCapacitorPrefs: () => (calls.push('prefs'), true),
    retireHistoryFile: () => void calls.push('history'),
  };
  return { store, calls };
}
const full = () => fakeLegacy(legacyPrefs(STARTED), legacyHistoryJson());
const withPref = (key: string, value: string | undefined) => {
  const prefs = legacyPrefs(STARTED);
  if (value === undefined) delete prefs[key];
  else prefs[key] = value;
  return fakeLegacy(prefs, legacyHistoryJson());
};

describe('a full 0.2.0 install', () => {
  test('everything comes along, the old files are retired, and the notice says so', () => {
    const legacy = full();
    const report = importLegacy(db, legacy.store, NOW);
    expect(report).toEqual({
      status: 'done',
      at: NOW,
      cookers: 3,
      rates: 2,
      cooks: 2,
      plan: true,
      runningCook: true,
      lost: [],
      ovenRaised: false,
      noticeSeen: false,
    });
    expect(r.cookers.load()).toEqual(legacyGear);
    expect(r.settings.units()).toEqual({ temp: 'F', weight: 'lb' });
    expect(r.settings.draft()).toEqual(legacyDraft);
    expect(r.rates.load()).toEqual({
      rates: { brisket: 0.75 },
      totalHours: { ribs: 5.5 },
      rateLocks: { brisket: true },
    });
    expect(r.settings.flags()).toEqual({ rateHintShown: true });
    // 0.2.0's saved update check is not brought over (T-119).
    expect(db.get('SELECT value FROM kv WHERE key = ?', ['update'])).toBeFalsy();
    // A cook from before Undo (T-063) loads with nothing to take back.
    expect(r.activeCook.load()).toEqual({ ...legacyCook(STARTED), ringAgain: {}, undo: null, warningsSeen: [] });
    expect(r.history.list()).toEqual(legacyRecords);
    // The record from before lateness was kept still has none; the discarded item is not learned from.
    expect(r.history.list()[0]).not.toHaveProperty('lateMin');
    expect(r.history.logs().map(l => l.foodId)).toEqual(['brisket', 'brisket']);
    expect(r.quarantined()).toEqual([]);
    expect(legacy.calls).toEqual(['prefs', 'history']);
    expect(importNotice(report, F)).toEqual({
      title: 'Pit Planner has a new look',
      body: 'Your smokers, cook rates, plan and history came over.',
    });
  });

  test('it runs once: a second start changes nothing and retires nothing', () => {
    const first = importLegacy(db, full().store, NOW);
    r.settings.setUnits({ temp: 'C', weight: 'kg' }, NOW + 1);
    const again = full();
    expect(importLegacy(db, again.store, NOW + 5000)).toEqual(first);
    expect(again.calls).toEqual([]);
    expect(r.settings.units()).toEqual({ temp: 'C', weight: 'kg' });
    expect(r.history.list()).toHaveLength(2);
  });

  test('a cook whose serve time has passed is over: not imported, not reported as lost', () => {
    const report = importLegacy(db, full().store, Date.UTC(2026, 10, 15, 12, 0));
    expect(report).toMatchObject({ status: 'done', runningCook: false, lost: [] });
    expect(r.activeCook.load()).toBeNull();
  });
});

// T-077 (parity T18): a 0.2.0 oven hold below the 140F safety floor is raised to it, and the notice says so.
describe('an oven hold below 140F', () => {
  const withOven = (lowestTempF: number) =>
    withPref('gear', JSON.stringify({ ...legacyGear, oven: { ...legacyGear.oven, lowestTempF } }));

  test('130F imports as 140F, nothing is lost, and the notice adds one line', () => {
    const legacy = withOven(130);
    const report = importLegacy(db, legacy.store, NOW);
    expect(report).toMatchObject({ status: 'done', cookers: 3, lost: [], ovenRaised: true });
    expect(r.cookers.load().oven).toEqual({ ...legacyGear.oven, lowestTempF: 140 });
    const row = db.get<{ profile: string }>("SELECT profile FROM cookers WHERE kind = 'oven'");
    expect(JSON.parse(row!.profile).lowestTempF).toBe(140);
    expect(r.quarantined()).toEqual([]);
    expect(legacy.calls).toEqual(['prefs', 'history']);
    expect(importNotice(report, F)).toEqual({
      title: 'Pit Planner has a new look',
      body: 'Your smokers, cook rates, plan and history came over.\nOven hold raised to 140F, the safe minimum.',
    });
    // The temp is shown in the user's units.
    expect(importNotice(report, C)?.body).toBe(
      'Your smokers, cook rates, plan and history came over.\nOven hold raised to 60C, the safe minimum.',
    );
    // Saved with the report, so the notice still has the line on the next start.
    expect(importReport(db)?.ovenRaised).toBe(true);
  });

  test('the line also follows a partial notice', () => {
    const prefs = legacyPrefs(STARTED);
    prefs.gear = JSON.stringify({ ...legacyGear, oven: { ...legacyGear.oven, lowestTempF: 120 } });
    prefs.draft = 'not json';
    const report = importLegacy(db, fakeLegacy(prefs, legacyHistoryJson()).store, NOW);
    expect(report).toMatchObject({ status: 'partial', ovenRaised: true });
    expect(importNotice(report, F)?.body).toBe(`${NOTICE_BODY.partial}\nOven hold raised to 140F, the safe minimum.`);
  });

  test.each([140, 150])('%sF imports as it is, with no line in the notice', lowestTempF => {
    const report = importLegacy(db, withOven(lowestTempF).store, NOW);
    expect(report).toMatchObject({ status: 'done', ovenRaised: false });
    expect(r.cookers.load().oven?.lowestTempF).toBe(lowestTempF);
    expect(importNotice(report, F)?.body).toBe(NOTICE_BODY.done);
    expect(importNotice(report, C)?.body).toBe(NOTICE_BODY.done);
  });

  // A running 0.2.0 cook keeps its own copy of the cookers: that copy is raised too, and its plan re-derived.
  const runningCook = (lowestTempF: number) => {
    const input = { ...saturday, cookers: { ...saturday.cookers, oven: { ...defaultOven(), lowestTempF } } };
    const { ringAgain: _r, undo: _u, warningsSeen: _w, ...cook } = newCook(input, buildPlan(rules, input), STARTED);
    return cook;
  };
  const storedCook = () => {
    const row = db.get<{ data: string }>('SELECT data FROM active_cook WHERE id = 1');
    return JSON.parse(row!.data) as ActiveCook;
  };
  const ovenStep = (cook: ActiveCook) => cook.plan.events.filter(e => e.kind === 'ovenOn').map(e => e.label);

  test('a running cook with its oven at 120F comes over at 140F, its oven step says 140F, one line in the notice', () => {
    expect(ovenStep(runningCook(120) as ActiveCook)).toEqual(['Oven to 120F for holding.']);
    const report = importLegacy(db, withPref('activeCook', JSON.stringify(runningCook(120))).store, NOW);
    expect(report).toMatchObject({ status: 'done', runningCook: true, ovenRaised: true });
    // Raised in what the import wrote, not only when read back.
    const saved = storedCook();
    expect(saved.input.cookers.oven?.lowestTempF).toBe(140);
    expect(ovenStep(saved)).toEqual(['Oven to 140F for holding.']);
    expect(JSON.stringify(saved.plan)).not.toMatch(/120F/);
    expect(r.activeCook.load()?.input.cookers.oven?.lowestTempF).toBe(140);
    expect(importNotice(report, F)?.body).toBe(`${NOTICE_BODY.done}\nOven hold raised to 140F, the safe minimum.`);
  });

  test("Gear's oven and the running cook's copy both raised: the notice has the line once", () => {
    const prefs = legacyPrefs(STARTED);
    prefs.gear = JSON.stringify({ ...legacyGear, oven: { ...legacyGear.oven, lowestTempF: 120 } });
    prefs.activeCook = JSON.stringify(runningCook(120));
    const report = importLegacy(db, fakeLegacy(prefs, legacyHistoryJson()).store, NOW);
    expect(report).toMatchObject({ status: 'done', ovenRaised: true });
    expect(importNotice(report, F)?.body.match(/Oven hold raised/g)).toHaveLength(1);
  });

  test('a running cook with its oven at 150F comes over as it is, with no line in the notice', () => {
    const cook = runningCook(150);
    const report = importLegacy(db, withPref('activeCook', JSON.stringify(cook)).store, NOW);
    expect(report).toMatchObject({ status: 'done', runningCook: true, ovenRaised: false });
    expect(storedCook().input).toEqual(cook.input);
    expect(storedCook().plan).toEqual(cook.plan);
    expect(importNotice(report, F)?.body).toBe(NOTICE_BODY.done);
  });

  test('a report saved before T-077 reads as not raised', () => {
    const { ovenRaised: _, ...older } = importLegacy(db, full().store, NOW);
    r.kv.set('legacy_import', older, NOW);
    expect(importReport(db)?.ovenRaised).toBe(false);
  });
});

describe('no 0.2.0 data', () => {
  test('a new install: nothing imported, no notice, nothing retired, and it does not look again', () => {
    const legacy = fakeLegacy({}, null);
    const report = importLegacy(db, legacy.store, NOW);
    expect(report).toMatchObject({ status: 'none', cookers: 0, lost: [] });
    expect(importNotice(report, F)).toBeNull();
    expect(legacy.calls).toEqual([]);
    expect(r.cookers.count()).toBe(0);
    expect(importReport(db)).toEqual(report);
  });
});

describe('partial import', () => {
  test('a corrupt gear entry: the rest comes along, the notice says to check Gear, the old files stay', () => {
    const legacy = withPref('gear', '{"smoker":{"id":"pb820","name":');
    const report = importLegacy(db, legacy.store, NOW);
    expect(report).toMatchObject({ status: 'partial', cookers: 0, rates: 2, cooks: 2, plan: true, lost: ['cookers'] });
    expect(r.cookers.count()).toBe(0);
    expect(r.history.list()).toHaveLength(2);
    expect(importNotice(report, F)).toEqual({
      title: 'Pit Planner has a new look',
      body: "Some of your old settings couldn't be read. Check Gear before your next cook.",
    });
    expect(legacy.calls).toEqual([]);
    expect(r.quarantined()).toEqual([
      { key: `quarantine:legacy:gear:${NOW}`, origin: 'legacy:gear', at: NOW, raw: '{"smoker":{"id":"pb820","name":' },
    ]);
  });

  test('one unreadable cooker does not cost the others', () => {
    const gear = { ...legacyGear, oven: { id: 'oven', lowestTempF: 'hot', holdIn: 'ask' } };
    const report = importLegacy(db, withPref('gear', JSON.stringify(gear)).store, NOW);
    expect(report).toMatchObject({ status: 'partial', cookers: 2, lost: ['cookers'] });
    expect(r.cookers.load()).toEqual({ smoker: legacyGear.smoker, griddle: legacyGear.griddle });
    expect(r.quarantined().map(q => q.origin)).toEqual(['legacy:gear']);
  });

  test.each([
    ['draft', 'not json', 'plan'],
    ['settings', '{"temp":"K"}', 'units'],
    ['activeCook', '{"plan":5}', 'running cook'],
    ['rates', '[1]', 'rates'],
  ] as const)('an unreadable %s is recorded as lost and gives the partial notice', (key, value, part) => {
    const report = importLegacy(db, withPref(key, value).store, NOW);
    expect(report).toMatchObject({ status: 'partial', lost: [part] });
    expect(importNotice(report, F)?.body).toBe(NOTICE_BODY.partial);
    expect(r.quarantined().map(q => q.origin)).toContain(`legacy:${key}`);
  });

  test('a rate of the wrong type costs only itself', () => {
    const report = importLegacy(db, withPref('rates', '{"brisket":0.75,"ribs":"fast"}').store, NOW);
    expect(report).toMatchObject({ status: 'partial', rates: 2, lost: ['rates'] });
    expect(r.rates.load().rates).toEqual({ brisket: 0.75 });
  });

  test('history: readable cooks come along, the others are lost, the file is quarantined whole', () => {
    const records = [...legacyRecords, { id: 'cook-3', date: 'yesterday', items: [] }];
    const legacy = fakeLegacy(legacyPrefs(STARTED), JSON.stringify(records));
    const report = importLegacy(db, legacy.store, NOW);
    expect(report).toMatchObject({ status: 'partial', cooks: 2, lost: ['past cooks'] });
    expect(importNotice(report, F)?.body).toBe(NOTICE_BODY.partial);
    expect(r.quarantined().map(q => q.origin)).toEqual(['legacy:history.json']);
  });

  test('a cook exactly as the 0.2.0 app wrote it (read from an emulator install) comes along', () => {
    // 0.2.0 saved `lateMin: null` for a cook ended early and used the save time as the id.
    const record = {
      id: '1794577672929',
      date: 1794693600000,
      notes: '',
      pitTempF: 225,
      lateMin: null,
      items: [
        {
          name: 'Brisket',
          plannedMin: 540,
          actualMin: 542,
          log: {
            foodId: 'brisket',
            methodId: 'smoked',
            smokerId: 'pitboss-820',
            quantity: 12,
            pitTempF: 225,
            minutesOnHeat: 542,
            options: { wrap: 'paper' },
            discarded: true,
          },
        },
      ],
    };
    const report = importLegacy(db, fakeLegacy({}, JSON.stringify([record], null, 1)).store, NOW);
    expect(report).toMatchObject({ status: 'done', cooks: 1, lost: [] });
    expect(r.history.list()).toEqual([record]);
    expect(r.quarantined()).toEqual([]);
  });

  test('a history file that is not JSON: no cooks, partial', () => {
    const report = importLegacy(db, fakeLegacy(legacyPrefs(STARTED), '[{"id":').store, NOW);
    expect(report).toMatchObject({ status: 'partial', cooks: 0, lost: ['past cooks'] });
    expect(importNotice(report, F)?.body).toBe(NOTICE_BODY.partial);
  });

  test('unreadable flags are quarantined but not worth a notice; an unreadable update check is ignored', () => {
    const prefs = { ...legacyPrefs(STARTED), flags: '[', update: '"soon"' };
    const legacy = fakeLegacy(prefs, legacyHistoryJson());
    const report = importLegacy(db, legacy.store, NOW);
    expect(report).toMatchObject({ status: 'done', lost: [] });
    expect(
      r
        .quarantined()
        .map(q => q.origin)
        .sort(),
    ).toEqual(['legacy:flags']);
    expect(legacy.calls).toEqual(['prefs', 'history']);
  });

  // T-119 (Jason, 2026-11-30): the app has no update check, so 0.2.0's saved one is left behind: not imported,
  // not quarantined, not in the notice, whatever it holds.
  test.each([
    [
      'a Pit Planner release link',
      'https://github.com/MechEng70/pitplanner/releases/download/v0.2.0/pitplanner-0.2.0.apk',
    ],
    ['any other link', 'https://evil.example/pitplanner.apk'],
  ])("0.2.0's saved update check (%s) is ignored with no error", (_, url) => {
    const saved = JSON.stringify({ checkedAt: STARTED, latest: 'v0.2.0', url });
    const report = importLegacy(db, withPref('update', saved).store, NOW);
    expect(report).toMatchObject({ status: 'done', lost: [] });
    expect(db.get('SELECT value FROM kv WHERE key = ?', ['update'])).toBeFalsy();
    expect(r.quarantined()).toEqual([]);
  });
});

describe('fresh start', () => {
  test('data was there but none of it readable: the app starts fresh and says so; the old files stay', () => {
    const prefs = Object.fromEntries(Object.keys(legacyPrefs(STARTED)).map(k => [k, '{broken']));
    const legacy = fakeLegacy(prefs, 'not a history file');
    const report = importLegacy(db, legacy.store, NOW);
    expect(report).toMatchObject({ status: 'fresh', cookers: 0, rates: 0, cooks: 0, plan: false, runningCook: false });
    expect(report.lost).toEqual(['cookers', 'units', 'plan', 'rates', 'running cook', 'past cooks']);
    expect(importNotice(report, F)).toEqual({
      title: 'Pit Planner has a new look',
      body: "Your old data couldn't be brought over. Set up your smoker in Gear to start.",
    });
    expect(legacy.calls).toEqual([]);
    expect(r.cookers.count()).toBe(0);
    // Every unreadable value is kept for Export my data, but the update check's, which is not read (T-119).
    expect(r.quarantined()).toHaveLength(Object.keys(prefs).length);
    expect(r.quarantined().map(q => q.origin)).not.toContain('legacy:update');
  });

  test('the old files cannot even be read: fresh, nothing saved, so the next start tries again', () => {
    const store: LegacyStore = {
      readCapacitorPrefs: () => {
        throw new Error('native module missing');
      },
      readHistoryFile: () => null,
      retireCapacitorPrefs: () => false,
      retireHistoryFile: () => {},
    };
    expect(importLegacy(db, store, NOW)).toMatchObject({ status: 'fresh' });
    expect(importReport(db)).toBeNull();
    expect(importLegacy(db, full().store, NOW + 1)).toMatchObject({ status: 'done' });
  });

  test('a write that fails imports nothing at all (one transaction) and leaves the old files', () => {
    const legacy = full();
    const run = db.run.bind(db);
    db.run = ((sql: string, params?: never) => {
      if (sql.includes('INTO cook_history_items')) throw new Error('disk full');
      return run(sql, params);
    }) as typeof db.run;
    expect(importLegacy(db, legacy.store, NOW)).toMatchObject({ status: 'fresh', cookers: 0 });
    db.run = run;
    expect(r.cookers.count()).toBe(0);
    expect(r.rates.load().rates).toEqual({});
    expect(importReport(db)).toBeNull();
    expect(legacy.calls).toEqual([]);
  });
});

describe('the notice shows once', () => {
  test('closing it is remembered', () => {
    const report = importLegacy(db, withPref('draft', 'x').store, NOW);
    expect(importNotice(report, F)).not.toBeNull();
    markNoticeSeen(db, NOW + 1);
    const later = importLegacy(db, full().store, NOW + 2);
    expect(later.noticeSeen).toBe(true);
    expect(importNotice(later, F)).toBeNull();
  });

  test('retiring that fails does not undo the import or run it again', () => {
    const store: LegacyStore = {
      ...full().store,
      retireCapacitorPrefs: () => {
        throw new Error('prefs locked');
      },
    };
    const report: ImportReport = importLegacy(db, store, NOW);
    expect(report.status).toBe('done');
    expect(r.history.list()).toHaveLength(2);
    expect(importLegacy(db, full().store, NOW + 1)).toEqual(report);
  });
});
