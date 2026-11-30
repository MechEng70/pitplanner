// Run with: node --test engine/   (Node 22.18+ runs .ts files directly)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  buildPlan,
  derive,
  NO_GRIDDLE_PICK_METHOD,
  rateHintFor,
  SMOKER_TOO_COOL_PICK_METHOD,
  tempFactor,
  type Rules,
} from './plan.ts';
import { shiftRemaining, markStepDone, pitOutage, smokerOverlaps } from './live.ts';
import { smokerReachF } from './rules.ts';
import { localizeText, showTemp } from './units.ts';
import type { Plan, PlanInput, SmokerProfile } from './types.ts';

const rules = JSON.parse(readFileSync(new URL('../data/foods.json', import.meta.url), 'utf8'));
const MIN = 60_000;
// Saturday Nov 14, 2026, 5:00 PM Eastern (UTC-5) = 22:00 UTC
const SERVE = Date.UTC(2026, 10, 14, 22, 0);
const local = (h: number, m: number) => Date.UTC(2026, 10, 14, h + 5, m); // Eastern wall clock on Nov 14

const pitBoss: SmokerProfile = {
  id: 'pb820',
  name: 'Pit Boss 820',
  type: 'pellet',
  tempStepF: 5,
  minTempF: 180,
  maxTempF: 500,
  hopperLb: 21,
  mainGrateSqIn: 593,
  upperRackSqIn: 256,
  pelletLbPerHrLow: 1.5,
  pelletLbPerHrHigh: 3,
  preheatMin: 20,
};

function saturday(over: Partial<PlanInput> = {}): PlanInput {
  return {
    mode: 'readyBy',
    at: SERVE,
    pitTempF: 225,
    cookers: {
      smoker: pitBoss,
      griddle: { id: 'bs', name: 'Blackstone', sizeIn: 36, burners: 4, hasDome: true, preheatMin: 15 },
      oven: { id: 'oven', lowestTempF: 170, holdIn: 'oven' },
    },
    rateOverrides: { brisket: 0.75 },
    items: [
      { id: 'b', foodId: 'brisket', methodId: 'smoked', quantity: 12, options: { wrap: 'paper' }, restMin: 60 },
      { id: 'w', foodId: 'wings', methodId: 'smokeCrisp', quantity: 2 },
      { id: 'c', foodId: 'breasts', methodId: 'griddle', quantity: 4, options: { thickness: 'pounded' } },
    ],
    ...over,
  };
}
function ev(plan: Plan, kind: string, itemId?: string, phaseId?: string) {
  const e = plan.events.find(
    x => x.kind === kind && (!itemId || x.itemId === itemId) && (!phaseId || x.phaseId === phaseId),
  );
  assert.ok(e, `no ${kind} event for ${itemId ?? 'any item'} ${phaseId ?? ''}`);
  return e;
}

test('temp factor: 15% faster per 25F, 1.0 at 225F', () => {
  assert.equal(tempFactor(rules, 225), 1);
  assert.ok(Math.abs(tempFactor(rules, 250) - 0.85) < 1e-9);
  assert.ok(Math.abs(tempFactor(rules, 275) - 0.7225) < 1e-9);
});

test('Saturday plan matches the mockups', () => {
  const p = buildPlan(rules, saturday());
  assert.equal(p.fireAt, local(6, 20));
  assert.equal(ev(p, 'phase', 'b', 'smoke').at, local(6, 40));
  assert.equal(ev(p, 'pull', 'b').at, local(15, 40));
  assert.equal(ev(p, 'phase', 'w', 'smoke').at, local(15, 15));
  assert.equal(ev(p, 'phase', 'w', 'ramp').at, local(16, 5));
  assert.equal(ev(p, 'pull', 'w').at, local(16, 55));
  assert.equal(ev(p, 'phase', 'c', 'cook').at, local(16, 40));
  assert.equal(p.griddleOnAt, local(16, 25));
  assert.ok(!p.warnings.some(w => w.code === 'PIT_CONFLICT'));
  assert.ok(p.pelletsLb > 15 && p.pelletsLb < 21, `pellets ${p.pelletsLb}`);
  assert.ok(!p.events.some(e => e.kind === 'refill'));
  assert.ok(!p.warnings.some(w => w.code === 'PELLETS_OVER_HOPPER'));
});

// T-081 (Jason, 2026-11-16): the target range is the first sentence (the Next up title); the 165F minimum
// and the hold go on the line under it.
test('wings pull step: the range first, then the safe minimum and the hold, for every wings method', () => {
  const wings = rules.foods.find((f: { id: string }) => f.id === 'wings');
  const ids = wings.methods.map((m: { id: string }) => m.id);
  assert.deepEqual(ids, ['smokeCrisp', 'hot', 'griddle']);
  for (const methodId of ids) {
    const p = buildPlan(rules, saturday({ items: [{ id: 'w', foodId: 'wings', methodId, quantity: 2 }] }));
    assert.equal(
      ev(p, 'pull', 'w').label,
      'Pull wings at 175-185F. 165F is the safe minimum. Hold uncovered, sauce right before serving.',
      methodId,
    );
  }
});

test('a cook that burns more than the hopper holds: refill alert plus an info warning', () => {
  const p = buildPlan(rules, saturday({ rateOverrides: {} })); // 15 hr brisket at the published rate
  assert.ok(p.pelletsLb > 21, `pellets ${p.pelletsLb}`);
  const refill = p.events.find(e => e.kind === 'refill')!;
  assert.equal(refill.label, 'Top off the hopper. It runs low in about 30 min.');
  const w = p.warnings.find(x => x.code === 'PELLETS_OVER_HOPPER')!;
  assert.equal(w.level, 'info');
  assert.match(w.message, /about \d+ lb of pellets, more than the 21 lb hopper/);
});

test('no-wrap brisket has no wrap check and takes 15% longer', () => {
  const paper = buildPlan(rules, saturday());
  const none = buildPlan(
    rules,
    saturday({
      items: [{ id: 'b', foodId: 'brisket', methodId: 'smoked', quantity: 12, options: { wrap: 'none' }, restMin: 60 }],
    }),
  );
  assert.equal(none.items[0].phases.length, 1);
  const len = (p: Plan) => p.items[0].phases.reduce((a, x) => a + x.minutes, 0);
  assert.ok(Math.abs(len(none) / len(paper) - 1.15) < 1e-9);
});

test('clear-pit rule moves a smoked item that would overlap the 400F crisp', () => {
  const input = saturday({
    items: [
      { id: 'c', foodId: 'breasts', methodId: 'smoker', quantity: 4, options: { thickness: 'pounded' } },
      { id: 'w', foodId: 'wings', methodId: 'smokeCrisp', quantity: 2 },
    ],
  });
  const p = buildPlan(rules, input);
  const breasts = p.items.find(i => i.input.id === 'c')!;
  const ramp = ev(p, 'phase', 'w', 'ramp').at;
  assert.ok(Math.max(...breasts.phases.map(x => x.end)) <= ramp);
  assert.ok(breasts.extraHoldMin > 0);
  assert.ok(p.warnings.some(w => w.code === 'HOLD_TOO_LONG' && w.level === 'warn'));
  const off = buildPlan(rules, { ...input, clearPitBeforeHighHeat: false });
  assert.ok(off.warnings.some(w => w.code === 'PIT_CONFLICT'));
});

