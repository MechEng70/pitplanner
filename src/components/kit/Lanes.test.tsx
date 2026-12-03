import { fireEvent, render, screen } from '@testing-library/react-native';
import { Dimensions, StyleSheet } from 'react-native';
import { Lanes, type Lane } from './Lanes';
import { BAND_FILL } from './surfaces';

const HR = 3_600_000;
const FROM = Date.UTC(2026, 10, 14, 15, 0); // 10 AM Eastern
const TO = FROM + 10 * HR;
const lanes: Lane[] = [
  {
    id: 'b',
    title: 'Brisket',
    subtitle: 'Smoker',
    segments: [
      { start: FROM - 3 * HR, end: FROM + 2 * HR, tone: 'smoke', label: 'smoke' },
      { start: FROM + 2 * HR, end: FROM + 7 * HR, tone: 'smoke2', label: 'wrapped' },
      { start: FROM + 7 * HR, end: FROM + 9 * HR, tone: 'hold', label: 'rest' },
    ],
  },
  {
    id: 'w',
    title: 'Wings',
    subtitle: 'Smoker',
    segments: [
      { start: FROM + 6.5 * HR, end: FROM + 9 * HR, tone: 'smoke', label: 'smoke' },
      { start: FROM + 9 * HR, end: FROM + 9.5 * HR, tone: 'hot', label: '400F' },
    ],
  },
  {
    id: 'c',
    title: 'Breasts',
    subtitle: 'Griddle',
    segments: [{ start: FROM + 9.5 * HR, end: FROM + 9.7 * HR, tone: 'griddle' }],
  },
  {
    id: 'old',
    title: 'Ribs',
    subtitle: 'Smoker',
    segments: [{ start: FROM - 5 * HR, end: FROM - HR, tone: 'smoke', label: 'smoke' }],
  },
];
const ticks = [
  { at: FROM, label: '10a' },
  { at: FROM + 2 * HR, label: '12p' },
  { at: TO, label: '8p' },
];
const style = (id: string) => StyleSheet.flatten(screen.getByTestId(id, { includeHiddenElements: true }).props.style);
const show = (props: Partial<React.ComponentProps<typeof Lanes>> = {}) =>
  render(<Lanes lanes={lanes} from={FROM} to={TO} now={FROM + HR} ticks={ticks} {...props} />);

test('each food has a lane with its name and cooker; phases sit at their share of the window', async () => {
  await show();
  for (const name of ['Brisket', 'Wings', 'Breasts', 'Griddle']) expect(screen.getByText(name)).toBeOnTheScreen();
  // A phase that began before the window is cut at its left edge.
  expect(style('seg-b-0')).toMatchObject({ left: '0%', width: '20%' });
  expect(style('seg-b-1')).toMatchObject({ left: '20%', width: '50%' });
  expect(style('seg-w-0')).toMatchObject({ left: '65%', width: '25%' });
  expect(screen.getByText('wrapped')).toBeOnTheScreen();
  expect(screen.getByText('rest')).toBeOnTheScreen();
});

test('a phase too narrow for its label has none, and a phase outside the window is not drawn', async () => {
  await show();
  expect(screen.getByTestId('seg-w-1')).toBeOnTheScreen();
  expect(screen.queryByText('400F')).toBeNull();
  expect(screen.queryByTestId('seg-old-0')).toBeNull();
});

test('the now line sits at the current time and is gone outside the window', async () => {
  const r = await show();
  expect(style('lane-now')).toMatchObject({ left: '10%' });
  await r.rerender(<Lanes lanes={lanes} from={FROM} to={TO} now={TO + HR} ticks={ticks} />);
  expect(screen.queryByTestId('lane-now', { includeHiddenElements: true })).toBeNull();
});

test('the band spans the lanes that share the smoker, from its start to its end', async () => {
  await show({ band: { start: FROM + 6.5 * HR, end: FROM + 7 * HR, laneIds: ['b', 'w'] } });
  // Two lanes from the first (46 dp each at the normal font size), 4 dp above and below them.
  const laneH = Math.round(46 * Math.max(1, Dimensions.get('window').fontScale));
  expect(style('lane-band')).toMatchObject({
    left: '65%',
    width: '5%',
    top: -4,
    height: 2 * laneH + 8,
    backgroundColor: BAND_FILL,
  });
});

