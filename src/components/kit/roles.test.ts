// T-087 light mode: the kit draws accent-colored things in the role a light set needs. In dark one amber is
// a fill and a text at once; in light it can not be (A light's fill is 2.1:1 as text on white), so accent as
// text, icon, selected or focus border is `accentText`, and the accent itself (`colors.accent`, `bg-ember`,
// `bg-primary`) is left for fills: something with the on-accent color on it, or the fill of a checked box.
// The allow-list below names every accent use the kit keeps. A new one fails this test until it is decided
// and listed (or moved to its role).
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { PALETTES, PALETTE_IDS, type PaletteColors, type PaletteStatusColors } from '@/theme/palettes';

const ROOT = join(__dirname, '..', '..', '..');
const KIT_FILES = [
  ...readdirSync(join(ROOT, 'src/components/kit')).map(f => `src/components/kit/${f}`),
  ...readdirSync(join(ROOT, 'src/components/ui')).map(f => `src/components/ui/${f}`),
  'app/dev/kit.tsx',
].filter(f => /\.tsx?$/.test(f) && !/\.test\.tsx?$/.test(f));

/** Reads of the accent color itself: the hex, or a class that is the accent and nothing more. */
const ACCENT = /colors\.accent\b|(?<![\w-])(?:text|border|bg)-(?:ember|primary)(?![\w-])/g;

/** Every accent use the kit keeps, by file, with what sits on it. Anything else is a role (accentText ...). */
const ALLOWED: Record<string, { use: string; why: string }[]> = {
  'src/components/ui/button.tsx': [
    { use: 'bg-primary', why: 'primary button fill: the on-accent label sits on it' },
    { use: 'bg-primary', why: 'small button fill: the on-accent label sits on it' },
  ],
  'src/components/kit/controls.tsx': [{ use: 'bg-ember', why: 'selected segment fill: the on-accent label' }],
  'src/components/kit/rows.tsx': [
    { use: 'border-ember', why: "CheckRow's checked box: its edge, the same fill as the box" },
    { use: 'bg-ember', why: "CheckRow's checked box fill: the on-accent check" },
  ],
  'src/components/kit/setup.tsx': [
    { use: 'bg-ember', why: "SetupPage's step bar: a done step, a fill with nothing on it" },
    { use: 'border-ember', why: "OptionCard's selected radio: its edge, the same fill as the dot" },
    { use: 'bg-ember', why: "OptionCard's selected radio fill: the on-accent check" },
  ],
  'src/components/kit/input.tsx': [
    { use: 'colors.accent', why: "InputField's selection highlight: the selected text sits on it" },
    { use: 'colors.accent', why: "TextArea's selection highlight: the selected text sits on it" },
    { use: 'colors.accent', why: "SearchField's selection highlight: the selected text sits on it" },
  ],
};

test('every kit file reads the accent only for the fills listed by name', () => {
  for (const file of KIT_FILES) {
    const found = [...readFileSync(join(ROOT, file), 'utf8').matchAll(ACCENT)].map(m => m[0]).sort();
    const allowed = (ALLOWED[file] ?? []).map(a => a.use).sort();
    expect([file, found]).toEqual([file, allowed]);
  }
  // The list names only files that exist.
  for (const file of Object.keys(ALLOWED)) expect(KIT_FILES).toContain(file);
});

type Token = keyof PaletteColors | keyof PaletteStatusColors;

/** Every role move in the kit: [what it was, what it is now]. */
const MOVES: [from: Token, to: Token][] = [
  ['accent', 'accentText'], // accent as text, icon, check mark, selected and focus border, cursor, ripple of a text button
  ['onAccent', 'onLane'], // the labels on the smoke, smoke2, hot and griddle bars
  ['text', 'onLaneOven'], // the oven bar's label
  ['accent', 'laneSmoke'], // the smoke bar
  ['griddle', 'laneGriddle'], // the griddle bar
  ['outline2', 'laneOven'], // the oven bar
  ['text3', 'laneHold'], // the hold bar's dashed edge
  ['text', 'nowLine'], // the now line
];

function hex(set: { colors: PaletteColors; statusColors: PaletteStatusColors }, token: Token): string {
  return token in set.colors
    ? set.colors[token as keyof PaletteColors]
    : set.statusColors[token as keyof PaletteStatusColors];
}

test('dark does not change: in every dark set each new role is the color it replaces', () => {
  for (const id of PALETTE_IDS)
    for (const [from, to] of MOVES) expect([id, to, hex(PALETTES[id], to)]).toEqual([id, to, hex(PALETTES[id], from)]);
});

// T-132 (Jason, 2026-12-03): Gear's "pro" avatar has a role of its own, a calm one. In every set it is the accent
// tint with the text color that sits on it, never the warning color (orange-red on amber in A light read like
// an error).
test("the Pro chip's role: the accent tint and its text color in all six sets, never the warning color", () => {
  for (const id of PALETTE_IDS)
    for (const set of [PALETTES[id], PALETTES[id].light]) {
      expect([id, set.statusColors.proContainer]).toEqual([id, set.colors.accentContainer]);
      expect([id, set.colors.onProContainer]).toEqual([id, set.colors.onAccentContainer]);
      expect([id, set.colors.onProContainer]).not.toEqual([id, set.colors.warn]);
    }
});