test('start-at mode puts the first action at the chosen time', () => {
  const p = buildPlan(rules, saturday({ mode: 'startAt', at: local(7, 0) }));
  assert.equal(p.events[0].at <= local(7, 0), true);
  assert.equal(p.fireAt, local(7, 0));
  assert.equal(p.serveAt, SERVE + 40 * MIN);
});

test('Celsius display shows set points in 2C increments', () => {
  assert.equal(showTemp(225, 'C', true), '108C');
  assert.equal(showTemp(165, 'C'), '74C');
});

test('running 30 min late with serve kept: steps move, serve stays, brisket rest shrinks', () => {
  const p = buildPlan(rules, saturday());
  const now = local(10, 0);
  const s = shiftRemaining(rules, saturday(), p, now, 30, true);
  assert.equal(s.serveAt, SERVE);
  assert.equal(ev(s, 'pull', 'b').at, local(16, 10));
  assert.ok(s.warnings.some(w => w.code === 'REST_REDUCED' && w.itemIds?.includes('b')));
  const s2 = shiftRemaining(rules, saturday(), p, now, 45, true);
  assert.ok(s2.warnings.some(w => w.code === 'REST_SHORT' && w.itemIds?.includes('b')));
  const moved = shiftRemaining(rules, saturday(), p, now, 30, false);
  assert.equal(moved.serveAt, SERVE + 30 * MIN);
});

// Until T-076 this was "shifts only the brisket" with Move serve: the wings stayed and their hold grew.
test('wrapping 15 min late, Keep serve: only the brisket moves', () => {
  const p = buildPlan(rules, saturday());
  const wrap = ev(p, 'phase', 'b', 'wrap').at;
  const r = markStepDone(rules, saturday(), p, 'b', 'wrap', wrap + 15 * MIN, true);
  assert.equal(r.deltaMin, 15);
  assert.equal(r.plan.serveAt, SERVE);
  assert.equal(ev(r.plan, 'pull', 'b').at, ev(p, 'pull', 'b').at + 15 * MIN);
  assert.equal(ev(r.plan, 'phase', 'w', 'smoke').at, ev(p, 'phase', 'w', 'smoke').at);
});

test('wrapping 15 min late, Move serve: serve and the other foods move 15 min with the brisket (T-076)', () => {
  const p = buildPlan(rules, saturday());
  const wrap = ev(p, 'phase', 'b', 'wrap').at;
  const r = markStepDone(rules, saturday(), p, 'b', 'wrap', wrap + 15 * MIN, false);
  assert.equal(r.deltaMin, 15);
  assert.equal(r.plan.serveAt, SERVE + 15 * MIN);
  assert.equal(ev(r.plan, 'pull', 'b').at, ev(p, 'pull', 'b').at + 15 * MIN);
  assert.equal(ev(r.plan, 'phase', 'w', 'smoke').at, ev(p, 'phase', 'w', 'smoke').at + 15 * MIN);
  assert.equal(ev(r.plan, 'phase', 'c', 'cook').at, ev(p, 'phase', 'c', 'cook').at + 15 * MIN);
});

// Until T-076 the griddle breasts stayed put while serve moved, so their hold grew by the outage.
test('pit outage adds downtime plus recovery to smoker items; with serve moved the griddle food follows', () => {
  const p = buildPlan(rules, saturday());
  const o = pitOutage(rules, saturday(), p, local(9, 0), local(9, 20), 10, false);
  assert.equal(ev(o, 'pull', 'b').at, ev(p, 'pull', 'b').at + 30 * MIN);
  assert.equal(o.serveAt, SERVE + 30 * MIN);
  assert.equal(ev(o, 'pull', 'c').at, ev(p, 'pull', 'c').at + 30 * MIN);
});

test('overnight cook across the DST change keeps exact durations', () => {
  // Sunday Nov 1, 2026: US clocks fall back at 2:00 AM. Serve at noon Eastern (UTC-5) = 17:00 UTC.
  const serve = Date.UTC(2026, 10, 1, 17, 0);
  const p = buildPlan(
    rules,
    saturday({
      at: serve,
      items: [{ id: 'b', foodId: 'brisket', methodId: 'smoked', quantity: 16, options: { wrap: 'paper' } }],
    }),
  );
  const b = p.items[0];
  const onHeat = (b.finish - b.phases[0].start) / MIN;
  assert.equal(Math.round(onHeat), 0.75 * 16 * 60);
});

test('learned rate blends with the default when no rate is saved', () => {
  const log = (min: number) => ({
    foodId: 'brisket',
    methodId: 'smoked',
    smokerId: 'pb820',
    quantity: 12,
    pitTempF: 225,
    minutesOnHeat: min,
    options: { wrap: 'paper' },
  });
  const p = buildPlan(
    rules,
    saturday({
      rateOverrides: {},
      history: [log(540), log(540)],
      items: [{ id: 'b', foodId: 'brisket', methodId: 'smoked', quantity: 12 }],
    }),
  );
  const expected = (3 * 1.25 + 0.75 + 0.75) / 5;
  assert.ok(Math.abs(p.items[0].rateInfo!.hrPerLbAt225 - expected) < 1e-9);
  assert.equal(p.items[0].rateInfo!.source, 'learned');
});

const brisketOnly = (it: Partial<import('./types.ts').ItemInput>, over: Partial<PlanInput> = {}) =>
  saturday({
    items: [
      { id: 'b', foodId: 'brisket', methodId: 'smoked', quantity: 12, options: { wrap: 'paper' }, restMin: 60, ...it },
    ],
    ...over,
  });
const heatMin = (p: Plan) => p.items[0].phases.reduce((a, x) => a + x.minutes, 0);

test('a 12 lb brisket at 0.75 hr/lb plans 9 hr: on 6:40 AM, fire 6:20 AM for a 5:00 PM serve', () => {
  const p = buildPlan(rules, brisketOnly({}));
  assert.equal(Math.round(heatMin(p)), 9 * 60);
  assert.equal(p.items[0].phases[0].start, local(6, 40));
  assert.equal(p.fireAt, local(6, 20));
});

test('total hours are used exactly and ignore pit temp and wrap', () => {
  for (const pitTempF of [225, 275])
    for (const wrap of ['paper', 'none']) {
      const p = buildPlan(
        rules,
        brisketOnly({ timingModel: 'totalHours', totalHours: 9, totalHoursAtF: 225, options: { wrap } }, { pitTempF }),
      );
      assert.ok(Math.abs(heatMin(p) - 540) < 1e-9, `${pitTempF} ${wrap}`);
      assert.equal(p.items[0].rateInfo!.model, 'totalHours');
      assert.equal(
        p.warnings.some(w => w.code === 'TOTAL_HOURS_FIXED'),
        pitTempF !== 225,
      );
    }
  // Any food: ribs keep their phase shares (3-2-1) inside the total.
  const r = buildPlan(
    rules,
    saturday({
      items: [{ id: 'r', foodId: 'stlribs', methodId: '321', quantity: 2, timingModel: 'totalHours', totalHours: 5 }],
    }),
  );
  assert.deepEqual(
    r.items[0].phases.map(x => Math.round(x.minutes)),
    [150, 100, 50],
  );
});

test('a per-item rate beats the saved rate', () => {
  const p = buildPlan(rules, brisketOnly({ hrPerLb: 0.6 }));
  assert.equal(p.items[0].rateInfo!.hrPerLbAt225, 0.6);
  assert.equal(p.items[0].rateInfo!.source, 'item');
  assert.equal(Math.round(heatMin(p)), Math.round(0.6 * 12 * 60));
});

