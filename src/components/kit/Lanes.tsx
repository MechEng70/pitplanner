// Lane chart (legacy/src/ui/components.tsx "Lane chart"; sizes and colors from ui.css): one lane per food,
// its phases placed by time, a now line, a highlighted band where foods share the smoker, and hour ticks.
// Times are epoch ms; the caller words the ticks. Heights follow the system font size, so two lines of label
// fit beside a track at any scale.
import { useState } from 'react';
import { StyleSheet, View, useWindowDimensions, type StyleProp, type ViewStyle } from 'react-native';
import { Num } from '@/components/kit/num';
import { BAND_FILL } from '@/components/kit/surfaces';
import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';
import { withAlpha } from '@/theme/color';
import { colors } from '@/theme/tokens';

export interface LaneSegment {
  start: number;
  end: number;
  label?: string;
  tone: 'smoke' | 'smoke2' | 'hot' | 'griddle' | 'oven' | 'hold';
}
export interface Lane {
  id: string;
  title: string;
  subtitle: string;
  segments: LaneSegment[];
}

/** ui.css: 46 dp a lane, 28 dp its track, 24 dp the tick row, the labels 34% of the width. */
const LANE_H = 46;
const TRACK_H = 28;
const TICK_H = 24;
/** Hour ticks past this share of the chart would collide with the serve tick's label. */
const LAST_TICK_ROOM = 0.72;
/** A segment narrower than this share of the chart has no room for its label. */
const LABEL_MIN = 0.1;

/**
 * Each bar in the timeline's own colors (T-087 light): in dark they are the accent, the griddle's color, the
 * outline and the tertiary text as before; in light they differ (A light's oven bar is darker than its outline).
 */
const SEG: Record<LaneSegment['tone'], string> = {
  smoke: 'bg-lane-smoke',
  smoke2: 'bg-lane-smoke2',
  hot: 'bg-lane-hot',
  griddle: 'min-w-[6px] rounded-[6px] bg-lane-griddle',
  oven: 'bg-lane-oven',
  hold: 'rounded-[6px] border-[1.5px] border-dashed border-lane-hold',
};
/**
 * The label color on each bar. The oven bar is a quiet grey, so its label has a color of its own (the light
 * text in dark: the dark on-accent label read at 3:1 on it; T-087); a hold is a dashed outline on the track,
 * its label the secondary text on the track.
 */
const LABEL_TONE: Record<LaneSegment['tone'], 'onLane' | 'onLaneOven' | 'secondary'> = {
  smoke: 'onLane',
  smoke2: 'onLane',
  hot: 'onLane',
  griddle: 'onLane',
  oven: 'onLaneOven',
  hold: 'secondary',
};

