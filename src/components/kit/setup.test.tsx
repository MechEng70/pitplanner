import { fireEvent, render, screen } from '@testing-library/react-native';
import { Text } from '@/components/ui/text';
import { GroupLabel } from './rows';
import { DashedButton, OptionCard, PickRow, SetupActions, SetupPage } from './setup';

test('SetupPage shows the step, the title as the heading, the intro, its content and its footer', async () => {
  await render(
    <SetupPage
      step={2}
      steps={3}
      title="What do you cook on?"
      intro="You can change this later."
      footer={<Text>Foot</Text>}
    >
      <Text>Cookers</Text>
    </SetupPage>,
  );
  expect(screen.getByLabelText('Step 2 of 3')).toBeOnTheScreen();
  expect(screen.getAllByTestId('setup-step-on')).toHaveLength(2);
  expect(screen.getAllByTestId('setup-step-off')).toHaveLength(1);
  expect(screen.getByRole('heading', { name: 'What do you cook on?' })).toBeOnTheScreen();
  expect(screen.getByText('You can change this later.')).toBeOnTheScreen();
  expect(screen.getByText('Cookers')).toBeOnTheScreen();
  expect(screen.getByText('Foot')).toBeOnTheScreen();
});

test('SetupActions: no Back on the first page; Back and the main action report their presses', async () => {
  const onBack = jest.fn();
  const onNext = jest.fn();
  const { rerender } = await render(<SetupActions next="Continue" onNext={onNext} />);
  expect(screen.queryByRole('button', { name: 'Back' })).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: 'Continue' }));
  expect(onNext).toHaveBeenCalledTimes(1);
  await rerender(<SetupActions onBack={onBack} next="Finish setup" onNext={onNext} />);
  await fireEvent.press(screen.getByRole('button', { name: 'Back' }));
  expect(onBack).toHaveBeenCalledTimes(1);
  expect(screen.getByRole('button', { name: 'Finish setup' })).toBeEnabled();
});

test('SetupActions: a disabled main action does nothing', async () => {
  const onNext = jest.fn();
  await render(<SetupActions onBack={() => {}} next="Continue" onNext={onNext} disabled />);
  const next = screen.getByRole('button', { name: 'Continue' });
  expect(next).toBeDisabled();
  await fireEvent.press(next);
  expect(onNext).not.toHaveBeenCalled();
});

test('OptionCard: the header is a checkbox that toggles; the body stays when it is turned off', async () => {
  const onToggle = jest.fn();
  const { rerender } = await render(
    <OptionCard selected title="Pellet smoker" subtitle="Hopper and grate filled from the model" onToggle={onToggle}>
      <Text>Model</Text>
    </OptionCard>,
  );
  const head = screen.getByRole('checkbox', { name: 'Pellet smoker' });
  expect(head).toBeChecked();
  expect(screen.getByText('Hopper and grate filled from the model')).toBeOnTheScreen();
  await fireEvent.press(head);
  expect(onToggle).toHaveBeenCalledTimes(1);
  await rerender(
    <OptionCard selected={false} title="Pellet smoker" onToggle={onToggle}>
      <Text>Model</Text>
    </OptionCard>,
  );
  expect(screen.getByRole('checkbox', { name: 'Pellet smoker' })).not.toBeChecked();
  expect(screen.getByText('Model')).toBeOnTheScreen();
});

/** An element's classes, one by one (so `border-ember` does not match `border-ember-text`). */
const classes = (id: string) =>
  String(screen.getByTestId(id, { includeHiddenElements: true }).props.className ?? '').split(/\s+/);

// T-087 light: the selected card's border is accent as a line (the accent text role); its round check is an
// accent FILL with the on-accent check on it, and keeps the accent.
test('OptionCard selected: the border is the accent text color, the radio keeps the accent fill', async () => {
  const { rerender } = await render(<OptionCard selected title="Pellet smoker" onToggle={() => {}} />);
  expect(classes('option-card')).toContain('border-ember-text');
  expect(classes('option-card')).not.toContain('border-ember');
  expect(classes('option-radio')).toEqual(expect.arrayContaining(['border-ember', 'bg-ember']));
  await rerender(<OptionCard selected={false} title="Pellet smoker" onToggle={() => {}} />);
  expect(classes('option-card')).toContain('border-transparent');
  expect(classes('option-radio')).not.toContain('bg-ember');
});

test('DashedButton is a button with its label', async () => {
  const onPress = jest.fn();
  await render(<DashedButton label="Add another cooker" onPress={onPress} />);
  await fireEvent.press(screen.getByRole('button', { name: 'Add another cooker' }));
  expect(onPress).toHaveBeenCalledTimes(1);
});

test('PickRow is an option, selected or not, and reports a press', async () => {
  const onPress = jest.fn();
  const { rerender } = await render(<PickRow label="Pit Boss 820" onPress={onPress} />);
  const row = screen.getByRole('option', { name: 'Pit Boss 820' });
  expect(row).not.toBeSelected();
  await fireEvent.press(row);
  expect(onPress).toHaveBeenCalledTimes(1);
  await rerender(<PickRow label="Pit Boss 820" selected onPress={onPress} />);
  expect(screen.getByRole('option', { name: 'Pit Boss 820' })).toBeSelected();
});

// T-114 (kit) / T-115, mockup 03-picker-locked: a smoker of another make for a free user.
test('PickRow pro and dimmed: the tag at its end, the name tertiary, still an option that reports a press', async () => {
  const onPress = jest.fn();
  await render(
    <>
      <PickRow label="Pit Boss 820" onPress={() => {}} />
      <PickRow label="Traeger Pro 780" onPress={onPress} pro dimmed />
    </>,
  );
  expect(screen.getAllByText('Pro')).toHaveLength(1);
  expect(screen.getByText('Traeger Pro 780').props.className).toContain('text-ink-3');
  expect(screen.getByText('Pit Boss 820').props.className).not.toContain('text-ink-3');
  // The name wraps beside the tag, it is never cut.
  expect(screen.getByText('Traeger Pro 780').props.numberOfLines).toBeUndefined();
  expect(screen.getByText('Pro').props.className).toContain('text-ink-1');
  await fireEvent.press(screen.getByRole('option', { name: 'Traeger Pro 780' }));
  expect(onPress).toHaveBeenCalledTimes(1);
});

test('GroupLabel shows its note next to the heading', async () => {
  await render(<GroupLabel label="Pellet" note="Hopper alerts" />);
  expect(screen.getByRole('heading', { name: 'Pellet' })).toBeOnTheScreen();
  expect(screen.getByText('Hopper alerts')).toBeOnTheScreen();
});
