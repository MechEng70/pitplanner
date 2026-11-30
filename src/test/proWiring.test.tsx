// T-112: Pro is checked with Play at launch and on every return to the front; once per event.
import { act, renderHook } from '@testing-library/react-native';
import { NO_PRO, type ProState } from '@/lib/pro';
import { useProCheck } from '@/lib/proWiring';
import { fakeBilling, fakeResume } from '@/platform/fakes';
import { NOW, storeWrapper, testRepos } from '@/test/store';

async function mount(state: ProState) {
  const r = testRepos();
  r.repos.pro.save(state, NOW);
  const billing = fakeBilling({ price: '$4.99', ownedAnswer: 'owned' });
  const resume = fakeResume();
  await renderHook(() => useProCheck(resume.onResume), {
    wrapper: storeWrapper(r.repos, () => NOW, undefined, billing),
  });
  await act(async () => {});
  return { ...r, billing, resume };
}

test('a purchase is checked at launch and again on each resume', async () => {
  const { billing, resume } = await mount({ ...NO_PRO, checked: true, purchased: true, verifiedAt: NOW });
  expect(billing.calls.owned).toBe(1);
  await act(async () => resume.resume());
  expect(billing.calls.owned).toBe(2);
  expect(resume.listeners()).toBe(1);
});

test('a refund found on resume turns the purchase off', async () => {
  const { billing, resume, repos } = await mount({ ...NO_PRO, checked: true, purchased: true, verifiedAt: NOW });
  billing.answers.ownedAnswer = 'none';
  await act(async () => resume.resume());
  expect(repos.pro.load().purchased).toBe(false);
});

test('a free install never asks Play, at launch or on resume', async () => {
  const { billing, resume } = await mount({ ...NO_PRO, checked: true });
  await act(async () => resume.resume());
  expect(billing.calls.owned).toBe(0);
});
