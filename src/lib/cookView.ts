// What the Cook tab shows, derived from the plan and the clock. Pure: `now` is passed in.

import type { Plan, PlannedItem, Warning } from '../../engine/types.ts';
import { inSentence, longHold, type HeldFood } from '../../engine/labels.ts';
import { CONFLICT_TOLERANCE_F } from '../../engine/plan.ts';
import { smokerConflicts, smokerOverlaps } from '../../engine/live.ts';
import { fmtDuration, fmtTemp, fmtTime, tx, type Units } from './format.ts';

const MIN = 60_000,
  HR = 60 * MIN;
/** Five minutes or more off the original plan reads as Behind or Ahead. */
export const DRIFT_MIN = 5;

export type CookStatus = { tone: 'ok' | 'warn'; label: 'On plan' | 'Behind' | 'Ahead' };

export function cookStatus(dueAt: number | null, drift: number, now: number): CookStatus {
  if (dueAt != null && now > dueAt) return { tone: 'warn', label: 'Behind' };
  if (drift >= DRIFT_MIN) return { tone: 'warn', label: 'Behind' };
  if (drift <= -DRIFT_MIN) return { tone: 'ok', label: 'Ahead' };
  return { tone: 'ok', label: 'On plan' };
}

/**
 * "in 1 hr 12 min", "now", "12 min overdue". Whole minutes, no seconds. Wrap only between "1 hr" and "12 min".
 * A day or more away reads in days and whole hours, to the nearest hour: "in 1 day 22 hr", "in 3 days"
 * (Jason, 2026-11-15: "40 hours and 50 minutes" is hard to read).
 */
export function countdown(dueAt: number, now: number): string {
  const d = dueAt - now;
  if (d >= 0) {
    const m = Math.ceil(d / MIN);
    if (m >= 24 * 60) {
      const hours = Math.round(m / 60),
        days = Math.floor(hours / 24),
        rest = hours % 24;
      return `in ${days} ${days === 1 ? 'day' : 'days'}${rest ? ` ${rest} hr` : ''}`;
    }
    return m < 1 ? 'now' : `in ${fmtDuration(m)}`;
  }
  return `${fmtDuration(Math.max(1, Math.floor(-d / MIN)))} overdue`;
}

/** Overline above the Next up title. */
export function overline(dueAt: number, checkStep: boolean, now: number): string {
  if (now > dueAt + MIN) return `Overdue since ${fmtTime(dueAt)}`;
  return `${checkStep ? 'Check at' : 'At'} ${fmtTime(dueAt)}`;
}

/** Minutes between off heat and slicing or serving. */
export const holdMin = (p: Plan, itemId: string): number => {
  const it = p.items.find(i => i.input.id === itemId);
  return it ? Math.round((p.serveAt - it.sliceMin * MIN - it.finish) / MIN) : 0;
};

/** Subtitles for Keep serve / Move serve: what happens to this food's hold or to serve time. */
export function holdImpact(before: Plan, after: Plan, itemId: string): string {
  const name = before.items.find(i => i.input.id === itemId)?.name ?? 'Food';
  const serveMoved = Math.round((after.serveAt - before.serveAt) / MIN);
  if (serveMoved)
    return `Serve ${fmtTime(after.serveAt)}, ${serveMoved > 0 ? 'later' : 'earlier'} by ${fmtDuration(Math.abs(serveMoved))}.`;
  const a = holdMin(before, itemId),
    b = holdMin(after, itemId);
  if (b < 0) return `${name}: off heat ${fmtDuration(-b)} after serve.`;
  if (a === b) return `${name} holds ${fmtDuration(b)}, as planned.`;
  return `${name} holds ${fmtDuration(Math.max(0, b))} instead of ${fmtDuration(Math.max(0, a))}.`;
}

/* ---------- Lane chart ---------- */

type Tone = 'smoke' | 'smoke2' | 'hot' | 'griddle' | 'oven' | 'hold';
export interface ViewLane {
  id: string;
  title: string;
  subtitle: string;
  segments: { start: number; end: number; label?: string; tone: Tone }[];
}

const HOT_OVER_F = 50;

function segments(it: PlannedItem, plan: Plan, u: Units) {
  let smoke = 0;
  const out: ViewLane['segments'] = it.phases.map(p => {
    // Off the heat while the smoker climbs (T-075): drawn as a hold, the food is not on the smoker.
    if (p.offHeat) return { start: p.start, end: p.end, tone: 'hold', label: 'hold' };
    const label = /^\d+F$/.test(p.short) ? fmtTemp(p.tempF, u, true) : p.short.toLowerCase();
    if (p.cooker === 'griddle' || p.cooker === 'oven') return { start: p.start, end: p.end, tone: p.cooker, label };
    const tone: Tone = p.tempF > plan.pitTempF + HOT_OVER_F ? 'hot' : smoke++ ? 'smoke2' : 'smoke';
    return { start: p.start, end: p.end, tone, label };
  });
  const holdEnd = plan.serveAt - it.sliceMin * MIN;
  if (holdEnd - it.finish >= 10 * MIN)
    out.push({ start: it.finish, end: holdEnd, tone: 'hold', label: it.restMin ? 'rest' : 'hold' });
  return out;
}