test('no band for a single lane', async () => {
  await show({ band: { start: FROM, end: FROM + HR, laneIds: ['b'] } });
  expect(screen.queryByTestId('lane-band', { includeHiddenElements: true })).toBeNull();
});

test('ticks are numbers that never wrap: the first starts at the left edge, the last ends at the right edge', async () => {
  await show();
  for (const t of ['10a', '12p', '8p'])
    expect(StyleSheet.flatten(screen.getByText(t).props.style)).toMatchObject({ fontVariant: ['tabular-nums'] });
  expect(StyleSheet.flatten(screen.getByText('10a').props.style)).toMatchObject({ left: '0%' });
  expect(StyleSheet.flatten(screen.getByText('12p').props.style)).toMatchObject({
    left: '20%',
    transform: [{ translateX: '-50%' }],
  });
  expect(StyleSheet.flatten(screen.getByText('8p').props.style)).toMatchObject({ right: 0 });
});

// Emulator, 115%, 2026-11-15: the 4 PM tick ran into the serve tick ("4p6:25p").
test('an hour tick near the end is left out, so it cannot run into the serve tick', async () => {
  await show({
    ticks: [
      { at: FROM, label: '10a' },
      { at: FROM + 8 * HR, label: '6p' },
      { at: TO, label: '8p' },
    ],
  });
  expect(screen.getByText('10a')).toBeOnTheScreen();
  expect(screen.queryByText('6p')).toBeNull();
  expect(screen.getByText('8p')).toBeOnTheScreen();
});

// T-108: during a cook the window starts a little before now, so a lane's past and a shared stretch can fall
// before it.
describe('a window that starts mid-cook (T-108)', () => {
  test('the band is cut at the left edge when it began before the window', async () => {
    await show({ band: { start: FROM - HR, end: FROM + HR, laneIds: ['b', 'w'] } });
    expect(style('lane-band')).toMatchObject({ left: '0%', width: '10%' });
  });

  test('a band that ended before the window is not drawn', async () => {
    await show({ band: { start: FROM - 2 * HR, end: FROM - HR, laneIds: ['b', 'w'] } });
    expect(screen.queryByTestId('lane-band', { includeHiddenElements: true })).toBeNull();
  });

  test('a band that starts after the window is not drawn', async () => {
    await show({ band: { start: TO + HR, end: TO + 2 * HR, laneIds: ['b', 'w'] } });
    expect(screen.queryByTestId('lane-band', { includeHiddenElements: true })).toBeNull();
  });

  test('a food done before the window keeps its row, empty, so the foods below it stay put', async () => {
    await show();
    expect(screen.getByText('Ribs')).toBeOnTheScreen();
    expect(screen.queryByTestId('seg-old-0')).toBeNull();
    // Ribs is the fourth row: with no band the rows are in the order given.
    const names = screen.getAllByText(/^(Brisket|Wings|Breasts|Ribs)$/).map(t => t.props.children);
    expect(names).toEqual(['Brisket', 'Wings', 'Breasts', 'Ribs']);
  });

  test('the now line just inside the left edge still shows', async () => {
    await show({ now: FROM + 15 * 60_000 });
    expect(style('lane-now')).toMatchObject({ left: '2.5%' });
  });
});

