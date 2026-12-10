import { Redirect } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { useSession } from '../src/auth/SessionContext';
import { GlowBackground } from '../src/components/GlowBackground';
import { HeroCoin } from '../src/components/HeroCoin';
import { colors, fonts, spacing } from '../src/theme/tokens';

export default function Index() {
  const { session, isLoading } = useSession();

  if (isLoading) {
    return (
      <View style={styles.center}>
        <GlowBackground />
        <HeroCoin size={96} pulse />
        <Text style={styles.brand}>
          UPI <Text style={styles.brandAccent}>Tracker</Text>
        </Text>
        <Text style={styles.caption}>Opening your account…</Text>
      </View>
    );
  }

  return <Redirect href={session ? '/home' : '/sign-in'} />;
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.lg,
    backgroundColor: colors.background,
  },
  brand: {
    color: colors.text,
    fontFamily: fonts.display,
    fontSize: 28,
    letterSpacing: -0.5,
  },
  brandAccent: { color: colors.accentText },
  caption: { color: colors.muted, fontFamily: fonts.regular, fontSize: 15 },
});
