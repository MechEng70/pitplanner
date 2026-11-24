// Pit Planner scheduling engine: backward scheduling from serve time, clear-pit rule,
// smoker temperature conflicts, pellet estimate, grate load, and the event list that
// drives the timeline and alarms. Pure functions: no clock, no storage, no UI.

import type {
  CookLog,
  ItemInput,
  RateSource,
  Phase,
  Plan,
  PlanEvent,
  PlanInput,
  PlannedItem,
  Warning,
  TimingModel,
} from './types.ts';
import { isSettable } from './temps.ts';
import { agree, inSentence, itemLabels, longHold } from './labels.ts';
import {
  firstDoableMethod,
  resolveMethod as mergeShared,
  smokerReachF,
  smokerTooCool,
  type ResolvedMethod,
  type RuleFood,
  type RulePhase,
  type RuleTiming,
  type Rules,
} from './rules.ts';

export type { Rules } from './rules.ts';

const MIN = 60_000;
const HIGH_HEAT_DELTA_F = 50; // a smoker phase this far above the pit set point is "high heat"
export const CONFLICT_TOLERANCE_F = 25; // two smoker phases further apart than this cannot share the pit
const PIT_CLIMB_MIN = 15; // time to raise the pit before a high-heat phase
const OVEN_LEAD_MIN = 15;
const REFILL_AT_FRACTION = 0.1; // top-off alert when the hopper is estimated under 10%

// Jason, 2026-11-16 (T-075). A food whose own cooker is set up but one of whose steps needs the griddle that
// is not (tri-tip's sear), when another of its methods needs no griddle. {food}: its name or label; {step}:
// that step, lower case; {method}: the other method's label, in straight double quotes.
export const NO_GRIDDLE_PICK_METHOD =
  '{food}\'s {step} needs a griddle. Add one in Gear, or pick "{method}" in Food details.';

// Jason, 2026-11-16 (T-075 follow-up). A food whose method needs the smoker hotter than the smoker set up tops
// out at (tri-tip's smoker sear under 450F). {food}: its name or label; {step}: that step, lower case; {need}:
// the lowest temp the step can be done at, from the data (fallbackTemp); {max}: the smoker's max. Temps in F,
// converted for display like every engine sentence.
export const SMOKER_TOO_COOL_PICK_METHOD =
  "{food}'s {step} needs {need}F and this smoker tops out at {max}F. Pick another method in Food details.";

export function tempFactor(rules: Rules, tempF: number): number {
  const m = rules.tempModel;
  return Math.pow(m.basePer25F, (tempF - m.referenceF) / 25);
}

/**
 * The cook-time multiplier against 225F for one method. A method with rates measured at other smoker temps
 * (`timing.tempPoints`, turkey at 275F) has its own curve: through its 225F rate and each point, the same
 * shape as the shared model in between (a constant factor per 25F), and on from the last point with the
 * shared model. Without points, and below the reference temp, it is the shared model.
 */
export function tempFactorFor(rules: Rules, timing: RuleTiming, tempF: number): number {
  const m = rules.tempModel;
  const base = timing.hrPerLbAt225;
  if (!timing.tempPoints?.length || base == null || tempF <= m.referenceF) return tempFactor(rules, tempF);
  const points = [{ tempF: m.referenceF, hrPerLb: base }, ...timing.tempPoints].sort((a, b) => a.tempF - b.tempF);
  const last = points[points.length - 1];
  if (tempF >= last.tempF) return (last.hrPerLb / base) * Math.pow(m.basePer25F, (tempF - last.tempF) / 25);
  const i = points.findIndex(p => p.tempF > tempF);
  const [a, b] = [points[i - 1], points[i]];
  return (a.hrPerLb / base) * Math.pow(b.hrPerLb / a.hrPerLb, (tempF - a.tempF) / (b.tempF - a.tempF));
}

function findFood(rules: Rules, foodId: string) {
  const food = rules.foods.find(f => f.id === foodId);
  if (!food) throw new Error(`Unknown food ${foodId}`);
  return food;
}

function resolveMethod(food: RuleFood, methodId: string): ResolvedMethod {
  const method = food.methods.find(m => m.id === methodId);
  if (!method) throw new Error(`Unknown method ${methodId} for ${food.id}`);
  return mergeShared(food, method);
}

