import { reloadAppAsync } from 'expo';
import { pitAlarms } from '../../modules/pit-alarms';
import { phoneScheme, restartApp, savedMode, savedPalette, saveMode, savePalette } from './palette';

jest.mock('../../modules/pit-alarms', () => ({
  pitAlarms: {
    palette: jest.fn(() => 'a'),
    setPalette: jest.fn(),
    mode: jest.fn(() => 'system'),
    setMode: jest.fn(),
    phoneScheme: jest.fn(() => 'dark'),
  },
}));
jest.mock('expo', () => ({ reloadAppAsync: jest.fn(async () => {}) }));

beforeEach(() => jest.clearAllMocks());

test('savedPalette reads the saved choice', () => {
  jest.mocked(pitAlarms.palette).mockReturnValueOnce('b');
  expect(savedPalette()).toBe('b');
  jest.mocked(pitAlarms.palette).mockReturnValueOnce('c');
  expect(savedPalette()).toBe('c');
});

test.each(['', 'z', 'B', undefined, null])('savedPalette reads %p from the module as A', raw => {
  jest.mocked(pitAlarms.palette).mockReturnValueOnce(raw as unknown as string);
  expect(savedPalette()).toBe('a');
});

test('savedPalette reads A when the module throws', () => {
  jest.mocked(pitAlarms.palette).mockImplementationOnce(() => {
    throw new Error('React context lost');
  });
  expect(savedPalette()).toBe('a');
});

test('savePalette saves through the module', () => {
  savePalette('c');
  expect(pitAlarms.setPalette).toHaveBeenCalledTimes(1);
  expect(pitAlarms.setPalette).toHaveBeenCalledWith('c');
});

test("restartApp reloads the app's JavaScript once", async () => {
  await restartApp();
  expect(reloadAppAsync).toHaveBeenCalledTimes(1);
});

test('savedMode reads the saved Mode', () => {
  for (const mode of ['light', 'dark', 'system'] as const) {
    jest.mocked(pitAlarms.mode).mockReturnValueOnce(mode);
    expect(savedMode()).toBe(mode);
  }
});

test.each(['', 'auto', 'Light', undefined, null])('savedMode reads %p from the module as System', raw => {
  jest.mocked(pitAlarms.mode).mockReturnValueOnce(raw as unknown as string);
  expect(savedMode()).toBe('system');
});

test('savedMode reads System when the module throws', () => {
  jest.mocked(pitAlarms.mode).mockImplementationOnce(() => {
    throw new Error('React context lost');
  });
  expect(savedMode()).toBe('system');
});

test('saveMode saves through the module', () => {
  saveMode('light');
  expect(pitAlarms.setMode).toHaveBeenCalledTimes(1);
  expect(pitAlarms.setMode).toHaveBeenCalledWith('light');
});

test("phoneScheme reads the phone's own setting", () => {
  jest.mocked(pitAlarms.phoneScheme).mockReturnValueOnce('light');
  expect(phoneScheme()).toBe('light');
  jest.mocked(pitAlarms.phoneScheme).mockReturnValueOnce('dark');
  expect(phoneScheme()).toBe('dark');
});

test.each(['', 'system', 'Light', undefined, null])('phoneScheme reads %p from the module as dark', raw => {
  jest.mocked(pitAlarms.phoneScheme).mockReturnValueOnce(raw as unknown as string);
  expect(phoneScheme()).toBe('dark');
});

test('phoneScheme reads dark when the module throws', () => {
  jest.mocked(pitAlarms.phoneScheme).mockImplementationOnce(() => {
    throw new Error('React context lost');
  });
  expect(phoneScheme()).toBe('dark');
});

test('without the native module (Jest, no mock) loading works and the palette is A', () => {
  // The theme reads savedPalette() as it loads, in every app test: neither the import nor the read may throw.
  jest.isolateModules(() => {
    jest.dontMock('../../modules/pit-alarms');
    jest.dontMock('expo');
    // The premise: here the module itself cannot load.
    expect(() => require('../../modules/pit-alarms')).toThrow(/PitAlarms/);
    const fresh = require('./palette') as typeof import('./palette');
    expect(fresh.savedPalette()).toBe('a');
    // The same for the Mode and the phone's scheme: System, and dark (the app's look before light mode).
    expect(fresh.savedMode()).toBe('system');
    expect(fresh.phoneScheme()).toBe('dark');
  });
});
