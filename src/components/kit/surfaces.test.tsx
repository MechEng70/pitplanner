import { fireEvent, render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import {
  Avatar,
  BandNote,
  Banner,
  Card,
  EmptyState,
  GroupCard,
  IconAvatar,
  InfoBox,
  ResultCard,
  StatusChip,
  Tile,
  Tiles,
} from './surfaces';
import { Button } from '@/components/ui/button';
import { Bell } from './icons';
import { Text } from '@/components/ui/text';
import { colors } from '@/theme/tokens';

test.each([
  // The flame is accent as an icon on the soft ember circle: the accent text color (T-087 light).
  ['smoker', colors.accentText],
  ['griddle', colors.griddle],
  ['oven', colors.text1],
] as const)('Avatar shows the %s icon in its color (T-017 PR-2)', async (kind, color) => {
  await render(<Avatar kind={kind} />);
  // Icons are hidden from TalkBack (decoration), so include hidden elements.
  const icon = screen.getByTestId(`cooker-icon-${kind}`, { includeHiddenElements: true });
  expect(icon.props.stroke).toBe(color);
});

test('IconAvatar gives its icon the tone color', async () => {
  await render(
    <IconAvatar tone="ok">
      <Bell testID="bell" />
    </IconAvatar>,
  );
  expect(screen.getByTestId('bell', { includeHiddenElements: true }).props.stroke).toBe(colors.ok);
});

test('Tile shows label, a tabular value and its note; with onPress it is a button', async () => {
  const onPress = jest.fn();
  await render(
    <Tiles>
      <Tile label="Fire" value="6:20 AM" sub="Sat" />
      <Tile label="Pellets" value="14 lb" tone="warn" onPress={onPress} />
    </Tiles>,
  );
  expect(StyleSheet.flatten(screen.getByText('6:20 AM').props.style)).toMatchObject({
    fontSize: 17,
    fontVariant: ['tabular-nums'],
  });
  expect(screen.getByText('Sat')).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('button', { name: /Pellets/ }));
  expect(onPress).toHaveBeenCalled();
});

test('Card with onPress is one labeled button; without it, not a button', async () => {
  const onPress = jest.fn();
  await render(
    <>
      <Card onPress={onPress} label="Brisket">
        <Text>Brisket</Text>
      </Card>
      <Card tone="inset">
        <Text>Plain</Text>
      </Card>
    </>,
  );
  await fireEvent.press(screen.getByRole('button', { name: 'Brisket' }));
  expect(onPress).toHaveBeenCalled();
  expect(screen.getAllByRole('button')).toHaveLength(1);
});

test('Banner is an alert with its action', async () => {
  await render(<Banner action={<Text>Fix</Text>}>Alerts are off.</Banner>);
  expect(screen.getByRole('alert', { name: 'Alerts are off.' })).toBeOnTheScreen();
  expect(screen.getByText('Fix')).toBeOnTheScreen();
});

test('InfoBox, ResultCard and EmptyState show their parts', async () => {
  await render(
    <>
      <InfoBox lead="Smoker busy">Ribs wait 30 min.</InfoBox>
      <ResultCard overline="FIRE THE SMOKER" title="6:20 AM">
        <Text>225F</Text>
      </ResultCard>
      <EmptyState icon={<Bell />} title="Nothing planned" body="Add food to plan a cook." />
    </>,
  );
  for (const t of [
    'Smoker busy',
    'Ribs wait 30 min.',
    'FIRE THE SMOKER',
    '6:20 AM',
    '225F',
    'Add food to plan a cook.',
  ])
    expect(screen.getByText(t)).toBeOnTheScreen();
  expect(screen.getByRole('heading', { name: 'Nothing planned' })).toBeOnTheScreen();
});

test('GroupCard puts a hairline between rows, not before the first', async () => {
  const { toJSON } = await render(
    <GroupCard>
      <Text>One</Text>
      <Text>Two</Text>
      <Text>Three</Text>
      {null}
    </GroupCard>,
  );
  const card = toJSON() as { children: { type: string }[] };
  expect(card.children.map(c => c.type)).toEqual(['Text', 'View', 'Text', 'View', 'Text']);
});

test('each tile is one element read as "label value", in an equal row too', async () => {
  const onPress = jest.fn();
  await render(
    <Tiles equal>
      <Tile label="Fire smoker" value="6:20 AM" />
      <Tile label="Pellets" value="~18 lb" tone="warn" onPress={onPress} />
      <Tile label="Conflicts" value="None" tone="ok" />
    </Tiles>,
  );
  const tiles = [
    screen.getByLabelText('Fire smoker 6:20 AM'),
    screen.getByRole('button', { name: 'Pellets ~18 lb' }),
    screen.getByLabelText('Conflicts None'),
  ];
  // The equal widths are measured on a device (the `plan` device test): class names are not laid out in Jest.
  expect(tiles).toHaveLength(3);
  await fireEvent.press(tiles[1]!);
  expect(onPress).toHaveBeenCalledTimes(1);
});

// T-109 (emulator, 2026-11-30, 115%): in the equal row "11:10 PM" split into "11:10 P" and "M". Jest does not
// lay text out, so the device's measure is played back: the value reports the lines Android broke it into.
const NBSP = ' ';
const split = (text: string) => ({ nativeEvent: { lines: [{ text: text.slice(0, -1) }, { text: text.slice(-1) }] } });
const oneLine = (text: string) => ({ nativeEvent: { lines: [{ text }] } });
const exact = { normalizer: (s: string) => s };

