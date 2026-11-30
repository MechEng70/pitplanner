// The upgrade sheet on the store (T-114): every locked row, the Start cook gate and Gear's Pro row open this
// one. It takes the price and the note from the store, runs buy, restore and redeem through it, and keeps the
// buttons off while a purchase or a restore is running. `reason` null: nothing is shown.
import { useState } from 'react';
import { useStore } from '@/lib/store';
import { UpgradeSheet, type UpgradeReason } from './UpgradeSheet';

export function ProUpgrade({
  reason,
  onClose,
}: {
  reason: UpgradeReason | null;
  /** The sheet has closed. `isPro`: Pro is on now (bought, restored or it was on already). */
  onClose: (isPro: boolean) => void;
}) {
  const { pro, buyPro, restorePro, redeemPro, clearProNote } = useStore();
  const [busy, setBusy] = useState(false);
  if (!reason) return null;
  const run = (action: () => Promise<void>) => {
    if (busy) return;
    setBusy(true);
    void action().finally(() => setBusy(false));
  };
  return (
    <UpgradeSheet
      open
      reason={reason}
      price={pro.price}
      note={pro.note}
      busy={busy}
      onBuy={() => run(buyPro)}
      onRestore={() => run(restorePro)}
      onRedeem={() => void redeemPro()}
      onClose={() => {
        // The note belongs to this opening of the sheet: the next one starts clean.
        clearProNote();
        onClose(pro.isPro);
      }}
    />
  );
}
