// Tests only (T-087, light mode): run a describe block's tests in one of the six color sets. In the dark sets
// accentText equals accent, so a screen that draws accent where it means accentText looks right in dark; only
// a light set, where they differ (A light: accent #e9a21b, accentText #8a5a00), tells them apart. Colors read
// while rendering follow the set; a StyleSheet made at import time keeps the colors it was made with.
import { paletteSet, type PaletteId, type Scheme } from '@/theme/palettes';
import { colors, statusColors } from '@/theme/tokens';

/** Call inside a describe: each test there renders in set `id`/`scheme`, and the colors are put back after. */
export function inColorSet(id: PaletteId, scheme: Scheme): void {
  const saved = { colors: { ...colors }, statusColors: { ...statusColors } };
  beforeEach(() => {
    const set = paletteSet(id, scheme);
    Object.assign(colors, set.colors);
    Object.assign(statusColors, set.statusColors);
  });
  afterEach(() => {
    Object.assign(colors, saved.colors);
    Object.assign(statusColors, saved.statusColors);
  });
}

/** The color an icon (or any Svg) with this testID is drawn in. Icons are hidden from accessibility. */
export function strokeOf(
  q: { getByTestId: (id: string, o: { includeHiddenElements: boolean }) => { props: { stroke?: unknown } } },
  testID: string,
): unknown {
  return q.getByTestId(testID, { includeHiddenElements: true }).props.stroke;
}
