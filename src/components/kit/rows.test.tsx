import { fireEvent, render, screen } from '@testing-library/react-native';
import { Linking, StyleSheet, View } from 'react-native';
import { ActionRow, CheckRow, FootLine, InfoRow, LinkButton, ListRow, StatusRow } from './rows';
import { IconColor, StopSquare } from './icons';
import { Avatar } from './surfaces';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { colors } from '@/theme/tokens';

test('CheckRow toggles: pressing reports the opposite of checked', async () => {
  const onChange = jest.fn();
  const { rerender } = await render(
    <CheckRow title="Griddle" subtitle="Blackstone 36" checked={false} onChange={onChange} />,
  );
  const row = screen.getByRole('checkbox', { name: 'Griddle' });
  expect(row).not.toBeChecked();
  await fireEvent.press(row);
  expect(onChange).toHaveBeenLastCalledWith(true);
  await rerender(<CheckRow title="Griddle" checked onChange={onChange} />);
  expect(screen.getByRole('checkbox', { name: 'Griddle' })).toBeChecked();
  await fireEvent.press(screen.getByRole('checkbox', { name: 'Griddle' }));
  expect(onChange).toHaveBeenLastCalledWith(false);
});

/** An element's classes, one by one (so `text-ember` does not match `text-ember-text`). */
const classes = (el: { props: { className?: string } }) => String(el.props.className ?? '').split(/\s+/);

// T-087 light: a checked box is an accent FILL with the on-accent check on it; it keeps the accent.
test('CheckRow checked: the box keeps the accent fill', async () => {
  const { rerender } = await render(<CheckRow title="Griddle" checked onChange={() => {}} />);
  const box = () => screen.getByTestId('check-box', { includeHiddenElements: true });
  expect(classes(box())).toEqual(expect.arrayContaining(['border-ember', 'bg-ember']));
  await rerender(<CheckRow title="Griddle" checked={false} onChange={() => {}} />);
  expect(classes(box())).toContain('border-outline-2');
  expect(classes(box())).not.toContain('bg-ember');
});

// T-087 light: an accent row's title is accent as text: the accent text role.
test('ListRow tone accent: the title is the accent text color', async () => {
  await render(<ListRow title="Add a cooker" tone="accent" onPress={() => {}} />);
  expect(classes(screen.getByText('Add a cooker'))).toContain('text-ember-text');
  expect(classes(screen.getByText('Add a cooker'))).not.toContain('text-ember');
});

test('StatusRow shows On when ok, otherwise its action', async () => {
  const { rerender } = await render(<StatusRow title="Notifications" subtitle="Step alerts" ok />);
  expect(screen.getByText('On')).toBeOnTheScreen();
  await rerender(
    <StatusRow
      title="Notifications"
      ok={false}
      action={
        <Button kind="tonal">
          <Text>Allow</Text>
        </Button>
      }
    />,
  );
  expect(screen.queryByText('On')).toBeNull();
  expect(screen.getByRole('button', { name: 'Allow' })).toBeOnTheScreen();
});

test('ListRow: onPress makes it a button, href a link that opens the browser, neither a plain row', async () => {
  const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
  const onPress = jest.fn();
  await render(
    <>
      <ListRow title="Cook rates" subtitle="3 saved" onPress={onPress} />
      <ListRow title="Support" href="https://example.org/support" />
      <ListRow title="Version 0.3.0" />
    </>,
  );
  await fireEvent.press(screen.getByRole('button', { name: /Cook rates/ }));
  expect(onPress).toHaveBeenCalled();
  await fireEvent.press(screen.getByRole('link', { name: /Support/ }));
  expect(open).toHaveBeenCalledWith('https://example.org/support');
  expect(screen.queryByRole('button', { name: /Version/ })).toBeNull();
  expect(screen.getByText('Version 0.3.0')).toBeOnTheScreen();
});

// T-114, mockup 01-add-food-locked: a Pro food in Add food for a free user.
test('ListRow pro and dimmed: the tag instead of the chevron, still a button, the line wraps, text tertiary, avatar faded', async () => {
  const onPress = jest.fn();
  await render(
    <ListRow
      leading={<Avatar kind="smoker" />}
      title="Tri-tip"
      subtitle="Smoke and sear, or brisket-style"
      onPress={onPress}
      pro
      dimmed
    />,
  );
  const row = screen.getByRole('button', { name: /Tri-tip/ });
  expect(screen.getByText('Pro')).toBeOnTheScreen();
  expect(screen.queryByTestId('row-chevron', { includeHiddenElements: true })).toBeNull();
  // At 130% the line needs two lines beside the tag: it wraps, it is never cut.
  expect(screen.getByText('Smoke and sear, or brisket-style').props.numberOfLines).toBeUndefined();
  expect(screen.getByText('Tri-tip').props.className).toContain('text-ink-3');
  expect(screen.getByText('Smoke and sear, or brisket-style').props.className).toContain('text-ink-3');
  // The tag stays at full strength so it reads.
  expect(screen.getByText('Pro').props.className).toContain('text-ink-1');
  expect(StyleSheet.flatten(screen.getByTestId('row-leading').props.style)).toMatchObject({ opacity: 0.45 });
  await fireEvent.press(row);
  expect(onPress).toHaveBeenCalledTimes(1);
});

