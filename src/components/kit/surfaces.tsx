// Surfaces (legacy/src/ui/components.tsx "Surfaces"; sizes and colors from ui.css): cards, avatars, tiles,
// info box, result card, banner, empty state, grouped rows.
import * as React from 'react';
import { Pressable, StyleSheet, type TextLayoutEvent, useWindowDimensions, View } from 'react-native';
import { CookerIcon, IconColor, type CookerKind } from '@/components/kit/icons';
import { Num } from '@/components/kit/num';
import { Text, type TextTone } from '@/components/ui/text';
import { cn } from '@/lib/utils';
import { withAlpha } from '@/theme/color';
import { colors } from '@/theme/tokens';

type Kids = { children?: React.ReactNode };

const RIPPLE = { color: withAlpha(colors.text, 0.12) };

type TextLayoutHandler = (e: TextLayoutEvent) => void;

/* ---------- Card ---------- */

const CARD_TONE = {
  surface: 'bg-surface',
  result: 'bg-result flex-col items-stretch',
  outline: 'border border-outline',
  inset: 'bg-surface-2 rounded-inset',
} as const;
const CARD_PAD = { s: 'p-3', m: 'px-4 py-3.5', l: 'px-[18px] py-4' } as const;

/** Rounded panel; a row by default (`col` stacks). With `onPress` the whole card is one button. */
export function Card({
  tone = 'surface',
  pad = 'm',
  col,
  onPress,
  label,
  children,
}: Kids & {
  tone?: keyof typeof CARD_TONE;
  pad?: keyof typeof CARD_PAD;
  col?: boolean;
  onPress?: () => void;
  label?: string;
}) {
  const className = cn(
    'w-full shrink-0 flex-row items-center gap-3.5 overflow-hidden rounded-card',
    CARD_TONE[tone],
    CARD_PAD[pad],
    col && 'flex-col items-stretch',
  );
  if (!onPress) return <View className={className}>{children}</View>;
  return (
    <Pressable className={className} onPress={onPress} role="button" aria-label={label} android_ripple={RIPPLE}>
      {children}
    </Pressable>
  );
}

/* ---------- Avatars ---------- */

const AVATAR_SIZE = { 40: 'h-10 w-10', 44: 'h-11 w-11', 72: 'h-[72px] w-[72px]' } as const;
const AVATAR_BG: Record<CookerKind, string> = {
  smoker: 'bg-ember-soft',
  griddle: 'bg-griddle-container',
  oven: 'bg-surface-3',
};

/** Round cooker avatar with its icon: flame on ember, griddle on blue, oven on grey (T-017 PR-2). */
export function Avatar({ kind, size = 44 }: { kind: CookerKind; size?: keyof typeof AVATAR_SIZE }) {
  return (
    <View className={cn('shrink-0 items-center justify-center rounded-full', AVATAR_SIZE[size], AVATAR_BG[kind])}>
      <CookerIcon kind={kind} size={size === 72 ? 32 : 22} />
    </View>
  );
}

const ICON_AVATAR = {
  plain: { bg: 'bg-surface-3', color: colors.text1 },
  ok: { bg: 'bg-ok-container', color: colors.ok },
  warn: { bg: 'bg-warn-container', color: colors.warn },
  // What sits on the gold circle has a role of its own (T-087 light; T-132: in A the amber, not the warning).
  gold: { bg: 'bg-gold-container', color: colors.onGoldContainer },
  // No circle, the icon in the accent text color: the plus of an "Add" row, lined up with the avatars above it.
  bare: { bg: '', color: colors.accentText },
} as const;

/** 40 dp round holder for a non-cooker icon (Gear: rates, alerts, support). */
export function IconAvatar({ tone = 'plain', children }: Kids & { tone?: keyof typeof ICON_AVATAR }) {
  const t = ICON_AVATAR[tone];
  return (
    <View className={cn('h-10 w-10 shrink-0 items-center justify-center rounded-full', t.bg)}>
      <IconColor.Provider value={t.color}>{children}</IconColor.Provider>
    </View>
  );
}

/* ---------- Tiles ---------- */

