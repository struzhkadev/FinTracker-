import type { RefObject } from 'react';
import { StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';

import { design } from '@/theme/design';
import { fonts } from '@/theme/fonts';

type TextFieldProps = TextInputProps & {
  label: string;
  inputRef?: RefObject<TextInput | null>;
};

export function TextField({ label, inputRef, style, ...rest }: TextFieldProps) {
  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        ref={inputRef}
        placeholderTextColor={design.muted}
        style={[styles.input, style]}
        {...rest}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 6,
  },
  label: {
    color: design.muted,
    fontFamily: fonts.medium,
    fontSize: 12,
  },
  input: {
    height: 52,
    borderWidth: 1,
    borderColor: design.border,
    borderRadius: 14,
    paddingHorizontal: 16,
    backgroundColor: design.surface,
    color: design.ink,
    fontFamily: fonts.regular,
    fontSize: 15,
  },
});