test('ListRow pro without dimmed shows the tag; a plain tappable row keeps its chevron and full text', async () => {
  await render(
    <>
      <ListRow leading={<Avatar kind="smoker" />} title="Brisket" subtitle="Smoker, by weight" onPress={() => {}} />
      <ListRow title="Pork butt" subtitle="Smoker, by weight" onPress={() => {}} pro />
    </>,
  );
  expect(screen.getAllByTestId('row-chevron', { includeHiddenElements: true })).toHaveLength(1);
  expect(screen.getAllByText('Pro')).toHaveLength(1);
  expect(screen.getByText('Brisket').props.className).not.toContain('text-ink-3');
  expect(screen.getByText('Pork butt').props.className).not.toContain('text-ink-3');
  expect(screen.queryByTestId('row-leading')).toBeNull();
});

test('ListRow subtitle is one line unless wrap', async () => {
  await render(
    <>
      <ListRow title="A" subtitle="one line" />
      <ListRow title="B" subtitle="wraps" wrap />
    </>,
  );
  expect(screen.getByText('one line').props.numberOfLines).toBe(1);
  expect(screen.getByText('wraps').props.numberOfLines).toBeUndefined();
});

/** Stands in for an icon: shows the color an icon without its own would draw in. */
function IconProbe() {
  return <IconColor.Consumer>{c => <View testID="icon" accessibilityValue={{ text: c }} />}</IconColor.Consumer>;
}
const iconColor = () => screen.getByTestId('icon', { includeHiddenElements: true }).props.accessibilityValue.text;

test('ActionRow is one button with its title and what it does; danger draws the title and icon in the error color', async () => {
  const onPress = jest.fn();
  const { rerender } = await render(
    <ActionRow icon={<IconProbe />} title="Start over" subtitle="Back to Plan with the same menu" onPress={onPress} />,
  );
  await fireEvent.press(screen.getByRole('button', { name: 'Start over Back to Plan with the same menu' }));
  expect(onPress).toHaveBeenCalledTimes(1);
  expect(screen.getByText('Start over').props.className).not.toContain('text-error');
  expect(iconColor()).toBe(colors.text1);

  await rerender(<ActionRow icon={<IconProbe />} title="End cook" onPress={onPress} tone="danger" />);
  expect(screen.getByText('End cook').props.className).toContain('text-error');
  expect(iconColor()).toBe(colors.error);
  // The subtitle wraps, it is never cut.
  await rerender(<ActionRow icon={<StopSquare />} title="Pit went out" subtitle="Stops the clock" onPress={onPress} />);
  expect(screen.getByText('Stops the clock').props.numberOfLines).toBeUndefined();
});

test('InfoRow shows a title, a trailing result in its tone and a line under it; it is not a button', async () => {
  await render(
    <>
      <InfoRow title="Brisket" trailing="25 min ahead" tone="ok" subtitle="Planned 9 hr, actual 8 hr 35 min" />
      <InfoRow title="Chicken wings" />
    </>,
  );
  expect(screen.getByText('Brisket')).toBeOnTheScreen();
  expect(screen.getByText('25 min ahead').props.className).toContain('text-ok');
  // The result keeps its width; the title takes the rest and wraps.
  expect(screen.getByText('25 min ahead').props.className).toContain('shrink-0');
  expect(screen.getByText('Brisket').props.numberOfLines).toBeUndefined();
  expect(screen.getByText('Planned 9 hr, actual 8 hr 35 min').props.className).toContain('text-ink-2');
  expect(screen.getByText('Chicken wings')).toBeOnTheScreen();
  expect(screen.queryByRole('button')).toBeNull();
});

test('LinkButton is a link that opens the browser, with a 48 dp target', async () => {
  const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
  await render(
    <LinkButton href="https://example.org/support">
      <Text>Open the guide</Text>
    </LinkButton>,
  );
  const link = screen.getByRole('link', { name: 'Open the guide' });
  expect(link.props.className).toContain('min-h-[48px]');
  expect(screen.getByText('Open the guide').props.className).toContain('text-ember-hi');
  await fireEvent.press(link);
  expect(open).toHaveBeenCalledWith('https://example.org/support');
  open.mockRestore();
});

test('FootLine is one button with its text, and reports each press (T-026)', async () => {
  const onPress = jest.fn();
  await render(<FootLine text="Pit Planner 0.3.0" onPress={onPress} />);
  const line = screen.getByRole('button', { name: 'Pit Planner 0.3.0' });
  await fireEvent.press(line);
  await fireEvent.press(line);
  expect(onPress).toHaveBeenCalledTimes(2);
});
