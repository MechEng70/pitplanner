import { fakeAlarms } from './fakes';
import type { AlarmRing } from './types';

const ring = (alarmId: string): AlarmRing => ({
  alarmId,
  keys: [`${alarmId}:b`],
  plannedAt: 1_000,
  actualAt: 4_000,
  elapsedRealtime: 9_000,
  repeat: 0,
  last: false,
  source: 'alarm',
  test: false,
  idle: null,
  interactive: true,
  posted: true,
});

test('the fake ring log answers what the test put there, as copies, and replanning or ending leaves it', async () => {
  const alarms = fakeAlarms();
  expect(await alarms.rings()).toEqual([]);
  alarms.ringLog = [ring('wrap'), ring('rest')];
  const read = await alarms.rings();
  expect(read).toEqual([ring('wrap'), ring('rest')]);
  read[0]!.keys.push('changed');
  expect(alarms.ringLog[0]!.keys).toEqual(['wrap:b']);
  await alarms.replaceAll([]);
  await alarms.cancelAll();
  expect(await alarms.rings()).toHaveLength(2);
});

test('the fake alarm volume is a normal level until a test sets it (T-105)', async () => {
  const alarms = fakeAlarms();
  const normal = await alarms.alarmVolume();
  expect(normal.max).toBeGreaterThan(0);
  expect(normal.volume * 2).toBeGreaterThanOrEqual(normal.max);
  alarms.volume = { volume: 4, max: 16 };
  expect(await alarms.alarmVolume()).toEqual({ volume: 4, max: 16 });
  // A copy: changing what was read does not change the phone.
  const read = await alarms.alarmVolume();
  read.volume = 16;
  expect(alarms.volume.volume).toBe(4);
});

test('the fake opens the sound settings like any other screen (T-105)', async () => {
  const alarms = fakeAlarms();
  await alarms.openSettings('sound');
  expect(alarms.calls).toEqual(['openSettings sound']);
});

test('a ring carries which tone started; one from before T-105 has none', async () => {
  const alarms = fakeAlarms();
  alarms.ringLog = [{ ...ring('wrap'), tone: 'bundled' }, ring('rest')];
  expect((await alarms.rings()).map(r => r.tone)).toEqual(['bundled', undefined]);
});

test('the fake ring log can be made to fail once, and clearRings empties it', async () => {
  const alarms = fakeAlarms();
  alarms.ringLog = [ring('wrap')];
  alarms.failRings = new Error('module gone');
  await expect(alarms.rings()).rejects.toThrow('module gone');
  expect(await alarms.rings()).toHaveLength(1);
  await alarms.clearRings();
  expect(alarms.calls).toContain('clearRings');
  expect(await alarms.rings()).toEqual([]);
});