test('a saved rate is used as-is until 3 logged cooks, then blends with them unless locked', () => {
  const log = {
    foodId: 'brisket',
    methodId: 'smoked',
    smokerId: 'pb820',
    quantity: 12,
    pitTempF: 225,
    minutesOnHeat: 12 * 60,
    options: { wrap: 'paper' },
  };
  const two = buildPlan(rules, brisketOnly({}, { history: [log, log] })).items[0].rateInfo!;
  assert.deepEqual([two.hrPerLbAt225, two.source], [0.75, 'override']);
  const three = buildPlan(rules, brisketOnly({}, { history: [log, log, log] })).items[0].rateInfo!;
  assert.equal(three.source, 'blended');
  assert.ok(Math.abs(three.hrPerLbAt225 - (3 * 0.75 + 3 * 1) / 6) < 1e-9);
  const locked = buildPlan(rules, brisketOnly({}, { history: [log, log, log], rateLocks: { brisket: true } })).items[0]
    .rateInfo!;
  assert.deepEqual([locked.hrPerLbAt225, locked.source], [0.75, 'override']);
});

test('size-adjusted works with no history and matches hr/lb at the reference weight', () => {
  const p = buildPlan(rules, brisketOnly({ timingModel: 'sizeAdjusted' }, { history: [] }));
  assert.equal(p.items[0].rateInfo!.model, 'sizeAdjusted');
  assert.ok(Math.abs(heatMin(p) - 0.75 * 12 * 60) < 1e-9);
  const big = buildPlan(rules, brisketOnly({ timingModel: 'sizeAdjusted', quantity: 16 }, { history: [] }));
  assert.ok(Math.abs(heatMin(big) - 0.75 * 12 * Math.pow(16 / 12, 0.67) * 60) < 1e-9);
});

test('brisket-style tri-tip is by weight with a 3.5 hr floor', () => {
  const mk = (quantity: number) =>
    buildPlan(
      rules,
      saturday({ rateOverrides: {}, items: [{ id: 't', foodId: 'tritip', methodId: 'brisketStyle', quantity }] }),
    );
  assert.ok(Math.abs(heatMin(mk(1)) - 210) < 1e-9);
  assert.ok(Math.abs(heatMin(mk(3)) - 1.67 * 3 * 60) < 1e-9);
});

test('size-adjusted model: a 16 lb brisket takes less time per pound than a 12 lb one', () => {
  const log = {
    foodId: 'brisket',
    methodId: 'smoked',
    smokerId: 'pb820',
    quantity: 12,
    pitTempF: 225,
    minutesOnHeat: 540,
    options: { wrap: 'paper' },
  };
  const mk = (w: number) =>
    buildPlan(
      rules,
      saturday({
        rateOverrides: {},
        history: [log, log, log],
        items: [{ id: 'b', foodId: 'brisket', methodId: 'smoked', quantity: w, timingModel: 'sizeAdjusted' }],
      }),
    );
  const mins = (p: Plan) => p.items[0].phases.reduce((a, x) => a + x.minutes, 0);
  assert.ok(mins(mk(16)) / 16 < mins(mk(12)) / 12);
});

test('temp not settable on the cooker is flagged', () => {
  const p = buildPlan(rules, saturday({ pitTempF: 227 }));
  assert.ok(p.warnings.some(w => w.code === 'TEMP_NOT_SETTABLE'));
});

test('missing griddle is flagged for a griddle item', () => {
  const p = buildPlan(rules, saturday({ cookers: { smoker: pitBoss } }));
  assert.ok(p.warnings.some(w => w.code === 'NO_GRIDDLE'));
});

// ---- T-059 whole turkey ----
const turkeyPlan = (over: Partial<PlanInput> = {}) =>
  buildPlan(
    rules,
    saturday({ rateOverrides: {}, items: [{ id: 't', foodId: 'turkey', methodId: 'smoked', quantity: 12 }], ...over }),
  );

test('turkey: 12 lb at 225F is 6 hr on heat, a 30 min rest, fire 20 min ahead and a pull check at 165F', () => {
  const p = turkeyPlan();
  const it = p.items[0];
  assert.equal(it.rateInfo?.hrPerLbAt225, 0.5);
  assert.equal(it.rateInfo?.source, 'default');
  assert.equal(it.restMin, 30);
  assert.equal(it.restFloorMin, 20);
  // Backward from serve: slice, rest, then rate x weight on heat (0.5 hr/lb x 12 lb = 360 min).
  assert.equal(it.finish, SERVE - (it.sliceMin + 30) * MIN);
  assert.equal(ev(p, 'phase', 't', 'smoke').at, it.finish - 360 * MIN);
  assert.equal(p.fireAt, it.finish - 360 * MIN - pitBoss.preheatMin * MIN);
  assert.equal(ev(p, 'fire').label, 'Fire the smoker to 225F.');
  const pull = ev(p, 'pull', 't');
  assert.equal(pull.at, it.finish);
  assert.equal(pull.checkStep, true);
  assert.match(pull.label, /165F in the innermost thigh, the innermost wing and the thickest part of the breast/);
  assert.deepEqual(p.warnings, []);
});

// Jason, 2026-11-16: his measured turkey rate at 275F is 18 min per lb (the shared curve gave 21.7). The
// rate runs from 30 min per lb at 225F through that point (about 23 at 250F) and on from it with the shared
// curve (about 15 at 300F).
const turkeyMinPerLb = (pitTempF: number) => {
  const p = turkeyPlan({ pitTempF });
  const smoke = p.items[0].phases.find(x => x.id === 'smoke')!;
  return smoke.minutes / 12;
};

test('turkey: 18 min per lb at 275F, about 23 at 250F and about 15 at 300F; 30 at 225F as before', () => {
  assert.ok(Math.abs(turkeyMinPerLb(275) - 18) < 1e-9, String(turkeyMinPerLb(275)));
  assert.ok(Math.abs(turkeyMinPerLb(225) - 30) < 1e-9);
  assert.ok(Math.abs(turkeyMinPerLb(250) - 60 * Math.sqrt(0.5 * 0.3)) < 1e-9); // 23.2: halfway on the curve
  assert.ok(Math.abs(turkeyMinPerLb(300) - 18 * 0.85) < 1e-9); // 15.3: the shared curve from the 275F point
  assert.ok(turkeyMinPerLb(250) > 23 && turkeyMinPerLb(250) < 23.5);
  assert.ok(turkeyMinPerLb(300) > 15 && turkeyMinPerLb(300) < 15.5);
});

test("turkey's measured point changes no other food: brisket at 275F still follows the shared curve", () => {
  const at = (pitTempF: number) =>
    buildPlan(
      rules,
      saturday({ pitTempF, items: [{ id: 'b', foodId: 'brisket', methodId: 'smoked', quantity: 12 }] }),
    ).items[0].phases.reduce((a, x) => a + (x.cooker === 'smoker' ? x.minutes : 0), 0);
  assert.ok(Math.abs(at(275) / at(225) - tempFactor(rules, 275)) < 1e-9);
});

test('turkey: a logged cook at 275F is read back with the same curve (216 min for 12 lb keeps the rate at 0.5)', () => {
  const log = {
    foodId: 'turkey',
    methodId: 'smoked',
    smokerId: pitBoss.id,
    pitTempF: 275,
    quantity: 12,
    minutesOnHeat: 216,
  };
  const p = turkeyPlan({ history: [log] as PlanInput['history'] });
  assert.equal(p.items[0].rateInfo?.source, 'learned');
  assert.ok(Math.abs(p.items[0].rateInfo!.hrPerLbAt225 - 0.5) < 1e-9, String(p.items[0].rateInfo!.hrPerLbAt225));
});

