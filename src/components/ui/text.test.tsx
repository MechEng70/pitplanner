import { act, render, screen } from '@testing-library/react-native';
import * as React from 'react';
import { Dimensions, StyleSheet } from 'react-native';
import { Button } from './button';
import { Text, textStyle } from './text';

const styleOf = (label: string) => StyleSheet.flatten(screen.getByText(label).props.style);
/** A text's classes, one by one (so `text-ember` does not match `text-ember-text`). */
const classes = (label: string) => String(screen.getByText(label).props.className).split(/\s+/);

test('text variants use Roboto at the token size, weight and line height', async () => {
  await render(
    <>
      <Text>Body</Text>
      <Text variant="title">Title</Text>
      <Text variant="countdown">Countdown</Text>
      <Text variant="body" weight="700">
        Bold
      </Text>
    </>,
  );
  expect(styleOf('Body')).toMatchObject({ fontFamily: 'Roboto', fontSize: 14, fontWeight: '400', lineHeight: 18 });
  expect(styleOf('Title')).toMatchObject({ fontFamily: 'Roboto', fontSize: 22, fontWeight: '500', lineHeight: 28 });
  expect(styleOf('Countdown')).toMatchObject({ fontFamily: 'Roboto', fontSize: 40, fontWeight: '500', lineHeight: 44 });
  expect(styleOf('Bold')).toMatchObject({ fontFamily: 'Roboto', fontSize: 14, fontWeight: '700' });
});

test('text never caps the system font scale', async () => {
  await render(<Text variant="value">225F</Text>);
  const t = screen.getByText('225F');
  expect(t.props.maxFontSizeMultiplier).toBeUndefined();
  expect(t.props.allowFontScaling).not.toBe(false);
  expect(t.props.numberOfLines).toBeUndefined();
});

test('button labels take the kind type from the 0.2.0 kit: primary 17/500, text 15/400', async () => {
  await render(
    <>
      <Button>
        <Text>Start cook</Text>
      </Button>
      <Button kind="text">
        <Text>Skip</Text>
      </Button>
      <Button kind="tonal">
        <Text variant="caption">Own variant wins</Text>
      </Button>
    </>,
  );
  expect(styleOf('Start cook')).toMatchObject({ fontFamily: 'Roboto', fontSize: 17, fontWeight: '500' });
  expect(styleOf('Skip')).toMatchObject({ fontSize: 15, fontWeight: '400' });
  expect(styleOf('Own variant wins')).toMatchObject({ fontSize: 12, fontWeight: '500' });
  expect(screen.getAllByRole('button')).toHaveLength(3);
});

test('textStyle falls back to the 1.25 line height', () => {
  expect(textStyle('bodyL')).toEqual({ fontFamily: 'Roboto', fontSize: 16, fontWeight: '400', lineHeight: 20 });
});

test('a disabled primary turns grey with a tertiary label; tones recolor outline and text labels', async () => {
  await render(
    <>
      <Button disabled>
        <Text>Start cook</Text>
      </Button>
      <Button kind="outline" tone="accent">
        <Text>Add food</Text>
      </Button>
      <Button kind="text" tone="danger">
        <Text>Remove</Text>
      </Button>
    </>,
  );
  const start = screen.getByRole('button', { name: 'Start cook' });
  expect(start).toBeDisabled();
  expect(start.props.className).toContain('bg-surface-2');
  expect(screen.getByText('Start cook').props.className).toContain('text-ink-3');
  expect(classes('Add food')).toContain('text-ember-text');
  expect(classes('Remove')).toContain('text-error');
});

// T-087 light: accent as text is its own role (A light: dark amber on white); the accent fill keeps its
// on-accent label. A danger button is error-colored text on the surface, not an error fill: no on-error label.
test("accent text is the accent text color; a fill's label is the on-accent color", async () => {
  await render(
    <>
      <Text tone="accent">Full timeline</Text>
      <Button kind="text">
        <Text>Raise</Text>
      </Button>
      <Button>
        <Text>Start cook</Text>
      </Button>
      <Button kind="small">
        <Text>Fix</Text>
      </Button>
      <Button kind="text" tone="danger">
        <Text>Remove</Text>
      </Button>
    </>,
  );
  for (const label of ['Full timeline', 'Raise']) {
    expect(classes(label)).toContain('text-ember-text');
    expect(classes(label)).not.toContain('text-ember');
  }
  for (const label of ['Start cook', 'Fix']) expect(classes(label)).toContain('text-ember-on');
  expect(classes('Remove')).toContain('text-error');
  expect(classes('Remove')).not.toContain('text-error-on');
});

test('the lane label tones are the lane label colors', async () => {
  await render(
    <>
      <Text tone="onLane">smoke</Text>
      <Text tone="onLaneOven">oven</Text>
    </>,
  );
  expect(classes('smoke')).toContain('text-lane-on');
  expect(classes('oven')).toContain('text-lane-on-oven');
});

test('clamp is one line; clamp={2} lets secondary text wrap to a second line before it is cut', async () => {
  await render(
    <>
      <Text clamp>One</Text>
      <Text clamp={2}>Two</Text>
      <Text>Free</Text>
    </>,
  );
  expect(screen.getByText('One').props.numberOfLines).toBe(1);
  expect(screen.getByText('Two').props.numberOfLines).toBe(2);
  expect(screen.getByText('Free').props.numberOfLines).toBeUndefined();
});

// T-058 regression: with the activity kept through a font-size change, text on screen stayed at the old size
// (emulator, 2026-11-14: the Plan tab label 52 px before and 5 s after 115% -> 130%, 59 px only after a tap).
test('a system font-size change gives text a new native view, and only the text', async () => {
  const mounts = { text: 0, parent: 0 };
  function Count({ of }: { of: keyof typeof mounts }) {
    React.useEffect(() => {
      mounts[of] += 1;
    }, [of]);
    return null;
  }
  const before = Dimensions.get('window');
  await render(
    <>
      <Count of="parent" />
      <Text>
        Serve 5:00 PM
        <Count of="text" />
      </Text>
    </>,
  );
  expect(mounts).toEqual({ text: 1, parent: 1 });
  try {
    await act(async () => {
      Dimensions.set({ window: { ...before, fontScale: 1.3 }, screen: Dimensions.get('screen') });
    });
    expect(mounts).toEqual({ text: 2, parent: 1 });
    expect(screen.getByText('Serve 5:00 PM')).toBeOnTheScreen();
  } finally {
    await screen.unmount();
    Dimensions.set({ window: before, screen: Dimensions.get('screen') });
  }
});
