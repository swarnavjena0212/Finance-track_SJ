import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import { colors, fonts, radius, spacing, touchTarget } from '../theme/tokens';

type Props = {
  value: string;
  onChange: (digits: string) => void;
  length?: number;
  error?: string | null;
};

/**
 * One real TextInput (invisible, stretched over the boxes) so typing, backspace,
 * paste and Android SMS autofill all behave like a normal field. The boxes only draw it.
 */
export function OtpInput({ value, onChange, length = 6, error }: Props) {
  const [focused, setFocused] = useState(false);
  const cursor = Math.min(value.length, length - 1);

  const handleChange = (text: string) => {
    // Pasted codes may contain spaces or dashes ("482 913"); keep digits only.
    onChange(text.replace(/\D/g, '').slice(0, length));
  };

  return (
    <View style={styles.wrapper}>
      <View style={styles.row}>
        {Array.from({ length }, (_, i) => (
          <View
            key={i}
            style={[
              styles.box,
              error ? styles.boxError : null,
              focused && i === cursor ? styles.boxActive : null,
            ]}
          >
            <Text style={styles.digit}>{value[i] ?? ''}</Text>
          </View>
        ))}
        <TextInput
          style={styles.hiddenInput}
          value={value}
          onChangeText={handleChange}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          // Room for separators in a pasted code; the digits are trimmed to `length` above.
          maxLength={length * 2}
          keyboardType="number-pad"
          autoComplete="sms-otp"
          textContentType="oneTimeCode"
          caretHidden
          autoFocus
          accessibilityLabel={`${length}-digit code`}
        />
      </View>
      {error ? (
        <View style={styles.errorRow} accessibilityLiveRegion="polite">
          <Ionicons name="alert-circle" size={16} color={colors.error} />
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: spacing.sm },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.sm },
  box: {
    flex: 1,
    maxWidth: 48,
    height: touchTarget + 4,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
  },
  boxError: { borderColor: colors.error },
  boxActive: { borderWidth: 2, borderColor: colors.text },
  digit: { color: colors.text, fontFamily: fonts.medium, fontSize: 20 },
  hiddenInput: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    opacity: 0,
  },
  errorRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  errorText: { flex: 1, color: colors.error, fontFamily: fonts.regular, fontSize: 13 },
});
