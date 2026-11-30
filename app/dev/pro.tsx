// Pro states (T-110, dev builds only): puts the app into a Pit Planner Pro state for the device pictures, then
// shows one line naming it. A scripted billing goes in (src/platform/pro.ts `setDevBilling`) and the state is
// written through the store, so every screen follows. Not a screen of the app. One parameter (adb eats "&").
//   pitplanner://dev/pro?state=free           not Pro (checked), $4.99, Get Pro goes through
//   pitplanner://dev/pro?state=pro            bought
//   pitplanner://dev/pro?state=grandfathered  Pro from data that was there before Pro
//   pitplanner://dev/pro?state=pending        free, and Get Pro answers "pending"
//   pitplanner://dev/pro?state=offline        free, no price, Get Pro and Restore get no answer from Play
//   pitplanner://dev/pro?state=restore-none   free, $4.99, Restore purchase finds nothing
//   pitplanner://dev/pro?state=reset          the real billing and the state from before the first of these
//                                             (kept in memory: after a restart the saved dev state stays)
import { Redirect, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Stack, Text } from '@/components/kit';
import { useStore } from '@/lib/store';
import { devProSetup, setDevBilling } from '@/platform/pro';

export default function ProCheck() {
  const { state } = useLocalSearchParams<{ state?: string }>();
  if (!__DEV__) return <Redirect href="/plan" />;
  // Keyed by the request, so a new link runs it again.
  return <Apply key={state ?? ''} name={state ?? ''} />;
}

function Apply({ name }: { name: string }) {
  const { pro, devPro } = useStore();
  const [setup] = useState(() => devProSetup(name, Date.now()));
  // Once per link: swapping the billing gives the store new actions, and `devPro` with them.
  const applied = useRef(false);
  useEffect(() => {
    if (!setup || applied.current) return;
    applied.current = true;
    setDevBilling(setup.billing);
    devPro(setup.state, setup.billing);
  }, [setup, devPro]);

  return (
    <SafeAreaView className="flex-1 bg-background p-4">
      <Stack gap={8}>
        <Text>
          {setup
            ? `pro state ${name}: ${pro.isPro ? 'Pro' : 'free'}, price ${pro.price ?? 'none'}`
            : `no pro state "${name}"`}
        </Text>
      </Stack>
    </SafeAreaView>
  );
}