const TilesContext = React.createContext<{ inset: boolean; equal: boolean; onSplit?: () => void }>({
  inset: false,
  equal: false,
});

/**
 * A label, a value and an optional note. Tiles share a row and wrap to the next one rather than cut a value:
 * each is at least as wide as its content and grows to fill the row. In an `equal` row (Plan: fire, pellets,
 * conflicts) they share the width in equal parts instead, as long as every value fits its part on one line;
 * when one would not (a long time at a large font size, T-109), the row becomes the wrapping row above, so
 * the value is never split. Each tile is one accessibility element, read as "label value".
 */
export function Tile({
  label,
  value,
  sub,
  tone,
  onPress,
}: {
  label: string;
  value: string;
  sub?: string;
  tone?: TextTone;
  onPress?: () => void;
}) {
  const { inset, equal, onSplit } = React.useContext(TilesContext);
  // Android breaks a value wider than its part inside the value, no-break spaces or not ("11:10 P" / "M").
  const onTextLayout: TextLayoutHandler | undefined = onSplit
    ? e => {
        if (e.nativeEvent.lines.length > 1) onSplit();
      }
    : undefined;
  const className = cn(
    'gap-1 overflow-hidden rounded-control p-3',
    equal ? 'min-w-0 flex-1 basis-0' : 'shrink-0 grow basis-auto',
    inset ? 'bg-bg' : 'bg-surface',
  );
  const name = [label, value, sub].filter(Boolean).join(' ');
  const body = (
    <>
      <Text variant="caption" tone="secondary">
        {label}
      </Text>
      <Num variant="tile" tone={tone} onTextLayout={onTextLayout}>
        {value}
      </Num>
      {sub ? (
        <Text variant="caption" tone="secondary">
          {sub}
        </Text>
      ) : null}
    </>
  );
  if (!onPress)
    return (
      <View className={className} accessible aria-label={name}>
        {body}
      </View>
    );
  return (
    <Pressable className={className} onPress={onPress} role="button" aria-label={name} android_ripple={RIPPLE}>
      {body}
    </Pressable>
  );
}

/**
 * Row of tiles that wraps; `inset` puts them on a card (background-colored tiles); `equal` gives every tile
 * the same width on one row (T-017 PR-4) while every value fits its part on one line, and wraps like any
 * row once one does not (T-109). It tries equal parts again when the values or the font size change.
 */
export function Tiles({ inset = false, equal = false, children }: Kids & { inset?: boolean; equal?: boolean }) {
  const { fontScale } = useWindowDimensions();
  const values = React.Children.toArray(children)
    .map(c => (React.isValidElement<{ value?: unknown }>(c) ? String(c.props.value ?? '') : ''))
    .join('\n');
  const key = `${fontScale}\n${values}`;
  // The values and font size a value split at: while they hold, the row wraps (never back and forth).
  const [splitAt, setSplitAt] = React.useState<string | null>(null);
  const even = equal && splitAt !== key;
  const onSplit = React.useCallback(() => setSplitAt(key), [key]);
  const ctx = React.useMemo(
    () => ({ inset, equal: even, onSplit: even ? onSplit : undefined }),
    [inset, even, onSplit],
  );
  return (
    <TilesContext.Provider value={ctx}>
      <View className={cn('shrink-0 flex-row gap-2', !even && 'flex-wrap')}>{children}</View>
    </TilesContext.Provider>
  );
}

/* ---------- Notes and results ---------- */

/** Grey note box with an optional bold lead ("Fire 6:20 AM"). */
export function InfoBox({ lead, children }: Kids & { lead?: React.ReactNode }) {
  return (
    <View className="flex-row flex-wrap gap-x-2.5 gap-y-0.5 rounded-inset bg-surface-2 px-3 py-2.5">
      {lead != null ? (
        <Text variant="label" weight="500" relaxed>
          {lead}
        </Text>
      ) : null}
      <Text variant="label" tone="soft" relaxed>
        {children}
      </Text>
    </View>
  );
}