export function Lanes({
  lanes,
  from,
  to,
  now,
  band,
  ticks,
}: {
  lanes: Lane[];
  from: number;
  to: number;
  now: number;
  band?: { start: number; end: number; laneIds: string[] } | null;
  ticks: { at: number; label: string }[];
}) {
  const { fontScale } = useWindowDimensions();
  const scale = Math.max(1, fontScale);
  const laneH = Math.round(LANE_H * scale);
  const share = (t: number) => Math.max(0, Math.min(1, (t - from) / (to - from)));
  // Two decimals: 0.01% of a phone's width is far under a pixel, and the strings stay readable.
  const pct = (x: number) => `${Math.round(x * 10000) / 100}%` as const;
  const span = (a: number, b: number) => ({ left: pct(share(a)), width: pct(Math.max(0, share(b) - share(a))) });
  // A shared stretch wholly outside the window (T-108: the Cook tab's window starts a little before now) is not
  // drawn; one that runs over an edge is cut there.
  const inWindow = band && band.end > from && band.start < to ? band : null;
  const rows = inWindow ? lanes.map((l, i) => (inWindow.laneIds.includes(l.id) ? i : -1)).filter(i => i >= 0) : [];
  // The last tick (serve) ends at the right edge, so its label reaches back over the end of the row: an
  // hour tick there would run into it ("4p6:25p" on the emulator at 115%).
  const shown = ticks.filter((t, i) => i === ticks.length - 1 || share(t.at) <= LAST_TICK_ROOM);
  const first = rows[0] ?? 0;
  const last = rows[rows.length - 1] ?? 0;
  return (
    <View>
      {lanes.map(l => (
        <View key={l.id} className="flex-row items-center" style={{ height: laneH }}>
          <View className="w-[34%] shrink-0 pr-2">
            <Text variant="bodyM" weight="500" clamp>
              {l.title}
            </Text>
            <Text variant="label" tone="secondary" clamp>
              {l.subtitle}
            </Text>
          </View>
          <View
            className="flex-1 overflow-hidden rounded-[8px] bg-surface-2"
            style={{ height: Math.round(TRACK_H * scale) }}
          >
            {l.segments
              .filter(s => s.end > from && s.start < to)
              .map((s, i) => (
                <Segment
                  key={i}
                  id={`${l.id}-${i}`}
                  segment={s}
                  label={share(s.end) - share(s.start) >= LABEL_MIN ? s.label : undefined}
                  style={[span(s.start, s.end), i > 0 && s.tone !== 'hold' ? styles.next : null]}
                />
              ))}
          </View>
        </View>
      ))}
      <View
        className="absolute right-0 top-0"
        style={[styles.overlay, { height: laneH * lanes.length }]}
        pointerEvents="none"
        aria-hidden
        importantForAccessibility="no-hide-descendants"
      >
        {inWindow && rows.length > 1 ? (
          <View
            testID="lane-band"
            className="absolute rounded-[10px] border-2 border-ember-on-container"
            style={[
              styles.band,
              span(inWindow.start, inWindow.end),
              { top: first * laneH - 4, height: (last - first + 1) * laneH + 8 },
            ]}
          />
        ) : null}
        {now >= from && now <= to ? (
          <View
            testID="lane-now"
            className="absolute w-0.5 bg-lane-now"
            style={[styles.now, { left: pct(share(now)) }]}
          />
        ) : null}
      </View>
      <View className="mt-1 flex-row" style={{ height: Math.round(TICK_H * scale) }}>
        <View className="w-[34%] shrink-0" />
        <View className="flex-1">
          {shown.map((t, i) => (
            // The first tick starts at the chart's left edge and the last (serve) ends at its right edge;
            // the ones between are centered on their time.
            <Num
              key={t.at}
              variant="caption"
              tone="secondary"
              className="absolute top-0.5"
              style={
                i === 0
                  ? { left: pct(share(t.at)) }
                  : t.at >= to
                    ? styles.end
                    : [{ left: pct(share(t.at)) }, styles.centered]
              }
            >
              {t.label}
            </Num>
          ))}
        </View>
      </View>
    </View>
  );
}

/** The dashed border of a hold, both sides: room its label does not have. */
const HOLD_BORDER = 3;

/**
 * One phase on a lane's track, with its label when the whole label fits (Jason, 2026-11-30: at 130% the
 * brisket's "wrapped" was drawn as "wrappe"; a word is shown whole or not at all). The label is laid out in
 * a row far wider than any segment, so the width Android reports for it is the whole word's at the current
 * font size, and that is compared with the segment's own width. Until both are known the label is not drawn.
 */
function Segment({
  id,
  segment: s,
  label,
  style,
}: {
  id: string;
  segment: LaneSegment;
  label: string | undefined;
  style: StyleProp<ViewStyle>;
}) {
  const [room, setRoom] = useState<number | null>(null);
  const [need, setNeed] = useState<number | null>(null);
  const fits = room != null && need != null && need <= room - (s.tone === 'hold' ? HOLD_BORDER : 0);
  return (
    <View
      testID={`seg-${id}`}
      className={cn('absolute bottom-0 top-0 overflow-hidden', SEG[s.tone])}
      style={style}
      onLayout={e => setRoom(e.nativeEvent.layout.width)}
    >
      {label ? (
        <View
          testID={`seglabel-${id}`}
          className="absolute bottom-0 left-0 top-0 flex-row items-center"
          style={styles.labelRoom}
        >
          <Text
            variant="caption"
            tone={LABEL_TONE[s.tone]}
            numberOfLines={1}
            className="px-1.5"
            style={fits ? styles.shown : styles.hidden}
            onLayout={e => setNeed(e.nativeEvent.layout.width)}
          >
            {label}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  labelRoom: { width: 1000 },
  shown: { opacity: 1 },
  hidden: { opacity: 0 },
  overlay: { left: '34%' },
  band: { backgroundColor: BAND_FILL },
  now: { top: -6, bottom: -6, marginLeft: -1 },
  next: { borderLeftWidth: 1, borderLeftColor: withAlpha(colors.bgDeep, 0.35) },
  end: { right: 0 },
  centered: { transform: [{ translateX: '-50%' }] },
});
