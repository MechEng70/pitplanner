// Colors (T-087; Jason, 2026-12-03; mockup 29): the picker Gear's Colors row opens. Three tiles stacked, so a
// name stays whole at 130%: a mini preview drawn in that palette's own values in the scheme now showing
// (src/theme/palettes.ts, whatever palette the app is in), the name, and at the end a check on the current
// one or the Pro tag on a Pro palette the user does not have. A tap on the current one does nothing; on a
// locked one it asks for the upgrade (Gear opens its own upgrade sheet over this one). On any other, the
// choice is saved, the sheet says it is restarting and, after a beat to read that, the app restarts to apply
// it. A restart that fails leaves the choice saved (it applies at the next start) and the tiles working.
// Under the tiles, Mode (alpha.5): System, Light, Dark, free for everyone. A new Mode is saved and applied
// the same way, except when it draws the scheme already showing (the phone is dark and System becomes Dark):
// then it is only saved, as there is nothing to apply. The sheet scrolls when it is taller than the screen.
// Just before its restart the sheet calls `onRestart`, so the app comes back into it (Gear keeps a flag for one
// start; Jason, 2026-12-03); a restart that fails calls `onRestartFailed`.
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Check, Field, ProTag, Segmented, Sheet, Text } from '@/components/kit';
import { cn } from '@/lib/utils';
import { phoneScheme, restartApp, savedMode, savedPalette, saveMode, savePalette } from '@/platform/palette';
import { withAlpha } from '@/theme/color';
import {
  MODE_IDS,
  PALETTE_IDS,
  PALETTES,
  paletteSet,
  resolveScheme,
  type ModeId,
  type Palette,
  type PaletteId,
  type PaletteSet,
  type Scheme,
} from '@/theme/palettes';
import { colors } from '@/theme/tokens';

/** How long "Restarting to apply colors" shows before the restart: long enough to read it. */
export const RESTART_DELAY_MS = 700;
/** The line while a choice is applied (Jason, 2026-12-03). */
export const RESTARTING = 'Restarting to apply colors';
/** The Mode's words, on the control and on Gear's Colors row (mockups 25 and 29). */
export const MODE_WORDS: Record<ModeId, string> = { system: 'System', light: 'Light', dark: 'Dark' };
/** The line under the Mode control: it explains the first option (mockup 29). */
export const MODE_NOTE = 'System follows your phone.';

/**
 * The saved palette and Mode, the phone's own light or dark, and the restart that applies a choice
 * (src/platform/palette.ts); tests pass their own.
 */
export interface PaletteService {
  savedPalette(): PaletteId;
  savePalette(id: PaletteId): void;
  savedMode(): ModeId;
  saveMode(mode: ModeId): void;
  phoneScheme(): Scheme;
  restartApp(): Promise<void>;
}
export const APP_PALETTE: PaletteService = {
  savedPalette,
  savePalette,
  savedMode,
  saveMode,
  phoneScheme,
  restartApp,
};

const MODE_OPTIONS = MODE_IDS.map(id => ({ id, label: MODE_WORDS[id] }));

const RIPPLE = { color: withAlpha(colors.text, 0.12) };

export function ColorsSheet({
  current,
  mode,
  scheme,
  isPro,
  palette,
  onSaved,
  onModeSaved,
  onLocked,
  onClose,
  onRestart,
  onRestartFailed,
}: {
  /** The saved palette: the one with the check. */
  current: PaletteId;
  /** The saved Mode: the one selected. */
  mode: ModeId;
  /** The scheme now showing: the previews are drawn in it, and a Mode that draws it needs no restart. */
  scheme: Scheme;
  isPro: boolean;
  palette: PaletteService;
  /** A new choice is saved (before the restart). */
  onSaved: (id: PaletteId) => void;
  /** A new Mode is saved (before the restart, if there is one). */
  onModeSaved: (mode: ModeId) => void;
  /** A Pro palette tapped without Pro: open the upgrade sheet. */
  onLocked: () => void;
  onClose: () => void;
  /** Just before the restart: come back into the picker after it. */
  onRestart?: () => void;
  /** The restart failed: do not come back into the picker at a later start. */
  onRestartFailed?: () => void;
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

  // The line, then after the beat the restart. Closing the sheet in the beat does not stop the restart: the
  // choice is made.
  const restart = () => {
    busy.current = true;
    setRestarting(true);
    setTimeout(() => {
      try {
        onRestart?.();
      } catch {
        // The restart still applies the choice; the app only lands where it did before.
      }
      palette.restartApp().catch(() => {
        try {
          onRestartFailed?.();
        } catch {
          // As above: at worst the picker opens once at the next start.
        }
        busy.current = false;
        if (live.current) setRestarting(false);
      });
    }, RESTART_DELAY_MS);
  };

  const pick = (id: PaletteId) => {
    if (busy.current || id === current) return;
    if (PALETTES[id].pro && !isPro) return onLocked();
    try {
      palette.savePalette(id);
    } catch {
      // Not saved: nothing changes and there is nothing to restart for (no new copy; the user can tap again).
      return;
    }
    onSaved(id);
    restart();
  };

  const pickMode = (next: ModeId) => {
    if (busy.current || next === mode) return;
    try {
      palette.saveMode(next);
    } catch {
      // As for a palette: not saved, nothing changes.
      return;
    }
    onModeSaved(next);
    // The phone is read now: it may have changed since the scheme showing was worked out.
    if (resolveScheme(next, palette.phoneScheme()) !== scheme) restart();
  };

  return (
    <Sheet title="Colors" onClose={onClose}>
      <View role="radiogroup" aria-label="Colors" className="gap-2">
        {PALETTE_IDS.map(id => (
          <PaletteTile
            key={id}
            palette={PALETTES[id]}
            on={id === current}
            colors={paletteSet(id, scheme)}
            locked={PALETTES[id].pro && !isPro}
            disabled={restarting}
            onPress={() => pick(id)}
          />
        ))}
      </View>
      <Field label="Mode" note={MODE_NOTE}>
        <Segmented
          label="Mode"
          value={mode}
          onChange={id => pickMode(id as ModeId)}
          options={restarting ? MODE_OPTIONS.map(o => ({ ...o, disabled: true })) : MODE_OPTIONS}
        />
      </Field>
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
 * border (accent as a border: accentText) and the soft accent fill; its padding is 1 dp less so nothing moves.
 * The check is an accent fill with the onAccent check on it. The name wraps rather than cut.
 */
function PaletteTile({
  palette: p,
  colors: set,
  on,
  locked,
  disabled,
  onPress,
}: {
  palette: Palette;
  /** The palette's set in the scheme now showing, for the preview. */
  colors: PaletteSet;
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
        on ? 'border-2 border-ember-text bg-ember-soft p-[11px]' : 'border border-outline p-3',
      )}
    >
      <Preview set={set} />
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
 * The palette in miniature, in its own colors (one of the six sets in palettes.ts, not the app's theme): its
 * background, a card with two text bars and a timeline strip (smoke, second smoke, hot, a gap, griddle), then
 * an accent pill and an ok and a warning dot. Fixed in dp: it keeps its size at any font size. Decoration only.
 */
function Preview({ set: { colors: c, statusColors: s } }: { set: PaletteSet }) {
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
