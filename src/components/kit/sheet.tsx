// Bottom sheet (D-4: a kit Sheet on React Native Modal; TECH-DESIGN section 13). Ported from the legacy Sheet:
// scrim, handle, title, Close, a scrolling body and an optional footer pinned at the bottom. It slides up on
// open and down before `onClose` runs (Close, a tap on the scrim, or Android back, which the system sends to
// the top Modal, so back closes the top sheet first). `useSheet().close(after)` closes it from inside and
// then runs `after`.
import * as React from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Keyboard,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
  useWindowDimensions,
  type HostInstance,
  type LayoutChangeEvent,
  type ScrollViewInstance,
} from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { IconButton } from '@/components/kit/controls';
import { revealOffset } from '@/components/kit/reveal';
import { Close } from '@/components/kit/icons';
import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';
import { colors } from '@/theme/tokens';

export const SHEET_IN_MS = 300;
export const SHEET_OUT_MS = 200;
/** ui.css: the sheet stops 24 dp short of the top; 16 dp under the content when there is no footer. */
const TOP_GAP = 24;
const BODY_END = 16;
/**
 * The fade over the end of the scroll area above a pinned footer. Nothing may half-show behind the pinned
 * button (Jason's T-017 review, 2026-11-13: tile tops showed in the old 14 dp fade): the content fades out
 * over the first three quarters and is gone for the last quarter, before the button. The device check
 * `plan` counts a control as fitting only when it ends above this strip (FOOT_FADE_DP in tools/device/run.sh).
 */
export const FOOT_FADE = { height: 32, solidFrom: 0.75 } as const;

interface SheetCtl {
  close: (after?: () => void) => void;
}
const SheetContext = React.createContext<SheetCtl>({ close: after => after?.() });
/** Inside a Sheet: close it (slide down), then run `after`. */
export const useSheet = () => React.useContext(SheetContext);

/** How many Sheets are on screen now: each counts itself in while it is mounted. */
let openSheets = 0;
/** Whether a Sheet is open. Read only: a restart for a new phone theme waits for it (src/theme/useSystemChange.ts). */
export const anySheetOpen = (): boolean => openSheets > 0;

/**
 * Height of the open soft keyboard in dp, 0 when closed. Edge-to-edge, Android does not resize a Modal's
 * window for the keyboard (adjustResize has no effect), so the sheet lifts itself by this much.
 */
function useKeyboardHeight() {
  const [h, setH] = React.useState(0);
  React.useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', e => setH(e.endCoordinates.height));
    const hide = Keyboard.addListener('keyboardDidHide', () => setH(0));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  return h;
}

/**
 * Vertical fade from transparent to `color`, for the top edge of a pinned footer or the end of a list.
 * `solidFrom` (0 to 1) is where it reaches the full color; from there down it is solid.
 */
function Fade({ color, height, solidFrom = 1 }: { color: string; height: number; solidFrom?: number }) {
  const id = `fade${React.useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  return (
    <Svg width="100%" height={height} style={styles.noTouch}>
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={color} stopOpacity={0} />
          <Stop offset={solidFrom} stopColor={color} stopOpacity={1} />
          <Stop offset="1" stopColor={color} stopOpacity={1} />
        </LinearGradient>
      </Defs>
      <Rect x="0" y="0" width="100%" height={height} fill={`url(#${id})`} />
    </Svg>
  );
}

const RevealContext = React.createContext<(field: HostInstance | null | undefined) => void>(() => {});
/** Inside a FooterScroll: scroll so `field` is visible above the footer (InputField calls it on focus). */
export const useReveal = () => React.useContext(RevealContext);
/** Space kept between a revealed field and the edge or footer (dp). */
const REVEAL_MARGIN = 16;

/**
 * The legacy ScrollWithFooter rule: the footer floats over the bottom of the scroll area behind a fade, and
 * the scroll content gets bottom padding equal to the footer's measured height (its fade included), so
 * scrolled to the end nothing sits behind the footer or in its fade at any font size. Without a footer the
 * content fades out at the bottom edge instead.
 */
const FADE_TO = {
  surface: { color: colors.surface, bg: 'bg-surface' },
  bg: { color: colors.bg, bg: 'bg-bg' },
} as const;