// Parity D10 (Jason, 2026-11-16): past 4 hours the hold note for brisket and pork butt says to keep it above 140F.
test('a hold past 4 hours says "Keep it above 140F." for brisket and pork butt, and for no other food', () => {
  const holdNote = (foodId: string, methodId: string, restMin: number) =>
    buildPlan(rules, saturday({ items: [{ id: 'x', foodId, methodId, quantity: 8, restMin }] })).warnings.find(
      w => w.code === 'HOLD_TOO_LONG',
    )?.message;
  assert.equal(holdNote('brisket', 'smoked', 300), 'Long hold: brisket 5 hr, limit 4 hr. Keep it above 140F.');
  assert.equal(holdNote('butt', 'smoked', 300), 'Long hold: pork butt 5 hr, limit 4 hr. Keep it above 140F.');
  assert.equal(holdNote('brisket', 'smoked', 240), undefined);
  assert.doesNotMatch(holdNote('turkey', 'smoked', 120) ?? 'none', /140F/);
  assert.equal(holdNote('turkey', 'smoked', 120), 'Long hold: whole turkey 2 hr, limit 1 hr.');
});

test('prep steps say when, not how (Jason, 2026-11-15): a plain "Prep the ..." reminder', () => {
  assert.deepEqual(
    turkeyPlan()
      .events.filter(e => e.kind === 'prep')
      .map(e => [e.label, e.alarm]),
    [['Prep the turkey.', false]],
  );
  // Every prep label in the rules. Only a method has one: no option adds a prep entry (T-089).
  const labels: string[] = [];
  const walk = (v: unknown, inPrep: boolean): void => {
    if (Array.isArray(v)) v.forEach(x => walk(x, inPrep));
    else if (v && typeof v === 'object')
      for (const [k, x] of Object.entries(v)) {
        if (inPrep && k === 'label' && typeof x === 'string') labels.push(x);
        else walk(x, k === 'prep');
      }
  };
  walk(rules.foods, false);
  assert.ok(labels.length >= 9, `${labels.length} prep labels found`);
  for (const l of labels) assert.match(l, /^Prep the [a-z -]+\.$/);
});

// T-089 (Jason, 2026-11-23): the two brine options changed no time, step or alert, so they are gone, and so
// is the prep entry each one added. Breasts keep their own plain "Prep the chicken breasts." reminder.
test('T-089: wings and breasts have no brine option and no brine prep entry', () => {
  const wings = rules.foods.find((f: { id: string }) => f.id === 'wings');
  const breasts = rules.foods.find((f: { id: string }) => f.id === 'breasts');
  const keys = (f: { shared?: { options?: object }; methods: { options?: object }[] }) => [
    ...Object.keys(f.shared?.options ?? {}),
    ...f.methods.flatMap(m => Object.keys(m.options ?? {})),
  ];
  assert.deepEqual(keys(wings), []);
  assert.deepEqual(keys(breasts), ['thickness']);
  assert.doesNotMatch(JSON.stringify(rules.foods), /brine/i);

  const prep = (p: Plan) => p.events.filter(e => e.kind === 'prep').map(e => [e.itemId, e.label]);
  const p = buildPlan(rules, saturday({ items: saturday().items.slice(1) }));
  assert.deepEqual(prep(p), [['c', 'Prep the chicken breasts.']]);
  assert.ok(!p.events.some(e => /brine/i.test(e.label)));
  assert.deepEqual(p.items.find(i => i.input.id === 'w')!.prep, []);
});

test('T-089: an old brine choice on an item is ignored: the plan is the same as without it', () => {
  const plain = saturday({ items: saturday().items.slice(1) });
  const old = saturday({
    items: [
      { id: 'w', foodId: 'wings', methodId: 'smokeCrisp', quantity: 2, options: { drybrine: 'yes' } },
      { id: 'c', foodId: 'breasts', methodId: 'griddle', quantity: 4, options: { thickness: 'pounded', brine: 'wet' } },
    ],
  });
  const strip = (p: Plan) => ({ ...p, items: p.items.map(({ input: _input, ...rest }) => rest) });
  assert.deepEqual(strip(buildPlan(rules, old)), strip(buildPlan(rules, plain)));
});

test('an option value the rules do not have reads as the default, never a crash', () => {
  const p = (wrap: string) =>
    buildPlan(rules, saturday({ items: [{ ...saturday().items[0], options: { wrap } }] })).events.map(e => e.at);
  assert.deepEqual(p('saran'), p('paper'));
  // The same for a logged cook the learned rate reads.
  const rate = (wrap: string) => {
    const log = { foodId: 'brisket', methodId: 'smoked', smokerId: 'pb820', quantity: 12, pitTempF: 225 };
    const history = [{ ...log, minutesOnHeat: 540, options: { wrap } }];
    return buildPlan(rules, saturday({ rateOverrides: {}, history })).items[0].rateInfo!.hrPerLbAt225;
  };
  assert.equal(rate('saran'), rate('paper'));
});

test("rate hint: turkey's own usual range starts at 0.33 hr/lb, other foods keep the shared one", () => {
  assert.deepEqual(rateHintFor(rules, 'turkey'), [0.33, rules.learning.rateHint[1]]);
  assert.deepEqual(rateHintFor(rules, 'brisket'), rules.learning.rateHint);
  assert.deepEqual(rateHintFor(rules, 'no-such-food'), rules.learning.rateHint);
});

test('turkey: the size-adjusted model gives the same 6 hr at its 12 lb reference weight', () => {
  const p = turkeyPlan({
    items: [{ id: 't', foodId: 'turkey', methodId: 'smoked', quantity: 12, timingModel: 'sizeAdjusted' }],
  });
  assert.equal(ev(p, 'phase', 't', 'smoke').at, p.items[0].finish - 360 * MIN);
});

test('turkey: a rest under 20 min is raised to the 20 min minimum', () => {
  const p = turkeyPlan({ items: [{ id: 't', foodId: 'turkey', methodId: 'smoked', quantity: 12, restMin: 5 }] });
  assert.equal(p.items[0].restMin, 20);
});

test('turkey: below 225F the plan reports an issue and keeps the temp; at 225F it does not', () => {
  const low = turkeyPlan({ pitTempF: 220 });
  const w = low.warnings.filter(x => x.code === 'TEMP_BELOW_FOOD_MIN');
  assert.equal(w.length, 1);
  assert.equal(w[0].level, 'warn');
  assert.deepEqual(w[0].itemIds, ['t']);
  assert.equal(w[0].message, 'Whole turkey needs the smoker at 225F or hotter. It is set to 220F.');
  // Never changed silently: the plan is still built at the temp the user chose.
  assert.equal(low.pitTempF, 220);
  assert.equal(low.items[0].phases[0].tempF, 220);
  assert.equal(ev(low, 'fire').label, 'Fire the smoker to 220F.');

  for (const t of [225, 250, 275])
    assert.ok(!turkeyPlan({ pitTempF: t }).warnings.some(x => x.code === 'TEMP_BELOW_FOOD_MIN'), `${t}F`);
});