function EqualRow({
  fire,
  pellets = '~14 lb',
  conflicts = 'None',
}: {
  fire: string;
  pellets?: string;
  conflicts?: string;
}) {
  return (
    <Tiles equal>
      <Tile label="Fire smoker" value={fire} />
      <Tile label="Pellets" value={pellets} />
      <Tile label="Conflicts" value={conflicts} tone="ok" />
    </Tiles>
  );
}
const tileClasses = () =>
  ['Fire smoker', 'Pellets', 'Conflicts'].map(l => String(screen.getByLabelText(new RegExp(`^${l} `)).props.className));
const rowClass = () => String(screen.getByLabelText(/^Fire smoker /).parent?.props.className);

test.each(['11:10 PM', '12:00 AM'])(
  'an equal row keeps "%s" whole: hour and AM/PM are one unbreakable value (T-109)',
  async time => {
    await render(<EqualRow fire={time} />);
    expect(screen.getByText(time.replace(' ', NBSP), exact)).toBeOnTheScreen();
    expect(screen.getByText(`~14${NBSP}lb`, exact)).toBeOnTheScreen();
  },
);

test.each([
  ['the time', '11:10 PM'],
  ['the time', '12:00 AM'],
  ['the pellets', '~14 lb'],
  ['the conflicts', 'None'],
])(
  'an equal row whose value would not fit its part on one line (%s, "%s") wraps the tiles instead (T-109)',
  async (_, value) => {
    await render(<EqualRow fire={value.includes(':') ? value : '11:10 PM'} />);
    // Equal parts while every value fits.
    for (const c of tileClasses()) expect(c).toContain('basis-0');
    expect(rowClass()).not.toContain('flex-wrap');
    const text = screen.getByText(value);
    await fireEvent(text, 'textLayout', split(value.replace(' ', NBSP)));
    // The kit's wrapping row: each tile at least as wide as its content, growing to fill; a tile that does
    // not fit goes to the next row. Nothing breaks inside a value.
    for (const c of tileClasses()) {
      expect(c).toContain('basis-auto');
      expect(c).toContain('shrink-0');
      expect(c).not.toContain('basis-0');
    }
    expect(rowClass()).toContain('flex-wrap');
  },
);

test('an equal row stays in equal parts when every value fits on one line (T-109)', async () => {
  await render(<EqualRow fire="9:53 AM" />);
  await fireEvent(screen.getByText('9:53 AM'), 'textLayout', oneLine(`9:53${NBSP}AM`));
  for (const c of tileClasses()) expect(c).toContain('basis-0');
  expect(rowClass()).not.toContain('flex-wrap');
});

test('after a split the row goes back to equal parts when its values change, and wraps again if needed (T-109)', async () => {
  const { rerender } = await render(<EqualRow fire="11:10 PM" />);
  await fireEvent(screen.getByText('11:10 PM'), 'textLayout', split(`11:10${NBSP}PM`));
  expect(rowClass()).toContain('flex-wrap');
  await rerender(<EqualRow fire="9:53 AM" />);
  expect(rowClass()).not.toContain('flex-wrap');
  for (const c of tileClasses()) expect(c).toContain('basis-0');
  await rerender(<EqualRow fire="12:00 AM" />);
  await fireEvent(screen.getByText('12:00 AM'), 'textLayout', split(`12:00${NBSP}AM`));
  expect(rowClass()).toContain('flex-wrap');
});

test('StatusChip shows its label in the tone color on the tone container', async () => {
  await render(<StatusChip tone="warn">Behind</StatusChip>);
  const label = screen.getByText('Behind');
  expect(label.props.className).toContain('text-warn');
  expect(StyleSheet.flatten(label.props.style)).toMatchObject({ fontSize: 14, fontWeight: '500' });
});

test('BandNote shows the lead in bold, then the rest', async () => {
  await render(
    <BandNote lead="3:15 to 3:40 PM: brisket and wings share the smoker at 225F.">Brisket comes off.</BandNote>,
  );
  const lead = screen.getByText('3:15 to 3:40 PM: brisket and wings share the smoker at 225F.');
  expect(StyleSheet.flatten(lead.props.style)).toMatchObject({ fontWeight: '500' });
  expect(screen.getByText(/Brisket comes off\./)).toBeOnTheScreen();
});

test('a banner action is a small button: 40 dp tall with a 48 dp touch target', async () => {
  const onPress = jest.fn();
  await render(
    <Banner
      action={
        <Button kind="small" onPress={onPress}>
          <Text>Fix</Text>
        </Button>
      }
    >
      Alerts are off. Steps may not ring.
    </Banner>,
  );
  const fix = screen.getByRole('button', { name: 'Fix' });
  expect(fix.props.className).toContain('min-h-[40px]');
  expect(fix.props.hitSlop).toEqual({ top: 4, bottom: 4 });
  await fireEvent.press(fix);
  expect(onPress).toHaveBeenCalledTimes(1);
});

test('IconAvatar bare has no circle and gives its icon the accent text color (T-026; T-087 light)', async () => {
  await render(
    <IconAvatar tone="bare">
      <Bell testID="bell" />
    </IconAvatar>,
  );
  expect(screen.getByTestId('bell', { includeHiddenElements: true }).props.stroke).toBe(colors.accentText);
});

// T-132: Gear's "pro" avatar is its own role, the accent tint with the text color that sits on it; never the
// warning color.
test('IconAvatar pro draws its icon in the Pro chip text color, on the Pro chip container', async () => {
  await render(
    <IconAvatar tone="pro">
      <Bell testID="bell" />
    </IconAvatar>,
  );
  const bell = screen.getByTestId('bell', { includeHiddenElements: true });
  expect(bell.props.stroke).toBe(colors.onProContainer);
  expect(colors.onProContainer).toBe(colors.onAccentContainer);
  expect(colors.onProContainer).not.toBe(colors.warn);
});
