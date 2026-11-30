// T-104: `<uses-feature android:name="android.hardware.screen.portrait" android:required="false"/>` in the app
// manifest. The app is portrait only (`orientation: 'portrait'` in app.config.ts puts
// android:screenOrientation="portrait" on the main activity), and Google Play reads a required feature out of
// that, which hides the app from devices that do not report portrait. The explicit line says the feature is
// used but not required. The app stays portrait. Pure, so it is tested without a prebuild;
// withPortraitNotRequired.ts applies it.

interface Attrs {
  $: Record<string, string | undefined>;
}
export interface ManifestLike {
  manifest: { 'uses-feature'?: Attrs[]; application?: { activity?: Attrs[] }[] };
}

export const PORTRAIT_FEATURE = 'android.hardware.screen.portrait';
const NAME = 'android:name';
const REQUIRED = 'android:required';

export function addPortraitNotRequired<T extends ManifestLike>(manifest: T): T {
  const features = (manifest.manifest['uses-feature'] ??= []);
  const portrait = features.find(f => f.$[NAME] === PORTRAIT_FEATURE);
  if (portrait) portrait.$[REQUIRED] = 'false';
  else features.push({ $: { [NAME]: PORTRAIT_FEATURE, [REQUIRED]: 'false' } });
  return manifest;
}
