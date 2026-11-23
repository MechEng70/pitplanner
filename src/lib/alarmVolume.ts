// T-105: step alerts ring at the alarm volume (USAGE_ALARM), so they ring in silent mode and Do Not Disturb
// (Jason, 2026-11-23). Start cook warns once when that volume is under half (SPEC section 6, "Low alarm
// volume"; the same rule as Bee Timer's VolumeCheck). Pure: the reading comes from the platform layer.

/** The phone's alarm stream volume and its maximum, as Android reports them. */
export interface AlarmVolume {
  volume: number;
  max: number;
}

/** True when the alarm volume is under half of its range (muted counts). A range it cannot read never warns. */
export function isAlarmVolumeLow({ volume, max }: AlarmVolume): boolean {
  if (!Number.isFinite(volume) || !Number.isFinite(max) || max <= 0) return false;
  return volume * 2 < max;
}
