// Alert permissions (notifications, exact alarms, battery, full screen) and the alarm volume (T-105) through
// the pit-alarms native module. `allGranted` (src/platform/types.ts) says whether Start cook may go ahead.
// `openSettings('sound')` opens the phone's sound settings, where the alarm volume is raised.
import { pitAlarms } from '../../modules/pit-alarms';
import type { PermissionService } from './types';

export const permissionService: PermissionService = pitAlarms;