/** The plan's answer: overline, a large title, then any detail. */
export function ResultCard({
  overline,
  title,
  children,
}: Kids & { overline: React.ReactNode; title: React.ReactNode }) {
  return (
    <View className="w-full shrink-0 gap-1.5 rounded-card bg-result px-4 py-3.5">
      <Text variant="overline" tone="accentHi">
        {overline}
      </Text>
      <Text variant="result">{title}</Text>
      {children}
    </View>
  );
}

const BANNER = {
  error: { box: 'bg-error-container', text: 'text-error-on-container' },
  warn: { box: 'bg-warn-container', text: 'text-warn' },
} as const;

/** Full-width warning strip with an optional action (alerts off, pit out). */
export function Banner({
  tone = 'error',
  action,
  children,
}: Kids & { tone?: keyof typeof BANNER; action?: React.ReactNode }) {
  const b = BANNER[tone];
  return (
    <View className={cn('min-h-[56px] shrink-0 flex-row items-center gap-2 rounded-control py-2 pl-4 pr-2', b.box)}>
      {/* The message is the alert (announced when it appears); the action stays its own button. */}
      <View role="alert" accessible aria-live="polite" className="min-w-0 flex-1">
        <Text className={b.text}>{children}</Text>
      </View>
      {action}
    </View>
  );
}

const CHIP = {
  ok: { box: 'bg-ok-container', dot: 'bg-ok', tone: 'ok' },
  warn: { box: 'bg-warn-container', dot: 'bg-warn', tone: 'warn' },
  error: { box: 'bg-error-container', dot: 'bg-error', tone: 'error' },
} as const;

/** Pill with a dot: how the cook is going (On plan, Behind, Ahead). */
export function StatusChip({ tone, children }: Kids & { tone: keyof typeof CHIP }) {
  const c = CHIP[tone];
  return (
    <View className={cn('min-h-[32px] shrink-0 flex-row items-center gap-2 rounded-control px-3.5', c.box)}>
      <View className={cn('h-2 w-2 rounded-statusDot', c.dot)} />
      <Text weight="500" tone={c.tone}>
        {children}
      </Text>
    </View>
  );
}

/** Note under the lane chart about its highlighted band: the band's swatch, a bold lead, then the rest. */
export function BandNote({ lead, children }: Kids & { lead: React.ReactNode }) {
  return (
    <View className="flex-row items-start gap-3 rounded-inset bg-surface-2 px-3.5 py-3">
      <View
        className="mt-0.5 h-[18px] w-[18px] shrink-0 rounded-[5px] border-2 border-ember-on-container"
        style={styles.band}
      />
      <Text tone="soft" relaxed className="min-w-0 flex-1">
        <Text weight="500" tone="primary">
          {lead}
        </Text>
        {children ? <> {children}</> : null}
      </Text>
    </View>
  );
}

/** The lane chart's band fill (ui.css .lane-band, .band-swatch): a trace of the band's border color. */
export const BAND_FILL = withAlpha(colors.onAccentContainer, 0.08);
const styles = StyleSheet.create({ band: { backgroundColor: BAND_FILL } });

/** Centered icon, title and line, with actions at the bottom (Plan and Cook with nothing planned). */
export function EmptyState({
  icon,
  title,
  body,
  children,
}: Kids & { icon: React.ReactNode; title: string; body: string }) {
  return (
    <View className="flex-1 justify-between gap-4">
      <View className="flex-1 items-center justify-center gap-3.5 px-6 pt-6">
        {icon}
        <Text variant="headline" role="heading" center>
          {title}
        </Text>
        <Text variant="bodyM" tone="secondary" center>
          {body}
        </Text>
      </View>
      <View className="gap-1">{children}</View>
    </View>
  );
}

/** Card of rows separated by inset hairlines (Setup alerts, Gear lists). */
export function GroupCard({ children }: Kids) {
  const rows = React.Children.toArray(children).filter(Boolean);
  return (
    <View className="shrink-0 overflow-hidden rounded-card bg-surface">
      {rows.map((row, i) => (
        <React.Fragment key={i}>
          {i > 0 ? <View className="mx-4 h-px bg-surface-3" /> : null}
          {row}
        </React.Fragment>
      ))}
    </View>
  );
}