/**
 * The item's choice for one of its method's options. A choice the rules do not have (a plan or cook saved
 * before an option or choice was removed, T-089) reads as the default. Keys the method has no option for
 * are never read, so an old item's extra options are ignored.
 */
function optionValue(method: ResolvedMethod, options: ItemInput['options'], key: string): string | undefined {
  const opt = method.options?.[key];
  if (!opt) return undefined;
  const mine = options?.[key];
  return mine != null && Object.hasOwn(opt.choices, mine) ? mine : opt.default;
}

/** The range outside which a rate gets the soft "Unusual rate" note: the food's own, or the shared one. */
export function rateHintFor(rules: Rules, foodId: string): [number, number] {
  return rules.foods.find(f => f.id === foodId)?.rateHint ?? rules.learning.rateHint;
}

/**
 * Rate in hr/lb at 225F (at the reference weight for the size-adjusted model). This cook's own rate wins.
 * A saved rate is used as-is until savedRateLearnsAfter logged cooks (or always, when locked); after that it
 * is the prior the cooks blend with. With nothing saved, the published default blends with logged cooks.
 */
export function rateFor(
  rules: Rules,
  input: ItemInput,
  smokerId: string,
  overrides: Record<string, number> | undefined,
  history: CookLog[] | undefined,
  model: TimingModel,
  locks?: Record<string, boolean>,
) {
  const food = findFood(rules, input.foodId);
  const method = resolveMethod(food, input.methodId);
  const logs = (history ?? []).filter(
    h => !h.discarded && h.foodId === input.foodId && h.methodId === input.methodId && h.smokerId === smokerId,
  );
  if (input.hrPerLb != null) return { rate: input.hrPerLb, source: 'item' as const, cooksLogged: logs.length };
  const saved = overrides?.[input.foodId];
  if (saved != null && (locks?.[input.foodId] || logs.length < rules.learning.savedRateLearnsAfter))
    return { rate: saved, source: 'override' as const, cooksLogged: logs.length };
  const prior = saved ?? method.timing.hrPerLbAt225!;
  const { priorWeight, sizeExponent } = rules.learning;
  const wRef = refWeight(food);
  const observed = logs.map(h => {
    const tf = tempFactorFor(rules, method.timing, h.pitTempF);
    const wrap = optionValue(method, h.options, 'wrap');
    const wrapF = wrap ? method.options.wrap.choices[wrap].timeFactor! : 1;
    const hours = h.minutesOnHeat / 60 / tf / wrapF;
    return model === 'sizeAdjusted' ? hours / (wRef * Math.pow(h.quantity / wRef, sizeExponent)) : hours / h.quantity;
  });
  const rate = (priorWeight * prior + observed.reduce((a, b) => a + b, 0)) / (priorWeight + observed.length);
  const source: RateSource = saved != null ? 'blended' : logs.length ? 'learned' : 'default';
  return { rate, source, cooksLogged: logs.length };
}

const refWeight = (food: RuleFood): number => food.quantity.referenceWeight ?? food.quantity.default;

