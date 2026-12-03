// Mode System when the phone changes between dark and light while the app runs (T-087): the app never restarts
// under the user's hands. Nothing happens while it is on screen; when it next comes to the foreground it
// restarts into the phone's setting, unless something is being edited (a Sheet or a Menu is open, a text field
// has focus): then it waits for a later foreground. Modes Light and Dark never restart by themselves.
import { render } from '@testing-library/react-native';
import { TextInput, type HostInstance } from 'react-native';
import { Menu, MenuRow } from '@/components/kit/menu';
import { Sheet } from '@/components/kit/sheet';
import { Text } from '@/components/ui/text';
import { fakeResume } from '@/platform/fakes';
import { phoneScheme, restartApp, savedMode } from '@/platform/palette';
import type { AppLinks } from '@/platform/types';
import type { ModeId, Scheme } from './palettes';
import { applyPalette } from './tokens';
import { editOpen, useSystemChange } from './useSystemChange';

jest.mock('@/platform/palette', () => ({
  savedMode: jest.fn(() => 'system'),
  phoneScheme: jest.fn(() => 'dark'),
  restartApp: jest.fn(async () => {}),
}));

const focused = jest.spyOn(TextInput.State, 'currentlyFocusedInput');

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(savedMode).mockReturnValue('system');
  jest.mocked(phoneScheme).mockReturnValue('dark');
  jest.mocked(restartApp).mockResolvedValue(undefined);
  focused.mockReturnValue(undefined);
  applyPalette('a', 'dark');
});
afterAll(() => applyPalette('a', 'dark'));

/** What app/_layout.tsx mounts. */
function Wiring({ onResume }: { onResume: AppLinks['onResume'] }) {
  useSystemChange(onResume);
  return null;
}

/** The app running, started with `mode` saved and drawn in `applied`; `open` is a Sheet or Menu showing. */
async function running(mode: ModeId, applied: Scheme, open: React.ReactNode = null) {
  jest.mocked(savedMode).mockReturnValue(mode);
  jest.mocked(phoneScheme).mockReturnValue(applied);
  applyPalette('a', applied);
  const app = fakeResume();
  const ui = (edit: React.ReactNode) => (
    <>
      <Wiring onResume={app.onResume} />
      {edit}
    </>
  );
  const view = await render(ui(open));
  return {
    app,
    view,
    /** The phone's own setting changes. */
    phone: (to: Scheme) => jest.mocked(phoneScheme).mockReturnValue(to),
    /** The Sheet or Menu closes. */
    closeEdit: () => view.rerender(ui(null)),
  };
}
/** Lets a rejected restart settle. */
const settled = () => new Promise<void>(resolve => setImmediate(resolve));

const sheet = (
  <Sheet title="Alerts" onClose={jest.fn()}>
    <Text>Body</Text>
  </Sheet>
);
const menu = (
  <Menu anchor={{ x: 16, y: 150, width: 328, height: 60 }} onClose={jest.fn()} field={<Text>the field</Text>}>
    <MenuRow label="225F" onPress={jest.fn()} />
  </Menu>
);

test('on screen: the phone changes and nothing happens', async () => {
  const { phone, view } = await running('system', 'dark');
  phone('light');
  await view.rerender(<Wiring onResume={fakeResume().onResume} />);
  phone('dark');
  phone('light');
  expect(restartApp).not.toHaveBeenCalled();
});

test.each([
  ['dark', 'light'],
  ['light', 'dark'],
] as const)('drawn %s, the phone now %s: the next foreground restarts, once', async (applied, now) => {
  const { app, phone } = await running('system', applied);
  phone(now);
  expect(restartApp).not.toHaveBeenCalled();
  app.resume();
  expect(restartApp).toHaveBeenCalledTimes(1);
  // A second foreground before the restart lands does not ask again.
  app.resume();
  expect(restartApp).toHaveBeenCalledTimes(1);
});

test('the phone unchanged: a foreground never restarts', async () => {
  for (const scheme of ['dark', 'light'] as const) {
    const { app, view } = await running('system', scheme);
    app.resume();
    app.resume();
    await view.unmount();
  }
  expect(restartApp).not.toHaveBeenCalled();
});

test('the phone changed and changed back before the foreground: nothing', async () => {
  const { app, phone } = await running('system', 'dark');
  phone('light');
  phone('dark');
  app.resume();
  expect(restartApp).not.toHaveBeenCalled();
});

test.each([
  ['a Sheet', sheet],
  ['a Menu', menu],
])('with %s open a foreground does nothing; closed, the next foreground restarts once', async (_what, open) => {
  const { app, phone, closeEdit } = await running('system', 'dark', open);
  phone('light');
  expect(editOpen()).toBe(true);
  app.resume();
  app.resume();
  expect(restartApp).not.toHaveBeenCalled();
  await closeEdit();
  expect(editOpen()).toBe(false);
  // Closing is not a foreground: still nothing until the app next comes to the front.
  expect(restartApp).not.toHaveBeenCalled();
  app.resume();
  expect(restartApp).toHaveBeenCalledTimes(1);
});

test('with a text field focused a foreground does nothing; blurred, the next foreground restarts once', async () => {
  const { app, phone } = await running('system', 'light');
  phone('dark');
  focused.mockReturnValue({} as HostInstance);
  expect(editOpen()).toBe(true);
  app.resume();
  expect(restartApp).not.toHaveBeenCalled();
  focused.mockReturnValue(undefined);
  expect(editOpen()).toBe(false);
  expect(restartApp).not.toHaveBeenCalled();
  app.resume();
  expect(restartApp).toHaveBeenCalledTimes(1);
});

test.each(['light', 'dark'] as const)('Mode %s never restarts by itself', async mode => {
  for (const applied of ['dark', 'light'] as const) {
    const { app, phone, view } = await running(mode, applied);
    for (const now of ['light', 'dark'] as const) {
      phone(now);
      app.resume();
    }
    await view.unmount();
  }
  expect(restartApp).not.toHaveBeenCalled();
});

test('a saved Mode or a phone setting that can not be read: nothing, and the app goes on', async () => {
  const { app, phone } = await running('system', 'dark');
  phone('light');
  jest.mocked(savedMode).mockImplementation(() => {
    throw new Error('no native module');
  });
  expect(() => app.resume()).not.toThrow();
  jest.mocked(savedMode).mockReturnValue('system');
  jest.mocked(phoneScheme).mockImplementation(() => {
    throw new Error('no native module');
  });
  expect(() => app.resume()).not.toThrow();
  expect(restartApp).not.toHaveBeenCalled();
  // Readable again: the next foreground restarts.
  phone('light');
  app.resume();
  expect(restartApp).toHaveBeenCalledTimes(1);
});

test('a restart that fails is tried again at the next foreground', async () => {
  const { app, phone } = await running('system', 'dark');
  phone('light');
  jest.mocked(restartApp).mockRejectedValueOnce(new Error('reload failed'));
  app.resume();
  await settled();
  expect(restartApp).toHaveBeenCalledTimes(1);
  app.resume();
  expect(restartApp).toHaveBeenCalledTimes(2);
});

test('it stops listening when it goes away', async () => {
  const { app, phone, view } = await running('system', 'dark');
  expect(app.listeners()).toBe(1);
  await view.unmount();
  expect(app.listeners()).toBe(0);
  phone('light');
  app.resume();
  expect(restartApp).not.toHaveBeenCalled();
});
