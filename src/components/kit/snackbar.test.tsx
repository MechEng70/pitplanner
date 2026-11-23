// T-105: the kit's one snackbar, first used for "Alarm volume is low" with Raise at Start cook (Jason,
// 2026-11-23; SPEC section 6). About 6 seconds, then it goes by itself.
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { Snackbar, SNACKBAR_MS, SnackbarProvider, SnackbarSlot, useSnackbar } from './snackbar';

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

test('shows the message as an alert, with its action as a button', async () => {
  await render(
    <Snackbar message="Alarm volume is low" actionLabel="Raise" onAction={jest.fn()} onDismiss={jest.fn()} />,
  );
  expect(screen.getByRole('alert')).toHaveTextContent('Alarm volume is low');
  expect(screen.getByRole('button', { name: 'Raise' })).toBeTruthy();
});

test('the action runs once and closes the snackbar', async () => {
  const onAction = jest.fn();
  const onDismiss = jest.fn();
  await render(
    <Snackbar message="Alarm volume is low" actionLabel="Raise" onAction={onAction} onDismiss={onDismiss} />,
  );
  await fireEvent.press(screen.getByRole('button', { name: 'Raise' }));
  expect(onAction).toHaveBeenCalledTimes(1);
  expect(onDismiss).toHaveBeenCalledTimes(1);
  // The timer that was running does not close it a second time.
  await act(async () => {
    jest.advanceTimersByTime(SNACKBAR_MS + 1000);
  });
  expect(onDismiss).toHaveBeenCalledTimes(1);
});

test('closes by itself after about 6 seconds, not before', async () => {
  const onDismiss = jest.fn();
  await render(
    <Snackbar message="Alarm volume is low" actionLabel="Raise" onAction={jest.fn()} onDismiss={onDismiss} />,
  );
  expect(SNACKBAR_MS).toBe(6000);
  await act(async () => {
    jest.advanceTimersByTime(SNACKBAR_MS - 500);
  });
  expect(onDismiss).not.toHaveBeenCalled();
  await act(async () => {
    jest.advanceTimersByTime(1000);
  });
  expect(onDismiss).toHaveBeenCalledTimes(1);
});

test('the message wraps instead of being cut off (font scale rule)', async () => {
  await render(
    <Snackbar message="Alarm volume is low" actionLabel="Raise" onAction={jest.fn()} onDismiss={jest.fn()} />,
  );
  const text = screen.getByText('Alarm volume is low');
  expect(text.props.numberOfLines ?? 0).toBe(0);
  expect(text.props.ellipsizeMode).toBeUndefined();
});

describe('SnackbarProvider and SnackbarSlot', () => {
  function Shower({ onAction = jest.fn() }: { onAction?: () => void }) {
    const show = useSnackbar();
    return (
      <Button
        kind="text"
        aria-label="show"
        onPress={() => show({ message: 'Alarm volume is low', actionLabel: 'Raise', onAction })}
      >
        <Text>show</Text>
      </Button>
    );
  }

  test('a screen shows one in the slot; it goes after its time', async () => {
    await render(
      <SnackbarProvider>
        <Shower />
        <SnackbarSlot />
      </SnackbarProvider>,
    );
    expect(screen.queryByRole('alert')).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'show' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Alarm volume is low');
    await act(async () => {
      jest.advanceTimersByTime(SNACKBAR_MS + 500);
    });
    expect(screen.queryByRole('alert')).toBeNull();
  });

  test('Raise runs the action and the snackbar goes at once', async () => {
    const onAction = jest.fn();
    await render(
      <SnackbarProvider>
        <Shower onAction={onAction} />
        <SnackbarSlot />
      </SnackbarProvider>,
    );
    await fireEvent.press(screen.getByRole('button', { name: 'show' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Raise' }));
    expect(onAction).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('alert')).toBeNull();
  });

  test('without a provider, show does nothing and does not throw', async () => {
    await render(<Shower />);
    await fireEvent.press(screen.getByRole('button', { name: 'show' }));
    expect(screen.queryByRole('alert')).toBeNull();
  });
});