function buildItem(rules: Rules, input: ItemInput, plan: PlanInput): Omit<PlannedItem, 'finish'> {
  const food = findFood(rules, input.foodId);
  const method = resolveMethod(food, input.methodId);
  const pit = plan.pitTempF;
  const W = input.quantity;
  const timing = method.timing;
  const tf = tempFactorFor(rules, timing, pit);
  const wrapChoice = optionValue(method, input.options, 'wrap');
  const wrapF = wrapChoice ? method.options.wrap.choices[wrapChoice].timeFactor! : 1;

  // Pick phases, dropping ones whose skipIf matches (e.g. no-wrap brisket has no wrap check).
  let rawPhases: RulePhase[] = method.phases.filter(
    p => !p.skipIf || Object.entries(p.skipIf).every(([k, v]) => optionValue(method, input.options, k) !== v),
  );
  if (rawPhases.length < method.phases.length) {
    const kept = rawPhases.reduce((a, p) => a + (p.fraction ?? 0), 0);
    rawPhases = rawPhases.map(p => (p.fraction != null ? { ...p, fraction: p.fraction / kept } : p));
  }

  let totalScaled = 0; // minutes shared out by fraction
  let rateInfo: PlannedItem['rateInfo'];
  const smokerId = plan.cookers.smoker?.id ?? 'none';
  const totalHours =
    input.timingModel === 'totalHours' && input.totalHours != null && input.totalHours > 0 ? input.totalHours : null;

  if (timing.kind === 'perWeight') {
    const model: TimingModel = totalHours
      ? 'totalHours'
      : input.timingModel === 'sizeAdjusted'
        ? 'sizeAdjusted'
        : 'perPound';
    const r = rateFor(rules, input, smokerId, plan.rateOverrides, plan.history, model, plan.rateLocks);
    const wRef = refWeight(food);
    const hours = Math.max(
      timing.minHours ?? 0,
      model === 'sizeAdjusted' ? r.rate * wRef * Math.pow(W / wRef, rules.learning.sizeExponent) : r.rate * W,
    );
    totalScaled = hours * 60 * tf * wrapF;
    rateInfo = {
      hrPerLbAt225: r.rate,
      source: r.source,
      cooksLogged: r.cooksLogged,
      model,
      rangeHours: timing.rangeAt225 && [W * timing.rangeAt225[0] * tf * wrapF, W * timing.rangeAt225[1] * tf * wrapF],
    };
  } else if (timing.kind === 'perWeightMinutes') {
    totalScaled = Math.max(timing.minMinutes!, timing.minPerLbAt225! * W) * tf;
  }

  const smokerMax = plan.cookers.smoker?.maxTempF;
  const phases: Phase[] = rawPhases.map(p => {
    const cooker = p.cooker ?? method.cooker;
    // A fixed temp the smoker cannot reach is replaced by the step's fallback (T-075: 450F for 500F).
    const lower = p.temp !== 'pit' && p.fallbackTemp != null && smokerMax != null && smokerMax < p.temp;
    const tempF = p.temp === 'pit' ? pit : lower ? p.fallbackTemp! : p.temp;
    let minutes: number;
    if (p.fraction != null) minutes = totalScaled * p.fraction;
    else if (timing.kind === 'fixedScaled') minutes = p.fixedMin! * tf;
    else if (timing.kind === 'byOption' || timing.kind === 'byOptionScaled') {
      const key = timing.option!;
      const choice = method.options[key].choices[optionValue(method, input.options, key)!];
      minutes = choice.minutes![method.cooker]! * (timing.kind === 'byOptionScaled' ? tf : 1);
    } else minutes = p.fixedMin! * (p.scaleWithPit ? tf : 1);
    return {
      id: p.id,
      label: p.label.replaceAll('{temp}', String(tempF)),
      short: p.short,
      cooker,
      tempF,
      minutes,
      start: 0,
      end: 0,
      setsPit: !!p.setsPit,
      anchorToEnd: !!p.anchorToEnd,
      checkStep: !!p.checkStep,
      ...(p.offHeat ? { offHeat: true } : {}),
    };
  });

  // Total hours: the user's time on heat, used as-is; phases keep their normal shares of it.
  if (totalHours) {
    const normal = phases.reduce((a, p) => a + p.minutes, 0);
    if (normal > 0) for (const p of phases) p.minutes = (p.minutes * totalHours * 60) / normal;
  }

  const prep = [...(method.prep ?? [])];
  const layout = optionValue(method, input.options, 'layout');
  const perUnit = layout ? method.options.layout.choices[layout].footprintSqInPerUnit : method.footprintSqInPerUnit;
  let pullLabel = method.pull.label;
  const thickness = optionValue(method, input.options, 'thickness');
  if (thickness) {
    const t = method.options.thickness.choices[thickness].pullF!;
    pullLabel = `Pull chicken breasts at ${t[0]}-${t[1]}F and tent 5-10 min. Confirm 165F in the thickest part.`;
  }

  return {
    input,
    name: food.name,
    holdsPoorly: !!food.holdsPoorly,
    phases,
    restMin: Math.max(method.restMin.min, input.restMin ?? method.restMin.default),
    restFloorMin: method.restMin.min,
    sliceMin: method.sliceMin ?? 0,
    extraHoldMin: 0,
    holdLimitMin: method.holdLimitMin,
    holdNote: method.holdNote,
    holdNoteInline: method.holdNoteInline,
    pullLabel,
    pullCheckStep: !!method.pull.checkStep,
    footprintSqIn: (perUnit ?? 0) * W,
    prep,
    rateInfo,
  };
}

