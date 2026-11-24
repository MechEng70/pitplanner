// The Cook tab's lane chart window and its ticks (T-108; Jason, 2026-11-23): during a cook the chart starts a
// little before now and ends at serve, so what is left fills the width.
import { laneTicks, laneWindow } from './cookView';
import { fmtTime } from './format';
import { AT_1023, MIN, cookAt } from '@/test/cook';

const HR = 60 * MIN;
/** The mockup cook: fire 6:20 AM, brisket on 6:40 AM, serve 5:00 PM Eastern, Sat Nov 14, 2026. */
const plan = cookAt(AT_1023).plan;
/** A wall-clock time on the fixture's Saturday, Eastern (UTC-5 in November). */
const at = (h: number, m = 0) => Date.UTC(2026, 10, 14, h + 5, m);
const shown = (w: { from: number; to: number }) => `${fmtTime(w.from)} to ${fmtTime(w.to)}`;
const labels = (from: number, to: number) => laneTicks(from, to).map(t => t.label);

describe('laneWindow', () => {
  test('without a now (no cook running) it is the whole cook: the hour of the first step to serve', () => {
    expect(shown(laneWindow(plan))).toBe('6:00 AM to 5:00 PM');
  });

  // Jason, 2026-11-23: at most 6 hours, so early in a long cook the next steps are not squeezed either.
  test('before the first step it is the hour of the first step to 6 hours later', () => {
    expect(shown(laneWindow(plan, at(-6)))).toBe('6:00 AM to 12:00 PM'); // the evening before
    expect(shown(laneWindow(plan, at(6)))).toBe('6:00 AM to 12:00 PM');
    expect(shown(laneWindow(plan, at(6, 29)))).toBe('6:00 AM to 12:00 PM');
  });

  test('mid-cook it starts 15 min before now, down to the quarter hour, for 6 hours or to serve', () => {
    expect(shown(laneWindow(plan, at(6, 40)))).toBe('6:15 AM to 12:15 PM');
    expect(shown(laneWindow(plan, AT_1023))).toBe('10:00 AM to 4:00 PM');
    expect(shown(laneWindow(plan, at(11)))).toBe('10:45 AM to 4:45 PM');
    // Serve comes into view once it is 6 hours or less from the start.
    expect(shown(laneWindow(plan, at(11, 15)))).toBe('11:00 AM to 5:00 PM');
    const early = { ...plan, serveAt: plan.serveAt - 30 * MIN }; // 4:30 PM
    expect(shown(laneWindow(early, at(11)))).toBe('10:45 AM to 4:30 PM');
    // The picture Jason judged (t075-lanes-climb.png): 2:40 PM.
    expect(shown(laneWindow(plan, at(14, 40)))).toBe('2:15 PM to 5:00 PM');
    expect(shown(laneWindow(plan, at(14, 30)))).toBe('2:15 PM to 5:00 PM');
    expect(shown(laneWindow(plan, at(14, 44)))).toBe('2:15 PM to 5:00 PM');
    expect(shown(laneWindow(plan, at(14, 45)))).toBe('2:30 PM to 5:00 PM');
  });

  test('in the last hour, and past serve, it is the hour before serve', () => {
    expect(shown(laneWindow(plan, at(15, 30)))).toBe('3:15 PM to 5:00 PM');
    expect(shown(laneWindow(plan, at(16, 20)))).toBe('4:00 PM to 5:00 PM');
    expect(shown(laneWindow(plan, at(17)))).toBe('4:00 PM to 5:00 PM');
    expect(shown(laneWindow(plan, at(19)))).toBe('4:00 PM to 5:00 PM');
  });

  test('a serve off the quarter hour: the start is still on a quarter hour', () => {
    const late = { ...plan, serveAt: plan.serveAt + 10 * MIN }; // 5:10 PM
    expect(shown(laneWindow(late, at(18)))).toBe('4:00 PM to 5:10 PM');
    expect(shown(laneWindow(late, at(13, 7)))).toBe('12:45 PM to 5:10 PM');
  });
});

describe('laneTicks', () => {
  test('6 hours reads in whole hours, every 2 hr', () => {
    expect(labels(at(6), at(12))).toEqual(['6a', '8a', '10a', '12p']);
    expect(labels(at(10), at(16))).toEqual(['10a', '12p', '2p', '4p']);
    // "11a" is too close to "10:45a", "3p" to "4:45p".
    expect(labels(at(10, 45), at(16, 45))).toEqual(['10:45a', '1p', '4:45p']);
  });

  test('the whole cook reads as before: every 3 hr from the start, then serve', () => {
    expect(labels(at(6), at(17))).toEqual(['6a', '9a', '12p', '3p', '5p']);
  });

  test('the first tick is the start, on whole hours after it', () => {
    // 4p would run into the serve tick.
    expect(labels(at(10), at(17))).toEqual(['10a', '12p', '2p', '5p']);
    // 2:15 PM: 3p sits too close to the "2:15p" at the left edge to read.
    expect(labels(at(14, 15), at(17))).toEqual(['2:15p', '4p', '5p']);
  });

  test('under 2 hr: half hours', () => {
    expect(labels(at(16), at(17))).toEqual(['4p', '4:30p', '5p']);
    expect(labels(at(15, 30), at(17))).toEqual(['3:30p', '4p', '4:30p', '5p']);
    expect(labels(at(15), at(17))).toEqual(['3p', '3:30p', '4p', '4:30p', '5p']);
  });

  test('no two labels overlap at 130%: each is about 5% of the chart a character', () => {
    // A label's share of the chart: 5% a character, a colon half that; 3% between two labels.
    const width = (s: string) => (s.length - (s.includes(':') ? 0.5 : 0)) * 0.05;
    for (const [from, to] of [
      [at(6), at(17)],
      [at(6), at(12)],
      [at(6, 15), at(12, 15)],
      [at(10, 45), at(16, 45)],
      [at(23), at(29)],
      [at(6), at(18, 25)],
      [at(10), at(17)],
      [at(12, 45), at(17, 10)],
      [at(14, 15), at(17)],
      [at(15, 15), at(17)],
      [at(16), at(17)],
    ] as const) {
      const ticks = laneTicks(from, to);
      const spans = ticks.map((t, i) => {
        const x = (t.at - from) / (to - from),
          w = width(t.label);
        // The first starts at the left edge, the last (serve) ends at the right edge, the rest are centered.
        return i === 0 ? [x, x + w] : i === ticks.length - 1 ? [1 - w, 1] : [x - w / 2, x + w / 2];
      });
      for (let i = 1; i < spans.length; i++) expect(spans[i]![0]! - spans[i - 1]![1]!).toBeGreaterThanOrEqual(0.03);
      expect(ticks[0]!.at).toBe(from);
      expect(ticks[ticks.length - 1]!.at).toBe(to);
    }
  });

  test('at most five labels', () => {
    for (let h = 1; h <= 24; h++) expect(laneTicks(at(0), at(0) + h * HR).length).toBeLessThanOrEqual(5);
  });
});