// Jason, 2026-11-16: a warning, not a block, above 16 lb for a whole turkey on the smoker (USDA FSIS:
// "Turkeys 16 pounds or less are the recommended size for safe smoking"). An info line in Conflicts.
const sizeNotes = (quantity: number, foodId = 'turkey', methodId = 'smoked') =>
  buildPlan(rules, saturday({ rateOverrides: {}, items: [{ id: 't', foodId, methodId, quantity }] })).warnings.filter(
    w => w.code === 'SIZE_OVER_RECOMMENDED',
  );

test('turkey: 16 lb has no size note; 16.5 lb has one info line that names the weight and the USDA size', () => {
  assert.deepEqual(sizeNotes(16), []);
  assert.deepEqual(sizeNotes(12), []);
  assert.deepEqual(sizeNotes(16.5), [
    {
      code: 'SIZE_OVER_RECOMMENDED',
      level: 'info',
      itemIds: ['t'],
      message: 'Whole turkey is 16.5 lb. USDA recommends 16 lb or less for safe smoking.',
    },
  ]);
  assert.equal(sizeNotes(24)[0].message, 'Whole turkey is 24 lb. USDA recommends 16 lb or less for safe smoking.');
});

test('turkey: the size note blocks nothing (the plan is built as asked) and no other food has one', () => {
  const p = buildPlan(
    rules,
    saturday({ rateOverrides: {}, items: [{ id: 't', foodId: 'turkey', methodId: 'smoked', quantity: 20 }] }),
  );
  assert.equal(p.items[0].input.quantity, 20);
  assert.equal(p.items[0].phases.find(x => x.id === 'smoke')!.minutes, 20 * 30);
  assert.ok(!p.warnings.some(w => w.level === 'warn'));
  assert.deepEqual(sizeNotes(18, 'brisket', 'smoked'), []);
});

test("turkey: the temp floor is the food's own; brisket at 200F has no such issue", () => {
  const p = buildPlan(rules, saturday({ pitTempF: 200, items: [saturday().items[0]] }));
  assert.ok(!p.warnings.some(x => x.code === 'TEMP_BELOW_FOOD_MIN'));
});

test('turkey: two turkeys below 225F get one issue each, named by label', () => {
  const p = turkeyPlan({
    pitTempF: 200,
    items: [
      { id: 't1', foodId: 'turkey', methodId: 'smoked', quantity: 12 },
      { id: 't2', foodId: 'turkey', methodId: 'smoked', quantity: 14 },
    ],
  });
  const w = p.warnings.filter(x => x.code === 'TEMP_BELOW_FOOD_MIN');
  assert.deepEqual(
    w.map(x => x.itemIds),
    [['t1'], ['t2']],
  );
  assert.match(w[0].message, /^12 lb whole turkey needs the smoker at 225F or hotter/);
});

test('turkey: the shared temp model (0.85 per 25F) against the cited rates, in min per lb', () => {
  const perLb = (t: number) => 0.5 * 60 * tempFactor(rules, t);
  // FSIS: 20 to 30 min per lb with smoker air at 225F to 300F. Jason: closer to 30 at 225F to 250F.
  assert.equal(perLb(225), 30);
  assert.ok(Math.abs(perLb(250) - 25.5) < 0.01);
  // Jason: 15 to 20 min per lb at 275F to 325F. The model gives 21.7 at 275F (1.7 over, the slow side),
  // 18.4 at 300F and 15.7 at 325F. No turkey-specific temp model.
  assert.ok(perLb(275) > 20 && perLb(275) < 22, `275F: ${perLb(275)}`);
  assert.ok(perLb(300) > 15 && perLb(300) < 20, `300F: ${perLb(300)}`);
  assert.ok(perLb(325) > 15 && perLb(325) < 20, `325F: ${perLb(325)}`);
});

// ---- T-075 tri-tip: smoke, then sear on the smoker (Jason, 2026-11-16) ----
const tritipSear = (over: Partial<PlanInput> = {}, quantity = 2.5) =>
  saturday({ rateOverrides: {}, items: [{ id: 't', foodId: 'tritip', methodId: 'smokerSear', quantity }], ...over });
const steps = (p: Plan, id = 't') =>
  p.items
    .find(i => i.input.id === id)!
    .phases.map(x => [x.id, x.cooker, x.tempF, x.minutes, x.start, x.end, !!x.setsPit]);

test('tri-tip smoker sear at 225F: smoke 35 min per lb to about 120F, 15 min climb to 500F off the heat, 8 min sear', () => {
  const p = buildPlan(rules, tritipSear());
  // 2.5 lb: 87.5 min of smoke (the reverse method's 35 min per lb), on 5 min steps back from 4:45 PM off heat
  // (serve 5:00 PM less 5 min slice and 10 min rest).
  assert.deepEqual(steps(p), [
    ['smoke', 'smoker', 225, 87.5, local(14, 50), local(16, 20), false],
    ['ramp', 'smoker', 500, 15, local(16, 20), local(16, 35), true],
    ['sear', 'smoker', 500, 8, local(16, 35), local(16, 45), false],
  ]);
  const t = p.items[0];
  assert.deepEqual([t.restMin, t.restFloorMin, t.sliceMin, t.finish], [10, 10, 5, local(16, 45)]);
  assert.equal(p.fireAt, local(14, 30));
  assert.equal(ev(p, 'phase', 't', 'smoke').label, 'Tri-tip on the smoker, fat cap up. Pull at about 120F.');
  const ramp = ev(p, 'phase', 't', 'ramp');
  assert.equal(ramp.label, 'Tri-tip off the smoker at about 120F. Tent it and turn the smoker up to 500F.');
  assert.deepEqual([ramp.alarm, ramp.critical], [true, true]);
  assert.equal(ev(p, 'phase', 't', 'sear').label, 'Tri-tip back on at 500F. Sear 4 min per side to 130-135F.');
  // The climb is a step of its own, as for wings: no separate "Set the smoker" step, and no griddle.
  assert.ok(!p.events.some(e => e.kind === 'setPit' || e.kind === 'griddleOn'));
  assert.equal(ev(p, 'pull', 't').at, local(16, 45));
  assert.equal(p.pitOffAt, local(16, 45));
  assert.deepEqual(p.warnings, []);
});

// Jason, 2026-11-16: the tri-tip is off the heat while the smoker climbs. The climb still sets the smoker to
// the sear temp and still clashes with low foods (next tests), but the tri-tip takes no grate space then and
// does not share the smoker with anything.
test('tri-tip smoker sear: off the heat during the climb, so no grate space and no shared smoker then', () => {
  const p = buildPlan(rules, tritipSear());
  assert.deepEqual(
    p.items[0].phases.map(x => [x.id, !!x.offHeat]),
    [
      ['smoke', false],
      ['ramp', true],
      ['sear', false],
    ],
  );
  // Breasts on the smoker only during the climb (clear-pit off): 88 sq in alone, not 88 + 45 for the tri-tip.
  const breasts = { id: 'c', foodId: 'breasts', methodId: 'smoker', quantity: 4, options: { thickness: 'pounded' } };
  const input = tritipSear({ clearPitBeforeHighHeat: false });
  input.items = [...input.items, breasts];
  const built = buildPlan(rules, input);
  const c = built.items.find(i => i.input.id === 'c')!;
  const ramp = built.items.find(i => i.input.id === 't')!.phases[1];
  c.phases[0].start = ramp.start;
  c.phases[0].end = ramp.end;
  const climbOnly = derive(rules, input, built.items, built.serveAt);
  assert.equal(climbOnly.peakFootprintSqIn, 88);
  assert.deepEqual(smokerOverlaps(climbOnly), []);
  // The same stretch on the smoke step is shared: both foods count.
  c.phases[0].start = local(15, 0);
  c.phases[0].end = local(15, 30);
  const sharing = derive(rules, input, built.items, built.serveAt);
  assert.equal(sharing.peakFootprintSqIn, 88 + 45);
  assert.deepEqual(
    smokerOverlaps(sharing).map(o => o.itemIds),
    [['c', 't']],
  );
});

