// T-087 light mode: the kit in A light. In the dark sets the new roles equal the colors they replace
// (roles.test.ts), so a role a component does not use can only be seen in a light set. Here the theme is A
// light, applied before the kit is loaded, as the app does at startup: accent as text, icon, check mark or
// focus border is A light's accentText (#8a5a00), and the accent fill (#e9a21b) is kept where something sits on
// it.
import { fireEvent, render, screen } from '@testing-library/react-native';
import { View } from 'react-native';
import { Button, buttonRipple } from '@/components/ui/button';
import { Text, toneColor } from '@/components/ui/text';
import { withAlpha } from '@/theme/color';
import { PALETTES } from '@/theme/palettes';
import { colors } from '@/theme/tokens';
import { Bell, CookerIcon, IconColor, Plus } from './icons';
import { InputField, SearchField, TextArea } from './input';
import { PickRow } from './setup';
import { IconAvatar } from './surfaces';

jest.mock('@/theme/tokens', () => {
  const actual = jest.requireActual('@/theme/tokens');
  const { PALETTES: P } = jest.requireActual('@/theme/palettes');
  Object.assign(actual.colors, P.a.light.colors);
  Object.assign(actual.statusColors, P.a.light.statusColors);
  return actual;
});

const LIGHT = PALETTES.a.light.colors;

test('the theme here is A light, where the accent fill and the accent text differ', () => {
  expect(colors.accent).toBe('#e9a21b');
  expect(colors.accentText).toBe('#8a5a00');
});

test("the 'accent' text tone is the accent text color", () => {
  expect(toneColor.accent).toBe(LIGHT.accentText);
});

test("a smoker's flame is drawn in the accent text color; the griddle and oven keep theirs", async () => {
  await render(
    <>
      <CookerIcon kind="smoker" />
      <CookerIcon kind="griddle" />
      <CookerIcon kind="oven" />
    </>,
  );
  const stroke = (k: string) => screen.getByTestId(`cooker-icon-${k}`, { includeHiddenElements: true }).props.stroke;
  expect(stroke('smoker')).toBe(LIGHT.accentText);
  expect(stroke('griddle')).toBe(LIGHT.griddle);
  expect(stroke('oven')).toBe(LIGHT.text1);
});

test('IconAvatar: gold draws what sits on the gold circle; bare draws the plus in the accent text color', async () => {
  await render(
    <>
      <IconAvatar tone="gold">
        <Bell testID="gold" />
      </IconAvatar>
      <IconAvatar tone="bare">
        <Plus testID="bare" />
      </IconAvatar>
    </>,
  );
  const stroke = (id: string) => screen.getByTestId(id, { includeHiddenElements: true }).props.stroke;
  expect(stroke('gold')).toBe(LIGHT.onGoldContainer);
  expect(stroke('bare')).toBe(LIGHT.accentText);
});

test("PickRow's check on the chosen row is the accent text color", async () => {
  await render(<PickRow label="Pit Boss 820" selected onPress={() => {}} />);
  expect(screen.getByTestId('pick-check', { includeHiddenElements: true }).props.stroke).toBe(LIGHT.accentText);
});

/** Stands in for an icon: shows the color an icon without its own would draw in. */
function IconProbe({ id }: { id: string }) {
  return <IconColor.Consumer>{c => <View testID={id} accessibilityValue={{ text: c }} />}</IconColor.Consumer>;
}
const iconColor = (id: string) => screen.getByTestId(id, { includeHiddenElements: true }).props.accessibilityValue.text;

test('buttons: a text or accent outline button draws its icon and press ripple in the accent text color; the primary fill keeps the accent', async () => {
  await render(
    <>
      <Button kind="text">
        <IconProbe id="text" />
        <Text>Raise</Text>
      </Button>
      <Button kind="outline" tone="accent">
        <IconProbe id="outline" />
        <Text>Add food</Text>
      </Button>
      <Button>
        <IconProbe id="primary" />
        <Text>Start cook</Text>
      </Button>
    </>,
  );
  expect(iconColor('text')).toBe(LIGHT.accentText);
  expect(iconColor('outline')).toBe(LIGHT.accentText);
  expect(iconColor('primary')).toBe(LIGHT.onAccent);
  // The press ripple (a prop of the Pressable, not of the view the test sees).
  expect(buttonRipple.text).toBe(withAlpha(LIGHT.accentText, 0.16));
  expect(buttonRipple.primary).toBe(withAlpha(LIGHT.onAccent, 0.16));
  expect(screen.getByRole('button', { name: 'Start cook' }).props.className.split(/\s+/)).toContain('bg-primary');
});

describe('text fields: the focus border and the cursor are the accent text color; the selection is the accent fill', () => {
  const flat = (label: string) => Object.assign({}, ...[screen.getByLabelText(label).props.style].flat(3));

  test('InputField', async () => {
    await render(<InputField label="Name" value="" onInput={() => {}} />);
    await fireEvent(screen.getByLabelText('Name'), 'focus');
    expect(flat('Name').borderColor).toBe(LIGHT.accentText);
    expect(screen.getByLabelText('Name').props.cursorColor).toBe(LIGHT.accentText);
    expect(screen.getByLabelText('Name').props.selectionColor).toBe(LIGHT.accent);
  });

  test('TextArea', async () => {
    await render(<TextArea label="Notes" value="" placeholder="Wind" onInput={() => {}} />);
    await fireEvent(screen.getByLabelText('Notes'), 'focus');
    expect(flat('Notes').borderColor).toBe(LIGHT.accentText);
    expect(screen.getByLabelText('Notes').props.cursorColor).toBe(LIGHT.accentText);
    expect(screen.getByLabelText('Notes').props.selectionColor).toBe(LIGHT.accent);
  });

  test('SearchField', async () => {
    await render(<SearchField value="" placeholder="Search foods" onInput={() => {}} />);
    expect(screen.getByLabelText('Search foods').props.cursorColor).toBe(LIGHT.accentText);
    expect(screen.getByLabelText('Search foods').props.selectionColor).toBe(LIGHT.accent);
  });
});
