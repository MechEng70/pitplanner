// React Navigation theme (tabs, stack backgrounds) from the tokens: the chosen set's colors (T-087: a palette
// in dark or in light), read once when this file is imported. src/theme/boot.ts has applied the saved palette
// and Mode by then (index.js imports it first). The status bar's icons go with it.
import { DarkTheme, DefaultTheme, type Theme } from 'expo-router';
import { colors, currentScheme, fontFamily } from './tokens.ts';

const light = currentScheme() === 'light';

export const navTheme: Theme = {
  ...(light ? DefaultTheme : DarkTheme),
  dark: !light,
  colors: {
    primary: colors.accentHi,
    background: colors.bg,
    card: colors.nav,
    text: colors.text,
    border: colors.divider,
    notification: colors.accent,
  },
  fonts: {
    regular: { fontFamily, fontWeight: '400' },
    medium: { fontFamily, fontWeight: '500' },
    bold: { fontFamily, fontWeight: '700' },
    heavy: { fontFamily, fontWeight: '700' },
  },
};

/** expo-status-bar's `style` names the ICONS: dark icons over a light scheme, light icons over a dark one. */
export const statusBarStyle: 'light' | 'dark' = light ? 'dark' : 'light';