test('tri-tip smoker sear: the 60 min smoke floor of the reverse method holds for a small one', () => {
  const p = buildPlan(rules, tritipSear({}, 1));
  assert.deepEqual(
    p.items[0].phases.map(x => x.minutes),
    [60, 15, 8],
  );
});

test('tri-tip smoker sear: 450F on a smoker that tops out below 500F, in the steps and their words', () => {
  const top = (maxTempF: number) => buildPlan(rules, tritipSear({ cookers: { smoker: { ...pitBoss, maxTempF } } }));
  for (const max of [450, 475, 495]) {
    const p = top(max);
    assert.deepEqual(
      p.items[0].phases.map(x => x.tempF),
      [225, 450, 450],
      `${max}F`,
    );
    assert.match(ev(p, 'phase', 't', 'ramp').label, /turn the smoker up to 450F\.$/);
    assert.match(ev(p, 'phase', 't', 'sear').label, /^Tri-tip back on at 450F\./);
  }
  for (const max of [500, 550])
    assert.deepEqual(
      top(max).items[0].phases.map(x => x.tempF),
      [225, 500, 500],
      `${max}F`,
    );
  // With no smoker set up there is no top to go by: the step keeps 500F (the plan says a smoker is needed).
  const none = buildPlan(rules, tritipSear({ cookers: {} }));
  assert.deepEqual(
    none.items[0].phases.map(x => x.tempF),
    [225, 500, 500],
  );
});

test('tri-tip smoker sear: the 500F climb clears low foods off the smoker or conflicts with them, as wings do', () => {
  const breasts = { id: 'c', foodId: 'breasts', methodId: 'smoker', quantity: 4, options: { thickness: 'pounded' } };
  const tri = { id: 't', foodId: 'tritip', methodId: 'smokerSear', quantity: 2.5 };
  const input = saturday({ rateOverrides: {}, items: [breasts, tri] });
  const p = buildPlan(rules, input);
  const c = p.items.find(i => i.input.id === 'c')!;
  assert.ok(Math.max(...c.phases.map(x => x.end)) <= ev(p, 'phase', 't', 'ramp').at, 'breasts off before the climb');
  assert.ok(c.extraHoldMin > 0);
  assert.ok(!p.warnings.some(w => w.code === 'PIT_CONFLICT'));
  const off = buildPlan(rules, { ...input, clearPitBeforeHighHeat: false });
  assert.deepEqual(
    off.warnings.filter(w => w.code === 'PIT_CONFLICT').map(w => [w.message, w.itemIds]),
    [['Smoker conflict: chicken breasts at 225F and tri-tip at 500F at the same time.', ['c', 't']]],
  );
  // Two hot foods cannot share the smoker either: wings crisp at 400F while the tri-tip climbs to 500F.
  const wings = { id: 'w', foodId: 'wings', methodId: 'smokeCrisp', quantity: 2 };
  const hot = buildPlan(rules, saturday({ rateOverrides: {}, items: [wings, tri] }));
  assert.deepEqual(
    hot.warnings.filter(w => w.code === 'PIT_CONFLICT').map(w => w.itemIds),
    [['t', 'w']],
  );
});

// Regression (T-075): with no smoker in Gear a food was told "needs a smoker" once per smoker step (twice for
// brisket), which also gave Food details two warnings with the same React key. Once per food now.
test('regression: a missing smoker or griddle is said once per food, not once per step', () => {
  const brisketOnly = buildPlan(rules, saturday({ cookers: {}, items: [saturday().items[0]] }));
  assert.deepEqual(
    brisketOnly.warnings.filter(w => w.code === 'NO_SMOKER').map(w => [w.message, w.itemIds]),
    [['Brisket needs a smoker. Add one in Gear.', ['b']]],
  );
  // Tri-tip with a griddle sear and nothing set up: one of each. No method can be done, so the griddle line
  // keeps its words.
  const tri = { id: 't', foodId: 'tritip', methodId: 'reverse', quantity: 2.5 };
  const nothing = buildPlan(rules, saturday({ cookers: {}, items: [tri] }));
  assert.deepEqual(
    nothing.warnings.filter(w => w.code.startsWith('NO_')).map(w => [w.code, w.message]),
    [
      ['NO_SMOKER', 'Tri-tip needs a smoker. Add one in Gear.'],
      ['NO_GRIDDLE', 'Tri-tip needs a griddle. Add one in Gear or move it to the smoker.'],
    ],
  );
  // Every method of every food, no cookers: each food says each missing cooker once.
  const all = (rules as Rules).foods.flatMap((f, i) =>
    f.methods.map((m, j) => ({ id: `i${i}m${j}`, foodId: f.id, methodId: m.id, quantity: 2 })),
  );
  const p = buildPlan(rules, saturday({ cookers: {}, items: all }));
  const keys = p.warnings.filter(w => w.code.startsWith('NO_')).map(w => `${w.code}:${w.itemIds}`);
  assert.equal(keys.filter(k => k.startsWith('NO_SMOKER')).length, all.length - 2, 'all but the two griddle-only');
  assert.equal(new Set(keys).size, keys.length);
});

test("no griddle: tri-tip names the method that needs none (Jason's words); other griddle foods keep theirs", () => {
  const smokerOnly = { smoker: pitBoss };
  const tri = { id: 't', foodId: 'tritip', methodId: 'reverse', quantity: 2.5 };
  const p = buildPlan(rules, saturday({ cookers: smokerOnly, items: [tri] }));
  const label = (rules as Rules).foods[1].methods.find(m => m.id === 'smokerSear')!.label;
  const line = NO_GRIDDLE_PICK_METHOD.replace('{food}', 'Tri-tip').replace('{step}', 'sear').replace('{method}', label);
  assert.deepEqual(
    p.warnings.filter(w => w.code === 'NO_GRIDDLE').map(w => [w.message, w.itemIds, w.level]),
    [[line, ['t'], 'warn']],
  );
  // Jason, 2026-11-16: the final sentence, the method's name in straight double quotes.
  assert.equal(
    line,
    'Tri-tip\'s sear needs a griddle. Add one in Gear, or pick "Smoke, then sear on the smoker" in Food details.',
  );
  const breasts = { id: 'c', foodId: 'breasts', methodId: 'griddle', quantity: 4 };
  const q = buildPlan(rules, saturday({ cookers: smokerOnly, items: [breasts] }));
  assert.deepEqual(
    q.warnings.filter(w => w.code === 'NO_GRIDDLE').map(w => w.message),
    ['Chicken breasts need a griddle. Add one in Gear or move them to the smoker.'],
  );
  // The smoker sear needs no griddle at all.
  assert.ok(!buildPlan(rules, tritipSear({ cookers: smokerOnly })).warnings.some(w => w.code.startsWith('NO_')));
});

