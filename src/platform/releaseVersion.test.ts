// T-035 (security pass finding 1), the app's side: what a release build knows about itself comes from the
// app config expo-constants embeds during the Gradle build (assets/app.config, Constants.expoConfig).
// tools/release.sh now builds it with APP_VARIANT=production and APP_VERSION (tools/release.test.mjs); here
// the app reads such a config. Gear's version line and Export my data read the same
// `Constants.expoConfig?.version` as readDeviceFacts. (The update check that read it too is gone: T-119.)
import getConfig from '../../app.config';
import { versionCode } from '../../plugins/version';
import { readDeviceFacts } from './device';

const mockConstants: { expoConfig: unknown } = { expoConfig: null };
jest.mock('expo-constants', () => ({
  __esModule: true,
  default: {
    get expoConfig() {
      return mockConstants.expoConfig;
    },
  },
}));

/** app.config.ts evaluated as Gradle's expo-constants task does it, in the environment `env`. */
function embedded(env: { APP_VARIANT?: string; APP_VERSION?: string }) {
  const old = { APP_VARIANT: process.env.APP_VARIANT, APP_VERSION: process.env.APP_VERSION };
  const set = (k: keyof typeof old, v: string | undefined) => {
    if (v == null) delete process.env[k];
    else process.env[k] = v;
  };
  set('APP_VARIANT', env.APP_VARIANT);
  set('APP_VERSION', env.APP_VERSION);
  try {
    return getConfig({ config: {} } as Parameters<typeof getConfig>[0]);
  } finally {
    set('APP_VARIANT', old.APP_VARIANT);
    set('APP_VERSION', old.APP_VERSION);
  }
}

test('a release built with --version 0.3.0-beta.1 reports that version and its versionCode', () => {
  mockConstants.expoConfig = embedded({ APP_VARIANT: 'production', APP_VERSION: '0.3.0-beta.1' });
  const facts = readDeviceFacts();
  expect(facts.appVersion).toBe('0.3.0-beta.1');
  expect(facts.build).toBe(versionCode('0.3.0-beta.1'));
  expect(facts.build).toBe(300301);
});
