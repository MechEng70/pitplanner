// Pit Planner Pro (T-110, docs/proposals/2026-11-30-pro-plan.md): which food and which catalog smoker is Pro,
// the Pro foods on a plan, and the entitlement as one saved state. Pure: no React, no storage, no clock.
// Which item is Pro is data (`"pro": true` in data/foods.json and data/cookers.json); the engine ignores it.

import cookersJson from '../../data/cookers.json';
import foodsJson from '../../data/foods.json';
import { isNumOrNull, isObj } from '../db/repos/json.ts';

/** The saved state (kv `pro`). `checked`: the first open of a Pro build has looked for old data (T-113). */
export interface ProState {
  grandfathered: boolean;
  checked: boolean;
  purchased: boolean;
  /** A purchase Play has not finished (slow payment): Pro is not on yet. */
  pending: boolean;
  /** When Play last gave a clear answer (bought, owned or not owned), epoch ms. */
  verifiedAt: number | null;
}

export const NO_PRO: ProState = {
  grandfathered: false,
  checked: false,
  purchased: false,
  pending: false,
  verifiedAt: null,
};

/** A saved state read back, or null when it is not one (the caller then uses NO_PRO). Extra fields drop. */
export function parseProState(raw: unknown): ProState | null {
  if (!isObj(raw)) return null;
  const { grandfathered, checked, purchased, pending, verifiedAt } = raw;
  const flags = [grandfathered, checked, purchased, pending];
  if (!flags.every(f => typeof f === 'boolean') || !isNumOrNull(verifiedAt)) return null;
  return {
    grandfathered: grandfathered as boolean,
    checked: checked as boolean,
    purchased: purchased as boolean,
    pending: pending as boolean,
    verifiedAt,
  };
}

/** Pro is on: the install had data before Pro, or Pro was bought. */
export const entitled = (s: ProState): boolean => s.grandfathered || s.purchased;

const proFoods = new Map(
  (foodsJson as unknown as { foods: { id: string; name: string; pro?: boolean }[] }).foods
    .filter(f => f.pro === true)
    .map(f => [f.id, f.name]),
);
const proSmokers = new Set(
  (cookersJson as unknown as { smokers: { id: string; pro?: boolean }[] }).smokers
    .filter(s => s.pro === true)
    .map(s => s.id),
);

export const isProFood = (foodId: string): boolean => proFoods.has(foodId);
/** A catalog smoker marked Pro. A hand-entered smoker, the griddle, the oven and an unknown id are free. */
export const isProCooker = (catalogId: string): boolean => proSmokers.has(catalogId);

/** The names of the Pro foods on a plan, in plan order, each once ("Tri-tip and pork butt need Pro"). */
export function proFoodsOn(items: readonly { foodId: string }[]): string[] {
  const names: string[] = [];
  for (const { foodId } of items) {
    const name = proFoods.get(foodId);
    if (name !== undefined && !names.includes(name)) names.push(name);
  }
  return names;
}

/** Play's answer to "what does this account own": `unknown` is no answer (offline, an error). */
export type OwnedAnswer = 'owned' | 'pending' | 'none' | 'unknown';

export type ProEvent =
  | { type: 'bought' }
  | { type: 'pending' }
  | { type: 'canceled' }
  | { type: 'error' }
  | { type: 'owned'; answer: OwnedAnswer }
  | { type: 'grandfather'; hasData: boolean };

/** What the upgrade sheet says after an action. */
export type ProNote = 'bought' | 'pending' | 'restored' | 'restoreNone' | 'offline';

/**
 * The next state. An event that changes nothing returns `state` itself. Only a clear "not owned" turns a
 * purchase off; no answer never does. Nothing clears `grandfathered`.
 */
export function reducePro(state: ProState, event: ProEvent, now: number): ProState {
  switch (event.type) {
    case 'bought':
      return { ...state, purchased: true, pending: false, verifiedAt: now };
    case 'pending':
      return { ...state, pending: true };
    case 'canceled':
    case 'error':
      return state;
    case 'owned':
      switch (event.answer) {
        case 'owned':
          return { ...state, purchased: true, pending: false, verifiedAt: now };
        case 'pending':
          return { ...state, pending: true };
        case 'none':
          return { ...state, purchased: false, pending: false, verifiedAt: now };
        case 'unknown':
          return state;
      }
      return state;
    case 'grandfather':
      if (state.checked) return state;
      return { ...state, checked: true, grandfathered: state.grandfathered || event.hasData };
  }
}
