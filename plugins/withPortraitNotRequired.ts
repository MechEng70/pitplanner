// Expo config plugin: portrait is used but not required (see portraitNotRequired.ts).
import { withAndroidManifest, type ConfigPlugin } from 'expo/config-plugins';
import { addPortraitNotRequired } from './portraitNotRequired.ts';

export const withPortraitNotRequired: ConfigPlugin = config =>
  withAndroidManifest(config, c => {
    c.modResults = addPortraitNotRequired(c.modResults);
    return c;
  });
