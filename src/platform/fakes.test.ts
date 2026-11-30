import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fakeAlarms, fakeBilling } from './fakes';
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

describe('fakeBilling (T-110)', () => {
  test('answers what it was given, and counts each call', async () => {
    const billing = fakeBilling({ price: '$4.99', buyResult: 'pending', ownedAnswer: 'owned' });
    expect(await billing.price()).toBe('$4.99');
    expect(await billing.buy()).toBe('pending');
    expect(await billing.buy()).toBe('pending');
    expect(await billing.owned()).toBe('owned');
    await billing.redeem();
    expect(billing.calls).toEqual({ price: 1, buy: 2, owned: 1, redeem: 1 });
  });

  test('without options: no price, a purchase goes through, nothing owned', async () => {
    const billing = fakeBilling();
    expect(await billing.price()).toBeNull();
    expect(await billing.buy()).toBe('purchased');
    expect(await billing.owned()).toBe('none');
  });

  test('the answers can be changed between calls', async () => {
    const billing = fakeBilling({ price: '$4.99' });
    billing.answers.price = null;
    billing.answers.buyResult = 'canceled';
    billing.answers.ownedAnswer = 'unknown';
    expect(await billing.price()).toBeNull();
    expect(await billing.buy()).toBe('canceled');
    expect(await billing.owned()).toBe('unknown');
  });

  test('fire() calls every onChange listener until it unsubscribes', () => {
    const billing = fakeBilling();
    const a = jest.fn();
    const b = jest.fn();
    const offA = billing.onChange(a);
    billing.onChange(b);
    expect(billing.listeners()).toBe(2);
    billing.fire();
    offA();
    billing.fire();
    expect(a).toHaveBeenCalledTimes(1);
    expect(b).toHaveBeenCalledTimes(2);
    expect(billing.listeners()).toBe(1);
  });
});

// T-119 (Jason, 2026-11-30): the GitHub update check is gone with its HTTP service. Nothing in src/ or app/ may
// still import them or name their parts (this file excepted, for the names below).
test('nothing in src/ or app/ uses the removed update check or its HTTP service', () => {
  const root = join(__dirname, '..', '..');
  const files = (dir: string): string[] =>
    readdirSync(dir).flatMap(name => {
      const p = join(dir, name);
      return statSync(p).isDirectory() ? files(p) : /\.tsx?$/.test(name) ? [p] : [];
    });
  const gone = [/lib\/update['.]/, /updateWiring/, /platform\/http['.]/, /\.\/http['.]/, /\bfakeHttp\b/, /\bGetJson\b/];
  const hits = [...files(join(root, 'src')), ...files(join(root, 'app'))]
    .filter(f => f !== __filename)
    .flatMap(f => {
      const text = readFileSync(f, 'utf8');
      return gone.filter(re => re.test(text)).map(re => `${relative(root, f)}: ${re.source}`);
    });
  expect(hits).toEqual([]);
});
