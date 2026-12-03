// T-087, light mode: the screens (src/screens/ and app/) use the accent only as a FILL, the color of something
// that has onAccent on it. Accent as text, as an icon on a neutral surface, or as a selected or focus border is
// accentText: in the dark sets the two are the same color, in the light ones they are not (A light's accent
// #e9a21b is 2.1:1 as text on white, its accentText #8a5a00 is not). This reads the source, so a new
// `colors.accent` or `text-ember` in a screen fails here until it is moved or listed below as a fill.
// Gear's GearScreen.tsx and ColorsSheet.tsx are left out: another change moves them.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { PALETTE_IDS, PALETTES } from '@/theme/palettes';

const ROOT = join(__dirname, '..', '..');
const DIRS = ['src/screens', 'app'];
const LEFT_OUT = new Set(['src/screens/gear/GearScreen.tsx', 'src/screens/gear/ColorsSheet.tsx']);

/**
 * The accent reads that are fills, by file and by the text of the line. Each has onAccent (or the text color,
 * which reads on it in every set) drawn on it.
 */
const FILLS: { file: string; line: string; why: string }[] = [];

/** `colors.accent` (not accentHi, accentText, ...), and the accent's text and border classes. */
const ACCENT = /colors\.accent\b|\b(?:text|border(?:-[trblxyse])?)-(?:ember|primary)(?![\w-])/;

function sources(dir: string): string[] {
  return readdirSync(dir).flatMap(name => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return sources(path);
    return /\.tsx?$/.test(name) && !/\.test\.tsx?$|\.testutil\.ts$/.test(name) ? [path] : [];
  });
}

test('no screen reads the accent for anything but the fills listed here', () => {
  const found: string[] = [];
  const used = new Set<(typeof FILLS)[number]>();
  for (const path of DIRS.flatMap(d => sources(join(ROOT, d)))) {
    const file = relative(ROOT, path).split('\\').join('/');
    if (LEFT_OUT.has(file)) continue;
    readFileSync(path, 'utf8')
      .split('\n')
      .forEach((text, i) => {
        if (!ACCENT.test(text)) return;
        const fill = FILLS.find(f => f.file === file && text.includes(f.line));
        if (fill) used.add(fill);
        else found.push(`${file}:${i + 1}: ${text.trim()}`);
      });
  }
  expect(found).toEqual([]);
  // A listed fill that is gone is taken off the list.
  expect(FILLS.filter(f => !used.has(f))).toEqual([]);
});

test('the scan sees what it is meant to: colors.accent and the accent classes, never accentText or the fills', () => {
  for (const s of ['color={colors.accent}', 'className="text-ember"', "'border-ember bg-ember-soft'", 'text-primary']) {
    expect(s).toMatch(ACCENT);
  }
  for (const s of [
    'colors.accentText',
    'colors.accentHi',
    'text-ember-text',
    'border-ember-text',
    'text-ember-hi',
    'bg-ember',
    'bg-primary',
    'text-primary-foreground',
  ]) {
    expect(s).not.toMatch(ACCENT);
  }
});

// Dark does not change: every accent read moved here went from `accent` to `accentText`, which is the same
// color in each of the three dark sets.
test.each(PALETTE_IDS)('in %s dark, accentText is accent', id => {
  expect(PALETTES[id].colors.accentText).toBe(PALETTES[id].colors.accent);
});