/** The Cook tab's chart starts this long before now (T-108), down to the quarter hour. */
const LEAD_MIN = 15;
/** And shows at most this much (Jason, 2026-11-23: not 4 hours, and not uncapped). */
const SPAN_MAX = 6 * HR;
const QUARTER = 15 * MIN;

/** Down to the quarter hour on the wall clock. */
const quarterDown = (ms: number) => {
  const d = new Date(ms);
  d.setMinutes(Math.floor(d.getMinutes() / 15) * 15, 0, 0);
  return d.getTime();
};

/**
 * Chart window. Without `now` (no cook running) it is the whole cook: the top of the hour of the first step
 * (fire, griddle or first phase) to serve. During a cook (T-108; Jason, 2026-11-23) it starts 15 min before
 * now, down to the quarter hour, so steps already past drop off the left: never earlier than the whole cook's
 * start (before the first step it is that hour) and never later than an hour before serve (in the last hour,
 * and past serve, it is that hour). It ends at serve, or 6 hours after its start if that is sooner, so early
 * in a long cook the next steps are not squeezed and serve comes into view as time passes.
 */
export function laneWindow(plan: Plan, now?: number): { from: number; to: number } {
  const starts = [plan.fireAt, plan.griddleOnAt, ...plan.items.flatMap(it => it.phases.map(p => p.start))].filter(
    (x): x is number => x != null,
  );
  const d = new Date(Math.min(plan.serveAt - HR, ...starts));
  d.setMinutes(0, 0, 0);
  const whole = d.getTime();
  if (now == null) return { from: whole, to: plan.serveAt };
  const from = Math.max(whole, quarterDown(Math.min(now - LEAD_MIN * MIN, plan.serveAt - HR)));
  return { from, to: Math.min(plan.serveAt, from + SPAN_MAX) };
}

export function lanes(plan: Plan, u: Units, cookerName: (kind: string) => string): ViewLane[] {
  return plan.items.map(it => ({
    id: it.input.id,
    title: shortName(it.name),
    subtitle: cookerName(it.phases[0]?.cooker ?? 'smoker'),
    segments: segments(it, plan, u),
  }));
}

const shortHour = (ms: number) => {
  const d = new Date(ms),
    h = d.getHours(),
    m = d.getMinutes();
  return `${h % 12 || 12}${m ? `:${String(m).padStart(2, '0')}` : ''}${h < 12 ? 'a' : 'p'}`;
};

/**
 * A tick label's share of the chart, for keeping labels apart: about 5% a character at 130% (4.4% on the
 * 411 dp emulator; a narrower phone needs more), a colon half that, and 3% between two labels.
 */
const CHAR = 0.05;
const GAP = 0.03;
const labelWidth = (s: string) => (s.length - (s.includes(':') ? 0.5 : 0)) * CHAR;

/**
 * Ticks for the chart: its start at the left edge, serve at the right edge, and between them every half hour
 * (a window of 2 hr or less), every hour (4 hr or less) or every few hours so there are at most five, counted
 * from the start's hour (or half hour). A tick whose label would run into its neighbor's at 130% is left
 * out; if two between the ends would, the next wider step is used. "10a", "12p", "2:15p", "5:30p".
 */
export function laneTicks(from: number, to: number): { at: number; label: string }[] {
  const share = (t: number) => (t - from) / (to - from);
  const first = { at: from, label: shortHour(from) };
  const last = { at: to, label: shortHour(to) };
  const leftEnd = labelWidth(first.label) + GAP;
  const rightStart = 1 - labelWidth(last.label) - GAP;
  for (const step of [30 * MIN, ...Array.from({ length: 24 }, (_, i) => (i + 1) * HR)]) {
    if (step < (to - from) / 4) continue;
    const unit = Math.min(step, HR);
    // Counted from the start's whole hour (or half hour) on the wall clock, or the first one after it.
    let t = quarterDown(from);
    while (t < from || new Date(t).getMinutes() % (unit / MIN) !== 0) t += QUARTER;
    if (t === from) t += step;
    const between: { at: number; label: string; a: number; b: number }[] = [];
    for (; t < to; t += step) {
      const label = shortHour(t),
        half = labelWidth(label) / 2,
        x = share(t);
      if (x - half >= leftEnd && x + half <= rightStart) between.push({ at: t, label, a: x - half, b: x + half });
    }
    if (between.every((x, i) => i === 0 || x.a - between[i - 1]!.b >= GAP))
      return [first, ...between.map(({ at, label }) => ({ at, label })), last];
  }
  return [first, last];
}

