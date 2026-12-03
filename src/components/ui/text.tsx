// Text: every piece of text in the app goes through this (React Native Reusables `text`, rewritten for the
// Pit Planner tokens). Type (Roboto, size, weight, line height) is a style from src/theme/tokens.ts, so it
// follows the system font scale (never capped) and tests can read it. Color and layout are NativeWind classes.
// Buttons and other containers set defaults for the text inside them through TextContext, and a Text passes
// its own type and tone to Text nested in it (like CSS inheritance), so `<Num>` inside a sentence matches it.
// Tones are roles, not colors (T-087 light): `accent` is the accent as text (accentText: in light it is darker
// than the accent fill, which is under 3:1 on white); `onAccent` is the label on an accent fill; `onLane` and
// `onLaneOven` are the labels on the lane chart's bars.
import { Slot } from '@rn-primitives/slot';
import * as React from 'react';
import { Text as RNText, type TextStyle, useWindowDimensions } from 'react-native';
import { cn } from '@/lib/utils';
import {
  colors,
  statusColors,
  fontFamily,
  lineHeightRatio,
  relaxedLineHeightRatio,
  type,
  type TypeName,
} from '@/theme/tokens';

export type TextVariant = TypeName;
export type TextWeight = '400' | '500' | '700';
export type TextTone =
  | 'primary'
  | 'soft'
  | 'secondary'
  | 'tertiary'
  | 'accent'
  | 'accentHi'
  | 'onAccent'
  | 'onAccentContainer'
  | 'onProContainer'
  | 'ok'
  | 'warn'
  | 'error'
  | 'griddle'
  | 'onLane'
  | 'onLaneOven';

const TONE: Record<TextTone, string> = {
  primary: 'text-ink',
  soft: 'text-ink-1',
  secondary: 'text-ink-2',
  tertiary: 'text-ink-3',
  accent: 'text-ember-text',
  accentHi: 'text-ember-hi',
  onAccent: 'text-ember-on',
  onAccentContainer: 'text-ember-on-container',
  onProContainer: 'text-pro-on-container',
  ok: 'text-ok',
  warn: 'text-warn',
  error: 'text-error',
  griddle: 'text-griddle',
  onLane: 'text-lane-on',
  onLaneOven: 'text-lane-on-oven',
};

/** The hex value behind each tone, for things drawn in the text color (icons). */
export const toneColor: Record<TextTone, string> = {
  primary: colors.text,
  soft: colors.text1,
  secondary: colors.text2,
  tertiary: colors.text3,
  accent: colors.accentText,
  accentHi: colors.accentHi,
  onAccent: colors.onAccent,
  onAccentContainer: colors.onAccentContainer,
  onProContainer: colors.onProContainer,
  ok: colors.ok,
  warn: colors.warn,
  error: colors.error,
  griddle: colors.griddle,
  onLane: statusColors.onLane,
  onLaneOven: statusColors.onLaneOven,
};

/** Font, size, weight and line height for a type-scale entry (ui.css `.t-*`); `relaxed` is ui.css `.lh`. */
export function textStyle(variant: TextVariant, weight?: TextWeight, relaxed?: boolean): TextStyle {
  const t = type[variant];
  const ratio = relaxed ? relaxedLineHeightRatio : 'lh' in t ? t.lh : lineHeightRatio;
  return { fontFamily, fontSize: t.size, fontWeight: weight ?? t.weight, lineHeight: Math.round(t.size * ratio) };
}

/** Defaults a container (a button, a chip, an outer Text) gives the text inside it. Props on Text win. */
export const TextContext = React.createContext<{ variant?: TextVariant; weight?: TextWeight; tone?: TextTone }>({});

export type TextProps = React.ComponentProps<typeof RNText> & {
  variant?: TextVariant;
  tone?: TextTone;
  weight?: TextWeight;
  center?: boolean;
  /** Cut with an ellipsis after one line, or after this many (`clamp={2}`: wrap once, then cut). Secondary
   *  text only: never around a `Num` (lint rule num-text-size). */
  clamp?: boolean | number;
  /** ui.css `.lh`: 1.4 line height for wrapped secondary lines and notes. */
  relaxed?: boolean;
  asChild?: boolean;
};

function Text({
  variant,
  tone,
  weight,
  center,
  clamp,
  relaxed,
  asChild = false,
  className,
  style,
  ...props
}: TextProps) {
  const ctx = React.useContext(TextContext);
  const v = variant ?? ctx.variant ?? 'body';
  const w = weight ?? ctx.weight;
  const t = tone ?? ctx.tone ?? 'primary';
  const inner = React.useMemo(() => ({ variant: v, weight: w, tone: t }), [v, w, t]);
  const Component = asChild ? Slot : RNText;
  // T-058: the activity is not rebuilt when the system font size changes, and React Native does not measure
  // text that is already on screen again (seen on the emulator: old size until the next render of that
  // text). A new key gives each piece of text a new native view at the new size; nothing above it is rebuilt.
  const { fontScale } = useWindowDimensions();
  return (
    <TextContext.Provider value={inner}>
      <Component
        key={fontScale}
        className={cn(TONE[t], center && 'text-center', className)}
        style={[textStyle(v, w, relaxed), style]}
        numberOfLines={clamp === true ? 1 : clamp || undefined}
        {...props}
      />
    </TextContext.Provider>
  );
}

export { Text };
