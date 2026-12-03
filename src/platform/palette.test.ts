import { reloadAppAsync } from 'expo';
import { pitAlarms } from '../../modules/pit-alarms';
import { restartApp, savedPalette, savePalette } from './palette';

jest.mock('../../modules/pit-alarms', () => ({
  pitAlarms: { palette: jest.fn(() => 'a'), setPalette: jest.fn() },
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

test('without the native module (Jest, no mock) loading works and the palette is A', () => {
  // The theme reads savedPalette() as it loads, in every app test: neither the import nor the read may throw.
  jest.isolateModules(() => {
    jest.dontMock('../../modules/pit-alarms');
    jest.dontMock('expo');
    // The premise: here the module itself cannot load.
    expect(() => require('../../modules/pit-alarms')).toThrow(/PitAlarms/);
    const fresh = require('./palette') as typeof import('./palette');
    expect(fresh.savedPalette()).toBe('a');
  });
});