export function FooterScroll({
  footer,
  fadeTo,
  fill,
  tall,
  footerColumn,
  contentClassName,
  children,
}: {
  footer?: React.ReactNode;
  /** The background the content fades into: the sheet's surface or the screen's bg. */
  fadeTo: keyof typeof FADE_TO;
  /** A screen body: take all the height there is (a sheet is only as tall as its content), and let the
   *  content fill it (an empty state centers in what is left). */
  fill?: boolean;
  /** A sheet that keeps its full height (Sheet `tall`): the scroll area takes all the height there is. */
  tall?: boolean;
  /** The footer's parts one under another, full width (Sheet `footerColumn`); otherwise they share a row. */
  footerColumn?: boolean;
  contentClassName?: string;
  children: React.ReactNode;
}) {
  const stretch = fill || tall;
  const to = FADE_TO[fadeTo];
  const [footH, setFootH] = React.useState(0);
  const onFootLayout = (e: LayoutChangeEvent) => setFootH(e.nativeEvent.layout.height);
  const pad = React.useMemo(() => ({ paddingBottom: footer ? footH : BODY_END }), [footer, footH]);
  const scroll = React.useRef<ScrollViewInstance>(null);
  const covered = footer ? footH : 0;
  // Android scrolls a focused field only to the scroll view's bottom edge, which the footer covers, so the
  // focused field is revealed again on focus and whenever the view resizes (the keyboard opening).
  const reveal = React.useCallback(
    (field: HostInstance | null | undefined) => {
      const sv = scroll.current;
      const inner = sv?.getInnerViewRef();
      if (!sv || !inner || !field) return;
      requestAnimationFrame(() => {
        field.measureLayout(
          inner,
          (_x, contentTop, _w, height) =>
            field.measureInWindow((_wx, winTop) =>
              sv.measureInWindow((_sx, top, _sw, svHeight) => {
                const y = revealOffset(
                  { contentTop, winTop, height },
                  { top, visibleHeight: svHeight - covered },
                  REVEAL_MARGIN,
                );
                if (y != null) sv.scrollTo({ y, animated: true });
              }),
            ),
          () => {}, // not inside this scroll view
        );
      });
    },
    [covered],
  );
  const onLayout = React.useCallback(() => reveal(TextInput.State.currentlyFocusedInput()), [reveal]);
  return (
    // The footer is inside the provider too: a control pinned there can reveal something in the scroll area.
    <RevealContext.Provider value={reveal}>
      <View className={stretch ? 'min-h-0 flex-1' : 'min-h-0 shrink'}>
        <ScrollView
          ref={scroll}
          onLayout={onLayout}
          className={stretch ? 'flex-1' : 'shrink grow-0'}
          contentContainerClassName={cn(fill && 'grow', contentClassName)}
          contentContainerStyle={pad}
        >
          {children}
        </ScrollView>
        {footer ? (
          <View testID="footer" onLayout={onFootLayout} style={[styles.foot, styles.touchKids]}>
            {/* Taps in the fade go to what is under it. */}
            <View testID="footer-fade" style={styles.footFade}>
              <Fade color={to.color} height={FOOT_FADE.height} solidFrom={FOOT_FADE.solidFrom} />
            </View>
            {/* ui.css: .sheet-foot, and for a screen .screen-foot (16 dp above the button, fade included; 12 below). */}
            <View
              testID="footer-body"
              className={cn(
                footerColumn ? 'flex-col items-stretch' : 'flex-row items-center',
                'gap-2 px-4',
                fill ? 'pb-3 pt-0.5' : 'pb-4 pt-2.5',
                to.bg,
              )}
            >
              {footer}
            </View>
          </View>
        ) : (
          // As tall as the space under the content, so with the list at its end nothing is dimmed.
          <View testID="end-fade" style={[styles.foot, styles.noTouch, styles.endFade]}>
            <Fade color={to.color} height={BODY_END} />
          </View>
        )}
      </View>
    </RevealContext.Provider>
  );
}

