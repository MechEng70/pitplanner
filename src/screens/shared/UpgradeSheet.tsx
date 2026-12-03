// The upgrade sheet (T-114; proposal docs/proposals/2026-11-30-pro-plan.md, mockups 02, 05, 08 and 09, words
// approved by Jason 2026-11-30). A pure component: what was tapped, Play's price, the note and the handlers
// all come in as props; the screens wire it to the Pro store (T-114 FoodPick, T-115, T-117, T-118).
import * as React from 'react';
import { useWindowDimensions, View } from 'react-native';
import { Button, Check, InfoBox, Num, Sheet, Text, useSheet } from '@/components/kit';
import { colors, relaxedLineHeightRatio, type } from '@/theme/tokens';
import { agree, inSentence } from '../../../engine/labels';

/** What opened the sheet. `plan` is Start cook on a plan with Pro foods (mockup 05). */
export type UpgradeReason =
  | { kind: 'food'; name: string }
  | { kind: 'smoker'; name: string }
  | { kind: 'gear' }
  /** `foods` by name, in menu order. `plural` is the one food's own flag from data/foods.json ("Chicken
   *  breasts need"); with two or more foods the verb is "need" anyway. */
  | { kind: 'plan'; foods: string[]; plural?: boolean };

/** A line over the buttons after a purchase or restore. `bought` and `restored` end the sheet with Done. */
export type UpgradeNote = 'bought' | 'pending' | 'restored' | 'restoreNone' | 'offline' | null;

export interface UpgradeSheetProps {
  open: boolean;
  reason: UpgradeReason;
  /** The price as Google Play words it ("$4.99"), or null when Play gave none (the button reads "Get Pro"). */
  price: string | null;
  note: UpgradeNote;
  /** A purchase or restore is running: the buttons are off. */
  busy?: boolean;
  onBuy(): void;
  onRestore(): void;
  onRedeem(): void;
  onClose(): void;
}

const LINES = [
  'Every food: tri-tip, both ribs, pork butt, chicken breasts and whole turkey',
  'Every smoker in the picker',
  'Brisket, chicken wings, cook history and your cook rates stay free',
];

const NOTE: Record<Exclude<UpgradeNote, null>, string> = {
  bought: 'Pro is on. Thank you.',
  pending: 'Payment pending. Pro turns on when Google Play finishes it.',
  restored: 'Pro is back on.',
  restoreNone: 'No purchase found on this Google account.',
  offline: "Can't reach Google Play. Try again when you're online.",
};

/**
 * The Start cook sheet's line: the foods in lower case after the first ("St. Louis ribs" keeps its capitals),
 * "and" before the last, and the verb that agrees: "Tri-tip needs Pit Planner Pro.", "Tri-tip and pork butt
 * need Pit Planner Pro.", "Tri-tip, pork butt and whole turkey need Pit Planner Pro." `plural` is the one
 * food's own flag (engine/labels.ts `agree`).
 */
export function planLine(foods: string[], plural?: boolean): string {
  const words = foods.map((n, i) => (i === 0 ? n.charAt(0).toUpperCase() + n.slice(1) : inSentence(n)));
  const last = words.pop() ?? '';
  const list = `${words.length ? `${words.join(', ')} and ` : ''}${last}`;
  return `${list} ${agree(words.length > 0 || plural, 'needs', 'need')} Pit Planner Pro.`;
}

function firstLine(reason: UpgradeReason): string | null {
  switch (reason.kind) {
    case 'food':
      return `${reason.name} is a Pro food.`;
    case 'smoker':
      return `${reason.name} is a Pro smoker.`;
    case 'plan':
      return reason.foods.length ? planLine(reason.foods, reason.plural) : null;
    default:
      return null;
  }
}

/** A checked line (mockup 02): the check sits on the middle of the first line at any font size. */
function Point({ children }: { children: string }) {
  const { fontScale } = useWindowDimensions();
  const lineH = Math.round(type.bodyM.size * relaxedLineHeightRatio) * fontScale;
  const nudge = React.useMemo(() => ({ marginTop: Math.max(0, (lineH - 20) / 2) }), [lineH]);
  return (
    <View className="flex-row items-start gap-3">
      <View style={nudge}>
        <Check testID="point-check" size={20} color={colors.accentText} />
      </View>
      <Text variant="bodyM" relaxed className="min-w-0 flex-1 basis-0">
        {children}
      </Text>
    </View>
  );
}

/** Closes with the sheet's slide, then `onClose` runs (Done, Not now). */
function CloseButton({ label, kind }: { label: string; kind: 'primary' | 'text' }) {
  const sheet = useSheet();
  return (
    <Button kind={kind} block onPress={() => sheet.close()}>
      <Text>{label}</Text>
    </Button>
  );
}

export function UpgradeSheet({
  open,
  reason,
  price,
  note,
  busy,
  onBuy,
  onRestore,
  onRedeem,
  onClose,
}: UpgradeSheetProps) {
  // One purchase per tap: a second tap before the parent answers (busy on and off, or a new note) is dropped.
  const buying = React.useRef(false);
  React.useEffect(() => {
    if (!busy) buying.current = false;
  }, [busy, note]);
  if (!open) return null;

  const plan = reason.kind === 'plan';
  const done = note === 'bought' || note === 'restored';
  const title = plan ? 'This plan has Pro foods' : 'Pit Planner Pro';
  const lead = done ? null : firstLine(reason);
  const off = !!busy;
  const buy = () => {
    if (busy || buying.current) return;
    buying.current = true;
    onBuy();
  };

  const footer = done ? (
    <CloseButton label="Done" kind="primary" />
  ) : (
    <>
      <Button block disabled={off} onPress={buy}>
        {price ? (
          <Text>
            Get Pro, <Num>{price}</Num>
          </Text>
        ) : (
          <Text>Get Pro</Text>
        )}
      </Button>
      <Button kind="outline" block disabled={off} onPress={onRestore}>
        <Text>Restore purchase</Text>
      </Button>
      {plan ? (
        <CloseButton label="Not now" kind="text" />
      ) : (
        <>
          <Button kind="text" block disabled={off} onPress={onRedeem}>
            <Text>Redeem a code</Text>
          </Button>
          <View className="px-2">
            <Text variant="caption" tone="secondary" relaxed center>
              One payment through Google Play. No subscription.
            </Text>
          </View>
        </>
      )}
    </>
  );

  return (
    <Sheet title={title} onClose={onClose} footer={footer} footerColumn>
      {lead ? (
        <Text variant="bodyM" tone="secondary" relaxed>
          {lead}
        </Text>
      ) : null}
      {!done && !plan ? LINES.map(l => <Point key={l}>{l}</Point>) : null}
      {note ? <InfoBox>{NOTE[note]}</InfoBox> : null}
    </Sheet>
  );
}
