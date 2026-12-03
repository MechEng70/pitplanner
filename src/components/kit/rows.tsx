// Rows (legacy/src/ui/components.tsx; sizes from ui.css): list row, status row, check row. They sit in a
// GroupCard or on a sheet; the whole row is the touch target.
import * as React from 'react';
import { Linking, Pressable, View } from 'react-native';
import { ProTag } from '@/components/kit/controls';
import { Check, ChevronRight, IconColor } from '@/components/kit/icons';
import { Text, TextContext, type TextTone } from '@/components/ui/text';
import { cn } from '@/lib/utils';
import { withAlpha } from '@/theme/color';
import { colors } from '@/theme/tokens';

const RIPPLE = { color: withAlpha(colors.text, 0.12) };

/** A dimmed row's avatar (proposal 2026-11-30: 45%); its title and line go to the tertiary tone. */
const DIM = { opacity: 0.45 };

function TitleBlock({
  title,
  subtitle,
  strong,
  accent,
  dim,
  wrap = true,
}: {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  strong?: boolean;
  accent?: boolean;
  dim?: boolean;
  wrap?: boolean;
}) {
  return (
    <View className="min-w-0 flex-1 basis-0 gap-0.5">
      <Text
        variant="bodyL"
        weight={strong || accent ? '500' : undefined}
        tone={dim ? 'tertiary' : accent ? 'accent' : undefined}
      >
        {title}
      </Text>
      {subtitle != null ? (
        <Text variant="label" tone={dim ? 'tertiary' : 'secondary'} relaxed={wrap} clamp={!wrap}>
          {subtitle}
        </Text>
      ) : null}
    </View>
  );
}

/**
 * Heading over a group of rows in a list (ui.css `.group-label`). A `note` sits at the far end of its line
 * (the smoker picker: "Hopper alerts").
 */
export function GroupLabel({ label, note }: { label: string; note?: string }) {
  return (
    <View className="flex-row items-baseline justify-between gap-3 px-5 pb-1 pt-3.5">
      <Text variant="label" weight="500" tone="accentHi" role="heading">
        {label}
      </Text>
      {note ? (
        <Text variant="caption" tone="secondary">
          {note}
        </Text>
      ) : null}
    </View>
  );
}

/**
 * Leading avatar, title, secondary line, chevron. `href` opens an outside page in the browser; with neither
 * `onPress` nor `href` it is a plain row with no chevron. The subtitle is one line unless `wrap`.
 * `pro` puts the "Pro" tag where the chevron was, and the subtitle wraps beside it (T-114: at 130% Tri-tip's
 * line takes two lines). `dimmed` draws the title and line in the tertiary tone and the avatar at 45%; the
 * tag stays at full strength and the row stays pressable (a locked food opens the upgrade sheet).
 */
export function ListRow({
  leading,
  title,
  subtitle,
  onPress,
  href,
  trailing,
  tone,
  wrap,
  pro,
  dimmed,
}: {
  leading?: React.ReactNode;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  onPress?: () => void;
  href?: string;
  trailing?: React.ReactNode;
  tone?: 'accent';
  wrap?: boolean;
  pro?: boolean;
  dimmed?: boolean;
}) {
  const tappable = !!(onPress || href);
  const className = 'min-h-[60px] w-full flex-row items-center gap-3.5 px-5 py-2';
  const end =
    trailing !== undefined ? (
      trailing
    ) : pro ? (
      <ProTag />
    ) : tappable ? (
      <ChevronRight testID="row-chevron" color={colors.text2} />
    ) : null;
  const body = (
    <>
      {dimmed && leading != null ? (
        <View testID="row-leading" style={DIM}>
          {leading}
        </View>
      ) : (
        leading
      )}
      <TitleBlock title={title} subtitle={subtitle} accent={tone === 'accent'} dim={dimmed} wrap={!!wrap || !!pro} />
      {end}
    </>
  );
  if (!tappable) return <View className={className}>{body}</View>;
  return (
    <Pressable
      role={href ? 'link' : 'button'}
      onPress={href ? () => void Linking.openURL(href) : onPress}
      android_ripple={RIPPLE}
      className={className}
    >
      {body}
    </Pressable>
  );
}

/** Title, secondary line, and a trailing status: a green check and `okLabel` when `ok`, else `action`. */
export function StatusRow({
  title,
  subtitle,
  ok,
  okLabel = 'On',
  action,
}: {
  title: string;
  subtitle?: string;
  ok: boolean;
  okLabel?: string;
  action?: React.ReactNode;
}) {
  return (
    <View className="min-h-[72px] flex-row items-center gap-3 px-4 py-3">
      <TitleBlock title={title} subtitle={subtitle} strong />
      {ok ? (
        <View className="shrink-0 flex-row items-center gap-1.5">
          <Check size={18} color={colors.ok} />
          <Text weight="500" tone="ok">
            {okLabel}
          </Text>
        </View>
      ) : (
        action
      )}
    </View>
  );
}

