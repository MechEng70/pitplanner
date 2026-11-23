// Snackbar (T-105; Jason, 2026-11-23): a short message at the bottom with one action, gone by itself after
// about 6 seconds (as Bee Timer's). First use: "Alarm volume is low" with Raise at Start cook (SPEC section 6).
// No mockup: its look is shown to Jason at 115% and 130% before the release. Theme tokens only; the message
// wraps, never cut off (font scale rule).
import * as React from 'react';
import { View } from 'react-native';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';

/** How long a snackbar stays up. */
export const SNACKBAR_MS = 6000;

export function Snackbar({
  message,
  actionLabel,
  onAction,
  onDismiss,
}: {
  message: string;
  actionLabel: string;
  onAction: () => void;
  /** Called once: after SNACKBAR_MS, or when the action is tapped. */
  onDismiss: () => void;
}) {
  const done = React.useRef(false);
  const dismissRef = React.useRef(onDismiss);
  React.useEffect(() => {
    dismissRef.current = onDismiss;
  }, [onDismiss]);
  const close = React.useCallback(() => {
    if (done.current) return;
    done.current = true;
    dismissRef.current();
  }, []);
  React.useEffect(() => {
    const t = setTimeout(close, SNACKBAR_MS);
    return () => clearTimeout(t);
  }, [close]);
  return (
    <View className="mx-4 mb-3 min-h-[48px] flex-row items-center gap-2 rounded-control border border-outline bg-surface-3 py-1 pl-4 pr-1">
      {/* The message is the alert (announced when it appears); the action stays its own button. */}
      <View role="alert" accessible aria-live="polite" className="min-w-0 flex-1 py-2">
        <Text>{message}</Text>
      </View>
      <Button
        kind="text"
        aria-label={actionLabel}
        onPress={() => {
          onAction();
          close();
        }}
      >
        <Text>{actionLabel}</Text>
      </Button>
    </View>
  );
}

/** What a screen asks the host to show. */
export interface SnackbarRequest {
  message: string;
  actionLabel: string;
  onAction: () => void;
}

type Host = {
  current: SnackbarRequest | null;
  id: number;
  show: (r: SnackbarRequest) => void;
  clear: () => void;
};

const SnackbarContext = React.createContext<Host | null>(null);

/** Holds the one snackbar on screen (a newer one replaces it). The app puts it around the tabs. */
export function SnackbarProvider({ children }: { children: React.ReactNode }) {
  const [current, setCurrent] = React.useState<{ id: number; req: SnackbarRequest } | null>(null);
  const next = React.useRef(0);
  const show = React.useCallback((req: SnackbarRequest) => setCurrent({ id: ++next.current, req }), []);
  const clear = React.useCallback(() => setCurrent(null), []);
  const host = React.useMemo(
    () => ({ current: current?.req ?? null, id: current?.id ?? 0, show, clear }),
    [current, show, clear],
  );
  return <SnackbarContext.Provider value={host}>{children}</SnackbarContext.Provider>;
}

/** Shows a snackbar in the slot. Without a provider it does nothing. */
export function useSnackbar(): (r: SnackbarRequest) => void {
  const host = React.useContext(SnackbarContext);
  return host?.show ?? noop;
}

function noop() {}

/** Where the snackbar is drawn: just above the bottom nav. */
export function SnackbarSlot() {
  const host = React.useContext(SnackbarContext);
  if (!host?.current) return null;
  return (
    <Snackbar
      key={host.id}
      message={host.current.message}
      actionLabel={host.current.actionLabel}
      onAction={host.current.onAction}
      onDismiss={host.clear}
    />
  );
}