export function Sheet({
  title,
  onClose,
  footer,
  footerColumn,
  flush,
  tall,
  children,
}: {
  title: string;
  onClose: () => void;
  footer?: React.ReactNode;
  /** Stack the footer: its buttons full width, one under another, then any small print (T-114, the upgrade
   *  sheet). Without it the footer is a row, as on every other sheet. */
  footerColumn?: boolean;
  flush?: boolean;
  /** Always the full sheet height, whatever the content: a sheet only as tall as its content moves every
   *  control when the content's height changes (T-017 PR-3; Food details, T-019). */
  tall?: boolean;
  children: React.ReactNode;
}) {
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  // React Native's keyboard height leaves out the navigation bar under it, so the lift adds the bottom inset.
  const kbOpen = useKeyboardHeight();
  const kb = kbOpen > 0 ? kbOpen + insets.bottom : 0;
  const [shown] = React.useState(() => new Animated.Value(0)); // 0 = off screen, 1 = up
  const [closing, setClosing] = React.useState(false);
  const after = React.useRef<(() => void) | undefined>(undefined);
  const reduceMotion = React.useRef(false);

  React.useEffect(() => {
    openSheets += 1;
    return () => {
      openSheets -= 1;
    };
  }, []);

  React.useEffect(() => {
    let live = true;
    void AccessibilityInfo.isReduceMotionEnabled()
      .catch(() => false)
      .then(reduce => {
        if (!live) return;
        reduceMotion.current = reduce;
        Animated.timing(shown, {
          toValue: 1,
          duration: reduce ? 1 : SHEET_IN_MS,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }).start();
      });
    return () => {
      live = false;
    };
  }, [shown]);

  const close = React.useCallback((fn?: () => void) => {
    after.current = fn;
    setClosing(true);
  }, []);

  React.useEffect(() => {
    if (!closing) return;
    Animated.timing(shown, {
      toValue: 0,
      duration: reduceMotion.current ? 1 : SHEET_OUT_MS,
      easing: Easing.in(Easing.cubic),
      useNativeDriver: true,
    }).start();
    const t = setTimeout(() => {
      onClose();
      after.current?.();
    }, SHEET_OUT_MS);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- start the close once, when closing begins.
  }, [closing]);

  const ctl = React.useMemo(() => ({ close }), [close]);
  // With the keyboard open the sheet sits on top of it and gets shorter by its height, so the focused field
  // (the ScrollView keeps it in view as it shrinks) and the pinned footer stay above the keyboard.
  const slide = React.useMemo(
    () => ({
      marginBottom: kb,
      transform: [{ translateY: shown.interpolate({ inputRange: [0, 1], outputRange: [height, 0] }) }],
    }),
    [shown, height, kb],
  );
  const fade = React.useMemo(() => ({ opacity: shown }), [shown]);
  const frame = React.useMemo(
    () => ({
      [tall ? 'height' : 'maxHeight']: height - insets.top - TOP_GAP - kb,
      paddingBottom: kb > 0 ? 0 : insets.bottom,
    }),
    [height, insets.top, insets.bottom, kb, tall],
  );

  return (
    <Modal
      transparent
      visible
      animationType="none"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={() => close()}
    >
      <SheetContext.Provider value={ctl}>
        <View className="flex-1 justify-end">
          <Animated.View style={[StyleSheet.absoluteFill, fade]}>
            <Pressable className="flex-1 bg-scrim" aria-label="Close sheet" onPress={() => close()} />
          </Animated.View>
          <Animated.View role="dialog" aria-modal aria-label={title} style={slide}>
            <View testID="sheet-frame" className="overflow-hidden rounded-t-primary bg-surface" style={frame}>
              <View className="items-center pb-1 pt-2.5">
                <View className="h-1 w-8 rounded-full bg-outline-2" />
              </View>
              <View className="flex-row items-center justify-between gap-2 pb-2 pl-5 pr-2 pt-1">
                <Text variant="sheetTitle" role="heading" className="min-w-0 flex-1">
                  {title}
                </Text>
                <IconButton label="Close" onPress={() => close()}>
                  <Close />
                </IconButton>
              </View>
              <FooterScroll
                footer={footer}
                footerColumn={footerColumn}
                fadeTo="surface"
                tall={tall}
                contentClassName={cn(flush ? 'gap-0' : 'gap-4 px-4 pt-1')}
              >
                {children}
              </FooterScroll>
            </View>
          </Animated.View>
        </View>
      </SheetContext.Provider>
    </Modal>
  );
}

const styles = StyleSheet.create({
  noTouch: { pointerEvents: 'none' },
  touchKids: { pointerEvents: 'box-none' },
  footFade: { height: FOOT_FADE.height, pointerEvents: 'none' },
  endFade: { height: BODY_END },
  foot: { position: 'absolute', left: 0, right: 0, bottom: 0 },
});