/** Time on heat for one item: first phase start to off-heat (holds between phases count). */
export function onHeatSpan(item: PlannedItem): { start: number; end: number; minutes: number } {
  const start = Math.min(...item.phases.map(p => p.start));
  const end = Math.max(item.finish, ...item.phases.map(p => p.end));
  return { start, end, minutes: Math.round((end - start) / MIN) };
}

/** Lay phases backward from finish, starts on 5-minute steps. Phases flagged anchorToEnd stay at the end even if others move. */
function layBackward(item: PlannedItem) {
  // Exact boundaries are laid back from finish, then each one snaps earlier onto the 5-minute
  // grid. Snapping each boundary once (not each phase) keeps the drift under 5 min per item:
  // the screen and the alarms show the same round times and the cook is never shorter overall.
  let exact = item.finish,
    end = item.finish;
  for (let i = item.phases.length - 1; i >= 0; i--) {
    const p = item.phases[i];
    exact -= p.minutes * MIN;
    p.end = end;
    p.start = floorToStep(exact);
    end = p.start;
  }
}

const STEP_MS = 5 * MIN;
const SNAP_TOLERANCE_MS = 1000; // absorbs float noise like 297.00000000000006 min
const floorToStep = (t: number) => Math.floor((t + SNAP_TOLERANCE_MS) / STEP_MS) * STEP_MS;

export function buildPlan(rules: Rules, input: PlanInput): Plan {
  const draftServe = input.mode === 'readyBy' ? input.at : 0;
  const items: PlannedItem[] = input.items.map(it => {
    const b = buildItem(rules, it, input) as PlannedItem;
    b.finish = draftServe - (b.sliceMin + b.restMin) * MIN;
    layBackward(b);
    return b;
  });
  applyClearPitRule(items, input);
  let serveAt = draftServe;
  if (input.mode === 'startAt') {
    // Start-at: the earliest action (fire the smoker or first phase) lands on input.at.
    const first = earliestAction(items, input);
    const offset = input.at - first;
    for (const it of items) {
      it.finish += offset;
      it.phases.forEach(p => {
        p.start += offset;
        p.end += offset;
      });
    }
    serveAt = draftServe + offset;
  }
  return derive(rules, input, items, serveAt);
}

function earliestAction(items: PlannedItem[], input: PlanInput): number {
  let t = Infinity;
  for (const it of items)
    for (const p of it.phases) {
      const pre =
        p.cooker === 'smoker'
          ? (input.cookers.smoker?.preheatMin ?? 20)
          : p.cooker === 'griddle'
            ? (input.cookers.griddle?.preheatMin ?? 15)
            : 0;
      t = Math.min(t, p.start - pre * MIN);
    }
  return t;
}

const isHigh = (pit: number, p: Phase) => p.cooker === 'smoker' && p.tempF >= pit + HIGH_HEAT_DELTA_F;
const needStart = (p: Phase) => (p.setsPit ? p.start : p.start - PIT_CLIMB_MIN * MIN);

/** Low-and-slow smoker items finish before any high-heat phase; the difference goes into their hold. */
export function applyClearPitRule(items: PlannedItem[], input: PlanInput) {
  if (input.clearPitBeforeHighHeat === false) return;
  const highs = items.flatMap(it => it.phases.filter(p => isHigh(input.pitTempF, p)));
  if (!highs.length) return;
  const H = Math.min(...highs.map(needStart));
  for (const it of items) {
    if (it.phases.some(p => isHigh(input.pitTempF, p))) continue;
    const sm = it.phases.filter(p => p.cooker === 'smoker');
    if (!sm.length) continue;
    const lastEnd = Math.max(...sm.map(p => p.end));
    if (lastEnd <= H) continue;
    const delta = Math.ceil((lastEnd - H) / (5 * MIN)) * 5 * MIN;
    it.phases.forEach(p => {
      if (!p.anchorToEnd) {
        p.start -= delta;
        p.end -= delta;
      }
    });
    if (!it.phases.some(p => p.anchorToEnd)) it.finish -= delta;
    it.extraHoldMin += delta / MIN;
  }
}