/** "Today", "Tomorrow" or "Sat". */
export function dayWord(ms: number, now: number): string {
  const day = (t: number) => {
    const d = new Date(t);
    d.setHours(0, 0, 0, 0);
    return d.getTime();
  };
  const diff = Math.round((day(ms) - day(now)) / (24 * HR));
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Tomorrow';
  return new Intl.DateTimeFormat('en-US', { weekday: 'short' }).format(ms);
}

/** "10 AM" or "10:30 AM" */
export const hourText = (ms: number) => fmtTime(ms).replace(':00', '');

/* ---------- Shared smoker note ---------- */

export interface OverlapNote {
  band: { start: number; end: number; laneIds: string[] };
  lead: string;
  rest: string;
}

/** "Chicken wings" -> "Wings": lane labels and notes are narrow. */
export const shortName = (name: string) => {
  const n = name.replace(/^Chicken /, '');
  return n.charAt(0).toUpperCase() + n.slice(1);
};

const list = (names: string[]) =>
  names.length < 3 ? names.join(' and ') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/**
 * The next stretch where foods share the smoker, worded as in mockup 12:
 * "3:15 to 3:40 PM: brisket and wings share the smoker at 225F." + "Brisket comes off before the pit climbs to 400F."
 *
 * When the foods in that stretch need temps too far apart (a smoker conflict, T-069) the note is about the
 * conflict instead, with its own times and band: "3:15 to 3:40 PM: smoker conflict, brisket at 225F and
 * wings at 400F." (Jason, 2026-11-16).
 *
 * A food off the heat while the smoker climbs (T-075) shares no smoker space, but the climb is a clash with a
 * food still on at a lower temp (Jason, 2026-11-17), so the climb counts when finding the stretch a conflict
 * is in: the stretch where the tri-tip smokes beside the brisket and then climbs while it is still on reads
 * as the conflict, like wings.
 */
export function overlapNote(plan: Plan, now: number, u: Units): OverlapNote | null {
  const near = smokerOverlaps(plan, { withClimb: true }).find(x => x.end > now);
  const clash = near && smokerConflicts(plan).find(c => c.end > now && c.start < near.end && c.end > near.start);
  const span = (start: number, end: number) => {
    const a = fmtTime(start),
      b = fmtTime(end);
    return `${a.slice(-2) === b.slice(-2) ? a.slice(0, -3) : a} to ${b}`;
  };
  if (clash) {
    const foods = clash.foods.map(f => {
      const it = plan.items.find(i => i.input.id === f.itemId);
      return `${it ? inSentence(shortName(it.name)) : 'food'} at ${fmtTemp(f.tempF, u, true)}`;
    });
    return {
      band: { start: clash.start, end: clash.end, laneIds: clash.foods.map(f => f.itemId).sort() },
      lead: `${span(clash.start, clash.end)}: smoker conflict, ${list(foods)}.`,
      rest: '',
    };
  }
  const o = smokerOverlaps(plan).find(x => x.end > now);
  if (!o) return null;
  const items = plan.items.filter(i => o.itemIds.includes(i.input.id));
  const names = items.map(i => inSentence(shortName(i.name)));
  const temp = Math.min(...o.tempsF);
  const lead = `${span(o.start, o.end)}: ${list(names)} share the smoker at ${fmtTemp(temp, u, true)}.`;
  // One food comes off where the stretch ends, and another later needs the pit hotter.
  const leaving = items.find(i => Math.abs(i.finish - o.end) < MIN);
  const climbing = items
    .filter(i => i !== leaving)
    .flatMap(i => i.phases)
    .filter(p => p.cooker === 'smoker' && p.start >= o.end - MIN && p.tempF > temp)
    .sort((x, y) => x.start - y.start)[0];
  const rest =
    leaving && climbing
      ? `${cap(leaving.name)} comes off before the pit climbs to ${fmtTemp(climbing.tempF, u, true)}.`
      : '';
  return { band: { start: o.start, end: o.end, laneIds: o.itemIds }, lead, rest };
}

/* ---------- Running behind or ahead ---------- */

/**
 * One line under Keep / Move serve (mockup 13): "Brisket hold drops from 60 to 30 min. Still OK."
 * Names the food whose hold changes most; warns when it falls under that food's shortest rest.
 */
