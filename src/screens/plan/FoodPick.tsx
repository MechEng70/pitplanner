// Add food (mockup 07): a searchable list of the foods in the rules file, under its groups. A port of
// legacy/src/screens/plan/FoodPick.tsx. Choosing a food closes the sheet, then hands the food's id over.
// Without Pro (T-114, proposal mockups 01 and 02) the Pro foods stay in their place, dimmed with the tag, and
// a tap opens the upgrade sheet over Add food instead. Once Pro is on the rows unlock; the user taps again.
import { useState } from 'react';
import { Avatar, GroupLabel, Inset, ListRow, SearchField, Sheet, Text, useSheet } from '@/components/kit';
import { isProFood } from '@/lib/pro';
import { foodBlurb, foods, groups, type FoodDef } from '@/lib/rules';
import { useStore } from '@/lib/store';
import { ProUpgrade } from '@/screens/shared/ProUpgrade';
import type { UpgradeReason } from '@/screens/shared/UpgradeSheet';

export function FoodPick({ onPick, onClose }: { onPick: (foodId: string) => void; onClose: () => void }) {
  const [upgrade, setUpgrade] = useState<UpgradeReason | null>(null);
  return (
    <>
      <Sheet title="Add food" onClose={onClose} flush>
        <FoodList onPick={onPick} onLocked={f => setUpgrade({ kind: 'food', name: f.name })} />
      </Sheet>
      <ProUpgrade reason={upgrade} onClose={() => setUpgrade(null)} />
    </>
  );
}

function FoodList({ onPick, onLocked }: { onPick: (foodId: string) => void; onLocked: (food: FoodDef) => void }) {
  const { close } = useSheet();
  const { pro } = useStore();
  const [q, setQ] = useState('');
  const needle = q.trim().toLowerCase();
  const match = (f: FoodDef) =>
    !needle || f.name.toLowerCase().includes(needle) || f.group.toLowerCase().includes(needle);
  const shown = groups()
    .map(g => ({ g, list: foods.filter(f => f.group === g && match(f)) }))
    .filter(x => x.list.length > 0);

  return (
    <>
      <Inset>
        <SearchField placeholder="Search foods" value={q} onInput={setQ} />
      </Inset>
      {shown.flatMap(({ g, list }) => [
        <GroupLabel key={g} label={g} />,
        ...list.map(f => {
          const locked = !pro.isPro && isProFood(f.id);
          return (
            <ListRow
              key={f.id}
              leading={<Avatar kind={f.methods[0]!.cooker} size={40} />}
              title={f.name}
              subtitle={foodBlurb(f)}
              pro={locked}
              dimmed={locked}
              onPress={locked ? () => onLocked(f) : () => close(() => onPick(f.id))}
            />
          );
        }),
      ])}
      {shown.length === 0 ? (
        <Inset>
          <Text variant="label" tone="secondary">
            {`No foods match "${q}".`}
          </Text>
        </Inset>
      ) : null}
    </>
  );
}
