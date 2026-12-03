// WCAG 2.x contrast ratio of two token colors (T-087). Pure: contrast.test.ts checks every text and
// background pair of the palette with it.

/** Relative luminance of a `#rrggbb` color (WCAG 2.x). */
function luminance(hex: string): number {
  const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex);
  if (!m) throw new Error(`contrastRatio needs #rrggbb, got ${hex}`);
  const [r, g, b] = m.slice(1).map(h => {
    const s = parseInt(h, 16) / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** The contrast ratio of two `#rrggbb` colors, from 1 to 21; the order does not matter. */
export function contrastRatio(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}
