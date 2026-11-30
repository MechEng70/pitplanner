// When Pro is checked with Play again (T-112): at launch and each time the app comes back to the front. The
// store decides what to ask (only a purchase or a pending payment is checked; a free install and one that had
// the app before Pro never ask Play) and what an answer changes (only a clear one). One attempt each time,
// never a retry loop.
import { useEffect } from 'react';
import type { AppLinks } from '../platform/types.ts';
import { useStore } from './store.tsx';

export function useProCheck(onResume: AppLinks['onResume']): void {
  const { recheckPro } = useStore();
  useEffect(() => {
    void recheckPro();
    return onResume(() => void recheckPro());
  }, [recheckPro, onResume]);
}
