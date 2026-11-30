import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addPortraitNotRequired, PORTRAIT_FEATURE, type ManifestLike } from './portraitNotRequired.ts';

// AndroidManifest.xml as `expo prebuild` generates it (SDK 58), the parts that matter here.
const manifest = (features?: Record<string, string>[]): ManifestLike => ({
  manifest: {
    ...(features == null ? {} : { 'uses-feature': features.map($ => ({ $ })) }),
    application: [{ activity: [{ $: { 'android:name': '.MainActivity', 'android:screenOrientation': 'portrait' } }] }],
  },
});
const featuresOf = (m: ManifestLike) => (m.manifest['uses-feature'] ?? []).map(f => f.$);
const portraitOf = (m: ManifestLike) => featuresOf(m).filter(f => f['android:name'] === PORTRAIT_FEATURE);

test('regression (T-104): a manifest with no uses-feature gets portrait, not required', () => {
  const out = addPortraitNotRequired(manifest());
  assert.deepEqual(featuresOf(out), [
    { 'android:name': 'android.hardware.screen.portrait', 'android:required': 'false' },
  ]);
});

test('it is added once, however often the plugin runs', () => {
  const out = addPortraitNotRequired(addPortraitNotRequired(manifest()));
  assert.equal(portraitOf(out).length, 1);
});

test('other features are left alone', () => {
  const camera = { 'android:name': 'android.hardware.camera', 'android:required': 'true' };
  const out = addPortraitNotRequired(manifest([camera]));
  assert.deepEqual(featuresOf(out), [camera, { 'android:name': PORTRAIT_FEATURE, 'android:required': 'false' }]);
});

test('a portrait line that is required, or says nothing, becomes not required', () => {
  for (const line of [
    { 'android:name': PORTRAIT_FEATURE, 'android:required': 'true' },
    { 'android:name': PORTRAIT_FEATURE },
  ]) {
    const out = addPortraitNotRequired(manifest([line]));
    assert.deepEqual(portraitOf(out), [{ 'android:name': PORTRAIT_FEATURE, 'android:required': 'false' }]);
  }
});

test('the activity stays portrait', () => {
  const out = addPortraitNotRequired(manifest());
  assert.equal(out.manifest.application?.[0]?.activity?.[0]?.$['android:screenOrientation'], 'portrait');
});