/** Row with a square checkbox at the end; the whole row toggles (Griddle, Oven on Setup). */
export function CheckRow({
  leading,
  title,
  subtitle,
  checked,
  onChange,
}: {
  leading?: React.ReactNode;
  title: string;
  subtitle?: React.ReactNode;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <Pressable
      role="checkbox"
      aria-checked={checked}
      aria-label={title}
      onPress={() => onChange(!checked)}
      android_ripple={RIPPLE}
      className="min-h-[76px] w-full flex-row items-center gap-3.5 px-4 py-3"
    >
      {leading}
      <TitleBlock title={title} subtitle={subtitle} strong />
      <View
        testID="check-box"
        className={cn(
          'h-7 w-7 shrink-0 items-center justify-center rounded-[4px] border-2',
          checked ? 'border-ember bg-ember' : 'border-outline-2',
        )}
      >
        {checked ? <Check size={22} color={colors.onAccent} /> : null}
      </View>
    </Pressable>
  );
}

/**
 * An action on a sheet (ui.css .action-row; Cook options, mockup 13): icon, title, what it does. The whole
 * row is the button. `danger` draws the icon and title in the error color (End cook). An icon with its own
 * `color` keeps it.
 */
export function ActionRow({
  icon,
  title,
  subtitle,
  onPress,
  tone,
}: {
  icon: React.ReactNode;
  /** A string, or a Text holding a Num. */
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  onPress: () => void;
  tone?: 'danger';
}) {
  const danger = tone === 'danger';
  return (
    <Pressable
      role="button"
      onPress={onPress}
      android_ripple={RIPPLE}
      className="min-h-[64px] w-full flex-row items-center gap-4 overflow-hidden rounded-[12px] px-1 py-2.5"
    >
      <View className="w-8 shrink-0 items-center">
        <IconColor.Provider value={danger ? colors.error : colors.text1}>{icon}</IconColor.Provider>
      </View>
      <View className="min-w-0 flex-1 basis-0 gap-0.5">
        <Text variant="bodyL" tone={danger ? 'error' : undefined}>
          {title}
        </Text>
        {subtitle != null ? (
          <Text variant="label" tone="secondary" relaxed>
            {subtitle}
          </Text>
        ) : null}
      </View>
    </Pressable>
  );
}

/**
 * A title with a trailing result and a line under it, not tappable (Cook finished: "Brisket", "25 min ahead",
 * "Planned 9 hr, actual 8 hr 35 min"). The title wraps; the trailing result keeps its width.
 */
export function InfoRow({
  title,
  trailing,
  subtitle,
  tone,
}: {
  title: React.ReactNode;
  trailing?: React.ReactNode;
  subtitle?: React.ReactNode;
  tone?: TextTone;
}) {
  return (
    <View className="gap-0.5 px-4 py-3.5">
      <View className="flex-row items-baseline gap-3">
        <Text variant="bodyL" weight="500" className="min-w-0 flex-1 basis-0">
          {title}
        </Text>
        {trailing != null ? (
          <Text variant="body" weight="500" tone={tone} className="shrink-0">
            {trailing}
          </Text>
        ) : null}
      </View>
      {subtitle != null ? (
        <Text variant="body" tone="secondary">
          {subtitle}
        </Text>
      ) : null}
    </View>
  );
}

const LINK_LABEL = { variant: 'bodyM', tone: 'accentHi' } as const;

/**
 * A text link that opens the browser (ui.css `.btn-link`): the text button's size, in the high accent. Its
 * label is a Text, as in a Button.
 */
export function LinkButton({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <TextContext.Provider value={LINK_LABEL}>
      <Pressable
        role="link"
        onPress={() => void Linking.openURL(href)}
        android_ripple={RIPPLE}
        className="min-h-[48px] flex-row items-center justify-center self-start overflow-hidden rounded-pill px-3"
      >
        {children}
      </Pressable>
    </TextContext.Provider>
  );
}

/**
 * A quiet centered line at the end of a screen (ui.css .gear-version; Gear: the version). It sits at the
 * bottom of the screen when the content is short, and after the content when it is long. The whole 48 dp
 * line takes the press, with no ripple.
 */
export function FootLine({ text, onPress }: { text: string; onPress: () => void }) {
  return (
    <Pressable role="button" onPress={onPress} className="mt-auto min-h-[48px] items-center justify-center pb-2 pt-6">
      <Text variant="body" tone="tertiary" center>
        {text}
      </Text>
    </Pressable>
  );
}
