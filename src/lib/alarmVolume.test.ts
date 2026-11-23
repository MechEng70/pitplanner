// T-105, fault 3: step alerts ring at the alarm volume (USAGE_ALARM), which Jason keeps low. Start cook says
// "Alarm volume is low" when it is under half (Jason, 2026-11-23; as Bee Timer's VolumeCheck).
import { isAlarmVolumeLow } from './alarmVolume';

describe('isAlarmVolumeLow', () => {
  it('warns under half of the range', () => {
    expect(isAlarmVolumeLow({ volume: 4, max: 16 })).toBe(true); // Jason's phone, 2026-11-21
    expect(isAlarmVolumeLow({ volume: 7, max: 16 })).toBe(true);
    expect(isAlarmVolumeLow({ volume: 49, max: 100 })).toBe(true);
  });

  it('does not warn at half or more', () => {
    expect(isAlarmVolumeLow({ volume: 8, max: 16 })).toBe(false);
    expect(isAlarmVolumeLow({ volume: 50, max: 100 })).toBe(false);
    expect(isAlarmVolumeLow({ volume: 16, max: 16 })).toBe(false);
  });

  it('warns when muted', () => {
    expect(isAlarmVolumeLow({ volume: 0, max: 16 })).toBe(true);
  });

  it('does not warn or throw on a range it cannot read', () => {
    expect(isAlarmVolumeLow({ volume: 0, max: 0 })).toBe(false);
    expect(isAlarmVolumeLow({ volume: Number.NaN, max: 16 })).toBe(false);
    expect(isAlarmVolumeLow({ volume: 3, max: -1 })).toBe(false);
  });
});
