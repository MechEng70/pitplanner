// The app's own AndroidManifest.xml as prebuild makes it, read through `expo config --type introspect` (all
// config plugins applied, nothing written to android/). T-035, security pass findings 2 and 6. Library
// manifests are merged later by Gradle: a permission blocked here is written with tools:node="remove", which
// removes it from the merged manifest too.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { test } from 'node:test';

function mainManifest(variant) {
  const env = { ...process.env, APP_VARIANT: variant };
  delete env.APP_VERSION;
  const r = spawnSync('npx', ['expo', 'config', '--type', 'introspect', '--json'], {
    encoding: 'utf8',
    env,
    maxBuffer: 64 * 1024 * 1024,
  });
  assert.equal(r.status, 0, r.stderr);
  const m = JSON.parse(r.stdout)._internal?.modResults?.android?.manifest?.manifest;
  assert.ok(m, 'no manifest in the introspected config');
  return m;
}
const manifests = { production: mainManifest('production'), development: mainManifest('development') };
const app = m => m.application[0].$;
/** Permission name -> its attributes, the android.permission. prefix dropped. */
const permissions = m =>
  Object.fromEntries(
    (m['uses-permission'] ?? []).map(p => [p.$['android:name'].replace('android.permission.', ''), p.$]),
  );

test('regression (finding 2): both variants keep backup on, with explicit rules', () => {
  for (const [variant, m] of Object.entries(manifests)) {
    assert.equal(app(m)['android:allowBackup'], 'true', variant);
    assert.equal(app(m)['android:fullBackupContent'], '@xml/pitplanner_backup_rules', variant);
    assert.equal(app(m)['android:dataExtractionRules'], '@xml/pitplanner_data_extraction_rules', variant);
  }
});

test('no debug flags in the app manifest', () => {
  for (const m of Object.values(manifests)) {
    assert.equal(app(m)['android:debuggable'], undefined);
    assert.equal(app(m)['android:usesCleartextTraffic'], undefined);
    assert.equal(app(m)['android:requestLegacyExternalStorage'], undefined);
  }
});

test('regression (finding 6): the storage permissions are removed from both variants', () => {
  for (const [variant, m] of Object.entries(manifests)) {
    const p = permissions(m);
    for (const name of ['READ_EXTERNAL_STORAGE', 'WRITE_EXTERNAL_STORAGE'])
      assert.equal(p[name]?.['tools:node'], 'remove', `${variant}: ${name}`);
  }
});

test('regression (finding 6): "Display over other apps" is removed from the release; the dev build keeps it', () => {
  // React Native's developer tools (its debug manifest asks for it too) draw over other apps in a dev build.
  assert.equal(permissions(manifests.production).SYSTEM_ALERT_WINDOW?.['tools:node'], 'remove');
  assert.notEqual(permissions(manifests.development).SYSTEM_ALERT_WINDOW?.['tools:node'], 'remove');
});

// INTERNET: the app's own update check is gone (T-119), but the Play Billing Library's dependency
// (transport-backend-cct) declares INTERNET and ACCESS_NETWORK_STATE, so removing ours would not take it out of
// the release. Jason, 2026-11-30: remove it only if the merged manifest is then free of it; otherwise keep it.
test('the release keeps INTERNET (the billing library declares it too) and VIBRATE (alerts)', () => {
  const p = permissions(manifests.production);
  for (const name of ['INTERNET', 'VIBRATE']) {
    assert.ok(p[name], name);
    assert.equal(p[name]['tools:node'], undefined, name);
  }
});

test('T-105: the ring service and its two permissions come from pit-alarms, and no variant blocks them', async () => {
  // Gradle merges the module manifest later; here: nothing in the app manifest removes them, and the module
  // declares them with the service as T-105 needs it (systemExempted, not exported, directBootAware).
  for (const [variant, m] of Object.entries(manifests)) {
    const p = permissions(m);
    for (const name of ['FOREGROUND_SERVICE', 'FOREGROUND_SERVICE_SYSTEM_EXEMPTED'])
      assert.notEqual(p[name]?.['tools:node'], 'remove', `${variant}: ${name}`);
  }
  const { readFileSync } = await import('node:fs');
  const mod = readFileSync(
    new URL('../modules/pit-alarms/android/src/main/AndroidManifest.xml', import.meta.url),
    'utf8',
  );
  for (const name of ['FOREGROUND_SERVICE', 'FOREGROUND_SERVICE_SYSTEM_EXEMPTED'])
    assert.match(mod, new RegExp(`uses-permission[^>]*android:name="android\\.permission\\.${name}"`), name);
  const service = mod.match(/<service[^>]*RingService[^>]*>/)?.[0] ?? '';
  assert.match(service, /android:foregroundServiceType="systemExempted"/);
  assert.match(service, /android:exported="false"/);
  assert.match(service, /android:directBootAware="true"/);
});

test('regression (T-104): portrait is not a required feature in either variant, and the app stays portrait', () => {
  // Play reads a required android.hardware.screen.portrait out of android:screenOrientation="portrait" unless
  // the manifest says required="false" (plugins/portraitNotRequired.ts).
  for (const [variant, m] of Object.entries(manifests)) {
    const portrait = (m['uses-feature'] ?? []).filter(f => f.$['android:name'] === 'android.hardware.screen.portrait');
    assert.equal(portrait.length, 1, `${variant}: one uses-feature line for portrait`);
    assert.equal(portrait[0].$['android:required'], 'false', variant);
    const main = m.application[0].activity.find(a => a.$['android:name'] === '.MainActivity');
    assert.equal(main?.$['android:screenOrientation'], 'portrait', variant);
  }
});

test('T-111: nothing blocks the billing permission (it comes from the Play Billing Library manifest)', () => {
  // Gradle merges the library's manifest later; here: no variant removes com.android.vending.BILLING.
  for (const [variant, m] of Object.entries(manifests)) {
    const billing = (m['uses-permission'] ?? []).find(p => p.$['android:name'] === 'com.android.vending.BILLING');
    assert.notEqual(billing?.$['tools:node'], 'remove', variant);
  }
});
