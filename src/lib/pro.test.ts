import { catalogSmokers } from './gear';
import {
  NO_PRO,
  entitled,
  isProCooker,
  isProFood,
  parseProState,
  proFoodsOn,
  reducePro,
  type ProEvent,
  type ProState,
} from './pro';

const NOW = 1794500000000;
const LATER = NOW + 60_000;

const state = (over: Partial<ProState> = {}): ProState => ({ ...NO_PRO, ...over });

describe('which food is Pro (data/foods.json)', () => {
  test('the six are Pro and Brisket and Chicken wings are free', () => {
    for (const id of ['tritip', 'stlribs', 'bbribs', 'butt', 'breasts', 'turkey'])
      expect([id, isProFood(id)]).toEqual([id, true]);
    for (const id of ['brisket', 'wings']) expect([id, isProFood(id)]).toEqual([id, false]);
  });

  test('an unknown food is free', () => {
    expect(isProFood('pizza')).toBe(false);
    expect(isProFood('')).toBe(false);
  });
});

describe('which smoker is Pro (data/cookers.json)', () => {
  test('every catalog smoker not made by Pit Boss is Pro: fifteen, and the three Pit Boss are free', () => {
    const pro = catalogSmokers.filter(s => isProCooker(s.id));
    const free = catalogSmokers.filter(s => !isProCooker(s.id));
    expect(pro).toHaveLength(15);
    expect(pro.every(s => s.brand !== 'Pit Boss')).toBe(true);
    expect(free.map(s => s.brand)).toEqual(['Pit Boss', 'Pit Boss', 'Pit Boss']);
  });

  test('a hand-entered smoker, an unknown id, the griddle and the oven are free', () => {
    for (const id of ['custom', 'manual', 'my-smoker', 'griddle', 'oven', ''])
      expect([id, isProCooker(id)]).toEqual([id, false]);
  });
});

describe('proFoodsOn', () => {
  test('the Pro foods on a plan by name, in plan order, each once', () => {
    const items = [{ foodId: 'brisket' }, { foodId: 'tritip' }, { foodId: 'butt' }, { foodId: 'tritip' }];
    expect(proFoodsOn(items)).toEqual(['Tri-tip', 'Pork butt']);
  });

  test('a plan of free foods (or nothing) needs nothing', () => {
    expect(proFoodsOn([{ foodId: 'brisket' }, { foodId: 'wings' }])).toEqual([]);
    expect(proFoodsOn([])).toEqual([]);
  });
});

describe('entitled', () => {
  test('grandfathered or purchased, not otherwise', () => {
    expect(entitled(NO_PRO)).toBe(false);
    expect(entitled(state({ checked: true, pending: true }))).toBe(false);
    expect(entitled(state({ grandfathered: true }))).toBe(true);
    expect(entitled(state({ purchased: true }))).toBe(true);
    expect(entitled(state({ grandfathered: true, purchased: true }))).toBe(true);
  });
});

describe('reducePro', () => {
  const free = state({ checked: true });

  test('bought: purchased, not pending, verified now', () => {
    expect(reducePro(state({ checked: true, pending: true }), { type: 'bought' }, NOW)).toEqual(
      state({ checked: true, purchased: true, pending: false, verifiedAt: NOW }),
    );
  });

  test('pending: pending, purchase unchanged', () => {
    expect(reducePro(free, { type: 'pending' }, NOW)).toEqual(state({ checked: true, pending: true }));
    const bought = state({ purchased: true, verifiedAt: NOW });
    expect(reducePro(bought, { type: 'pending' }, LATER)).toEqual({ ...bought, pending: true });
  });

  test('canceled and error change nothing', () => {
    const s = state({ checked: true, pending: true, verifiedAt: NOW });
    for (const type of ['canceled', 'error'] as const) expect(reducePro(s, { type }, LATER)).toBe(s);
  });

  test('owned: purchased, not pending, verified now', () => {
    expect(reducePro(state({ pending: true }), { type: 'owned', answer: 'owned' }, NOW)).toEqual(
      state({ purchased: true, pending: false, verifiedAt: NOW }),
    );
  });

  test('owned pending: pending, purchase and verified time unchanged', () => {
    const s = state({ purchased: false, verifiedAt: NOW });
    expect(reducePro(s, { type: 'owned', answer: 'pending' }, LATER)).toEqual({ ...s, pending: true });
  });

  test('owned none: a refund seen for certain turns a purchase off, never grandfathered', () => {
    const s = state({ checked: true, grandfathered: true, purchased: true, pending: true, verifiedAt: NOW });
    expect(reducePro(s, { type: 'owned', answer: 'none' }, LATER)).toEqual({
      ...s,
      purchased: false,
      pending: false,
      verifiedAt: LATER,
    });
    expect(entitled(reducePro(s, { type: 'owned', answer: 'none' }, LATER))).toBe(true);
  });

  test('owned unknown changes nothing at all: offline never turns Pro off', () => {
    for (const s of [NO_PRO, state({ purchased: true, verifiedAt: NOW }), state({ pending: true })]) {
      expect(reducePro(s, { type: 'owned', answer: 'unknown' }, LATER)).toBe(s);
    }
  });

  test('grandfather: the first check marks an install with data, and checks it either way', () => {
    expect(reducePro(NO_PRO, { type: 'grandfather', hasData: true }, NOW)).toEqual(
      state({ checked: true, grandfathered: true }),
    );
    expect(reducePro(NO_PRO, { type: 'grandfather', hasData: false }, NOW)).toEqual(state({ checked: true }));
  });

  test('a second grandfather event changes nothing', () => {
    const marked = state({ checked: true, grandfathered: true });
    const unmarked = state({ checked: true });
    expect(reducePro(unmarked, { type: 'grandfather', hasData: true }, NOW)).toBe(unmarked);
    expect(reducePro(marked, { type: 'grandfather', hasData: false }, NOW)).toBe(marked);
  });

  test('no event ever clears grandfathered', () => {
    const events: ProEvent[] = [
      { type: 'bought' },
      { type: 'pending' },
      { type: 'canceled' },
      { type: 'error' },
      { type: 'owned', answer: 'owned' },
      { type: 'owned', answer: 'pending' },
      { type: 'owned', answer: 'none' },
      { type: 'owned', answer: 'unknown' },
      { type: 'grandfather', hasData: false },
    ];
    for (const checked of [true, false]) {
      let s = state({ grandfathered: true, checked });
      for (const e of events) {
        s = reducePro(s, e, NOW);
        expect([e, s.grandfathered]).toEqual([e, true]);
      }
    }
  });
});

describe('parseProState', () => {
  test('reads a saved state back', () => {
    const s = state({ checked: true, purchased: true, verifiedAt: NOW });
    expect(parseProState(JSON.parse(JSON.stringify(s)))).toEqual(s);
    expect(parseProState(NO_PRO)).toEqual(NO_PRO);
  });

  test('rejects wrong shapes', () => {
    const bad: unknown[] = [
      null,
      undefined,
      'pro',
      true,
      [],
      {},
      { ...NO_PRO, purchased: 'yes' },
      { ...NO_PRO, grandfathered: 1 },
      { ...NO_PRO, verifiedAt: 'today' },
      { ...NO_PRO, verifiedAt: Number.NaN },
      { grandfathered: false, checked: false, purchased: false, pending: false },
    ];
    for (const raw of bad) expect([raw, parseProState(raw)]).toEqual([raw, null]);
  });

  test('keeps only the five fields', () => {
    expect(parseProState({ ...NO_PRO, token: 'secret' })).toEqual(NO_PRO);
  });
});