/**
 * The missing-griddle line. A food on its own cooker with a griddle step (tri-tip's sear) names another of its
 * methods the cookers can fully do; anything else keeps the line it has always had.
 */
function noGriddle(rules: Rules, input: PlanInput, it: PlannedItem, name: string): string {
  const food = rules.foods.find(f => f.id === it.input.foodId);
  const own = food?.methods.find(m => m.id === it.input.methodId);
  const step = it.phases.find(p => p.cooker === 'griddle');
  const other = food && firstDoableMethod(food, input.cookers);
  if (own && own.cooker !== 'griddle' && input.cookers[own.cooker] && step && other && other.id !== own.id)
    return NO_GRIDDLE_PICK_METHOD.replace('{food}', name)
      .replace('{step}', step.short.toLowerCase())
      .replace('{method}', other.label);
  const pl = food?.plural;
  return `${name} ${agree(pl, 'needs', 'need')} a griddle. Add one in Gear or move ${agree(pl, 'it', 'them')} to the smoker.`;
}

/**
 * The too-cool smoker line (T-075 follow-up), or null: the smoker set up tops out below the lowest temp one of
 * the food's smoker steps can be done at (tri-tip's smoker sear, 450F). The method is never changed for the
 * user and the plan is built at the step's fallback temp; the line names the step on the heat that needs it.
 */
function smokerTooCoolLine(rules: Rules, input: PlanInput, it: PlannedItem, name: string): string | null {
  const food = rules.foods.find(f => f.id === it.input.foodId);
  const own = food?.methods.find(m => m.id === it.input.methodId);
  const max = input.cookers.smoker?.maxTempF;
  if (!food || !own || max == null || !smokerTooCool(food, own, input.cookers)) return null;
  const m = mergeShared(food, own);
  const need = smokerReachF(food, own)!;
  const steps = m.phases.filter(p => (p.cooker ?? m.cooker) === 'smoker' && p.fallbackTemp === need);
  const step = steps.find(p => !p.offHeat) ?? steps[0]!;
  return SMOKER_TOO_COOL_PICK_METHOD.replace('{food}', name)
    .replace('{step}', step.short.toLowerCase())
    .replace('{need}', String(need))
    .replace('{max}', String(max));
}

