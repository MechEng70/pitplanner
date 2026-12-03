// Text input with a label above and an optional note below (legacy/src/ui/components.tsx InputField; ui.css
// `.input`): 52 dp tall, 16 dp radius, outline border that turns 2 dp accent on a darker fill while focused.
// The focus border and the cursor are lines: the accent text color. The selection highlight is a fill under the
// selected text, so it keeps the accent (T-087 light: dark text on A light's amber).
// The label is also the input's accessibility label, so tests and Maestro flows find the field by it.
import * as React from 'react';
import { StyleSheet, TextInput, View, type TextInputInstance } from 'react-native';
import { Search } from '@/components/kit/icons';
import { useReveal } from '@/components/kit/sheet';
import { textStyle, Text } from '@/components/ui/text';
import { colors } from '@/theme/tokens';

export function InputField({
  label,
  value,
  onInput,
  numeric,
  placeholder,
  note,
}: {
  label: string;
  value: string;
  onInput: (v: string) => void;
  numeric?: boolean;
  placeholder?: string;
  note?: React.ReactNode;
}) {
  const [focused, setFocused] = React.useState(false);
  const ref = React.useRef<TextInputInstance>(null);
  const reveal = useReveal();
  return (
    <View className="gap-2">
      <Text variant="label" tone="secondary">
        {label}
      </Text>
      <TextInput
        aria-label={label}
        value={value}
        onChangeText={onInput}
        placeholder={placeholder}
        placeholderTextColor={colors.text3}
        keyboardType={numeric ? 'decimal-pad' : 'default'}
        selectionColor={colors.accent}
        cursorColor={colors.accentText}
        ref={ref}
        onFocus={() => {
          setFocused(true);
          reveal(ref.current);
        }}
        onBlur={() => setFocused(false)}
        style={[styles.input, numeric && styles.num, focused ? styles.focused : styles.idle]}
      />
      {note != null ? (
        <Text variant="caption" tone="secondary" relaxed>
          {note}
        </Text>
      ) : null}
    </View>
  );
}

/**
 * Text box for a few lines (ui.css `.textarea`: 56 dp at least, grows with what is typed). It has no label of
 * its own: put it in a `Field`; `label` is its accessibility label.
 */
export function TextArea({
  label,
  value,
  onInput,
  placeholder,
}: {
  label: string;
  value: string;
  onInput: (v: string) => void;
  placeholder: string;
}) {
  const [focused, setFocused] = React.useState(false);
  const ref = React.useRef<TextInputInstance>(null);
  const reveal = useReveal();
  return (
    <TextInput
      aria-label={label}
      value={value}
      onChangeText={onInput}
      placeholder={placeholder}
      placeholderTextColor={colors.text3}
      multiline
      selectionColor={colors.accent}
      cursorColor={colors.accentText}
      ref={ref}
      onFocus={() => {
        setFocused(true);
        reveal(ref.current);
      }}
      onBlur={() => setFocused(false)}
      style={[styles.area, focused ? styles.areaFocused : styles.areaIdle]}
    />
  );
}

/** Search box (ui.css `.search`): a pill with the magnifier; the placeholder is also its accessibility label. */
export function SearchField({
  value,
  onInput,
  placeholder,
}: {
  value: string;
  onInput: (v: string) => void;
  placeholder: string;
}) {
  return (
    <View className="min-h-[52px] flex-row items-center gap-2.5 rounded-full bg-surface-2 px-4">
      <Search color={colors.text2} />
      <TextInput
        aria-label={placeholder}
        value={value}
        onChangeText={onInput}
        placeholder={placeholder}
        placeholderTextColor={colors.text2}
        selectionColor={colors.accent}
        cursorColor={colors.accentText}
        returnKeyType="search"
        autoCorrect={false}
        style={styles.search}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  search: { ...textStyle('bodyL', '400'), flex: 1, minWidth: 0, color: colors.text, paddingVertical: 12 },
  input: {
    ...textStyle('select', '400'),
    minHeight: 52,
    borderRadius: 16,
    color: colors.text,
    paddingVertical: 0,
  },
  area: {
    ...textStyle('bodyL', '400', true),
    minHeight: 56,
    borderRadius: 16,
    color: colors.text,
    backgroundColor: colors.surface,
    textAlignVertical: 'top',
  },
  areaIdle: { borderWidth: 1, borderColor: colors.outline, paddingHorizontal: 16, paddingVertical: 14 },
  areaFocused: { borderWidth: 2, borderColor: colors.accentText, paddingHorizontal: 15, paddingVertical: 13 },
  num: { fontVariant: ['tabular-nums'] },
  idle: { borderWidth: 1, borderColor: colors.outline, paddingHorizontal: 16 },
  focused: { borderWidth: 2, borderColor: colors.accentText, paddingHorizontal: 15, backgroundColor: colors.fieldOpen },
});
