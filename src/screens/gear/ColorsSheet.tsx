// Colors (T-087; Jason, 2026-12-03; mockup 29 without its Mode row, "not now"): the picker Gear's Colors row
// opens. Three tiles stacked, so a name stays whole at 130%: a mini preview drawn in that palette's own values
// (src/theme/palettes.ts, whatever palette the app is in), the name, and at the end a check on the current
// one or the Pro tag on a Pro palette the user does not have. A tap on the current one does nothing; on a
// locked one it asks for the upgrade (Gear opens its own upgrade sheet over this one). On any other, the
// choice is saved, the sheet says it is restarting and, after a beat to read that, the app restarts to apply
// it. A restart that fails leaves the choice saved (it applies at the next start) and the tiles working.
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Check, ProTag, Sheet, Text } from '@/components/kit';
import { cn } from '@/lib/utils';
import { restartApp, savedPalette, savePalette } from '@/platform/palette';
import { withAlpha } from '@/theme/color';
import { PALETTE_IDS, PALETTES, type Palette, type PaletteId } from '@/theme/palettes';
import { colors } from '@/theme/tokens';

/** How long "Restarting to apply colors" shows before the restart: long enough to read it. */
export const RESTART_DELAY_MS = 700;
/** The one line the picker adds (Jason, 2026-12-03). */
export const RESTARTING = 'Restarting to apply colors';

/** The saved palette and the restart that applies it (src/platform/palette.ts); tests pass their own. */
export interface PaletteService {
  savedPalette(): PaletteId;
  savePalette(id: PaletteId): void;
  restartApp(): Promise<void>;
}
export const APP_PALETTE: PaletteService = { savedPalette, savePalette, restartApp };

const RIPPLE = { color: withAlpha(colors.text, 0.12) };

export function ColorsSheet({
  current,
  isPro,
  palette,
  onSaved,
  onLocked,
  onClose,
}: {
  /** The saved palette: the one with the check. */
  current: PaletteId;
  isPro: boolean;
  palette: PaletteService;
  /** A new choice is saved (before the restart). */
  onSaved: (id: PaletteId) => void;
  /** A Pro palette tapped without Pro: open the upgrade sheet. */
  onLocked: () => void;
  onClose: () => void;
}) {
  const [restarting, setRestarting] = useState(false);
  // A second tap in the same frame, before the state above has drawn.
  const busy = useRef(false);
  const live = useRef(true);
  useEffect(
    () => () => {
      live.current = false;
    },
    [],
  );

  const pick = (id: PaletteId) => {
    if (busy.current || id === current) return;
    if (PALETTES[id].pro && !isPro) return onLocked();
    try {
      palette.savePalette(id);
    } catch {
      // Not saved: nothing changes and there is nothing to restart for (no new copy; the user can tap again).
      return;
    }
    busy.current = true;
    setRestarting(true);
    onSaved(id);
    // Closing the sheet in the beat does not stop the restart: the choice is made.
    setTimeout(() => {
      palette.restartApp().catch(() => {
        busy.current = false;
        if (live.current) setRestarting(false);
      });
    }, RESTART_DELAY_MS);
  };

  return (
    <Sheet title="Colors" onClose={onClose}>
      <View role="radiogroup" aria-label="Colors" className="gap-2">
        {PALETTE_IDS.map(id => (
          <PaletteTile
            key={id}
            palette={PALETTES[id]}
            on={id === current}
            locked={PALETTES[id].pro && !isPro}
            disabled={restarting}
            onPress={() => pick(id)}
          />
        ))}
      </View>
      {restarting ? (
        <View aria-live="polite">
          <Text variant="body" tone="secondary">
            {RESTARTING}
          </Text>
        </View>
      ) : null}
    </Sheet>
  );
}

/**
 * One palette (mockup 29: 92 dp at least, 16 dp corners, 12 dp gaps). The current one has the 2 dp accent
 * border and the soft accent fill; its padding is 1 dp less so nothing moves. The name wraps rather than cut.
 */
function PaletteTile({
  palette: p,
  on,
  locked,
  disabled,
  onPress,
}: {
  palette: Palette;
  on: boolean;
  locked: boolean;
  disabled: boolean;
  onPress: () => void;
}) {
  const label = on ? `${p.name}, current` : locked ? `${p.name}, Pro` : p.name;
  return (
    <Pressable
      role="radio"
      aria-checked={on}
      aria-label={label}
      disabled={disabled}
      onPress={onPress}
      android_ripple={RIPPLE}
      className={cn(
        'min-h-[92px] w-full flex-row items-center gap-3 overflow-hidden rounded-control',
        on ? 'border-2 border-ember bg-ember-soft p-[11px]' : 'border border-outline p-3',
      )}
    >
      <Preview palette={p} />
      <View className="min-w-0 flex-1 basis-0">
        <Text variant="section">{p.name}</Text>
      </View>
      {on ? (
        <View
          testID="palette-check"
          aria-hidden
          className="h-[22px] w-[22px] items-center justify-center rounded-full bg-ember"
        >
          <Check size={14} color={colors.onAccent} />
        </View>
      ) : locked ? (
        <ProTag />
      ) : null}
    </Pressable>
  );
}

/**
 * The palette in miniature, in its own colors (data from palettes.ts, not the app's theme): its background,
 * a card with two text bars and a timeline strip (smoke, second smoke, hot, a gap, griddle), then an accent
 * pill and an ok and a warning dot. Fixed in dp: it keeps its size at any font size. Decoration only.
 */
function Preview({ palette: { colors: c, statusColors: s } }: { palette: Palette }) {
  return (
    <View
      testID="palette-preview"
      aria-hidden
      style={[styles.preview, { backgroundColor: c.bg, borderColor: c.outline }]}
    >
      <View style={[styles.card, { backgroundColor: c.surface }]}>
        <View style={[styles.bar1, { backgroundColor: c.text }]} />
        <View style={[styles.bar2, { backgroundColor: c.text2 }]} />
        <View style={[styles.strip, { backgroundColor: c.surface2 }]}>
          <View style={[styles.smoke, { backgroundColor: c.accent }]} />
          <View style={[styles.smoke2, { backgroundColor: s.laneSmoke2 }]} />
          <View style={[styles.hot, { backgroundColor: s.laneHot }]} />
          <View style={styles.gap} />
          <View style={[styles.griddle, { backgroundColor: c.griddle }]} />
        </View>
      </View>
      <View style={styles.foot}>
        <View style={[styles.pill, { backgroundColor: c.accent }]} />
        <View style={[styles.dot, { backgroundColor: c.ok }]} />
        <View style={[styles.dot, { backgroundColor: c.warn }]} />
      </View>
    </View>
  );
}

// Sizes from mockup 29's source (docs/mockups/source/palettes/29-gear-colors-a-dark.html).
const styles = StyleSheet.create({
  preview: { width: 104, height: 68, flexShrink: 0, borderRadius: 10, borderWidth: 1, padding: 7, gap: 5 },
  card: { gap: 3, borderRadius: 6, paddingVertical: 5, paddingHorizontal: 6 },
  bar1: { width: 44, height: 4, borderRadius: 2 },
  bar2: { width: 30, height: 3, borderRadius: 2 },
  strip: { flexDirection: 'row', height: 6, borderRadius: 3, overflow: 'hidden' },
  smoke: { width: '38%' },
  smoke2: { width: '22%' },
  hot: { width: '14%' },
  gap: { width: '8%' },
  griddle: { width: '10%', borderRadius: 3 },
  foot: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  pill: { flex: 1, height: 14, borderRadius: 7 },
  dot: { width: 8, height: 8, borderRadius: 4 },
});
