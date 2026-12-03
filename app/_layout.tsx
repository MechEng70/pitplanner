// Root stack: global styles (NativeWind), the navigation theme and the status bar's icons.
// The colors are the chosen set's (T-087: palette A, B or C, in dark or in light): index.js applied the saved
// palette and Mode before this file was loaded (src/theme/boot.ts), so the tokens and navTheme already hold
// it, and the view around everything here gives the color classes' variables its values (PALETTE_VARS). The
// status bar's icons are dark on a light set and light on a dark one. A new choice applies by restarting the
// app; so does Mode System when the phone's own setting has changed, the next time the app comes to the
// foreground (SystemChange below, src/theme/useSystemChange.ts).
// Roboto is registered natively by the expo-font config plugin (app.config.ts), so nothing loads at startup.
// The database is opened and migrated here, before any screen (T-010): the store is built over it, or, when
// a migration failed, the error screen is shown instead of the app. The 0.2.0 data is imported here too,
// once, with a one-time notice saying how it went (T-012). The store gets the phone's alarms (T-015). Setup (first run) is the stack route
// app/setup.tsx: app/index.tsx and the tabs layout send a first run there (T-024).
import '../global.css';
import Constants from 'expo-constants';
import { Stack, ThemeProvider, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useMemo, useState, type ReactNode } from 'react';
import { LogBox, View } from 'react-native';
import { vars } from 'nativewind';
import { openAppDb, rawDatabaseFiles } from '@/db/appDb';
import type { Db } from '@/db/db';
import { exportDump, exportFileName } from '@/db/export';
import { importLegacy, importNotice, markNoticeSeen } from '@/db/legacyImport';
import { repos } from '@/db/repos';
import { useAlarmWiring } from '@/lib/alarmWiring';
import { useEventLogWiring } from '@/lib/eventLogWiring';
import { useProCheck } from '@/lib/proWiring';
import { StoreProvider } from '@/lib/store';
import { alarmService } from '@/platform/alarms';
import { playBilling } from '@/platform/billing';
import { onUncaughtError } from '@/platform/errors';
import { legacyStore } from '@/platform/legacy';
import { onResume } from '@/platform/resume';
import { shareService } from '@/platform/share';
import { shareFilesAsTar, shareTextFile } from '@/platform/shareFile';
import { OpenedPlanProvider } from '@/screens/shared/OpenedPlan';
import { ImportNotice } from '@/screens/shared/ImportNotice';
import { MigrationErrorScreen } from '@/screens/shared/MigrationError';
import { navTheme, statusBarStyle } from '@/theme/navTheme';
import { paletteVars } from '@/theme/paletteVars';
import { currentPalette, currentScheme } from '@/theme/tokens';
import { useSystemChange } from '@/theme/useSystemChange';

// react-native-css-interop (NativeWind) wraps ImageBackground at import time, so RN 0.88 warns on every dev
// start. Not ours to fix; its LogBox toast covered the tab bar on the emulator (T-006). Remove when NativeWind
// drops the wrapper.
LogBox.ignoreLogs(['ImageBackground is deprecated']);

/**
 * The chosen set's value for every color variable (`bg-surface` is `var(--pp-surface)`, tailwind.config.js).
 * Set on the root view: NativeWind hands variables down through React context, so they reach every screen and
 * the kit's Modals (Sheet, Menu) too. Built once: a new choice restarts the app.
 */
const PALETTE_VARS = vars(paletteVars(currentPalette(), currentScheme()));

/** Export my data: the JSON dump, or the database files themselves (one tar) when it could not be opened. */
function exportData(db: Db | null): Promise<void> {
  const now = Date.now();
  if (!db) {
    const raw = rawDatabaseFiles(now);
    return shareFilesAsTar(raw.uris, raw.name, 'Export my data', now);
  }
  const dump = exportDump(db, now, Constants.expoConfig?.version ?? '');
  return shareTextFile(exportFileName(now), JSON.stringify(dump, null, 1), 'application/json', 'Export my data');
}

/** Notification taps applied on start, on resume and while open; a change opens the Cook tab (T-015). */
function AlarmWiring() {
  const router = useRouter();
  useAlarmWiring(alarmService, onResume, () => router.navigate('/cook'));
  return null;
}

/** The app's own log hears alarms ring and uncaught errors (T-065); "Send to developer" sends it. */
function EventLogWiring() {
  useEventLogWiring(alarmService, onUncaughtError);
  return null;
}

/**
 * Mode System, the phone's setting changed while the app ran: restart into it when the app next comes to the
 * foreground and nothing is being edited, never while it is on screen (T-087).
 */
function SystemChange() {
  useSystemChange(onResume);
  return null;
}

/** A purchase, or a payment still pending, is checked with Google Play at launch and on resume (T-112). */
function ProCheck() {
  useProCheck(onResume);
  return null;
}

/** A .pitplan opened from another app (T-030): the Plan tab opens and shows the Shared plan sheet. */
function OpenedPlans({ children }: { children: ReactNode }) {
  const router = useRouter();
  return (
    <OpenedPlanProvider
      onPlanOpened={shareService.onPlanOpened}
      onArrive={() => {
        // Before the navigator is ready (cold start) this throws; the file is kept and shows when Plan opens.
        try {
          router.navigate('/plan');
        } catch {}
      }}
    >
      {children}
    </OpenedPlanProvider>
  );
}

export default function RootLayout() {
  const [boot] = useState(() => openAppDb(__DEV__));
  // First start of 0.3.0 over 0.2.0: bring the old data across before the store loads (once; T-012).
  const [imported, setImported] = useState(() => (boot.ok ? importLegacy(boot.db, legacyStore, Date.now()) : null));
  const data = useMemo(() => (boot.ok ? repos(boot.db) : null), [boot]);
  // In the units the import brought over (T-077: the oven line shows a temp).
  const notice = imported && data ? importNotice(imported, data.settings.units()) : null;
  const closeNotice = () => {
    if (boot.ok) markNoticeSeen(boot.db, Date.now());
    setImported(r => r && { ...r, noticeSeen: true });
  };
  return (
    <View className="flex-1" style={PALETTE_VARS}>
      <ThemeProvider value={navTheme}>
        <StatusBar style={statusBarStyle} />
        <SystemChange />
        {data ? (
          <StoreProvider repos={data} alarms={alarmService} billing={playBilling}>
            <AlarmWiring />
            <EventLogWiring />
            <ProCheck />
            <OpenedPlans>
              <Stack
                screenOptions={{ headerShown: false, contentStyle: { backgroundColor: navTheme.colors.background } }}
              />
            </OpenedPlans>
            {notice ? <ImportNotice title={notice.title} body={notice.body} onClose={closeNotice} /> : null}
          </StoreProvider>
        ) : boot.ok ? null : (
          <MigrationErrorScreen error={boot.error} onExport={() => exportData(boot.db)} />
        )}
      </ThemeProvider>
    </View>
  );
}