// ---- Agreement with a plural food name (Jason, 2026-11-17) ----
// "Chicken breasts needs a griddle. Add one in Gear or move it to the smoker." The verb and the pronoun agree
// with the food: its `plural` flag in data/foods.json. Singular foods keep their sentences byte for byte.
const msgs = (p: Plan, code: string) => p.warnings.filter(w => w.code === code).map(w => w.message);
const one = (foodId: string, methodId: string, quantity = 2, extra: object = {}) => ({
  id: foodId,
  foodId,
  methodId,
  quantity,
  ...extra,
});

test('plural food: no griddle reads "need a griddle ... move them"; brisket-like singular lines unchanged', () => {
  const smokerOnly = { smoker: pitBoss };
  const at = (items: PlanInput['items']) => buildPlan(rules, saturday({ cookers: smokerOnly, items }));
  assert.deepEqual(msgs(at([one('breasts', 'griddle', 4)]), 'NO_GRIDDLE'), [
    'Chicken breasts need a griddle. Add one in Gear or move them to the smoker.',
  ]);
  assert.deepEqual(msgs(at([one('wings', 'griddle')]), 'NO_GRIDDLE'), [
    'Chicken wings need a griddle. Add one in Gear or move them to the smoker.',
  ]);
  // Pinned: the singular fallback line (tri-tip with nothing set up) and the tri-tip possessive line.
  const nothing = buildPlan(rules, saturday({ cookers: {}, items: [one('tritip', 'reverse', 2.5)] }));
  assert.deepEqual(msgs(nothing, 'NO_GRIDDLE'), ['Tri-tip needs a griddle. Add one in Gear or move it to the smoker.']);
  assert.deepEqual(msgs(at([one('tritip', 'reverse', 2.5)]), 'NO_GRIDDLE'), [
    'Tri-tip\'s sear needs a griddle. Add one in Gear, or pick "Smoke, then sear on the smoker" in Food details.',
  ]);
});

test('plural food: no smoker reads "need a smoker" for wings and both ribs; brisket and tri-tip unchanged', () => {
  const none = (foodId: string, methodId: string) =>
    msgs(buildPlan(rules, saturday({ cookers: {}, items: [one(foodId, methodId)] })), 'NO_SMOKER');
  assert.deepEqual(none('wings', 'smokeCrisp'), ['Chicken wings need a smoker. Add one in Gear.']);
  assert.deepEqual(none('stlribs', '221'), ['St. Louis ribs need a smoker. Add one in Gear.']);
  assert.deepEqual(none('bbribs', 'wrap'), ['Baby back ribs need a smoker. Add one in Gear.']);
  assert.deepEqual(none('breasts', 'smoker'), ['Chicken breasts need a smoker. Add one in Gear.']);
  assert.deepEqual(none('brisket', 'smoked'), ['Brisket needs a smoker. Add one in Gear.']);
  assert.deepEqual(none('tritip', 'smokerSear'), ['Tri-tip needs a smoker. Add one in Gear.']);
});

test('plural food: two of the same read by their labels, plural or not', () => {
  const two = (foodId: string, methodId: string, a: number, b: number) =>
    msgs(
      buildPlan(
        rules,
        saturday({
          cookers: {},
          items: [
            { ...one(foodId, methodId, a), id: 'x' },
            { ...one(foodId, methodId, b), id: 'y' },
          ],
        }),
      ),
      'NO_SMOKER',
    );
  assert.deepEqual(two('wings', 'smokeCrisp', 2, 3), [
    '2 lb chicken wings need a smoker. Add one in Gear.',
    '3 lb chicken wings need a smoker. Add one in Gear.',
  ]);
  assert.deepEqual(two('stlribs', '221', 2, 3), [
    '2 racks St. Louis ribs need a smoker. Add one in Gear.',
    '3 racks St. Louis ribs need a smoker. Add one in Gear.',
  ]);
  assert.deepEqual(two('brisket', 'smoked', 11.5, 14), [
    '11.5 lb brisket needs a smoker. Add one in Gear.',
    '14 lb brisket needs a smoker. Add one in Gear.',
  ]);
});

/** The rules with one method of one food changed: a temp floor or a size note on a plural food. */
const withMethod = (foodId: string, methodId: string, over: object): Rules => {
  const r = structuredClone(rules) as Rules;
  const m = r.foods.find(f => f.id === foodId)!.methods.find(x => x.id === methodId)!;
  Object.assign(m, over);
  return r;
};

test('plural food: the temp floor and size note lines agree (no plural food has one in the data today)', () => {
  const floor = withMethod('wings', 'smokeCrisp', { minPitTempF: 250 });
  assert.deepEqual(msgs(buildPlan(floor, saturday({ items: [one('wings', 'smokeCrisp')] })), 'TEMP_BELOW_FOOD_MIN'), [
    'Chicken wings need the smoker at 250F or hotter. It is set to 225F.',
  ]);
  const size = withMethod('wings', 'smokeCrisp', { sizeNote: { aboveLb: 1, text: 'Smoke them in two batches.' } });
  assert.deepEqual(msgs(buildPlan(size, saturday({ items: [one('wings', 'smokeCrisp')] })), 'SIZE_OVER_RECOMMENDED'), [
    'Chicken wings are 2 lb. Smoke them in two batches.',
  ]);
});

test('plural food: a short rest reads "only get"; brisket keeps "only gets"', () => {
  const short = (foodId: string, methodId: string, quantity: number) => {
    const input = saturday({ rateOverrides: {}, items: [one(foodId, methodId, quantity)] });
    const built = buildPlan(rules, input);
    const it = built.items[0];
    // Off the heat 3 min before slicing: under any rest floor here.
    it.finish = built.serveAt - it.sliceMin * MIN - 3 * MIN;
    return msgs(derive(rules, input, built.items, built.serveAt), 'REST_SHORT');
  };
  assert.deepEqual(short('stlribs', '221', 3), ['St. Louis ribs only get 3 min of rest, under the 10 min minimum.']);
  assert.deepEqual(short('brisket', 'smoked', 12), ['Brisket only gets 3 min of rest, under the 30 min minimum.']);
});

test('plural food: a long hold of a food that holds poorly says "move them"; a singular one would say "it"', () => {
  const breasts = { id: 'c', foodId: 'breasts', methodId: 'smoker', quantity: 4, options: { thickness: 'pounded' } };
  const wings = { id: 'w', foodId: 'wings', methodId: 'smokeCrisp', quantity: 2 };
  const [held] = msgs(buildPlan(rules, saturday({ items: [breasts, wings] })), 'HOLD_TOO_LONG');
  assert.match(held!, /^Long hold: chicken breasts .*, limit 20 min\. Move them to the griddle or start them later\.$/);
  // Pinned: a singular food that holds poorly keeps "it" (only breasts hold poorly in the data today).
  const poor = structuredClone(rules) as Rules;
  poor.foods.find(f => f.id === 'tritip')!.holdsPoorly = true;
  const tri = { id: 't', foodId: 'tritip', methodId: 'reverse', quantity: 2.5 };
  const p = buildPlan(poor, saturday({ items: [tri, wings] }));
  const input = saturday({ items: [tri, wings] });
  const it = p.items.find(i => i.input.id === 't')!;
  it.finish = p.serveAt - it.sliceMin * MIN - (it.holdLimitMin + 30) * MIN;
  const w = derive(poor, input, p.items, p.serveAt).warnings.find(
    x => x.code === 'HOLD_TOO_LONG' && x.itemIds?.[0] === 't',
  );
  assert.match(w!.message, /^Long hold: tri-tip .*\. Move it to the griddle or start it later\.$/);
});