export function shiftImpact(before: Plan, after: Plan): { tone: 'ok' | 'warn'; text: string } | null {
  const moved = Math.round((after.serveAt - before.serveAt) / MIN);
  if (moved) return { tone: 'ok', text: `Serve moves to ${fmtTime(after.serveAt)}. Holds stay as planned.` };
  const changes = before.items
    .map(it => ({ it, a: holdMin(before, it.input.id), b: holdMin(after, it.input.id) }))
    .filter(x => x.a !== x.b)
    .sort((x, y) => Math.abs(y.b - y.a) - Math.abs(x.b - x.a));
  const top = changes[0];
  if (!top) return null;
  const name = shortName(top.it.name);
  const b = Math.max(0, top.b);
  const verb = b < top.a ? 'drops' : 'grows';
  const floor = top.it.restFloorMin;
  const short = b < floor;
  return {
    tone: short ? 'warn' : 'ok',
    text: `${name} hold ${verb} from ${fmtDuration(top.a)} to ${fmtDuration(b)}. ${short ? `Under its ${fmtDuration(floor)} minimum rest.` : 'Still OK.'}`,
  };
}

/* ---------- Warnings made during the cook (T-069) ---------- */

/**
 * One banner: every sentence in `text`, and the warnings it speaks for (what OK hides). With both kinds, a
 * line break ("\n") separates the conflicts from the long holds.
 */
export interface LiveWarnings {
  keys: string[];
  text: string;
}

/** A warning is the same warning while its code and foods are the same; its wording may change. */
export const warningKey = (w: Warning) => `${w.code}:${[...(w.itemIds ?? [])].sort().join('|')}`;

/** Does the plan still have a stretch ahead where these two foods need the smoker too far apart? */
function conflictAhead(plan: Plan, ids: string[], now: number): boolean {
  return smokerConflicts(plan).some(c => {
    if (c.end <= now) return false;
    const temps = c.foods.filter(f => ids.includes(f.itemId)).map(f => f.tempF);
    return temps.length > 1 && Math.max(...temps) - Math.min(...temps) > CONFLICT_TOLERANCE_F;
  });
}

/**
 * The holds past their limit as one sentence, in the engine's words (`longHold`): "Long hold: brisket 6 hr
 * 10 min, limit 4 hr. Keep it above 140F." or, for several foods, "Long hold: brisket 5 hr 10 min (limit
 * 4 hr, keep above 140F), chicken wings 35 min (limit 30)." One food's hold note follows the line; with
 * several, each food's inline note goes in its own brackets (none for an item saved before it existed).
 * Nothing about the griddle or starting later: neither can be done mid-cook.
 */
function holdsSentence(plan: Plan, itemIds: string[]): string {
  const items = itemIds.flatMap(id => plan.items.filter(i => i.input.id === id));
  const foods: HeldFood[] = items.map(it => ({
    name: it.label ?? inSentence(it.name),
    // Unrounded: the sentence rounds the hold up itself.
    holdMin: (plan.serveAt - it.sliceMin * MIN - it.finish) / MIN,
    limitMin: it.holdLimitMin,
    holdNoteInline: it.holdNoteInline,
  }));
  const line = longHold(foods);
  return items.length === 1 && items[0].holdNote ? `${line} ${items[0].holdNote}` : line;
}

/**
 * What the Live cook banner says (Jason, 2026-11-16): the smoker conflicts and the holds past their limit
 * that the plan has now and did not have at Start cook (`original`), less the ones hidden with OK (`seen`).
 * Conflicts first, in the engine's words (one sentence per pair of foods, all on one line); then, on the next
 * line, every long hold in one sentence. A conflict whose stretch is over is left out. Null when there is
 * nothing to say.
 */
export function liveWarnings(
  plan: Plan,
  original: Plan,
  seen: readonly string[],
  now: number,
  u: Units,
): LiveWarnings | null {
  const had = new Set((original.warnings ?? []).map(warningKey));
  const hidden = new Set(seen ?? []);
  const keys: string[] = [],
    conflicts: string[] = [],
    held: string[] = [];
  for (const w of plan.warnings ?? []) {
    const key = warningKey(w);
    if (had.has(key) || hidden.has(key) || keys.includes(key)) continue;
    const ids = w.itemIds ?? [];
    if (w.code === 'PIT_CONFLICT' && conflictAhead(plan, ids, now)) {
      keys.push(key);
      conflicts.push(w.message);
    }
  }
  for (const w of plan.warnings ?? []) {
    const key = warningKey(w);
    const id = w.itemIds?.[0];
    if (w.code !== 'HOLD_TOO_LONG' || had.has(key) || hidden.has(key) || keys.includes(key)) continue;
    if (id == null || !plan.items.some(i => i.input.id === id)) continue;
    keys.push(key);
    held.push(id);
  }
  if (!keys.length) return null;
  // Each kind on a line of its own (T-081, Jason 2026-11-16): the conflict sentences together on the first,
  // the long holds on the next. One text, so the banner stays one alert that reads both.
  const parts = [conflicts.join(' '), held.length ? holdsSentence(plan, held) : ''].filter(Boolean);
  return { keys, text: tx(parts.join('\n'), u) };
}
