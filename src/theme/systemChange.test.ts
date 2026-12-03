// Mode System when the phone changes between dark and light (T-087): the rule, case by case. The wiring that
// asks it only when the app comes to the foreground is useSystemChange.ts.
import { MODE_IDS, type ModeId, type Scheme } from './palettes';
import { restartForSystemChange } from './systemChange';

const SCHEMES: Scheme[] = ['dark', 'light'];

test('System, the phone now differs from what is drawn, nothing being edited: restart', () => {
  expect(restartForSystemChange({ mode: 'system', applied: 'dark', phone: 'light', editing: false })).toBe(true);
  expect(restartForSystemChange({ mode: 'system', applied: 'light', phone: 'dark', editing: false })).toBe(true);
});

test('System with an edit open: not now', () => {
  expect(restartForSystemChange({ mode: 'system', applied: 'dark', phone: 'light', editing: true })).toBe(false);
  expect(restartForSystemChange({ mode: 'system', applied: 'light', phone: 'dark', editing: true })).toBe(false);
});

test('System with the phone as it was: never', () => {
  for (const scheme of SCHEMES)
    for (const editing of [false, true])
      expect(restartForSystemChange({ mode: 'system', applied: scheme, phone: scheme, editing })).toBe(false);
});

test.each(['light', 'dark'] as const)('Mode %s never restarts, whatever the phone does', mode => {
  for (const applied of SCHEMES)
    for (const phone of SCHEMES)
      for (const editing of [false, true])
        expect([applied, phone, editing, restartForSystemChange({ mode, applied, phone, editing })]).toEqual([
          applied,
          phone,
          editing,
          false,
        ]);
});

test('of the 24 cases only two restart', () => {
  const yes: [ModeId, Scheme, Scheme, boolean][] = [];
  for (const mode of MODE_IDS)
    for (const applied of SCHEMES)
      for (const phone of SCHEMES)
        for (const editing of [false, true])
          if (restartForSystemChange({ mode, applied, phone, editing })) yes.push([mode, applied, phone, editing]);
  expect(yes).toEqual([
    ['system', 'dark', 'light', false],
    ['system', 'light', 'dark', false],
  ]);
});