// Jason, 2026-11-17: the sentence as it is, pinned. A griddle-sear tri-tip, no griddle, a smoker that tops out at
// 425F: the smoker sear needs 450F, so the method named is the brisket-style one.
test('no griddle, smoker under 450F: a griddle-sear tri-tip names the brisket-style method', () => {
  const tri = { id: 't', foodId: 'tritip', methodId: 'reverse', quantity: 2.5 };
  const p = buildPlan(rules, saturday({ cookers: { smoker: { ...pitBoss, maxTempF: 425 } }, items: [tri] }));
  const label = (rules as Rules).foods.find(f => f.id === 'tritip')!.methods.find(m => m.id === 'brisketStyle')!.label;
  const line = NO_GRIDDLE_PICK_METHOD.replace('{food}', 'Tri-tip').replace('{step}', 'sear').replace('{method}', label);
  assert.deepEqual(
    p.warnings.filter(w => w.code === 'NO_GRIDDLE').map(w => [w.message, w.itemIds]),
    [[line, ['t']]],
  );
  assert.equal(
    line,
    'Tri-tip\'s sear needs a griddle. Add one in Gear, or pick "Smoked brisket-style (200F)" in Food details.',
  );
});

// T-075 follow-up (Jason, 2026-11-16): a plan that holds a smoker-sear tri-tip when the smoker in Gear is changed
// to one that tops out under the method's lowest sear temp. The method is not changed for the user; the plan
// says so once per food and still builds (at the 450F fallback).
const coolSear = (maxTempF: number, items?: PlanInput['items']) =>
  buildPlan(rules, tritipSear({ cookers: { smoker: { ...pitBoss, maxTempF } }, ...(items ? { items } : {}) }));
const tooCool = (p: Plan) => p.warnings.filter(w => w.code === 'SMOKER_TOO_COOL');

test('tri-tip smoker sear on a smoker under 450F: one warning naming both temps, no method change', () => {
  const tritip = (rules as Rules).foods.find(f => f.id === 'tritip')!;
  const need = smokerReachF(
    tritip,
    tritip.methods.find(m => m.id === 'smokerSear')!,
  )!;
  const lineFor = (max: number) =>
    SMOKER_TOO_COOL_PICK_METHOD.replace('{food}', 'Tri-tip')
      .replace('{step}', 'sear')
      .replace('{need}', String(need))
      .replace('{max}', String(max));
  const p = coolSear(425);
  assert.deepEqual(
    tooCool(p).map(w => [w.message, w.itemIds, w.level]),
    [[lineFor(425), ['t'], 'warn']],
  );
  // Jason, 2026-11-16: the exact sentence, and in Celsius through the app's text conversion.
  assert.equal(
    lineFor(425),
    "Tri-tip's sear needs 450F and this smoker tops out at 425F. Pick another method in Food details.",
  );
  assert.equal(
    localizeText(tooCool(p)[0]!.message, 'C', 'lb'),
    "Tri-tip's sear needs 232C and this smoker tops out at 218C. Pick another method in Food details.",
  );
  assert.deepEqual(
    tooCool(coolSear(449)).map(w => w.message),
    [lineFor(449)],
  );
  // No method change, and the plan is built as before: 450F for the climb and the sear.
  assert.equal(p.items[0].input.methodId, 'smokerSear');
  assert.deepEqual(
    p.items[0].phases.map(x => [x.id, x.tempF]),
    [
      ['smoke', 225],
      ['ramp', 450],
      ['sear', 450],
    ],
  );
  // Nothing else is said about it.
  assert.deepEqual(
    p.warnings.map(w => w.code),
    ['SMOKER_TOO_COOL'],
  );
});

test('tri-tip smoker sear: a smoker at exactly 450F or above gets no warning; no smoker is the missing-smoker line', () => {
  for (const max of [450, 475, 500, 550]) assert.deepEqual(tooCool(coolSear(max)), [], `${max}F`);
  const none = buildPlan(rules, tritipSear({ cookers: {} }));
  assert.deepEqual(
    none.warnings.map(w => w.code),
    ['NO_SMOKER'],
  );
});

test('smoker under 450F: the warning is once per food, and only for a method whose smoker step needs the heat', () => {
  const two = [
    { id: 't1', foodId: 'tritip', methodId: 'smokerSear', quantity: 2.5 },
    { id: 't2', foodId: 'tritip', methodId: 'smokerSear', quantity: 3 },
  ];
  const p = coolSear(425, two);
  assert.deepEqual(
    tooCool(p).map(w => w.itemIds),
    [['t1'], ['t2']],
  );
  // Two tri-tips: each named by its label, as the other per-food warnings are.
  for (const w of tooCool(p)) assert.match(w.message, /^\d+(\.\d+)? lb tri-tip's sear needs 450F /);
  // The griddle sear and brisket-style need no hot smoker: nothing on a 425F smoker.
  const others = [
    { id: 'r', foodId: 'tritip', methodId: 'reverse', quantity: 2.5 },
    { id: 'b', foodId: 'tritip', methodId: 'brisketStyle', quantity: 2.5 },
  ];
  assert.deepEqual(tooCool(coolSear(425, others)), []);
});

// Jason, 2026-11-17: the slice step (and its alarm) lower-cased the whole name: "Slice or plate the st. louis
// ribs." A food name keeps its own capitals mid-sentence (labels.ts inSentence); every other food is as it was.
test('slice step: a food name keeps its own capitals; brisket, baby back ribs and tri-tip are unchanged', () => {
  const slice = (foodId: string, methodId: string, quantity: number) =>
    ev(
      buildPlan(rules, saturday({ rateOverrides: {}, items: [{ id: 'x', foodId, methodId, quantity }] })),
      'slice',
      'x',
    ).label;
  assert.equal(slice('stlribs', '221', 3), 'Slice or plate the St. Louis ribs.');
  assert.equal(slice('brisket', 'smoked', 12), 'Slice or plate the brisket.');
  assert.equal(slice('bbribs', 'wrap', 2), 'Slice or plate the baby back ribs.');
  assert.equal(slice('tritip', 'reverse', 2.5), 'Slice or plate the tri-tip.');
  // Wings and breasts are not sliced: no such step.
  const p = buildPlan(rules, saturday());
  assert.ok(!p.events.some(e => e.kind === 'slice' && (e.itemId === 'w' || e.itemId === 'c')));
});

// T-110: "pro": true in data/foods.json is for the app's screens only. The engine never reads it: every food,
// by every method, builds the same plan with the flag as with the same rules without it.
test('T-110: the Pro flag on a food changes no plan', () => {
  type Food = { id: string; pro?: unknown; quantity: { default: number }; methods: { id: string }[] };
  const foods = rules.foods as Food[];
  assert.deepEqual(
    foods.filter(f => f.pro === true).map(f => f.id),
    ['tritip', 'stlribs', 'bbribs', 'butt', 'breasts', 'turkey'],
  );
  const stripped = structuredClone(rules);
  for (const f of stripped.foods as Food[]) delete f.pro;
  assert.ok((stripped.foods as Food[]).every(f => !('pro' in f)));
  let built = 0;
  for (const f of foods)
    for (const m of f.methods) {
      const input = saturday({ items: [{ id: 'x', foodId: f.id, methodId: m.id, quantity: f.quantity.default }] });
      assert.deepEqual(buildPlan(rules, input), buildPlan(stripped, input), `${f.id} ${m.id}`);
      built++;
    }
  assert.ok(built >= 8, `${built} plans built`);
});
