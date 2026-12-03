// The app's entry (package.json "main"). The saved palette and Mode are applied first, before expo-router loads any
// screen (src/theme/boot.ts says why). Keep these two imports, in this order, and nothing else.
import './src/theme/boot';
import 'expo-router/entry';