// Jason, 2026-11-30: at 130% the brisket's "wrapped" was drawn as "wrappe". A label is shown whole or not at
// all: its own width (it is laid out with room to spare, so this is the whole word's) against its segment's.
describe('regression (T-108): a label that does not fit its segment is not drawn cut', () => {
  const layout = (width: number) => ({ nativeEvent: { layout: { x: 0, y: 0, width, height: 32 } } });
  const label = (text: string) => screen.getByText(text, { includeHiddenElements: true });
  const opacity = (text: string) => StyleSheet.flatten(label(text).props.style).opacity;

  test('wider than its segment: hidden; it comes back when the segment grows', async () => {
    await show();
    await fireEvent(screen.getByTestId('seg-b-1'), 'layout', layout(60));
    await fireEvent(label('wrapped'), 'layout', layout(71));
    expect(opacity('wrapped')).toBe(0);
    // Later in the cook the window is shorter and the same phase is wider.
    await fireEvent(screen.getByTestId('seg-b-1'), 'layout', layout(120));
    expect(opacity('wrapped')).toBe(1);
  });

  test('as wide as its segment or narrower: shown', async () => {
    await show();
    await fireEvent(screen.getByTestId('seg-b-1'), 'layout', layout(71));
    await fireEvent(label('wrapped'), 'layout', layout(71));
    expect(opacity('wrapped')).toBe(1);
  });

  test('a larger font makes the same word wider than the same segment: hidden', async () => {
    await show();
    await fireEvent(screen.getByTestId('seg-b-1'), 'layout', layout(71));
    await fireEvent(label('wrapped'), 'layout', layout(71));
    await fireEvent(label('wrapped'), 'layout', layout(80)); // the system font size went from 115% to 130%
    expect(opacity('wrapped')).toBe(0);
  });

  test('not measured yet: not drawn, so a cut word never flashes', async () => {
    await show();
    expect(opacity('wrapped')).toBe(0);
  });

  test('the label is laid out with room to spare, on one line, so its width is the whole word', async () => {
    await show();
    expect(label('wrapped').props.numberOfLines).toBe(1);
    const room = StyleSheet.flatten(screen.getByTestId('seglabel-b-1', { includeHiddenElements: true }).props.style);
    expect(room.width).toBeGreaterThanOrEqual(1000);
  });
});

// T-087: the oven bar is a quiet grey (outline2), so its label is drawn in the primary text color, which
// reads on it (5.4:1); the dark on-accent label did not (3:1). The other phases keep theirs.
describe('each phase label is drawn in a color that reads on its bar', () => {
  const allTones: Lane[] = [
    {
      id: 't',
      title: 'Every phase',
      subtitle: 'Smoker',
      segments: [
        { start: FROM, end: FROM + 1.5 * HR, tone: 'smoke', label: 'smoke' },
        { start: FROM + 1.5 * HR, end: FROM + 3 * HR, tone: 'smoke2', label: 'wrapped' },
        { start: FROM + 3 * HR, end: FROM + 4.5 * HR, tone: 'hot', label: '400F' },
        { start: FROM + 4.5 * HR, end: FROM + 6 * HR, tone: 'griddle', label: 'sear' },
        { start: FROM + 6 * HR, end: FROM + 8 * HR, tone: 'oven', label: 'oven' },
        { start: FROM + 8 * HR, end: FROM + 10 * HR, tone: 'hold', label: 'rest' },
      ],
    },
  ];
  const layout = (width: number) => ({ nativeEvent: { layout: { x: 0, y: 0, width, height: 32 } } });
  const classes = (text: string) =>
    String(screen.getByText(text, { includeHiddenElements: true }).props.className).split(/\s+/);

  test('oven: primary text; smoke, smoke2, hot and griddle: on-accent; hold: secondary', async () => {
    await show({ lanes: allTones });
    // The oven bar is wide enough for its label, so the label is drawn.
    await fireEvent(screen.getByTestId('seg-t-4'), 'layout', layout(120));
    await fireEvent(screen.getByText('oven', { includeHiddenElements: true }), 'layout', layout(40));
    expect(StyleSheet.flatten(screen.getByText('oven').props.style).opacity).toBe(1);
    expect(classes('oven')).toContain('text-ink');
    expect(classes('oven')).not.toContain('text-ember-on');
    for (const label of ['smoke', 'wrapped', '400F', 'sear']) {
      expect([label, classes(label).includes('text-ember-on')]).toEqual([label, true]);
    }
    expect(classes('rest')).toContain('text-ink-2');
    expect(classes('rest')).not.toContain('text-ember-on');
  });
});