/** Everything that follows from phase times: events, warnings, pellets, grate load. Re-run after any live change. */
export function derive(rules: Rules, input: PlanInput, items: PlannedItem[], serveAt: number): Plan {
  const pit = input.pitTempF;
  const warnings: Warning[] = [];
  const events: PlanEvent[] = [];
  let seq = 0;
  // Two or more of the same food: each one's steps start with its label, and warnings use it as the name.
  const labels = itemLabels(
    rules,
    items.map(it => it.input),
  );
  for (const it of items) {
    const label = labels.get(it.input.id);
    if (label) it.label = label;
    else delete it.label;
  }
  const add = (e: Omit<PlanEvent, 'id' | 'alarm' | 'checkStep' | 'critical'> & Partial<PlanEvent>) => {
    const label = e.itemId && labels.get(e.itemId);
    events.push({
      id: `e${seq++}`,
      alarm: false,
      checkStep: false,
      critical: false,
      ...e,
      label: label ? `${label}: ${e.label}` : e.label,
    });
  };
  const nm = (it: PlannedItem) => it.label ?? it.name;
  /** The food mid-sentence: "brisket", "11.5 lb brisket", "St. Louis ribs". */
  const inS = (it: PlannedItem) => it.label ?? inSentence(it.name);
  /** The word that agrees with the food as subject or "it": "Brisket needs", "Chicken wings need" (labels.ts). */
  const say = (it: PlannedItem, one: string, many: string) =>
    agree(rules.foods.find(f => f.id === it.input.foodId)?.plural, one, many);

  const [lo, hi] = rules.tempModel.trustedRangeF;
  if (pit < lo || pit > hi)
    warnings.push({
      code: 'TEMP_UNTRUSTED',
      level: 'warn',
      message: `Times at ${pit}F are a rough guess. The timing model is built on ${lo}-${hi}F.`,
    });

  const smoker = input.cookers.smoker;
  if (smoker) {
    // The plan does not know the display unit (T-082: it decides whether a 9, 18, 27 or 45F step is read in
    // C), so it warns only for a temp that is off the grid either way. Decided: the warning stays as built
    // for 0.3.0 (Jason, 2026-11-17); a stored step unit in 0.3.x is the real fix.
    if (!isSettable(smoker, pit, 'F') && !isSettable(smoker, pit, 'C'))
      warnings.push({ code: 'TEMP_NOT_SETTABLE', level: 'warn', message: `${smoker.name} cannot be set to ${pit}F.` });
  }
  // A missing cooker is said once per food, however many of its steps need it (T-075).
  for (const it of items) {
    const needs = new Set(it.phases.map(p => p.cooker));
    if (needs.has('smoker') && !smoker)
      warnings.push({
        code: 'NO_SMOKER',
        level: 'warn',
        message: `${nm(it)} ${say(it, 'needs', 'need')} a smoker. Add one in Gear.`,
        itemIds: [it.input.id],
      });
    if (needs.has('griddle') && !input.cookers.griddle)
      warnings.push({
        code: 'NO_GRIDDLE',
        level: 'warn',
        message: noGriddle(rules, input, it, nm(it)),
        itemIds: [it.input.id],
      });
    const tooCool = smokerTooCoolLine(rules, input, it, nm(it));
    if (tooCool) warnings.push({ code: 'SMOKER_TOO_COOL', level: 'warn', message: tooCool, itemIds: [it.input.id] });
  }

  for (const it of items) {
    const i = it.input;
    if (i.timingModel === 'totalHours' && i.totalHoursAtF != null && i.totalHoursAtF !== pit)
      warnings.push({
        code: 'TOTAL_HOURS_FIXED',
        level: 'info',
        itemIds: [i.id],
        message: `${nm(it)}: total hours fixed. Temp change does not adjust it.`,
      });
  }

  // A food's own smoker temp floor (rules: minPitTempF). Reported, never corrected: the user picks the temp.
  for (const it of items) {
    const food = rules.foods.find(f => f.id === it.input.foodId);
    const raw = food?.methods.find(m => m.id === it.input.methodId);
    const min = food && raw ? mergeShared(food, raw).minPitTempF : undefined;
    if (min == null) continue;
    const low = it.phases.filter(p => p.cooker === 'smoker' && p.tempF < min).map(p => p.tempF);
    if (low.length)
      warnings.push({
        code: 'TEMP_BELOW_FOOD_MIN',
        level: 'warn',
        itemIds: [it.input.id],
        // "It" is the smoker, whatever the food.
        message: `${nm(it)} ${say(it, 'needs', 'need')} the smoker at ${min}F or hotter. It is set to ${Math.min(...low)}F.`,
      });
  }

  // A size the food's source recommends staying under (whole turkey over 16 lb): said, never enforced.
  for (const it of items) {
    const food = rules.foods.find(f => f.id === it.input.foodId);
    const raw = food?.methods.find(m => m.id === it.input.methodId);
    const size = food && raw ? mergeShared(food, raw).sizeNote : undefined;
    if (size && it.input.quantity > size.aboveLb)
      warnings.push({
        code: 'SIZE_OVER_RECOMMENDED',
        level: 'info',
        itemIds: [it.input.id],
        message: `${nm(it)} ${say(it, 'is', 'are')} ${it.input.quantity} lb. ${size.text}`,
      });
  }

  // Smoker temperature conflicts between items
  const sm = items
    .flatMap(it => it.phases.filter(p => p.cooker === 'smoker').map(p => ({ it, p })))
    .sort((a, b) => a.p.start - b.p.start);
  const seen = new Set<string>();
  for (let i = 0; i < sm.length; i++)
    for (let j = i + 1; j < sm.length; j++) {
      const a = sm[i],
        b = sm[j];
      if (a.it === b.it) continue;
      if (a.p.start < b.p.end && b.p.start < a.p.end && Math.abs(a.p.tempF - b.p.tempF) > CONFLICT_TOLERANCE_F) {
        const key = [a.it.input.id, b.it.input.id].sort().join('|');
        if (seen.has(key)) continue;
        seen.add(key);
        warnings.push({
          code: 'PIT_CONFLICT',
          level: 'warn',
          itemIds: [a.it.input.id, b.it.input.id],
          // No verb to agree with "wings" or "brisket" (Jason, 2026-11-16). Labels are already in sentence case.
          message: `Smoker conflict: ${inS(a.it)} at ${a.p.tempF}F and ${inS(b.it)} at ${b.p.tempF}F at the same time.`,
        });
      }
    }

  // Holds
  for (const it of items) {
    const hold = (serveAt - it.sliceMin * MIN - it.finish) / MIN;
    if (hold > it.holdLimitMin)
      warnings.push({
        code: 'HOLD_TOO_LONG',
        level: it.holdsPoorly ? 'warn' : 'info',
        itemIds: [it.input.id],
        // One warning per food (the Conflicts sheet lists them, Food details shows a food's own).
        message: `${longHold([{ name: inS(it), holdMin: hold, limitMin: it.holdLimitMin }])}${it.holdsPoorly ? ` Move ${say(it, 'it', 'them')} to the griddle or start ${say(it, 'it', 'them')} later.` : ''}${it.holdNote ? ` ${it.holdNote}` : ''}`,
      });
    if (hold < it.restFloorMin - 0.5)
      warnings.push({
        code: 'REST_SHORT',
        level: 'warn',
        itemIds: [it.input.id],
        message: `${nm(it)} only ${say(it, 'gets', 'get')} ${Math.max(0, Math.round(hold))} min of rest, under the ${it.restFloorMin} min minimum.`,
      });
    else if (hold < it.restMin - 0.5)
      warnings.push({
        code: 'REST_REDUCED',
        level: 'info',
        itemIds: [it.input.id],
        message: `${nm(it)} rest drops to ${Math.round(hold)} min. Still OK.`,
      });
  }

  // Grate load (estimate). A food off the heat while the smoker climbs takes no space (T-075).
  let peak = 0;
  const onGrate = sm.filter(x => !x.p.offHeat);
  for (const x of onGrate) {
    const t = x.p.start;
    const active = new Set(onGrate.filter(y => y.p.start <= t && t < y.p.end).map(y => y.it));
    peak = Math.max(
      peak,
      [...active].reduce((a, it) => a + it.footprintSqIn, 0),
    );
  }
  if (smoker?.mainGrateSqIn) {
    const total = smoker.mainGrateSqIn + (smoker.upperRackSqIn ?? 0);
    if (peak > total)
      warnings.push({
        code: 'SPACE_OVER',
        level: 'warn',
        message: `About ${Math.round(peak)} sq in of food at once, more than the ${total} sq in available.`,
      });
    else if (peak > smoker.mainGrateSqIn * 0.95)
      warnings.push({
        code: 'SPACE_UPPER',
        level: 'info',
        message: `About ${Math.round(peak)} sq in at once. Plan on the upper rack.`,
      });
  }

  // Smoker events and pellets
  let fireAt: number | null = null,
    pitOffAt: number | null = null,
    pellets = 0;
  if (sm.length && smoker) {
    const first = sm[0].p;
    fireAt = first.start - smoker.preheatMin * MIN;
    pitOffAt = Math.max(...sm.map(x => x.p.end));
    add({ at: fireAt, kind: 'fire', label: `Fire the smoker to ${first.tempF}F.`, alarm: true, critical: true });
    let cur = first.tempF;
    for (const x of sm) {
      if (x.p.tempF !== cur) {
        if (!x.p.setsPit)
          add({
            at: needStart(x.p),
            kind: 'setPit',
            label: `Set the smoker to ${x.p.tempF}F.`,
            alarm: true,
            critical: true,
          });
        cur = x.p.tempF;
      }
    }
    if (smoker.hopperLb) {
      let level = smoker.hopperLb;
      for (let t = fireAt; t < pitOffAt; t += 5 * MIN) {
        const act = sm.filter(x => x.p.start <= t && t < x.p.end);
        const temp = act.length ? Math.max(...act.map(x => x.p.tempF)) : pit;
        const use = ((temp >= 325 ? smoker.pelletLbPerHrHigh : smoker.pelletLbPerHrLow) * 5) / 60;
        pellets += use;
        level -= use;
        if (level < smoker.hopperLb * REFILL_AT_FRACTION) {
          add({
            at: t - 30 * MIN,
            kind: 'refill',
            label: 'Top off the hopper. It runs low in about 30 min.',
            alarm: true,
            critical: true,
          });
          level = smoker.hopperLb;
        }
      }
    }
    if (smoker.hopperLb && pellets > smoker.hopperLb)
      warnings.push({
        code: 'PELLETS_OVER_HOPPER',
        level: 'info',
        message: `This cook burns about ${Math.round(pellets)} lb of pellets, more than the ${smoker.hopperLb} lb hopper holds. Top off when the refill alert rings.`,
      });
    add({ at: pitOffAt, kind: 'pitOff', label: 'Smoker done. Run the shutdown cycle.' });
  }

  const gp = items.flatMap(it => it.phases.filter(p => p.cooker === 'griddle'));
  let griddleOnAt: number | null = null;
  if (gp.length) {
    griddleOnAt = Math.min(...gp.map(p => p.start)) - (input.cookers.griddle?.preheatMin ?? 15) * MIN;
    add({
      at: griddleOnAt,
      kind: 'griddleOn',
      label: 'Fire the griddle. Set a hot zone and a cooler zone.',
      alarm: true,
    });
  }

  const holders = items.filter(it => it.restMin >= 15 || it.extraHoldMin > 0);
  if (holders.length && input.cookers.oven && input.cookers.oven.holdIn !== 'cooler') {
    const t = Math.min(...holders.map(it => it.finish)) - OVEN_LEAD_MIN * MIN;
    add({ at: t, kind: 'ovenOn', label: `Oven to ${input.cookers.oven.lowestTempF}F for holding.`, alarm: true });
  }

  for (const it of items) {
    const start = Math.min(...it.phases.map(p => p.start));
    for (const pr of it.prep) add({ at: start - pr.leadMin * MIN, kind: 'prep', label: pr.label, itemId: it.input.id });
    it.phases.forEach((p, i) => {
      add({
        at: p.start,
        kind: 'phase',
        label: p.label,
        itemId: it.input.id,
        phaseId: p.id,
        alarm: true,
        checkStep: p.checkStep,
        critical: isHigh(pit, p) || i === 0,
      });
      const next = it.phases[i + 1];
      if (next && next.start > p.end)
        add({
          at: p.end,
          kind: 'phaseEnd',
          label: `${it.name} off the smoker. Tent and hold until the next step.`,
          itemId: it.input.id,
          phaseId: p.id,
          alarm: true,
        });
    });
    add({
      at: it.finish,
      kind: 'pull',
      label: it.pullLabel,
      itemId: it.input.id,
      alarm: true,
      checkStep: it.pullCheckStep,
      critical: true,
    });
    if (it.sliceMin)
      add({
        at: serveAt - it.sliceMin * MIN,
        kind: 'slice',
        label: `Slice or plate the ${inSentence(it.name)}.`,
        itemId: it.input.id,
        alarm: true,
      });
  }
  add({ at: serveAt, kind: 'serve', label: 'Serve.', alarm: true, critical: true });

  const order: Record<string, number> = {
    prep: 0,
    ovenOn: 1,
    griddleOn: 1,
    fire: 1,
    setPit: 2,
    refill: 2,
    phase: 3,
    phaseEnd: 3,
    pull: 4,
    slice: 5,
    pitOff: 6,
    serve: 7,
  };
  events.sort((a, b) => a.at - b.at || order[a.kind] - order[b.kind]);

  return {
    serveAt,
    pitTempF: pit,
    items,
    events,
    warnings,
    fireAt,
    pitOffAt,
    griddleOnAt,
    pelletsLb: pellets,
    peakFootprintSqIn: peak,
  };
}
