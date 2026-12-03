import { cn } from './utils';

test('cn keeps a token text size and a token text color together', () => {
  expect(cn('text-ink', 'text-title')).toBe('text-ink text-title');
});

test('cn lets the later color or size win', () => {
  expect(cn('text-ink', 'text-ink-2')).toBe('text-ink-2');
  expect(cn('text-body', 'text-title')).toBe('text-title');
  expect(cn('bg-surface', false, 'bg-ember-container')).toBe('bg-ember-container');
});

// T-087, light mode: the new role classes are colors to cn, so a tone's color class never knocks out a size,
// and a later color still wins over them.
test('cn treats the light-mode role classes as colors', () => {
  expect(cn('text-title', 'text-ember-text')).toBe('text-title text-ember-text');
  expect(cn('text-ink', 'text-ember-text')).toBe('text-ember-text');
  expect(cn('text-body', 'text-error-on')).toBe('text-body text-error-on');
  expect(cn('text-label', 'text-gold-on-container')).toBe('text-label text-gold-on-container');
  expect(cn('border-2', 'border-outline', 'border-ember-text')).toBe('border-2 border-ember-text');
});
